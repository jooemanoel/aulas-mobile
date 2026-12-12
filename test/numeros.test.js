import { test } from "node:test";
import assert from "node:assert/strict";
import { padraoDoNumero, porExtenso } from "../src/nucleo/numeros.js";

const inteiro = (padrao, texto) => new RegExp(`^(?:${padrao})$`).test(texto);

test("porExtenso cobre unidades, centenas e milhares", () => {
  const casos = {
    1: "uma", 14: "quatorze", 20: "vinte", 21: "vinte e um", 100: "cem", 101: "cento e um", 200: "duzentas", 999: "novecentos e noventa e nove",
    1000: "mil", 1988: "mil novecentos e oitenta e oito", 2000: "dois mil", 2021: "dois mil e vinte e um", 8112: "oito mil cento e doze",
    12527: "doze mil quinhentos e vinte e sete", 14133: "catorze mil cento e trinta e tres", 100000: "cem mil",
  };
  for (const [n, texto] of Object.entries(casos)) assert.ok(inteiro(porExtenso(Number(n)), texto), texto);
  for (const n of [0, -1, 1.5, 1000000]) assert.equal(porExtenso(n), null);
});

test("padraoDoNumero não para no meio de um número maior", () => {
  const acha = (n, texto) => new RegExp(`(?:^| )${padraoDoNumero(n)}`).test(texto);
  assert.ok(acha("37", "artigos trinta e sete e trinta e oito"));
  assert.ok(acha("20", "vinte por cento"));
  assert.ok(!acha("100", "cem mil") && !acha("200", "duzentos e dez") && !acha("2000", "dois mil e vinte"));
  assert.ok(acha("0", "nivel 0") && acha("99999999", "protocolo 99999999"));
  assert.ok(acha("5º", "quinta") && !acha("5º", "cinco") && acha("15º", "15º"));
});
