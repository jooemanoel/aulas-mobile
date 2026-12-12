// Janela da conta: entrar ou sair, situação da sincronização, áudios guardados, atualizar a lista e versão.
import { Alert, ScrollView, Text, View } from "react-native";
import { useEstilos } from "../estilos";
import { formatarBytes } from "../nucleo/formatos.js";
import { VERSAO_INSTALADA } from "../servicos/atualizacao";
import { confirmarDownload, semAudioBaixado } from "./ListasJanela";
import { Botao, BotaoPilula, Mensagem } from "./basicos";

function situacaoDa(sincronizacao) {
  return (
    {
      sincronizando: "Sincronizando o progresso…",
      pendente: "Sem conexão: o progresso fica neste aparelho e é enviado depois.",
      erro: `Não foi possível sincronizar: ${sincronizacao.mensagem}`,
    }[sincronizacao.estado] ?? "Progresso sincronizado com a conta."
  );
}

function Audios({ sigla, aulas, situacoes, downloads, espaco, aoExcluirTodos }) {
  const { e, cores } = useEstilos();
  const faltando = semAudioBaixado(aulas, situacoes);
  const comAudio = aulas.filter((a) => a.mp3).length;
  if (!comAudio) return null;
  return (
    <View style={{ marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderColor: cores.borda }}>
      <Text style={[e.texto, { fontWeight: "600" }]}>Áudios de {sigla}</Text>
      <Text style={e.textoSuave}>
        {comAudio - faltando.length} de {comAudio} baixados, para ouvir sem internet. Ocupam {formatarBytes(espaco)}.
      </Text>
      {downloads.erro ? <Mensagem>{downloads.erro}</Mensagem> : null}
      <View style={[e.linha, { marginTop: 10 }]}>
        {downloads.fila.length ? (
          <Botao secundario compacto titulo={`Cancelar downloads (${downloads.fila.length})`} onPress={() => downloads.cancelar()} />
        ) : faltando.length ? (
          <Botao
            compacto
            titulo={`Baixar os que faltam (${formatarBytes(faltando.reduce((s, a) => s + a.mp3Bytes, 0))})`}
            onPress={() => confirmarDownload(faltando, downloads.baixar)}
          />
        ) : null}
        {espaco > 0 ? (
          <Botao
            secundario
            compacto
            titulo="Apagar todos"
            onPress={() =>
              Alert.alert(`Apagar todos os áudios de ${sigla}?`, "O progresso de cada aula é mantido. Você pode baixar de novo depois.", [
                { text: "Cancelar", style: "cancel" },
                { text: "Apagar", style: "destructive", onPress: aoExcluirTodos },
              ])
            }
          />
        ) : null}
      </View>
    </View>
  );
}

export default function PainelConta({ usuario, sincronizacao, atualizando, mensagem, audios, aoEntrar, aoSair, aoSincronizar, aoAtualizar }) {
  const { e, cores } = useEstilos();
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 14 }}>
      <Text style={[e.texto, { fontSize: 18, fontWeight: "600" }]}>{usuario ? usuario.nome : "Sem conta"}</Text>
      <Text style={[e.textoSuave, { marginTop: 2 }]} accessibilityLiveRegion="polite">
        {usuario ? situacaoDa(sincronizacao) : "O progresso fica só neste aparelho. Entre para continuar de onde parou em outro."}
      </Text>
      <View style={[e.linha, { marginTop: 14 }]}>
        {usuario ? (
          <>
            <BotaoPilula tipo="secundario" titulo="Sincronizar agora" aoTocar={aoSincronizar} desativado={sincronizacao.estado === "sincronizando"} />
            <BotaoPilula tipo="secundario" titulo="Sair" aoTocar={aoSair} />
          </>
        ) : (
          <BotaoPilula titulo="Entrar" aoTocar={aoEntrar} />
        )}
      </View>
      {audios ? <Audios {...audios} /> : null}
      {mensagem ? <Mensagem tipo={mensagem.tipo}>{mensagem.texto}</Mensagem> : null}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18, paddingTop: 8, borderTopWidth: 1, borderColor: cores.borda }}>
        <BotaoPilula tipo="texto" titulo={atualizando ? "Atualizando…" : "Atualizar lista"} aoTocar={aoAtualizar} desativado={atualizando} estilo={{ paddingHorizontal: 0 }} />
        <Text style={e.textoSuave}>Versão {VERSAO_INSTALADA}</Text>
      </View>
    </ScrollView>
  );
}
