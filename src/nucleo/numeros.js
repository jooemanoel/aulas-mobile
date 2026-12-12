// Números na busca: os roteiros de áudio escrevem "Lei oito mil cento e doze" e "artigo quinto";
// as aulas em texto, "Lei nº 8.112" e "art. 5º". Aqui um número digitado vira uma expressão
// regular que acha as duas formas, sobre texto já normalizado (ver busca.js).
// Funções puras, testadas em test/numeros.test.js.

const UNIDADES = [
  "", "uma?", "(?:dois|duas)", "tres", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze",
  "(?:cat|quat)orze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove",
];
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS = [
  "", "cento", "duzent[oa]s", "trezent[oa]s", "quatrocent[oa]s", "quinhent[oa]s", "seiscent[oa]s", "setecent[oa]s", "oitocent[oa]s", "novecent[oa]s",
];
const ORDINAIS = ["", "primeir[oa]", "segund[oa]", "terceir[oa]", "quart[oa]", "quint[oa]", "sext[oa]", "setim[oa]", "oitav[oa]", "non[oa]"];

const DE_UM_A_NOVE = `(?:${UNIDADES.slice(1, 10).join("|")})`;
const ATE_99 = `(?:${[...UNIDADES.slice(1), ...DEZENAS.slice(2)].join("|")})`;
const ATE_999 = `(?:${[...UNIDADES.slice(1), ...DEZENAS.slice(2), "cem", ...CENTENAS.slice(1)].join("|")})`;

function ate999(n) {
  if (n === 100) return "cem";
  const partes = [];
  if (n >= 100) partes.push(CENTENAS[Math.floor(n / 100)]);
  const resto = n % 100;
  if (resto >= 20) {
    partes.push(DEZENAS[Math.floor(resto / 10)]);
    if (resto % 10) partes.push(UNIDADES[resto % 10]);
  } else if (resto) partes.push(UNIDADES[resto]);
  return partes.join(" e ");
}

/** 8112 → "oito mil(?: e)? cento e doze" (expressão regular); null fora de 1 a 999.999. */
export function porExtenso(n) {
  if (!Number.isInteger(n) || n < 1 || n > 999999) return null;
  const mil = Math.floor(n / 1000);
  const resto = n % 1000;
  const milhar = mil === 1 ? "(?:um )?mil" : mil ? `${ate999(mil)} mil` : "";
  return [milhar, resto ? ate999(resto) : ""].filter(Boolean).join("(?: e)? ");
}

/** O que não pode vir depois, para "vinte" não achar "vinte e cinco" nem "oito", "oito mil". */
function semContinuar(n) {
  const proibidos = [];
  if (n < 1000) proibidos.push(" mil");
  if (n % 1000 === 0) proibidos.push(`(?: e)? ${ATE_999}`);
  else if (n % 100 === 0) proibidos.push(` e ${ATE_99}`);
  else if (n % 10 === 0 && n % 100 >= 20) proibidos.push(` e ${DE_UM_A_NOVE}`);
  return `(?= |$)(?!(?:${proibidos.join("|") || " mil"})(?: |$))`;
}

/** "8.112", "8112", "5º" → expressão regular com as formas em algarismos e por extenso. */
export function padraoDoNumero(digitado) {
  const ordinal = /[ºª°]$/.test(digitado);
  const algarismos = digitado.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  // "8.112" normalizado é "8 112".
  const formas = new Set([algarismos, algarismos.replace(/\B(?=(\d{3})+$)/g, " ")]);
  const opcoes = [...formas].map((f) => `${f}[ºª]?(?!\\d)`);
  const n = Number(algarismos);
  const extenso = porExtenso(n);
  if (extenso && !(ordinal && n < 10)) opcoes.push(`${extenso}${semContinuar(n)}`);
  if (n > 0 && n < 10) opcoes.push(`${ORDINAIS[n]}(?= |$)`);
  return `(?:${opcoes.join("|")})`;
}
