// Conteúdo das janelas de curso, disciplina e aula (os componentes Lista* do aulas-web).
import { createContext, useCallback, useContext, useRef } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useEstilos } from "../estilos";
import { soTexto } from "../nucleo/conteudo.js";
import { formatarBytes, formatarTempo, fracaoOuvida, rotuloItem } from "../nucleo/formatos.js";
import { concluidasNoCurso, cursosPorCategoria } from "../nucleo/navegacao.js";
import { Botao, Mensagem, Progresso } from "./basicos";

const AoMedirAtual = createContext(undefined);

/** Rolagem que, ao abrir, já mostra o item atual. Os itens são filhos diretos: o y deles é o da lista. */
function Rolagem({ children }) {
  const rolagem = useRef(null);
  const altura = useRef(0);
  const posicionou = useRef(false);
  const aoMedirAtual = useCallback((ev) => {
    if (posicionou.current) return;
    posicionou.current = true;
    const { y, height } = ev.nativeEvent.layout;
    // Espera a própria rolagem ser medida (ela vem depois dos filhos).
    requestAnimationFrame(() => rolagem.current?.scrollTo({ y: Math.max(0, y + height / 2 - altura.current / 2), animated: false }));
  }, []);
  return (
    <ScrollView ref={rolagem} onLayout={(ev) => (altura.current = ev.nativeEvent.layout.height)} contentContainerStyle={estilos.corpo}>
      <AoMedirAtual.Provider value={aoMedirAtual}>{children}</AoMedirAtual.Provider>
    </ScrollView>
  );
}

function Subtitulo({ children }) {
  const { cores } = useEstilos();
  return (
    <Text accessibilityRole="header" style={[estilos.subtitulo, { color: cores.destaque }]}>
      {children}
    </Text>
  );
}

/** Linha de escolha. acao: o que fica à direita; rodape: embaixo (barra de progresso). */
function Opcao({ titulo, detalhe, atual, aoTocar, rotulo, acao, rodape }) {
  const { cores } = useEstilos();
  const aoMedir = useContext(AoMedirAtual);
  const cor = atual ? cores.sobreRealce : cores.texto;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!atual }}
      accessibilityLabel={rotulo}
      onPress={aoTocar}
      onLayout={atual ? aoMedir : undefined}
      style={({ pressed }) => [estilos.opcao, { backgroundColor: atual ? cores.realce : pressed ? cores.borda : cores.superficie2 }]}
    >
      <View style={estilos.linha}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: cor, fontSize: 16, lineHeight: 22, fontWeight: atual || detalhe ? "600" : "400" }}>{titulo}</Text>
          {detalhe ? <Text style={{ color: atual ? cor : cores.textoSuave, fontSize: 13, lineHeight: 19 }}>{detalhe}</Text> : null}
        </View>
        {acao}
      </View>
      {rodape}
    </Pressable>
  );
}

// ---------- Cursos ----------

function detalheCurso(c, progresso) {
  const total = c.totalAulas ?? 0;
  const feitas = concluidasNoCurso(progresso, c.id);
  const aulas = total === 0 ? "nenhuma aula ainda" : total === 1 ? "1 aula" : `${total} aulas`;
  return [c.banca, aulas, feitas ? `${feitas} concluída${feitas > 1 ? "s" : ""}` : null].filter(Boolean).join(" · ");
}

/** Cursos por categoria (Concursos, Conhecimentos, Escola...). */
export function OpcoesCurso({ cursos, atual, progresso, aoEscolher }) {
  const grupos = cursosPorCategoria(cursos);
  return grupos.flatMap((g) => [
    grupos.length > 1 ? <Subtitulo key={`t-${g.nome}`}>{g.nome}</Subtitulo> : null,
    ...g.cursos.map((c) => (
      <Opcao key={c.id} titulo={c.nome} detalhe={detalheCurso(c, progresso)} atual={c.id === atual} aoTocar={() => aoEscolher(c.id)} />
    )),
  ]);
}

export function ListaCursos(props) {
  return (
    <Rolagem>
      <OpcoesCurso {...props} />
    </Rolagem>
  );
}

// ---------- Disciplinas ----------

/** Disciplinas do curso, com o macrotema como título (se houver mais de um). */
export function ListaDisciplinas({ macrotemas, atual, progresso, aoEscolher }) {
  const { cores } = useEstilos();
  return (
    <Rolagem>
      {macrotemas.flatMap((m) => [
          macrotemas.length > 1 ? <Subtitulo key={`t-${m.modulo}`}>{m.titulo}</Subtitulo> : null,
          ...m.disciplinas.map((d) => {
            const feitas = d.aulas.filter((a) => progresso.aulas[a.id]?.concluida).length;
            const ehAtual = d.secao === atual;
            return (
              <Opcao
                key={d.secao}
                titulo={d.rotulo}
                rotulo={`${d.rotulo}, ${feitas} de ${d.aulas.length} aulas concluídas`}
                atual={ehAtual}
               
                aoTocar={() => aoEscolher(d)}
                acao={<Text style={{ color: ehAtual ? cores.sobreRealce : cores.textoSuave, fontSize: 14 }}>{`${feitas}/${d.aulas.length}`}</Text>}
              />
            );
          }),
        ])}
    </Rolagem>
  );
}

// ---------- Aulas ----------

function descreverAula(aula, p, situacao) {
  const partes = [];
  if (soTexto(aula)) partes.push("Aula em texto");
  else if (!aula.mp3) partes.push("Sem áudio: leitura com a voz do aparelho");
  else if (situacao === "baixada") partes.push("Baixada");
  else if (situacao === "desatualizada") partes.push("Nova versão do áudio");
  else partes.push(`Não baixada · ${formatarBytes(aula.mp3Bytes)}`);
  if (p?.concluida) partes.push("concluída");
  else if (p?.modo === "voz" && p.paragrafo > 0) partes.push(`parágrafo ${p.paragrafo + 1} de ${p.paragrafos}`);
  else if (p?.modo === "audio" && p.total && p.posicao > 1) partes.push(`${formatarTempo(p.posicao)} de ${formatarTempo(p.total)}`);
  return partes.join(" · ");
}

/** Pergunta antes de baixar várias aulas (são dezenas de MB). */
export function confirmarDownload(aulas, baixar) {
  const bytes = aulas.reduce((s, a) => s + a.mp3Bytes, 0);
  Alert.alert(`Baixar ${aulas.length} ${aulas.length === 1 ? "áudio" : "áudios"}?`, `${formatarBytes(bytes)} no total. Prefira uma rede Wi-Fi.`, [
    { text: "Cancelar", style: "cancel" },
    { text: "Baixar", onPress: () => baixar(aulas) },
  ]);
}

export const semAudioBaixado = (aulas, situacoes) => aulas.filter((a) => a.mp3 && situacoes[a.id] !== "baixada");

/** Aulas de uma disciplina, com o progresso e o download de cada uma. */
export function ListaAulas({ aulas, atual, progresso, situacoes, downloads, aoEscolher }) {
  const { cores } = useEstilos();
  const faltando = semAudioBaixado(aulas, situacoes).filter((a) => !downloads.fila.includes(a.id));
  return (
    <Rolagem>
      {[
        downloads.erro ? <Mensagem key="erro">{downloads.erro}</Mensagem> : null,
        ...aulas.map((a) => {
          const p = progresso.aulas[a.id];
          const situacao = situacoes[a.id];
          const baixando = downloads.fracoes[a.id];
          const ouvida = fracaoOuvida(p);
          let acao = null;
          if (baixando != null) {
            acao = <Botao secundario compacto titulo={`${Math.round(baixando * 100)}% ✕`} rotuloAcessivel="Cancelar download" onPress={() => downloads.cancelar(a.id)} />;
          } else if (downloads.fila.includes(a.id)) {
            acao = <Botao secundario compacto titulo="Na fila ✕" rotuloAcessivel="Tirar da fila" onPress={() => downloads.cancelar(a.id)} />;
          } else if (a.mp3 && situacao !== "baixada") {
            acao = <Botao secundario compacto titulo="Baixar" rotuloAcessivel={`Baixar ${a.titulo}`} onPress={() => downloads.baixar([a])} />;
          } else if (p?.concluida) {
            acao = <Text style={{ color: cores.certo, fontSize: 18, fontWeight: "700" }}>✓</Text>;
          }
          const fracao = baixando ?? (ouvida > 0 && ouvida < 1 ? ouvida : null);
          return (
            <Opcao
              key={a.id}
              titulo={`${rotuloItem(a)} · ${a.titulo}`}
              detalhe={descreverAula(a, p, situacao)}
              atual={a.id === atual}
             
              aoTocar={() => aoEscolher(a)}
              acao={acao}
              rodape={
                fracao != null ? (
                  <View style={{ marginTop: 8 }}>
                    <Progresso fracao={fracao} />
                  </View>
                ) : null
              }
            />
          );
        }),
        faltando.length > 1 ? (
          <Botao
            key="baixar"
            secundario
            compacto
            titulo={`Baixar os ${faltando.length} áudios (${formatarBytes(faltando.reduce((s, a) => s + a.mp3Bytes, 0))})`}
            estilo={{ alignSelf: "flex-start", marginTop: 8 }}
            onPress={() => confirmarDownload(faltando, downloads.baixar)}
          />
        ) : null,
      ]}
    </Rolagem>
  );
}

const estilos = StyleSheet.create({
  corpo: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 16, gap: 6 },
  subtitulo: { marginTop: 10, marginBottom: 2, marginHorizontal: 8, fontSize: 13, fontWeight: "600", letterSpacing: 0.8, textTransform: "uppercase" },
  opcao: { minHeight: 48, justifyContent: "center", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12 },
  linha: { flexDirection: "row", alignItems: "center", gap: 12 },
});
