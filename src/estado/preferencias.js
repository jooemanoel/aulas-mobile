// Preferências visuais deste aparelho (não vão para a conta): tema e tamanho do texto da aula.
// O tema segue o do sistema até a pessoa tocar no botão; aí a escolha fica salva.
import { useColorScheme } from "react-native";
import { gravarArquivo, lerArquivo } from "../servicos/armazenamento";
import { criarLoja, useLoja } from "./loja";

const ARQUIVO = "preferencias.json";
export const FONTE_MIN = 13;
export const FONTE_MAX = 33;
const FONTE_PADRAO = 17;
const PASSO = 2;

function iniciais() {
  const salvas = lerArquivo(ARQUIVO, {}) ?? {};
  const fonte = Number(salvas.tamanhoFonte);
  return {
    tema: ["claro", "escuro"].includes(salvas.tema) ? salvas.tema : null,
    tamanhoFonte: fonte >= FONTE_MIN && fonte <= FONTE_MAX ? fonte : FONTE_PADRAO,
  };
}

const loja = criarLoja(iniciais());

function mudar(mudancas) {
  loja.definir(mudancas);
  gravarArquivo(ARQUIVO, loja.obter());
}

/** { tema: "claro" | "escuro", tamanhoFonte } */
export function usePreferencias() {
  const { tema, tamanhoFonte } = useLoja(loja);
  const doSistema = useColorScheme() === "dark" ? "escuro" : "claro";
  return { tema: tema ?? doSistema, tamanhoFonte };
}

export const escolherTema = (tema) => mudar({ tema });
export const aumentarFonte = () => mudar({ tamanhoFonte: Math.min(FONTE_MAX, loja.obter().tamanhoFonte + PASSO) });
export const diminuirFonte = () => mudar({ tamanhoFonte: Math.max(FONTE_MIN, loja.obter().tamanhoFonte - PASSO) });
