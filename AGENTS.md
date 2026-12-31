# Instruções do projeto — Aulas (Mobile)

## Visão geral

- Aplicativo Android/iOS (React Native `0.88.1` + Expo SDK 58 `~58.0.26`) para estudar aulas em áudio e texto por concurso/curso, com download de MP3 para uso offline e leitura por voz do aparelho (`expo-speech`) como reserva.
- Consome conteúdo de `aulas-conteudo` (GitHub Pages + Releases MP3) e sincroniza progresso opcionalmente via `aulas-api` + `contas-api`.
- Pacote atual: `com.jooemanoel.aulas`. Não usa Expo Router (navegação gerenciada em `App.js` com telas/modais).

## Comandos

| Comando | Quando usar |
| --- | --- |
| `npm start` | Servidor de desenvolvimento Expo. |
| `npm run android` | Compila e instala no dispositivo/emulador via USB. |
| `npm test` | Testes unitários das funções puras em `test/`. Obrigatório após alterar `src/nucleo/`. |
| `npm run lint` | ESLint (`App.js`, `src`, `scripts`, `test`). Obrigatório antes de concluir. |
| `npm run conteudo` | Atualiza `src/concursos.json` e `src/catalogo.json` embutidos a partir de `../aulas-conteudo`. Rodar antes de gerar APK. |
| `npm run icones` | Regera ícones e splash em `assets/`. |
| `npm run apk` | Build de APK na nuvem via EAS. |
| `npm run apk:local` | `expo prebuild --clean` + `gradlew.bat assembleRelease`. |

- Instale pacotes Expo/RN sempre com `npx expo install <pacote>`.

## Mapa da arquitetura

- `App.js` — orquestração de curso/disciplina/aula, janelas, botão voltar e atualização de catálogo.
- `src/nucleo/` — funções puras testadas em `test/`: `conteudo.js`, `navegacao.js`, `sincronia.js`, `formatos.js`, `markdown.js`, `busca.js`.
- `src/estado/` — hooks e estado: `useReprodutor.js` (`expo-audio` + `expo-speech`), `useDownloads.js`, `useProgresso.js`, `useSincronia.js`, `busca.js`, `preferencias.js`, `sessao.js`, `loja.js`.
- `src/servicos/` — `api.js` (`contas-api` e `aulas-api`), `armazenamento.js` (arquivos locais e migração de IDs da v1.2 via `src/ids-antigos.json`).
- `src/componentes/` — barras, janelas, `MiniPlayer.js`, `Resumo.js`, `BuscaTexto.js`, `PainelConta.js`, `AvisoAtualizacao.js`.
- `src/telas/` — `Aula.js` e `Login.js`.
- `scripts/conteudo.js` e `scripts/icones.js` — sincronização de catálogo embutido e geração de ícones.
- `plugins/cmake-recente.js` — fixa CMake 3.31.6 para evitar erro de caminhos longos no Windows.

## Regras e convenções

- **Código compartilhado com `aulas-web`**: `src/nucleo/` é compartilhado com `../aulas-web/src/nucleo/`. Ao alterar qualquer módulo em `src/nucleo/`, lembre-se de manter a paridade (ou avisar o usuário para replicar no `aulas-web`).
- **Sincronização segura**: abrir uma aula **sem dar play** não deve gravar posição, para não sobrescrever progresso vindo de outro aparelho.
- **Auto-atualização**: o app verifica a release *Latest* no GitHub (no máximo 1x/hora) comparando com `version` do `app.json`. Ao preparar nova release, atualize `version` e `android.versionCode` em `app.json` e rode `npm run conteudo`.
- **CNG / Expo SDK 58**: nunca edite `android/` manualmente (é gerado por `prebuild`); consulte a doc do Expo SDK 58 antes de alterar APIs nativas (`expo-audio`, `expo-file-system`, `expo-speech`).
- **IDs de aula**: sempre no formato `<concurso>/<idAula>`; preserve a migração de `src/ids-antigos.json`.

## Verificação antes de concluir

1. Rode `npm test` e `npm run lint`.
2. Se alterou `src/nucleo/`, verifique se a mudança precisa ser replicada em `aulas-web`.
3. Antes de gerar APK, rode `npm run conteudo`.
