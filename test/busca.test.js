import { test } from "node:test";
import assert from "node:assert/strict";
import { buscar, indexar, marcar, normalizar, normalizarComMapa, trecho } from "../src/nucleo/busca.js";
import { blocosMarkdown } from "../src/nucleo/markdown.js";
import { paragrafos } from "../src/nucleo/formatos.js";

const marcados = (partes) => partes.filter((p) => p[1]).map((p) => p[0]);
const inteiro = (partes) => partes.map((p) => p[0]).join("");

test("normalizar ignora acentos, maiúsculas e pontuação, e o mapa gera o mesmo texto", () => {
  for (const t of ["Não há, porém, ação!", "  (art. 5º, § 1º) ", "e\u0301 só 😀 isso…", "", "—", "İstanbul"]) {
    assert.equal(normalizarComMapa(t).norm, normalizar(t));
  }
  assert.equal(normalizar("Não há, porém, ação!"), "nao ha porem acao");
});

const MD = "# Aula 1 · Atos\n\nO **ato** administrativo.\n\n- item um\n- item dois\n\n| Nome | Uso |\n|---|---|\n| Dolo | intenção |\n\n```js\nconst ato = 1;\n```";

test("indexar usa os números dos blocos da tela e pula o título repetido", () => {
  const i = indexar(MD, true);
  assert.deepEqual(i.map((b) => [b.id, b.texto]), [
    ["1", "O ato administrativo."], ["2", "item um"], ["3", "item dois"],
    ["4.0", "Nome · Uso"], ["4.1", "Dolo · intenção"], ["5", "const ato = 1;"],
  ]);
  assert.equal(blocosMarkdown(MD)[5].tipo, "codigo");
  const roteiro = "AULA. ATOS\n\nPrimeiro parágrafo.\n\nSEGUNDO BLOCO\n\nFim.";
  assert.deepEqual(indexar(roteiro, false).map((b) => b.id), ["1", "2", "3"]);
  assert.equal(paragrafos(roteiro)[3], "Fim.");
});

const A = { id: "c/1", titulo: "Contratos" };
const B = { id: "c/2", titulo: "Atos administrativos" };
const C = { id: "c/3", titulo: "Improbidade" };
const indice = new Map([
  ["c/1", indexar("X\n\nO contrato nasce de um ato.\n\nO contrato termina.", false)],
  ["c/2", indexar("X\n\nAtributos dos atos.", false)],
  ["c/3", indexar("X\n\nA improbidade, hoje, exige dolo.\n\nDolo é intenção.", false)],
]);
const achar = (t) => buscar([A, B, C], indice, t);

test("busca pelo começo das palavras, com o título primeiro", () => {
  const r = achar("ATO");
  assert.deepEqual(r.aulas.map((a) => [a.aula.id, a.noTitulo, a.blocos.length]), [["c/2", true, 1], ["c/1", false, 1]]);
  assert.equal(r.total, 2);
});

test("expressão inteira primeiro; palavras soltas só se ela não aparece", () => {
  assert.equal(achar("exige dolo").separadas, false);
  const r = achar("dolo improbidade");
  assert.equal(r.separadas, true);
  assert.deepEqual(r.aulas.map((a) => a.blocos.map((b) => b.id)), [["1"]]);
  assert.equal(achar("dolo contrato").aulas.length, 0);
});

test("consulta curta, só pontuação ou aula ainda sem texto", () => {
  for (const t of ["", "a", " ?! "]) assert.equal(achar(t).aulas.length, 0);
  assert.equal(buscar([C], new Map(), "improbidade").aulas.length, 1);
});

// Os termos de marcar() e trecho() saem de buscar().
const termos = (consulta) => buscar([A], new Map([["c/1", [{ id: "1", norm: normalizar(consulta) }]]]), consulta).termos;

test("marcar respeita o começo da palavra e não perde texto", () => {
  const t = "Contrato e ato, Atos.";
  assert.deepEqual(marcados(marcar(t, termos("ato"))), ["ato", "Ato"]);
  assert.equal(inteiro(marcar(t, termos("ato"))), t);
  assert.deepEqual(marcados(marcar("Ação da acao", termos("ação"))), ["Ação", "acao"]);
});

test("trecho corta o bloco longo em volta da ocorrência", () => {
  const t = `${"antes ".repeat(60)}a licitação deserta ${"depois ".repeat(60)}`.trim();
  const p = trecho(t, termos("licitação deserta"));
  assert.deepEqual(marcados(p), ["licitação deserta"]);
  assert.ok(inteiro(p).startsWith("… antes") && inteiro(p).endsWith("depois …") && inteiro(p).length < 240);
  // Palavra enorme, sem espaço: não pode sumir
  assert.deepEqual(marcados(trecho("x".repeat(500) + " dolo " + "y".repeat(500), termos("dolo"))), ["dolo"]);
  assert.equal(inteiro(trecho("curto", termos("curto"))), "curto");
});

test("números: algarismos e por extenso, com art., § e nº", () => {
  const acha = (consulta, texto) => {
    const r = buscar([C], new Map([["c/3", [{ id: "1", texto, norm: normalizar(texto) }]]]), consulta);
    return r.aulas.length ? marcados(marcar(texto, r.termos)) : null;
  };
  assert.deepEqual(acha("lei 8.112", "A Lei oito mil cento e doze vale."), ["Lei oito mil cento e doze"]);
  assert.deepEqual(acha("Lei nº 8112", "A Lei 8.112/1990."), ["Lei 8.112"]);
  assert.deepEqual(acha("lei 8.112", "A Lei nº 8.112/1990."), ["Lei nº 8.112"]);
  assert.deepEqual(acha("14.133", "Lei quatorze mil cento e trinta e três."), ["quatorze mil cento e trinta e três"]);
  assert.deepEqual(acha("art. 5º", "O artigo quinto diz."), ["artigo quinto"]);
  assert.deepEqual(acha("artigo 5", "Veja o art. 5º."), ["art. 5º"]);
  assert.deepEqual(acha("art. 37, § 6º", "O artigo trinta e sete, parágrafo sexto, prevê."), ["artigo trinta e sete, parágrafo sexto"]);
  assert.deepEqual(acha("art. 37, § 6º", "O art. 37, § 6º, prevê."), ["art. 37, § 6º"]);
  assert.equal(acha("art. 20", "O artigo vinte e cinco."), null);
  assert.equal(acha("8", "Lei oito mil."), null);
  assert.equal(acha("37", "São 370 casos."), null);
  assert.deepEqual(acha("14.133/2021", "Lei catorze mil cento e trinta e três, de dois mil e vinte e um."), [
    "catorze mil cento e trinta e três, de dois mil e vinte e um",
  ]);
  assert.deepEqual(acha("8.429/92", "Lei nº 8.429/1992."), ["nº 8.429/1992"]);
  assert.deepEqual(acha("8.429/92", "Lei oito mil quatrocentos e vinte e nove, de mil novecentos e noventa e dois."), [
    "oito mil quatrocentos e vinte e nove, de mil novecentos e noventa e dois",
  ]);
  assert.equal(acha("8.429/92", "Lei 8.429, de 2021."), null);
  assert.deepEqual(acha("e-PING 4x", "Padrão e-PING 4x aqui."), ["e-PING 4x"]);
});
