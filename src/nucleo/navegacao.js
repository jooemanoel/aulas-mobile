// Navegação curso → disciplina → aula (barra superior). Funções puras, testadas em test/navegacao.test.js.
//
// "Curso" é o nome, na tela, do que o conteúdo e o progresso chamam de "concurso": além dos
// concursos, há cursos gerais (Conhecimentos) e escolares (1º ano). Campos opcionais do
// concurso.json que servem a todos: sigla (nome curto, para a barra), categoria (título do
// grupo na janela de cursos) e numeracao: "simples" (aulas viram "Aula 1", "Aula 2"... em
// cada disciplina, no lugar do número do edital).
import { agruparPorSecao, rotuloItem } from "./formatos.js";

const CATEGORIA_PADRAO = "Concursos";

/** Nome curto do curso, para a barra: a sigla ou o começo do nome ("CGU 2026 · AFFC" → "CGU 2026"). */
export const siglaCurso = (curso) => curso?.sigla || (curso?.nome ?? "").split(" · ")[0];

/** Cursos agrupados por categoria, na ordem em que as categorias aparecem. */
export function cursosPorCategoria(cursos) {
  const grupos = new Map();
  for (const c of cursos) {
    const nome = c.categoria || CATEGORIA_PADRAO;
    if (!grupos.has(nome)) grupos.set(nome, []);
    grupos.get(nome).push(c);
  }
  return [...grupos].map(([nome, lista]) => ({ nome, cursos: lista }));
}

/** Disciplinas do catálogo por macrotema: [{ modulo, titulo, disciplinas: [{ secao, rotulo, titulo, aulas }] }]. */
export function macrotemas(catalogo) {
  const saida = [];
  for (const g of agruparPorSecao(catalogo)) {
    if (saida.at(-1)?.modulo !== g.modulo) saida.push({ modulo: g.modulo, titulo: g.tituloModulo, disciplinas: [] });
    // Sem número: numeração simples e as seções de treino e de revisão ("2.D", "2.R").
    const numerada = catalogo.numeracao !== "simples" && /^[\d.]+$/.test(g.secao);
    saida.at(-1).disciplinas.push({ ...g, rotulo: numerada ? `${g.secao} ${g.titulo}` : g.titulo });
  }
  return saida;
}

/** Rótulo curto da aula, para a barra: "3.2.4", "1.4.1 p2", "D4" (discursiva), "R1" (revisão) ou "Aula 3". */
export function rotuloCurto(aula) {
  if (aula.tipo) return aula.item.replace(/^(\p{L})\p{L}*\s+/u, "$1");
  if (aula.rotulo) return rotuloItem(aula);
  return aula.parte ? `${aula.item} p${aula.parte}` : aula.item;
}

/** "cgu-2026/1.4.1-p2" → "cgu-2026" */
export const cursoDaAula = (id) => id?.split("/")[0] || null;

/**
 * Aula que abre com o curso: a última aberta nele; senão, a de progresso mais recente; senão, a primeira.
 * ultimas: { "<curso>": "<curso>/<id>" }
 */
export function aulaInicial(catalogo, progresso, ultimas = {}) {
  const aulas = catalogo?.aulas ?? [];
  const ultima = aulas.find((a) => a.id === ultimas[catalogo?.concurso]);
  if (ultima) return ultima;
  let recente = null;
  for (const a of aulas) {
    const em = progresso.aulas?.[a.id]?.atualizadoEm ?? 0;
    if (em > (recente?.em ?? 0)) recente = { a, em };
  }
  return recente?.a ?? aulas[0] ?? null;
}

/** Quantas aulas do curso estão concluídas. */
export const concluidasNoCurso = (progresso, curso) =>
  Object.entries(progresso.aulas ?? {}).filter(([id, p]) => p?.concluida && cursoDaAula(id) === curso).length;
