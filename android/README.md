# Anime Clash para Android (HTML/PWA)

Esta versão é um app web instalável, sem APK e sem projeto Android Studio. A interface do jogo continua em HTML/CSS/JavaScript responsivo; o diretório `android/` contém a página de instalação, o manifesto, o ícone e o service worker usados para instalá-la no Android.

## Usar no Android

1. Hospede o jogo com HTTPS e suporte a WebSocket. O servidor Node incluído atende essas rotas; em produção, use um host HTTPS ou proxy reverso.
2. Abra `https://SEU-DOMINIO/android/index.html` no Chrome do Android.
3. Toque em **Instalar no Android** quando aparecer ou abra o menu `⋮` e selecione **Instalar app** / **Adicionar à tela inicial**.
4. Abra Anime Clash pela tela inicial. O ícone leva diretamente ao jogo.

Também é possível usar o jogo sem instalar, abrindo a URL principal do site no navegador. HTTP em `localhost` ou IP da rede local serve para testar o jogo, mas a instalação PWA requer um contexto seguro (HTTPS).

## Limites offline

O service worker mantém a interface e os assets em cache para que a estrutura do app possa abrir sem rede. Lobby multiplayer e partidas precisam de conexão com o servidor; o cache não simula nem armazena partidas.
