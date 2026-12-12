// Busca textual nas aulas do curso aberto: resultados por aula, com os trechos encontrados.
import { memo, useEffect, useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { buscarAgora, expandirAula, mudarTermo, prepararBusca, useBusca } from "../estado/busca";
import { useEstilos } from "../estilos";
import { trecho } from "../nucleo/busca.js";
import { rotuloItem } from "../nucleo/formatos.js";
import Campo from "./Campo";
import { Botao, Progresso } from "./basicos";

const TRECHOS_POR_AULA = 3;
const numero = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const plural = (n, um, varios) => `${numero(n)} ${n === 1 ? um : varios}`;

function resumir({ total, aulas, separadas }) {
  const onde = plural(aulas.length, "aula", "aulas");
  const base = total ? `${plural(total, "trecho", "trechos")} em ${onde}` : `${onde}, pelo título`;
  return separadas ? `${base}. A expressão inteira não aparece: estes têm todas as palavras` : base;
}

// O trecho é cortado e marcado só quando a linha aparece na tela.
const Trecho = memo(function Trecho({ texto, termos, aoTocar }) {
  const { cores } = useEstilos();
  const partes = useMemo(() => trecho(texto, termos), [texto, termos]);
  return (
    <Pressable accessibilityRole="button" onPress={aoTocar} style={({ pressed }) => [estilos.linha, pressed && { backgroundColor: cores.superficie2 }]}>
      <Text style={{ color: cores.texto, fontSize: 16, lineHeight: 24 }}>
        {partes.map(([t, marcado], i) =>
          marcado ? (
            <Text key={i} style={{ backgroundColor: cores.marca, color: cores.sobreMarca }}>
              {t}
            </Text>
          ) : (
            t
          ),
        )}
      </Text>
    </Pressable>
  );
});

/** aoEscolher(aula, id do bloco): sem bloco quando o escolhido é o título da aula. */
export default function BuscaTexto({ aulas, aoEscolher }) {
  const { e, cores } = useEstilos();
  const { termo, valida, resultado, preparo, faltaram, expandidas } = useBusca();

  useEffect(() => {
    prepararBusca(aulas);
  }, [aulas]);

  // Uma linha por título de aula, trecho e "mostrar mais": a lista só monta as que aparecem.
  const linhas = useMemo(
    () =>
      resultado.aulas.flatMap(({ aula, blocos }) => {
        const vistos = expandidas.has(aula.id) ? blocos : blocos.slice(0, TRECHOS_POR_AULA);
        const restantes = blocos.length - vistos.length;
        return [
          { chave: aula.id, tipo: "aula", aula },
          ...vistos.map((b) => ({ chave: `${aula.id}#${b.id}`, tipo: "trecho", aula, bloco: b })),
          ...(restantes ? [{ chave: `${aula.id}+`, tipo: "mais", aula, restantes }] : []),
        ];
      }),
    [resultado, expandidas],
  );

  let estado;
  if (preparo) estado = "Preparando a busca…";
  else if (!valida) estado = "Digite uma palavra, uma expressão ou uma lei, como “art. 37” ou “8.112”. Acentos e maiúsculas são ignorados.";
  else if (!resultado.aulas.length) estado = "Nada encontrado nas aulas deste curso.";
  else estado = resumir(resultado);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 }}>
        <Campo
          value={termo}
          onChangeText={mudarTermo}
          onSubmitEditing={buscarAgora}
          autoFocus
          selectTextOnFocus
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          placeholder="Buscar nas aulas…"
          accessibilityLabel="Texto a buscar"
          style={{ borderRadius: 24 }}
        />
      </View>
      <Text accessibilityLiveRegion="polite" style={[e.textoSuave, { marginHorizontal: 20, marginBottom: 8 }]}>
        {estado}
      </Text>
      {preparo ? (
        <View style={{ marginHorizontal: 20 }}>
          <Progresso fracao={preparo.total ? preparo.carregadas / preparo.total : 0} altura={6} />
        </View>
      ) : null}
      {!preparo && faltaram ? (
        <View style={{ marginHorizontal: 20, marginBottom: 8, gap: 8 }}>
          <Text style={e.textoSuave}>
            Sem conexão? {plural(faltaram, "aula não foi baixada e ficou", "aulas não foram baixadas e ficaram")} fora da busca.
          </Text>
          <Botao secundario compacto titulo="Tentar de novo" estilo={{ alignSelf: "flex-start" }} onPress={() => prepararBusca(aulas)} />
        </View>
      ) : null}
      <FlatList
        data={linhas}
        keyExtractor={(l) => l.chave}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 16 }}
        initialNumToRender={10}
        renderItem={({ item: l }) => {
          if (l.tipo === "trecho") return <Trecho texto={l.bloco.texto} termos={resultado.termos} aoTocar={() => aoEscolher(l.aula, l.bloco.id)} />;
          const mais = l.tipo === "mais";
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => (mais ? expandirAula(l.aula.id) : aoEscolher(l.aula, null))}
              style={({ pressed }) => [
                estilos.linha,
                !mais && { marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderColor: cores.borda },
                pressed && { backgroundColor: cores.superficie2 },
              ]}
            >
              <Text style={{ color: cores.destaque, fontSize: mais ? 14 : 16, lineHeight: 22, fontWeight: "600" }}>
                {mais ? `Mostrar mais ${plural(l.restantes, "trecho", "trechos")} desta aula` : `${rotuloItem(l.aula)} · ${l.aula.titulo}`}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { paddingVertical: 8, paddingHorizontal: 8, borderRadius: 8 },
});
