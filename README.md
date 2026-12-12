# Aulas (mobile)

App Android/iOS (React Native + Expo SDK 58) para estudar **aulas por concurso**, em áudio e texto.
Até a versão 1.0.2 se chamava Audioaulas (`com.jooemanoel.audioaulas`); a partir da 1.1.0 o pacote é `com.jooemanoel.aulas` e instala como app novo.
O conteúdo fica no repositório [aulas-conteudo](https://github.com/jooemanoel/aulas-conteudo): roteiros, resumos e catálogos no GitHub Pages, áudios numa release por concurso. O APK é leve: o app baixa cada áudio quando você pedir, para ouvir **offline**.

- Visual no modelo do app da Bíblia, o mesmo do [aulas-web](https://github.com/jooemanoel/aulas-web): a barra de cima escolhe **curso**,
  **disciplina** e **aula**, e a de baixo tem tamanho do texto, tema, busca e aula anterior/próxima. O app abre direto na última aula do curso.
- **Vários cursos**: "curso" é o que os dados chamam de concurso (há também cursos gerais e escolares). Na primeira vez (se houver mais de um) o app pergunta qual; a escolha é sincronizada com a conta.
- **Busca** nas aulas do curso aberto: ignora acentos e maiúsculas, e acha números nas duas formas ("lei 8.112" acha "Lei oito mil cento e doze").
  Na primeira busca baixa os textos do curso (cerca de 1 MB na CGU); depois funciona sem internet. Não inclui os resumos.
- O ícone à direita da barra de cima abre a conta: entrar e sair, sincronização, baixar ou apagar os áudios do curso, atualizar a lista e versão do app.

- Player com tela de bloqueio, áudio em segundo plano, ±15/30 s, barra de posição e velocidade de 0,8x a 2x.
- Continua de onde parou em cada aula; marca aulas concluídas.
- Mostra o texto da aula junto com o áudio.
- Aulas sem MP3 (ou ainda não baixadas) podem ser ouvidas com a **voz do aparelho**, parágrafo a parágrafo, com o trecho lido destacado.
- **Conta opcional** (a mesma do Listas, do Fatura e do Questões): com login, o progresso é sincronizado pela [aulas-api](https://github.com/jooemanoel/aulas-api) e continua em outro aparelho. Sem conta ou sem internet, tudo funciona com o progresso no aparelho.
- Aulas e concursos novos aparecem sozinhos: o app busca o `concursos.json` e o `catalogo.json` do concurso ao abrir, sem precisar de APK novo.

## Como funciona

```mermaid
flowchart LR
  subgraph AC[aulas-conteudo]
    G[Pages: concursos.json,<br/>catalogo.json, roteiros, resumos]
    R[(Release aulas-&lt;concurso&gt;<br/>MP3)]
  end
  subgraph Cel[No celular]
    G -->|ao abrir| L[Concursos e lista de aulas]
    R -->|MP3 sob demanda| P[Player expo-audio]
    G -->|roteiro e resumo| V[Texto / voz do aparelho expo-speech]
  end
```

Aulas novas são publicadas no aulas-conteudo (ver o README de lá). O app embute uma cópia da lista de
concursos e do catálogo da CGU para abrir sem internet na primeira vez; atualize essas cópias com
`npm run conteudo` antes de gerar um APK.

Os ids das aulas no app levam o concurso (`cgu-2026/1.4.1-p2`). Na primeira abertura depois da 1.2, o
progresso e os áudios já baixados são convertidos para o formato novo (`src/ids-antigos.json`), sem baixar nada de novo.

## Versão nova do app

Ao abrir e ao voltar para o app (no máximo uma vez por hora), o app consulta a release marcada como
*Latest* neste repositório. Se a versão dela for maior que a do `app.json`, aparece no topo da aula um
cartão com o botão **Atualizar agora**: o app baixa o APK sozinho (sem passar pelo navegador, cujo
download às vezes trava em 100%) e abre o instalador do Android. Na primeira vez, o Android pede para
permitir que o Aulas instale apps (permissão `REQUEST_INSTALL_PACKAGES`). Se o download falhar,
o botão abre o APK no navegador.

Por isso, cada versão nova precisa ser publicada como release com a tag `vX.Y.Z` igual ao `version`
do [app.json](app.json), com o `.apk` anexado (aumente também o `android.versionCode`).

## Progresso sincronizado

O progresso fica sempre no aparelho (`progresso.json`), e o app funciona offline. Com login na
[contas-api](https://github.com/jooemanoel/contas-api), as mudanças vão para a aulas-api (`POST /progresso?v=2`)
ao abrir o app, ao entrar na conta, ao sair do app e, com ele aberto, no máximo uma vez por minuto.
Cada aula guarda a data da última mudança, e a mescla fica com a mais recente (`src/nucleo/sincronia.js`).
Ao entrar, o progresso feito sem conta neste aparelho vai para a conta; sair não apaga nada.
Sem internet, o ícone da conta mostra um ponto amarelo e o envio fica para depois.
Abrir uma aula sem tocar não grava a posição: assim, abrir o app não passa por cima do que veio de outro aparelho.

## Estrutura

```
App.js                       curso, disciplina e aula atuais, janelas, "voltar", atualização do catálogo
src/componentes/             barras, janelas (listas, busca e conta), mini player, texto formatado
src/estado/preferencias.js   tema e tamanho do texto (preferencias.json)
src/estado/busca.js          baixa e indexa os textos do curso para a busca
src/estado/useReprodutor.js  player do MP3 (expo-audio) e leitura em voz (expo-speech); salva a posição
src/estado/useDownloads.js   fila de downloads com progresso e cancelamento
src/estado/useProgresso.js   progresso por aula, última aula, concurso e velocidade (progresso.json)
src/estado/useSincronia.js   envio e recebimento do progresso (aulas-api), com login
src/estado/sessao.js         sessão da conta única (sessao.json)
src/servicos/api.js          contas-api (entrar, criar conta, renovar) e aulas-api
src/nucleo/sincronia.js      mescla do progresso local com o do servidor, testada em test/
src/telas/Login.js           entrar ou criar conta (opcional)
src/servicos/armazenamento.js arquivos no aparelho: concursos, catálogos, textos, áudios; migração da 1.2
src/nucleo/conteudo.js       endereços do aulas-conteudo e preparo do catálogo, testado em test/
src/nucleo/formatos.js       funções puras (tempo, MB, parágrafos, agrupamento), testadas em test/
src/nucleo/navegacao.js      curso → disciplina → aula, rótulos e aula inicial, testado em test/
src/nucleo/busca.js          busca textual (com numeros.js, os números por extenso), testada em test/
src/telas/Aula.js            player, velocidade, texto, concluída, excluir áudio
scripts/conteudo.js          copia do aulas-conteudo o que vai embutido no app
```

`src/nucleo/` é compartilhado com o aulas-web: ao mudar um arquivo, copie para o outro projeto.

## Desenvolvimento

```
npm install
npm test          # testes das funções puras
npm run lint
npm run apk:local # APK de release em android/app/build/outputs/apk/release
```

O build local usa o plugin `plugins/cmake-recente.js` (CMake 3.31.6) por causa do limite de 260 caracteres nos caminhos do Windows.

## Limitações

- A leitura com a voz do aparelho depende do motor de voz instalado (Google, Samsung...) e é controlada pelo app: a tela fica ligada enquanto lê. Para ouvir com a tela apagada, use o MP3.
- Os áudios baixados ficam na pasta interna do app: desinstalar o app apaga os áudios e, sem conta, o progresso.
