// Estado da busca textual no curso aberto (ver nucleo/busca.js). O termo fica guardado enquanto o
// app está aberto: ao voltar à busca depois de abrir um resultado, a lista continua lá.
// Na primeira busca, os textos do curso são baixados (cerca de 1 MB nas 83 aulas da CGU) e ficam
// no aparelho, como os das aulas abertas: depois disso, a busca funciona sem internet.
import { useMemo } from "react";
import { buscar, consultaValida, indexar } from "../nucleo/busca.js";
import { aulaEmTexto, textoDaAula } from "../servicos/armazenamento";
import { criarLoja, useLoja } from "./loja";

const DOWNLOADS_JUNTOS = 6;
const ESPERA_MS = 300;

const loja = criarLoja({
  termo: "", // o que está no campo
  consulta: "", // o que foi buscado (com um pequeno atraso)
  aulas: [],
  indice: new Map(), // id da aula → indexar(...); trocado inteiro quando fica pronto
  preparo: null, // { carregadas, total } ou null quando pronto
  faltaram: 0, // aulas que não deu para baixar
  expandidas: new Set(), // aulas com todos os trechos à mostra
});

const guardadas = new Map(); // endereço do texto (com o hash da versão) → indexar(...)
const enderecoTexto = (a) => a.urlTexto ?? a.urlRoteiro;
const respirar = () => new Promise((r) => setTimeout(r, 0)); // deixa a tela responder entre as aulas
let rodada = 0;
let espera = null;

/** Baixa e indexa o que falta das aulas do curso. Chamado ao abrir a busca e quando a lista muda. */
export async function prepararBusca(lista) {
  const minha = ++rodada;
  const comTexto = lista.filter(enderecoTexto);
  const fila = comTexto.filter((a) => !guardadas.has(enderecoTexto(a)));
  const total = comTexto.length;
  let carregadas = total - fila.length;
  let falhas = 0;
  loja.definir({ aulas: lista, faltaram: 0, preparo: fila.length ? { carregadas, total } : null });
  if (fila.length) {
    const baixar = async () => {
      while (fila.length && minha === rodada) {
        const aula = fila.shift();
        try {
          const texto = await (aula.urlTexto ? aulaEmTexto(aula) : textoDaAula(aula));
          await respirar();
          guardadas.set(enderecoTexto(aula), indexar(texto, !!aula.urlTexto));
        } catch {
          falhas++;
        }
        carregadas++;
        if (minha === rodada) loja.definir({ preparo: { carregadas, total } });
      }
    };
    await Promise.all(Array.from({ length: DOWNLOADS_JUNTOS }, baixar));
    if (minha !== rodada) return; // trocou de curso no meio
  }
  loja.definir({
    indice: new Map(comTexto.map((a) => [a.id, guardadas.get(enderecoTexto(a)) ?? []])),
    faltaram: falhas,
    preparo: null,
  });
}

export function buscarAgora() {
  clearTimeout(espera);
  const { termo, consulta } = loja.obter();
  if (consulta !== termo) loja.definir({ consulta: termo, expandidas: new Set() });
}

export function mudarTermo(termo) {
  loja.definir({ termo });
  clearTimeout(espera);
  espera = setTimeout(buscarAgora, ESPERA_MS);
}

export const expandirAula = (id) => loja.definir({ expandidas: new Set(loja.obter().expandidas).add(id) });

export function useBusca() {
  const { termo, consulta, aulas, indice, preparo, faltaram, expandidas } = useLoja(loja);
  const preparando = preparo != null;
  const resultado = useMemo(() => buscar(preparando ? [] : aulas, indice, consulta), [preparando, aulas, indice, consulta]);
  return { termo, valida: consultaValida(consulta), resultado, preparo, faltaram, expandidas };
}
