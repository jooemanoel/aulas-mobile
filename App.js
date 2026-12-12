// Componente raiz, no modelo do app da Bíblia (e do aulas-web): barra superior (curso, disciplina,
// aula e conta), a aula no meio e a barra inferior (texto, tema, busca, anterior e próxima).
// As escolhas abrem janelas, e o app abre direto na última aula do curso.
// O player fica aqui (e não na tela da aula) para o áudio continuar ao trocar de aula. O mini
// player aparece, acima da barra inferior, quando o player da aula sai da vista (ao rolar o
// texto) ou quando o áudio que toca é de outra aula.
// "Curso" é o nome, na tela, do que os dados e a API chamam de "concurso".
import { NavigationBar } from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Alert, BackHandler, ScrollView, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AvisoAtualizacao from "./src/componentes/AvisoAtualizacao";
import BarraInferior from "./src/componentes/BarraInferior";
import BarraSuperior from "./src/componentes/BarraSuperior";
import BuscaTexto from "./src/componentes/BuscaTexto";
import Janela from "./src/componentes/Janela";
import { ListaAulas, ListaCursos, ListaDisciplinas, OpcoesCurso } from "./src/componentes/ListasJanela";
import MiniPlayer from "./src/componentes/MiniPlayer";
import PainelConta from "./src/componentes/PainelConta";
import { Botao, Mensagem } from "./src/componentes/basicos";
import { encerrarSessao, useUsuario } from "./src/estado/sessao";
import { useDownloads } from "./src/estado/useDownloads";
import { useProgresso } from "./src/estado/useProgresso";
import { useReprodutor } from "./src/estado/useReprodutor";
import { useSincronia } from "./src/estado/useSincronia";
import { useEstilos } from "./src/estilos";
import { aulaInicial, cursoDaAula, macrotemas as agrupar, rotuloCurto, siglaCurso } from "./src/nucleo/navegacao.js";
import {
  atualizarCatalogo,
  atualizarConcursos,
  catalogoLocal,
  concursosLocal,
  espacoUsado,
  excluirAudio,
  gravarArquivo,
  lerArquivo,
  migrarArquivosAntigos,
  situacaoAudio,
} from "./src/servicos/armazenamento";
import Aula from "./src/telas/Aula";
import Login from "./src/telas/Login";

const ARQUIVO_ULTIMAS = "ultimas.json"; // última aula de cada curso, neste aparelho
const DURACAO_AVISO = 4000;

// Áudios baixados pela versão 1.2 mudam de pasta antes de qualquer leitura.
migrarArquivosAntigos();

const textoNovas = (n) => (n === 1 ? "1 aula nova na lista." : `${n} aulas novas na lista.`);

export default function App() {
  return (
    <SafeAreaProvider>
      <Aplicativo />
    </SafeAreaProvider>
  );
}

function Aplicativo() {
  const { e, cores } = useEstilos();
  const [cursos, setCursos] = useState(concursosLocal);
  const [aberta, setAberta] = useState(null); // id da aula na tela; null = a inicial do curso
  const [destino, setDestino] = useState(null); // trecho escolhido na busca: { aula, bloco }
  const [janela, setJanela] = useState(null); // "curso", "disciplina", "aula", "busca", "conta" ou null
  const [disciplinaVista, setDisciplinaVista] = useState(null); // seção mostrada na janela de aulas
  const [versaoArquivos, setVersaoArquivos] = useState(0);
  const [atualizando, setAtualizando] = useState(false);
  const [aviso, setAviso] = useState(null); // { tipo, texto }: some sozinho
  // A tela da aula avisa se o player dela está visível; o pedido de topo rola a aula até ele.
  const [playerNaTela, setPlayerNaTela] = useState(false);
  const [pedidoTopo, setPedidoTopo] = useState(0);
  const [pediuLogin, setPediuLogin] = useState(false);
  const { progresso, atualizarAula, atualizarGeral, transformar } = useProgresso();

  const usuario = useUsuario();
  const telaLogin = pediuLogin && !usuario;
  const { sincronizacao, sincronizar, jaTentou } = useSincronia({
    usuario,
    progresso,
    transformar,
    aoAviso: (texto, tipo) => setAviso({ tipo, texto }),
  });
  const reprodutor = useReprodutor({ progresso, atualizarAula, atualizarGeral });
  const arquivosMudaram = useCallback(() => setVersaoArquivos((v) => v + 1), []);
  const downloads = useDownloads({ aoConcluir: arquivosMudaram });

  // ---------- Curso, disciplina e aula atuais ----------

  // Curso atual: o escolhido (sincronizado com a conta) ou, se só existe um, ele.
  const cursoId = progresso.concurso ?? (cursos.length === 1 ? cursos[0].id : null);
  const curso = cursos.find((c) => c.id === cursoId) ?? (cursoId ? { id: cursoId, nome: cursoId } : null);
  const sigla = siglaCurso(curso);

  // Catálogo do curso atual; troca junto com o curso (estado derivado durante a renderização).
  const [estadoCatalogo, setEstadoCatalogo] = useState(() => ({ id: cursoId, catalogo: cursoId ? catalogoLocal(cursoId) : null }));
  if (estadoCatalogo.id !== cursoId) setEstadoCatalogo({ id: cursoId, catalogo: cursoId ? catalogoLocal(cursoId) : null });
  const catalogo = estadoCatalogo.id === cursoId ? estadoCatalogo.catalogo : null;
  const aulas = useMemo(() => catalogo?.aulas ?? [], [catalogo]);
  const refCatalogo = useRef(estadoCatalogo);
  useLayoutEffect(() => {
    refCatalogo.current = estadoCatalogo;
  });

  // Última aula de cada curso (a conta guarda só a última de todos).
  const [ultimas, setUltimas] = useState(() => lerArquivo(ARQUIVO_ULTIMAS, {}) ?? {});
  const ultima = progresso.ultima;
  if (ultima && ultimas[cursoDaAula(ultima)] !== ultima) setUltimas({ ...ultimas, [cursoDaAula(ultima)]: ultima });
  useEffect(() => gravarArquivo(ARQUIVO_ULTIMAS, ultimas), [ultimas]);

  const aula = aulas.find((a) => a.id === aberta) ?? aulaInicial(catalogo, progresso, ultimas);
  // Ao abrir, a aula inicial acompanha a sincronização (a última pode ter sido em outro aparelho).
  // Depois dela, ou se a pessoa já começou a ouvir, fica fixa.
  if (aula && aberta !== aula.id && (aberta !== null || jaTentou || reprodutor.iniciada)) setAberta(aula.id);

  const indice = aula ? aulas.indexOf(aula) : -1;
  const anterior = aulas[indice - 1] ?? null;
  const proxima = indice >= 0 ? (aulas[indice + 1] ?? null) : null;

  const macrotemas = useMemo(() => (catalogo ? agrupar(catalogo) : []), [catalogo]);
  const disciplinas = useMemo(() => macrotemas.flatMap((m) => m.disciplinas), [macrotemas]);
  const disciplina = disciplinas.find((d) => d.secao === aula?.secao) ?? null;
  const disciplinaDaJanela = disciplinas.find((d) => d.secao === disciplinaVista) ?? disciplina;

  // eslint-disable-next-line react-hooks/exhaustive-deps -- recalcula quando os arquivos mudam
  const situacoes = useMemo(() => Object.fromEntries(aulas.map((a) => [a.id, situacaoAudio(a)])), [aulas, versaoArquivos]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const espaco = useMemo(() => (cursoId ? espacoUsado(cursoId) : 0), [cursoId, versaoArquivos]);

  // ---------- Conteúdo ----------

  /** Guarda o catálogo baixado, se o curso ainda for o mesmo. Devolve quantas aulas novas vieram. */
  function aplicarCatalogo(id, novo) {
    const atual = refCatalogo.current;
    if (atual.id !== id) return 0;
    setEstadoCatalogo((a) => (a.id === id ? { id, catalogo: novo } : a));
    return novo.aulas.length - (atual.catalogo?.aulas.length ?? novo.aulas.length);
  }

  async function atualizarManual() {
    setAtualizando(true);
    setAviso(null);
    try {
      const lista = atualizarConcursos().then(setCursos);
      if (!cursoId) return await lista;
      lista.catch(() => {});
      const novas = aplicarCatalogo(cursoId, await atualizarCatalogo(cursoId));
      setAviso({ tipo: "ok", texto: novas > 0 ? textoNovas(novas) : "A lista já está atualizada." });
    } catch (err) {
      setAviso({ tipo: "aviso", texto: `Sem conexão? ${err?.message || err}` });
    } finally {
      setAtualizando(false);
    }
  }

  // Busca cursos novos ao abrir o app (silencioso se estiver offline).
  useEffect(() => {
    atualizarConcursos().then(setCursos).catch(() => {});
  }, []);

  // Busca aulas novas ao abrir o app e ao trocar de curso.
  useEffect(() => {
    if (!cursoId) return;
    atualizarCatalogo(cursoId)
      .then((novo) => {
        const novas = aplicarCatalogo(cursoId, novo);
        if (novas > 0) setAviso({ tipo: "ok", texto: textoNovas(novas) });
      })
      .catch((err) => {
        // Offline com a lista já guardada é o uso normal: não precisa avisar.
        const atual = refCatalogo.current;
        if (atual.id === cursoId && !atual.catalogo) setAviso({ tipo: "aviso", texto: `Sem conexão? ${err?.message || err}` });
      });
  }, [cursoId]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), DURACAO_AVISO);
    return () => clearTimeout(t);
  }, [aviso]);

  // ---------- Navegação ----------

  const fecharJanela = useCallback(() => setJanela(null), []);
  function abrirJanela(qual) {
    setDisciplinaVista(null);
    setAviso(null);
    setJanela(qual);
  }

  // Aulas abertas antes desta: o "voltar" do Android passa por elas, como o do navegador.
  const visitadas = useRef([]);
  const mostrarAula = useCallback((id) => {
    setDestino(null);
    setPlayerNaTela(false);
    setAberta(id);
  }, []);

  function abrirAula(a) {
    fecharJanela();
    setDestino(null);
    if (a.id === aula?.id) return;
    if (aula) visitadas.current.push(aula.id);
    mostrarAula(a.id);
    atualizarGeral({ ultima: a.id, concurso: a.concurso });
  }

  // Resultado da busca: abre a aula no trecho (ou no começo, se o escolhido foi o título).
  function abrirResultado(a, bloco) {
    const mesma = a.id === aula?.id;
    abrirAula(a);
    if (bloco != null) setDestino({ aula: a.id, bloco });
    else if (mesma) setPedidoTopo((n) => n + 1);
  }

  function escolherCurso(id) {
    fecharJanela();
    if (id === cursoId) return;
    if (aula) visitadas.current.push(aula.id);
    mostrarAula(null); // abre na última aula do curso escolhido
    atualizarGeral({ concurso: id });
  }

  // Depois da disciplina, já mostra as aulas dela (exceto se só houver uma).
  function escolherDisciplina(d) {
    if (d.aulas.length === 1) return abrirAula(d.aulas[0]);
    setDisciplinaVista(d.secao);
    setJanela("aula");
  }

  const voltar = useCallback(() => {
    if (telaLogin) {
      setPediuLogin(false);
      return true;
    }
    const id = visitadas.current.pop();
    if (!id) return false; // sai do app
    mostrarAula(id);
    atualizarGeral({ ultima: id, concurso: cursoDaAula(id) });
    return true;
  }, [telaLogin, mostrarAula, atualizarGeral]);

  useEffect(() => {
    const s = BackHandler.addEventListener("hardwareBackPress", voltar);
    return () => s.remove();
  }, [voltar]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(cores.fundo).catch(() => {});
  }, [cores.fundo]);

  function entrar() {
    fecharJanela();
    setPediuLogin(true);
  }

  function sair() {
    Alert.alert("Sair da conta?", "O progresso continua neste aparelho, mas deixa de ser sincronizado.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sair",
        style: "destructive",
        onPress: () => {
          setPediuLogin(false); // senão, quem entrou por essa tela voltaria para ela
          encerrarSessao();
        },
      },
    ]);
  }

  // ---------- Áudios ----------

  const atual = reprodutor.atual;

  function excluirAudioDa(a) {
    if (atual?.aula.id === a.id && atual.modo === "audio") reprodutor.fechar();
    excluirAudio(a);
    arquivosMudaram();
  }

  function excluirTodos() {
    if (atual?.modo === "audio") reprodutor.fechar();
    aulas.filter((a) => a.mp3).forEach(excluirAudio);
    arquivosMudaram();
  }

  function marcarConcluida(a, concluida) {
    atualizarAula(a.id, concluida ? { concluida: true } : { concluida: false, posicao: 0, paragrafo: 0 });
  }

  const emLeitura = !telaLogin && !!cursoId;
  const doPlayer = !!atual && atual.aula.id === aula?.id;
  // De outra aula, só aparece se ela chegou a tocar (o player já vem com a aula aberta carregada).
  const mostrarMini = emLeitura && !!atual && (doPlayer ? !playerNaTela : reprodutor.iniciada);

  const titulosJanela = {
    curso: "Curso",
    disciplina: "Disciplina",
    aula: disciplinaDaJanela?.rotulo ?? "Aula",
    busca: `Buscar em ${sigla}`,
    conta: "Conta",
  };

  return (
    <View style={e.app}>
      {/* As barras são coloridas nos dois temas: ícones do sistema sempre claros. */}
      <StatusBar style="light" />
      <NavigationBar style="light" />

      <BarraSuperior
        titulo={telaLogin ? "Conta" : cursoId ? null : "Aulas"}
        curso={sigla}
        disciplina={disciplina?.titulo}
        aula={aula ? rotuloCurto(aula) : ""}
        usuario={usuario}
        sincronizacao={sincronizacao}
        aoVoltar={telaLogin ? voltar : null}
        aoAbrir={abrirJanela}
      />

      <View style={{ flex: 1 }}>
        {telaLogin ? (
          <Login aoVoltar={() => setPediuLogin(false)} aoEntrar={() => setPediuLogin(false)} />
        ) : !cursoId ? (
          <ScrollView contentContainerStyle={[e.pagina, { gap: 6 }]}>
            <AvisoAtualizacao />
            <Text style={[e.titulo, { marginTop: 12, marginBottom: 0 }]}>O que você quer estudar?</Text>
            <Text style={[e.textoSuave, { marginBottom: 6 }]}>
              Dá para trocar a qualquer momento pela barra de cima. O progresso de cada curso é mantido.
            </Text>
            <OpcoesCurso cursos={cursos} progresso={progresso} aoEscolher={escolherCurso} />
          </ScrollView>
        ) : aula ? (
          <Aula
            key={aula.id}
            aula={aula}
            disciplina={disciplina?.rotulo ?? ""}
            topo={<AvisoAtualizacao />}
            destino={destino?.aula === aula.id ? destino : null}
            situacao={situacoes[aula.id]}
            p={progresso.aulas[aula.id]}
            reprodutor={reprodutor}
            downloads={downloads}
            aoConcluida={(c) => marcarConcluida(aula, c)}
            proxima={proxima}
            aoProxima={() => abrirAula(proxima)}
            aoPlayerVisivel={setPlayerNaTela}
            pedidoTopo={pedidoTopo}
            aoExcluirAudio={() => excluirAudioDa(aula)}
          />
        ) : (
          <SemAulas curso={curso} vazio={!!catalogo} atualizando={atualizando} aoAtualizar={atualizarManual} />
        )}
        {aviso && !janela ? (
          <View pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, bottom: 12, alignItems: "center" }}>
            <View style={{ maxWidth: 560 }}>
              <Mensagem tipo={aviso.tipo}>{aviso.texto}</Mensagem>
            </View>
          </View>
        ) : null}
      </View>

      {mostrarMini ? (
        <MiniPlayer
          reprodutor={reprodutor}
          // Na própria aula, tocar no título rola de volta até o player completo.
          aoAbrir={doPlayer ? () => setPedidoTopo((n) => n + 1) : () => abrirAula(atual.aula)}
          rotuloAbrir={doPlayer ? "Ir para o player da aula" : "Abrir a aula"}
        />
      ) : null}
      {emLeitura ? (
        <BarraInferior anterior={anterior} proxima={proxima} aoAbrir={abrirAula} aoBuscar={aulas.length ? () => abrirJanela("busca") : null} />
      ) : null}

      <Janela titulo={titulosJanela[janela] ?? ""} aberta={janela !== null} alta={janela === "busca"} aoFechar={fecharJanela}>
        {janela === "curso" ? <ListaCursos cursos={cursos} atual={cursoId} progresso={progresso} aoEscolher={escolherCurso} /> : null}
        {janela === "disciplina" ? (
          <ListaDisciplinas macrotemas={macrotemas} atual={aula?.secao} progresso={progresso} aoEscolher={escolherDisciplina} />
        ) : null}
        {janela === "aula" && disciplinaDaJanela ? (
          <ListaAulas
            aulas={disciplinaDaJanela.aulas}
            atual={aula?.id}
            progresso={progresso}
            situacoes={situacoes}
            downloads={downloads}
            aoEscolher={abrirAula}
          />
        ) : null}
        {janela === "busca" ? <BuscaTexto aulas={aulas} aoEscolher={abrirResultado} /> : null}
        {janela === "conta" ? (
          <PainelConta
            usuario={usuario}
            sincronizacao={sincronizacao}
            atualizando={atualizando}
            mensagem={aviso}
            audios={cursoId ? { sigla, aulas, situacoes, downloads, espaco, aoExcluirTodos: excluirTodos } : null}
            aoEntrar={entrar}
            aoSair={sair}
            aoSincronizar={sincronizar}
            aoAtualizar={atualizarManual}
          />
        ) : null}
      </Janela>
    </View>
  );
}

/** Curso ainda sem aulas, ou cuja lista ainda não foi baixada (primeira vez, sem internet). */
function SemAulas({ curso, vazio, atualizando, aoAtualizar }) {
  const { e } = useEstilos();
  return (
    <View style={[e.pagina, { gap: 12 }]}>
      <AvisoAtualizacao />
      <Text style={[e.titulo, { marginTop: 12 }]}>{curso?.nome}</Text>
      <Text style={e.texto}>
        {vazio ? "Este curso ainda não tem aulas." : "Buscando a lista de aulas… Sem internet, ela aparece quando a conexão voltar."}
      </Text>
      {vazio ? null : (
        <Botao
          compacto
          titulo={atualizando ? "Atualizando…" : "Tentar de novo"}
          desativado={atualizando}
          estilo={{ alignSelf: "flex-start" }}
          onPress={aoAtualizar}
        />
      )}
    </View>
  );
}
