import assert from "node:assert/strict";
import { test } from "node:test";
import { prepararCatalogo } from "../src/nucleo/conteudo.js";
import { rotuloItem } from "../src/nucleo/formatos.js";
import { aulaInicial, concluidasNoCurso, cursosPorCategoria, macrotemas, rotuloCurto, siglaCurso } from "../src/nucleo/navegacao.js";

const aula = (id, extra = {}) => ({ id, item: id, parte: null, titulo: id, modulo: id.split(".")[0], secao: id.split(".").slice(0, 2).join("."), ...extra });
const edital = prepararCatalogo({
  concurso: "cgu-2026",
  audios: "x/",
  grupos: { 1: "Básicos", 2: "Complementares", "1.1": "Estado", "2.1": "Governança", "2.D": "Treino de discursiva" },
  aulas: [
    aula("1.1.1"),
    aula("1.1.2-p2", { item: "1.1.2", parte: 2 }),
    aula("2.1.1"),
    aula("2.d4", { item: "Discursiva 4", tipo: "discursiva", secao: "2.D" }),
  ],
});
const escola = prepararCatalogo({
  concurso: "ensino-fundamental-1",
  numeracao: "simples",
  audios: "x/",
  grupos: { 1: "1º ano", "1.1": "Língua portuguesa", "1.2": "Matemática" },
  aulas: [aula("1.1.1"), aula("1.1.2"), aula("1.2.1")],
});

test("siglaCurso usa a sigla ou o começo do nome", () => {
  assert.equal(siglaCurso({ nome: "CGU 2026 · AFFC Tecnologia" }), "CGU 2026");
  assert.equal(siglaCurso({ nome: "CGU 2026 · AFFC Tecnologia", sigla: "CGU" }), "CGU");
  assert.equal(siglaCurso(null), "");
});

test("cursosPorCategoria: sem categoria é concurso", () => {
  const g = cursosPorCategoria([{ id: "a" }, { id: "b", categoria: "Escola" }, { id: "c" }]);
  assert.deepEqual(g.map((x) => [x.nome, x.cursos.map((c) => c.id)]), [["Concursos", ["a", "c"]], ["Escola", ["b"]]]);
});

test("macrotemas agrupa as disciplinas e só numera as do edital", () => {
  const m = macrotemas(edital);
  assert.deepEqual(m.map((x) => x.titulo), ["Básicos", "Complementares"]);
  assert.deepEqual(m[1].disciplinas.map((d) => d.rotulo), ["2.1 Governança", "Treino de discursiva"]);
  assert.deepEqual(macrotemas(escola)[0].disciplinas.map((d) => d.rotulo), ["Língua portuguesa", "Matemática"]);
});

test("rótulos da aula, com numeração do edital e simples", () => {
  assert.deepEqual(edital.aulas.map(rotuloCurto), ["1.1.1", "1.1.2 p2", "2.1.1", "D4"]);
  assert.deepEqual(escola.aulas.map(rotuloCurto), ["Aula 1", "Aula 2", "Aula 1"]);
  assert.equal(rotuloItem(escola.aulas[1]), "Aula 2");
  assert.equal(rotuloItem(edital.aulas[3]), "Discursiva 4");
});

test("aulaInicial: última do curso, depois a mais recente, depois a primeira", () => {
  const p = { aulas: { "cgu-2026/2.1.1": { atualizadoEm: 5 }, "cgu-2026/1.1.2-p2": { atualizadoEm: 3 } } };
  assert.equal(aulaInicial(edital, p, { "cgu-2026": "cgu-2026/1.1.1" }).id, "cgu-2026/1.1.1");
  assert.equal(aulaInicial(edital, p, { "cgu-2026": "cgu-2026/apagada" }).id, "cgu-2026/2.1.1");
  assert.equal(aulaInicial(escola, p).id, "ensino-fundamental-1/1.1.1");
  assert.equal(aulaInicial({ concurso: "x", aulas: [] }, p), null);
  assert.equal(aulaInicial(null, p), null);
});

test("concluidasNoCurso conta só as do curso", () => {
  const p = { aulas: { "a/1.1.1": { concluida: true }, "a/1.1.2": {}, "b/1.1.1": { concluida: true } } };
  assert.equal(concluidasNoCurso(p, "a"), 1);
});
