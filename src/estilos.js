// Cores e estilos do app. O tema segue o do sistema até ser escolhido na barra (ver estado/preferencias.js).
import { Platform, StyleSheet } from "react-native";
import { usePreferencias } from "./estado/preferencias";

export const CORES = {
  claro: {
    escuro: false,
    fundo: "#f6f7f9",
    superficie: "#ffffff",
    texto: "#1d2129",
    textoSuave: "#5b6270",
    borda: "#d9dde3",
    destaque: "#2f5bd3",
    sobreDestaque: "#ffffff",
    certo: "#1f7a3f",
    certoFundo: "#e6f4ea",
    errado: "#b3261e",
    erradoFundo: "#fbe9e7",
    aviso: "#8a5a00",
    avisoFundo: "#fff4d6",
    // Barra superior e tela de login: padrão do listas, do fatura e do questoes.
    superficie2: "#e9edf6",
    barra: "#2f5bd3",
    sobreBarra: "#ffffff",
    botaoBarra: "rgba(255,255,255,0.14)",
    botaoBarraAtivo: "rgba(255,255,255,0.26)",
    realce: "#dbe4ff", // item atual das janelas e trecho aberto pela busca
    sobreRealce: "#0b1a45",
    marca: "#ffe27a", // termo encontrado
    sobreMarca: "#1d1b00",
  },
  escuro: {
    escuro: true,
    fundo: "#14161a",
    superficie: "#1d2026",
    texto: "#e6e8eb",
    textoSuave: "#a0a6b1",
    borda: "#343842",
    destaque: "#7c9bff",
    sobreDestaque: "#0b1a45",
    certo: "#6fcf8f",
    certoFundo: "#16301f",
    errado: "#ff8a80",
    erradoFundo: "#3a1a18",
    aviso: "#ffd27a",
    avisoFundo: "#3a2e12",
    superficie2: "#262a33",
    barra: "#1d2129",
    sobreBarra: "#d8e2ff",
    botaoBarra: "rgba(255,255,255,0.07)",
    botaoBarraAtivo: "rgba(255,255,255,0.16)",
    realce: "#2b3c78",
    sobreRealce: "#dfe6ff",
    marca: "#8a6d00",
    sobreMarca: "#fff8de",
  },
};

export const ALTURA_BARRA = 56;
export const ALTURA_RODAPE = 64;

export const FONTE_CODIGO = Platform.select({ ios: "Menlo", default: "monospace" });

export function useEstilos() {
  const { tema } = usePreferencias();
  return ESTILOS[tema];
}

function criarEstilos(c) {
  const cartao = { backgroundColor: c.superficie, borderWidth: 1, borderColor: c.borda, borderRadius: 10, padding: 16 };
  return StyleSheet.create({
    app: { flex: 1, backgroundColor: c.fundo },
    pagina: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 48, width: "100%", maxWidth: 760, alignSelf: "center" },
    barraTitulo: { flex: 1, minWidth: 0, color: c.sobreBarra, fontSize: 19, fontWeight: "600", letterSpacing: 0.3 },
    titulo: { color: c.texto, fontSize: 22, fontWeight: "700", marginBottom: 6 },
    subtitulo: { color: c.texto, fontSize: 17, fontWeight: "700", marginTop: 18, marginBottom: 8 },
    texto: { color: c.texto, fontSize: 16, lineHeight: 24 },
    textoSuave: { color: c.textoSuave, fontSize: 14, lineHeight: 20 },
    rotulo: { color: c.textoSuave, fontSize: 13, fontWeight: "600", marginBottom: 4, marginTop: 10 },
    cartao,
    cartaoToque: { ...cartao, marginBottom: 10 },
    linha: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
    campo: { borderWidth: 1, borderColor: c.borda, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: c.texto, backgroundColor: c.superficie, fontSize: 16 },
    campoNotas: { borderWidth: 1, borderColor: c.borda, borderRadius: 8, padding: 12, color: c.texto, backgroundColor: c.superficie, fontSize: 16, fontFamily: FONTE_CODIGO, minHeight: 150, textAlignVertical: "top" },
    botao: { borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", backgroundColor: c.destaque, minHeight: 48 },
    botaoTexto: { color: c.sobreDestaque, fontSize: 16, fontWeight: "700" },
    botaoSecundario: { borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.destaque, minHeight: 48 },
    botaoSecundarioTexto: { color: c.destaque, fontSize: 16, fontWeight: "600" },
    chip: { borderRadius: 18, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: c.borda, backgroundColor: c.superficie, minHeight: 40, justifyContent: "center" },
    chipAtivo: { backgroundColor: c.destaque, borderColor: c.destaque },
    chipTexto: { color: c.texto, fontSize: 15 },
    chipTextoAtivo: { color: c.sobreDestaque, fontWeight: "700" },
    erro: { backgroundColor: c.erradoFundo, borderRadius: 8, padding: 12, marginTop: 10 },
    erroTexto: { color: c.errado, fontSize: 15, lineHeight: 22 },
    aviso: { backgroundColor: c.avisoFundo, borderRadius: 8, padding: 12, marginTop: 10 },
    avisoTexto: { color: c.aviso, fontSize: 15, lineHeight: 22 },
    ok: { backgroundColor: c.certoFundo, borderRadius: 8, padding: 12, marginTop: 10 },
    okTexto: { color: c.certo, fontSize: 15 },

    // ---------- Tela de login (padrão do listas, do fatura e do questoes) ----------
    cartaoLogin: { marginBottom: 16, padding: 20, borderWidth: 1, borderColor: c.borda, borderRadius: 16, backgroundColor: c.superficie },
    tituloCartao: { color: c.texto, fontSize: 20, fontWeight: "600", marginBottom: 16 },
    formulario: { gap: 14 },
    rotuloLogin: { color: c.textoSuave, fontSize: 14, fontWeight: "600", marginBottom: 6 },
    campoLogin: { height: 48, paddingHorizontal: 16, borderWidth: 2, borderColor: c.borda, borderRadius: 12, backgroundColor: c.superficie2, color: c.texto, fontSize: 17 },
    campoFocado: { borderColor: c.destaque },
    campoComBotao: { justifyContent: "center" },
    campoSenha: { paddingRight: 52 },
    botaoDentroDoCampo: { position: "absolute", right: 2 },
    dica: { color: c.textoSuave, fontSize: 13, marginTop: -4 },
    informativo: { flexDirection: "row", gap: 16, alignItems: "flex-start" },
    negrito: { fontWeight: "700" },
    botaoPilula: { height: 48, paddingHorizontal: 24, borderRadius: 24, alignItems: "center", justifyContent: "center" },
    botaoPilulaPrincipal: { backgroundColor: c.destaque },
    botaoPilulaSecundario: { backgroundColor: c.superficie2 },
    botaoPilulaTexto: { color: c.texto, fontSize: 16, fontWeight: "600" },
    botaoPilulaTextoPrincipal: { color: c.sobreDestaque },
    botaoPilulaTextoLink: { color: c.destaque },
    pressionado: { opacity: 0.7 },
    desativado: { opacity: 0.38 },
  });
}

const ESTILOS = {
  claro: { cores: CORES.claro, e: criarEstilos(CORES.claro) },
  escuro: { cores: CORES.escuro, e: criarEstilos(CORES.escuro) },
};
