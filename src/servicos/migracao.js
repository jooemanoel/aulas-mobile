// Busca a última release do novo aplicativo Estudos no GitHub e baixa/instala o APK no Android.
import { Directory, File, Paths } from "expo-file-system";

export const URL_ESTUDOS_WEB = "https://jooemanoel.github.io/estudos-web/";
export const URL_ESTUDOS_RELEASE = "https://github.com/jooemanoel/estudos-mobile/releases/latest";

const URL_RELEASE_API = "https://api.github.com/repos/jooemanoel/estudos-mobile/releases/latest";
const TEMPO_LIMITE_MS = 10000;
const PASTA_DOWNLOAD = "estudos-migracao";

function pastaDownload() {
  return new Directory(Paths.cache, PASTA_DOWNLOAD);
}

/** Remove APKs antigos baixados no cache. */
export function limparDownloadsEstudos() {
  try {
    const pasta = pastaDownload();
    if (pasta.exists) pasta.delete();
  } catch {
    // o cache é gerenciado pelo sistema
  }
}

/**
 * Consulta a release mais recente de jooemanoel/estudos-mobile.
 * Devolve { versao, url } onde url aponta para o .apk (ou para a página da release como reserva).
 */
export async function buscarReleaseEstudos() {
  const controle = new AbortController();
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
    const resposta = await fetch(URL_RELEASE_API, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controle.signal,
    });
    if (!resposta.ok) return { versao: "", url: URL_ESTUDOS_RELEASE };
    const release = await resposta.json();
    const versao = String(release.tag_name ?? "").replace(/^v/i, "");
    const apk = (release.assets ?? []).find((a) => a.name?.toLowerCase().endsWith(".apk"));
    return {
      versao,
      url: apk?.browser_download_url ?? release.html_url ?? URL_ESTUDOS_RELEASE,
    };
  } catch {
    return { versao: "", url: URL_ESTUDOS_RELEASE };
  } finally {
    clearTimeout(temporizador);
  }
}

/**
 * Baixa o APK do aplicativo Estudos e abre o instalador do Android.
 * aoProgresso recebe de 0 a 1 (ou null se o tamanho não for conhecido).
 */
export async function baixarEInstalarEstudos({ versao, url }, aoProgresso) {
  const { getContentUriAsync } = require("expo-file-system/legacy");
  const { startActivityAsync } = require("expo-intent-launcher");

  limparDownloadsEstudos();
  const pasta = pastaDownload();
  pasta.create({ intermediates: true, idempotent: true });
  const nome = versao ? `estudos-${versao}.apk` : "estudos.apk";
  const destino = new File(pasta, nome);
  const arquivo = await File.downloadFileAsync(url, destino, {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => aoProgresso?.(totalBytes > 0 ? bytesWritten / totalBytes : null),
  });
  const conteudo = await getContentUriAsync(arquivo.uri);
  await startActivityAsync("android.intent.action.VIEW", {
    data: conteudo,
    type: "application/vnd.android.package-archive",
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  });
}
