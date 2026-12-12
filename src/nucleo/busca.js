// Busca textual nas aulas de um curso. Funções puras, testadas em test/busca.test.js.
//
// O texto é dividido nos mesmos blocos que a tela mostra (blocosMarkdown e paragrafos): o número
// do bloco encontrado serve para rolar até ele. Linha de tabela tem número próprio ("12.3").
//
// Ignora maiúsculas, acentos e pontuação, e compara a partir do começo das palavras: "ato" acha
// "atos", mas não "contrato". Primeiro procura a expressão inteira; se ela não aparece em nenhuma
// aula, procura os trechos que tenham todas as palavras, em qualquer ordem. Números acham também
// a forma por extenso dos roteiros: "art. 37" acha "artigo trinta e sete" (ver numeros.js).
import { paragrafos } from "./formatos.js";
import { blocosMarkdown } from "./markdown.js";
import { padraoDoNumero } from "./numeros.js";

const TAMANHO_MINIMO = 2;
const TAMANHO_TRECHO = 220; // caracteres mostrados de um bloco longo
const ANTES = 70; // caracteres mantidos antes da primeira ocorrência

const MARCAS = /\p{M}/gu; // acentos separados pela decomposição NFD
const LETRA_OU_NUMERO = /[\p{L}\p{N}]/u;
const NAO_PALAVRA = /[^\p{L}\p{N}]+/gu;

/** "Não há, porém..." → "nao ha porem" */
export function normalizar(texto) {
  return texto.normalize("NFD").replace(MARCAS, "").toLowerCase().replace(NAO_PALAVRA, " ").trim();
}

/** O mesmo texto de normalizar(), com a posição de cada caractere no original (para marcar o trecho). */
export function normalizarComMapa(texto) {
  let norm = "";
  const inicio = [];
  const fim = [];
  for (let i = 0; i < texto.length; ) {
    const largura = texto.codePointAt(i) > 0xffff ? 2 : 1;
    const base = texto.slice(i, i + largura).normalize("NFD").replace(MARCAS, "").toLowerCase();
    if (base && LETRA_OU_NUMERO.test(base)) {
      for (const ch of base) {
        norm += ch;
        inicio.push(i);
        fim.push(i + largura);
      }
    } else if (base && norm && !norm.endsWith(" ")) {
      norm += " ";
      inicio.push(i);
      fim.push(i + largura);
    }
    i += largura;
  }
  return { norm: norm.trimEnd(), inicio, fim };
}

// Texto normalizado só tem letras, números e espaços: não há o que escapar na expressão regular.
const noComecoDaPalavra = (padrao) => new RegExp(`(^| )(${padrao})`, "gu");

/** "Lei nº 8.112, art. 5" → um padrão por palavra ou número. */
function padroes(consulta) {
  const saida = [];
  // Número com ponto de milhar e ordinal, ou uma sequência sem espaço.
  for (const [pedaco] of consulta.matchAll(/(?<=\d)\/(?:\d{4}|\d{2})(?!\d)|(?<![\p{L}\p{N}])(?:\d{1,3}(?:\.\d{3})+|\d+)(?![\p{Lu}\p{Ll}\p{N}])[ºª°]?|§+|[\p{L}\p{N}\p{M}]+/gu)) {
    if (pedaco.startsWith("/")) {
      // Ano da lei: "8.429/92" acha "8.429/1992" e "..., de mil novecentos e noventa e dois".
      const ano = pedaco.slice(1);
      const anos = ano.length === 4 ? [ano] : [ano, `19${ano}`, `20${ano}`];
      saida.push(`(?:de )?(?:${anos.map(padraoDoNumero).join("|")})`);
    } else if (/^\d+$|^[\d.]+[ºª°]?$/.test(pedaco)) {
      // "nº" antes do número é opcional, dos dois lados.
      if (/^n(?:o|º|umero)?$/.test(saida.at(-1) ?? "")) saida.pop();
      saida.push(`(?:n(?:o|º|umero)? )?${padraoDoNumero(pedaco)}`);
    } else if (pedaco.startsWith("§")) saida.push("(?:paragrafo)?");
    else {
      const palavra = normalizar(pedaco);
      if (/^art(?:igo)?s?$/.test(palavra)) saida.push("art(?:igo)?s?");
      else if (palavra) saida.push(palavra);
    }
  }
  return saida;
}

/** Todos os padrões aparecem no texto? */
const contem = (norm, termos) => termos.every((t) => norm.search(t) !== -1);

const textoDasPartes = (partes) => partes.map((p) => p.texto).join("");

/** Texto da aula → [{ id, texto, norm }], um por bloco da tela. */
export function indexar(texto, formatado) {
  const saida = [];
  const guardar = (id, t) => {
    const norm = normalizar(t);
    if (norm) saida.push({ id: String(id), texto: t, norm });
  };
  const blocos = formatado ? blocosMarkdown(texto) : paragrafos(texto);
  blocos.forEach((b, i) => {
    if (!formatado) {
      // A primeira linha do roteiro só anuncia o título, que já é buscado à parte.
      if (i > 0 || b !== b.toUpperCase()) guardar(i, b);
    } else if (b.tipo === "tabela") {
      [b.cabecalho, ...b.linhas].forEach((linha, j) => guardar(`${i}.${j}`, linha.map(textoDasPartes).join(" · ")));
    } else if (b.tipo === "codigo") guardar(i, b.texto);
    else if (b.partes && !(i === 0 && b.tipo === "titulo")) guardar(i, textoDasPartes(b.partes));
  });
  return saida;
}

/** Há o que buscar? Um número vale mesmo com um algarismo só. */
export function consultaValida(consulta) {
  const norm = normalizar(consulta);
  return norm.length >= TAMANHO_MINIMO || /^\d$/.test(norm);
}

/**
 * Busca nas aulas, na ordem do catálogo, com as que têm o termo no título primeiro.
 * indice: Map(id da aula → indexar(...))
 * → { termos, separadas, total, aulas: [{ aula, noTitulo, blocos }] }
 * termos: expressões regulares, para marcar() e trecho().
 * separadas: a expressão inteira não foi achada, e o resultado é o das palavras soltas.
 */
export function buscar(aulas, indice, consulta) {
  if (!consultaValida(consulta)) return { termos: [], separadas: false, total: 0, aulas: [] };
  const palavras = [...new Set(padroes(consulta))].filter((p) => p !== "(?:paragrafo)?");
  // "§ 6º": no texto sem o "parágrafo", a palavra e o espaço somem.
  const expressao = padroes(consulta).join(" ").replaceAll("(?:paragrafo)? ", "(?:paragrafo )?");
  const procurar = (termos) => {
    const achadas = [];
    for (const aula of aulas) {
      const noTitulo = contem(normalizar(aula.titulo), termos);
      const blocos = (indice.get(aula.id) ?? []).filter((b) => contem(b.norm, termos));
      if (noTitulo || blocos.length) achadas.push({ aula, noTitulo, blocos });
    }
    return {
      termos,
      total: achadas.reduce((n, a) => n + a.blocos.length, 0),
      aulas: [...achadas.filter((a) => a.noTitulo), ...achadas.filter((a) => !a.noTitulo)],
    };
  };
  const inteira = procurar([noComecoDaPalavra(expressao)]);
  if (inteira.aulas.length || palavras.length < 2) return { ...inteira, separadas: false };
  return { ...procurar(palavras.map(noComecoDaPalavra)), separadas: true };
}

/** Divide o texto em partes [texto, marcado], com as ocorrências dos termos (de buscar) marcadas. */
export function marcar(texto, termos) {
  const { norm, inicio, fim } = normalizarComMapa(texto);
  const faixas = [];
  for (const t of termos) {
    for (const m of norm.matchAll(t)) {
      const p = m.index + m[1].length;
      if (m[2]) faixas.push([inicio[p], fim[p + m[2].length - 1]]);
    }
  }
  faixas.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const partes = [];
  let cursor = 0;
  for (const [de, ate] of faixas) {
    if (de < cursor) continue; // dentro de outra marcação
    if (de > cursor) partes.push([texto.slice(cursor, de), false]);
    partes.push([texto.slice(de, ate), true]);
    cursor = ate;
  }
  if (cursor < texto.length) partes.push([texto.slice(cursor), false]);
  return partes;
}

/** Trecho de um bloco em volta da primeira ocorrência, cortado em espaços, com os termos marcados. */
export function trecho(texto, termos) {
  if (texto.length <= TAMANHO_TRECHO) return marcar(texto, termos);
  const partes = marcar(texto, termos);
  const primeira = partes[0]?.[1] ? 0 : (partes[0]?.[0].length ?? 0);
  let de = partes.length > 1 ? Math.max(0, primeira - ANTES) : 0;
  if (de > 0) {
    const espaco = texto.indexOf(" ", de);
    if (espaco !== -1 && espaco < primeira) de = espaco + 1;
  }
  let ate = Math.min(texto.length, de + TAMANHO_TRECHO);
  if (ate < texto.length) {
    const espaco = texto.lastIndexOf(" ", ate);
    if (espaco > primeira) ate = espaco;
  }
  const saida = marcar(texto.slice(de, ate), termos);
  if (de > 0) saida.unshift(["… ", false]);
  if (ate < texto.length) saida.push([" …", false]);
  return saida;
}
