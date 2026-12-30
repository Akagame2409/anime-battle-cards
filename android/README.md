# Anime Clash para Android

Este diretório contém o projeto Android nativo que abre o jogo web em um `WebView`, preservando lobby, draft, partidas multiplayer e os assets atuais. O app não inclui um servidor de partidas; ele precisa alcançar uma instância do servidor Anime Clash.

## Conectar

1. Inicie o servidor na máquina que hospeda o jogo (`npm install` e `npm start`) ou publique-o em um serviço com suporte a WebSocket.
2. No app, informe o endereço base do servidor:
   - Emulador Android: `http://10.0.2.2:3000`
   - Celular na mesma rede Wi-Fi: `http://IP-DO-COMPUTADOR:3000`
   - Servidor publicado: use a URL `https://...`.
3. Toque em **Conectar ao jogo** e crie ou entre numa sala.

Para o celular acessar o computador pela rede local, os dois precisam estar na mesma rede e a porta do servidor deve estar acessível. Prefira HTTPS fora de uma rede local confiável.

## Abrir e compilar

Abra este diretório no Android Studio com Android SDK 35 instalado. O projeto usa Android Gradle Plugin 8.7.3, Gradle 8.9 e Java 17; o `minSdk` é 23 (Android 6.0).

No Android Studio, use **Build > Build APK(s)**. O APK de depuração será gerado em `app/build/outputs/apk/debug/`. Também é possível compilar com `./gradlew assembleDebug` (Windows: `gradlew.bat assembleDebug`) a partir desta pasta; o Gradle Wrapper baixa a distribuição 8.9 na primeira execução.

O acesso HTTP sem TLS é permitido para desenvolvimento e servidores locais. O app só navega no host, esquema e porta do servidor configurado, bloqueia certificados HTTPS inválidos e não permite acesso do WebView a arquivos locais.
