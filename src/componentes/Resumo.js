// Mostra Markdown simples (ver nucleo/markdown.js): o resumo da aula e a aula em texto formatado.
// O tamanho segue o escolhido na barra inferior (A− / A+). O bloco com o id `destaque` (ver
// nucleo/busca.js) aparece destacado, e `alvo` ({ ref, onLayout }) serve para rolar até ele.
import { memo, useMemo } from "react";
import { Linking, ScrollView, Text, View } from "react-native";
import { usePreferencias } from "../estado/preferencias";
import { FONTE_CODIGO, useEstilos } from "../estilos";
import { blocosMarkdown } from "../nucleo/markdown.js";

function Trechos({ partes }) {
  const { cores } = useEstilos();
  const { tamanhoFonte } = usePreferencias();
  return partes.map((p, i) => (
    <Text
      key={i}
      onPress={p.link ? () => Linking.openURL(p.link) : undefined}
      accessibilityRole={p.link ? "link" : undefined}
      style={[
        p.negrito && { fontWeight: "700" },
        p.italico && { fontStyle: "italic" },
        p.codigo && { fontFamily: FONTE_CODIGO, fontSize: tamanhoFonte - 2, backgroundColor: cores.superficie2, color: cores.texto },
        p.link && { color: cores.destaque, textDecorationLine: "underline" },
      ]}
    >
      {p.texto}
    </Text>
  ));
}

/** Citações seguidas formam um quadro só (texto-base de questão, trecho de lei). */
function agrupar(blocos) {
  const saida = [];
  for (const [n, bloco] of blocos.entries()) {
    const b = { ...bloco, id: String(n) };
    if (b.tipo === "citacao" && saida.at(-1)?.tipo === "quadro") saida.at(-1).paragrafos.push(b);
    else if (b.tipo === "citacao") saida.push({ tipo: "quadro", paragrafos: [b] });
    else saida.push(b);
  }
  return saida;
}

/** Bloco de código: fonte fixa, sem quebrar linhas; rola na horizontal. */
function Codigo({ texto, marcado }) {
  const { cores } = useEstilos();
  const { tamanhoFonte } = usePreferencias();
  return (
    <View {...marcado.alvo} style={[{ marginVertical: 4, borderRadius: 6 }, marcado.estilo, marcado.estilo && { padding: 3 }]}>
      <ScrollView horizontal style={{ backgroundColor: cores.superficie2, borderRadius: 6 }} contentContainerStyle={{ padding: 12 }}>
        <Text selectable style={{ fontFamily: FONTE_CODIGO, fontSize: Math.round(tamanhoFonte * 0.77), lineHeight: Math.round(tamanhoFonte * 1.12), color: cores.texto }}>
          {texto}
        </Text>
      </ScrollView>
    </View>
  );
}

/**
 * Tabela: na tela do celular, cada linha vira um cartão. A 1ª coluna é o título do cartão;
 * as outras aparecem como "Cabeçalho: valor".
 */
function Tabela({ cabecalho, linhas, corpo, marcar, id }) {
  const { cores } = useEstilos();
  return (
    <View style={{ gap: 8, marginVertical: 4 }}>
      {linhas.map((linha, i) => {
        // O cabeçalho (".0") não tem lugar próprio aqui: leva à primeira linha.
        const marcado = marcar(`${id}.${i + 1}`, i === 0 ? `${id}.0` : null);
        return (
        <View key={i} {...marcado.alvo} style={[{ borderWidth: 1, borderColor: cores.borda, borderRadius: 8, padding: 10, gap: 4 }, marcado.estilo]}>
          {linha[0]?.length ? (
            <Text style={[corpo, { fontWeight: "700", color: cores.destaque }]}>
              <Trechos partes={linha[0]} />
            </Text>
          ) : null}
          {linha.slice(1).map((celula, k) =>
            celula.length ? (
              <Text key={k} style={corpo}>
                {cabecalho[k + 1]?.length ? (
                  <Text style={{ fontWeight: "700", color: cores.textoSuave }}>
                    <Trechos partes={cabecalho[k + 1]} />:{" "}
                  </Text>
                ) : null}
                <Trechos partes={celula} />
              </Text>
            ) : null,
          )}
        </View>
        );
      })}
    </View>
  );
}

const NADA = { alvo: null, estilo: null };

function Resumo({ markdown, destaque = null, alvo = null }) {
  const { e, cores } = useEstilos();
  const { tamanhoFonte: fonte } = usePreferencias();
  const marcar = (id, outro) =>
    destaque != null && (id === destaque || outro === destaque) ? { alvo, estilo: { backgroundColor: cores.realce, borderRadius: 6 } } : NADA;
  const blocos = useMemo(() => agrupar(blocosMarkdown(markdown)), [markdown]);
  const corpo = [e.texto, { fontSize: fonte, lineHeight: Math.round(fonte * 1.53) }];
  return (
    <View style={{ marginTop: 18, gap: 6 }}>
      {blocos.map((b, i) => {
        const marcado = b.id != null ? marcar(b.id) : NADA;
        if (b.tipo === "titulo") {
          // O título do arquivo (#) repete o da tela: aparece menor.
          const estilo =
            b.nivel === 1
              ? [e.textoSuave, { fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 }]
              : b.nivel === 2
                ? [e.subtitulo, { marginTop: i ? 14 : 0, marginBottom: 2, color: cores.destaque, fontSize: fonte + 1 }]
                : [corpo, { fontWeight: "700", marginTop: 8 }];
          return (
            <Text key={i} {...marcado.alvo} style={[estilo, marcado.estilo]} accessibilityRole="header">
              <Trechos partes={b.partes} />
            </Text>
          );
        }
        if (b.tipo === "item") {
          return (
            <View key={i} {...marcado.alvo} style={[{ flexDirection: "row", gap: 8, paddingLeft: b.nivel === 2 ? 20 : 0 }, marcado.estilo]}>
              <Text style={[corpo, { color: cores.destaque, minWidth: b.numero ? 22 : undefined }]}>
                {b.numero ? `${b.numero}.` : b.nivel === 2 ? "◦" : "•"}
              </Text>
              <Text style={[corpo, { flex: 1 }]}>
                <Trechos partes={b.partes} />
              </Text>
            </View>
          );
        }
        if (b.tipo === "quadro") {
          return (
            <View
              key={i}
              style={{ borderLeftWidth: 3, borderColor: cores.borda, backgroundColor: cores.superficie2, borderRadius: 6, padding: 12, gap: 8, marginVertical: 4 }}
            >
              {b.paragrafos.map((p, j) => {
                const m = marcar(p.id);
                return (
                  <Text key={j} {...m.alvo} style={[corpo, m.estilo]}>
                    <Trechos partes={p.partes} />
                  </Text>
                );
              })}
            </View>
          );
        }
        if (b.tipo === "codigo") return <Codigo key={i} texto={b.texto} marcado={marcado} />;
        if (b.tipo === "tabela") return <Tabela key={i} cabecalho={b.cabecalho} linhas={b.linhas} corpo={corpo} marcar={marcar} id={b.id} />;
        if (b.tipo === "separador") return <View key={i} style={{ height: 1, backgroundColor: cores.borda, marginVertical: 10 }} />;
        return (
          <Text key={i} {...marcado.alvo} style={[corpo, marcado.estilo]}>
            <Trechos partes={b.partes} />
          </Text>
        );
      })}
    </View>
  );
}

// A tela da aula redesenha a cada meio segundo com o áudio tocando; o texto não precisa.
export default memo(Resumo);
