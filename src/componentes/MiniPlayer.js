// Player fino acima da barra inferior, para continuar ouvindo enquanto navega ou lê o texto da aula.
import { Pressable, Text, View } from "react-native";
import { useEstilos } from "../estilos";
import { formatarTempo, rotuloItem } from "../nucleo/formatos.js";

export default function MiniPlayer({ reprodutor, aoAbrir, rotuloAbrir }) {
  const { e, cores } = useEstilos();
  const { atual, status, voz } = reprodutor;
  const audio = atual.modo === "audio";
  const tocando = audio ? status.playing : voz.falando;
  const detalhe = audio
    ? `${formatarTempo(status.currentTime)} / ${formatarTempo(status.duration)}`
    : `Voz do aparelho · parágrafo ${voz.indice + 1} de ${voz.paragrafos.length}`;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, height: 56, paddingHorizontal: 16, borderTopWidth: 1, borderColor: cores.borda, backgroundColor: cores.superficie }}>
      <Pressable accessibilityRole="button" accessibilityLabel={rotuloAbrir} onPress={aoAbrir} style={{ flex: 1 }}>
        <Text style={[e.texto, { fontSize: 15, lineHeight: 20, fontWeight: "600" }]} numberOfLines={1}>
          {rotuloItem(atual.aula)} · {atual.aula.titulo}
        </Text>
        <Text style={[e.textoSuave, { fontSize: 13, lineHeight: 18 }]}>{detalhe}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tocando ? "Pausar" : "Tocar"}
        onPress={audio ? reprodutor.alternar : reprodutor.alternarVoz}
        hitSlop={4}
        style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: cores.destaque, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.8 : 1 })}
      >
        <Text style={{ color: cores.sobreDestaque, fontSize: 16 }}>{tocando ? "❚❚" : "▶"}</Text>
      </Pressable>
    </View>
  );
}
