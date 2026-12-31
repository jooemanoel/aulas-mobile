// Tela de aviso de migração: o Aulas e o Questões foram unificados no novo aplicativo Estudos.
import { NavigationBar } from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Linking, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { Botao } from "./src/componentes/basicos";
import { ALTURA_BARRA, useEstilos } from "./src/estilos";
import {
  URL_ESTUDOS_RELEASE,
  URL_ESTUDOS_WEB,
  baixarEInstalarEstudos,
  buscarReleaseEstudos,
} from "./src/servicos/migracao";

export default function App() {
  return (
    <SafeAreaProvider>
      <TelaMigracao />
    </SafeAreaProvider>
  );
}

function TelaMigracao() {
  const { e, cores } = useEstilos();
  const margens = useSafeAreaInsets();
  const [release, setRelease] = useState(null); // { versao, url } ou null enquanto carrega
  const [progresso, setProgresso] = useState(null); // null = parado; 0..1 ou -1 = baixando
  const [falhou, setFalhou] = useState(false);

  const consultar = useCallback(() => {
    buscarReleaseEstudos().then((dados) => {
      setRelease(dados);
      setFalhou(false);
    });
  }, []);

  useEffect(() => {
    consultar();
    const assinatura = AppState.addEventListener("change", (estado) => {
      if (estado === "active") consultar();
    });
    return () => assinatura.remove();
  }, [consultar]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(cores.fundo).catch(() => {});
  }, [cores.fundo]);

  const urlAlvo = release?.url ?? URL_ESTUDOS_RELEASE;
  const peloApp = Platform.OS === "android" && !falhou && /\.apk$/i.test(urlAlvo);
  const baixando = progresso !== null;
  const carregando = release === null;

  async function instalar() {
    if (baixando) return;
    if (!peloApp) return Linking.openURL(urlAlvo);
    setProgresso(0);
    setFalhou(false);
    try {
      await baixarEInstalarEstudos(release, (p) => setProgresso(p ?? -1));
    } catch {
      setFalhou(true);
    } finally {
      setProgresso(null);
    }
  }

  let tituloPrincipal = "Baixar e instalar o Estudos";
  if (baixando) {
    tituloPrincipal = progresso >= 0 ? `Baixando… ${Math.round(progresso * 100)}%` : "Baixando…";
  } else if (carregando) {
    tituloPrincipal = "Verificando versão…";
  } else if (!peloApp) {
    tituloPrincipal = "Baixar pelo navegador";
  } else if (release?.versao) {
    tituloPrincipal = `Baixar e instalar Estudos ${release.versao}`;
  }

  return (
    <View style={e.app}>
      <StatusBar style="light" />
      <NavigationBar style={cores.escuro ? "light" : "dark"} />

      <View
        style={{
          backgroundColor: cores.barra,
          paddingTop: margens.top,
          height: ALTURA_BARRA + margens.top,
          paddingHorizontal: 16,
          justifyContent: "center",
        }}
      >
        <Text style={[e.barraTitulo, { flex: 0 }]}>Aulas</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          e.pagina,
          { flexGrow: 1, justifyContent: "center", paddingBottom: margens.bottom + 32 },
        ]}
      >
        <View style={[e.cartao, { gap: 14, borderColor: cores.destaque }]} accessibilityRole="alert">
          <View
            style={{
              alignSelf: "flex-start",
              backgroundColor: cores.realce,
              borderRadius: 999,
              paddingVertical: 4,
              paddingHorizontal: 12,
            }}
          >
            <Text style={{ color: cores.sobreRealce, fontSize: 13, fontWeight: "700" }}>
              Novo aplicativo disponível
            </Text>
          </View>

          <Text style={[e.titulo, { marginBottom: 0 }]}>O Aulas e o Questões agora são o Estudos</Text>

          <Text style={e.texto}>
            Os dois aplicativos foram unificados no novo aplicativo <Text style={{ fontWeight: "700" }}>Estudos</Text>.
            Suas aulas, questões e o progresso da sua conta já estão disponíveis lá.
          </Text>

          <Text style={e.textoSuave}>
            Esta versão antiga do Aulas foi descontinuada. Toque abaixo para baixar e instalar o Estudos; depois de
            instalar, você já pode desinstalar este aplicativo.
          </Text>

          {falhou ? (
            <Text style={[e.textoSuave, { color: cores.errado }]}>
              Não foi possível baixar pelo aplicativo. Tente baixar pelo navegador ou verifique sua conexão.
            </Text>
          ) : null}

          {carregando ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }}>
              <ActivityIndicator color={cores.destaque} />
              <Text style={e.textoSuave}>Buscando a versão mais recente do Estudos…</Text>
            </View>
          ) : null}

          <View style={{ gap: 10, marginTop: 4 }}>
            <Botao titulo={tituloPrincipal} onPress={instalar} desativado={baixando || carregando} />
            {falhou && !baixando ? (
              <Botao secundario titulo="Tentar baixar de novo" onPress={consultar} />
            ) : null}
            <Botao
              secundario
              titulo="Abrir Estudos no navegador"
              onPress={() => Linking.openURL(URL_ESTUDOS_WEB)}
              desativado={baixando}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
