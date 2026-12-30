# ⚔️ Anime Battle Cards

Battle card **multiplayer online** de anime: escolha cartas de personagens lendários e suas transformações, monte uma equipe e lute numa arena de combate estilizada com perspectiva 3D e efeitos originais integrados à partida.

## ✨ Funcionalidades

- **Multiplayer em tempo real** via WebSocket: crie uma sala, compartilhe o código de 5 letras e batalhe com um amigo.
- **30 cartas** de 10 animes: One Piece, Dragon Ball, Naruto/Boruto, Bleach, Jujutsu Kaisen, Demon Slayer, Hunter x Hunter, One Punch Man, My Hero Academia e Attack on Titan.
- **Transformações com ranks próprios**: Luffy base é rank **D**, Gear 2 é **A**, Gear 4 é **S** e Gear 5 é **SS**. Goku base **B** → Super Saiyajin **S** → Instinto Superior **SSS**.
- **Apresentações de combate**: ativações e golpes especiais recebem efeitos visuais curtos na arena, sem interromper a partida com vídeos externos.
- **Draft estratégico**: 14 cartas sorteadas, escolha alternada em ordem serpente até cada jogador montar seu time de 5.
- **Batalha por turnos**: ataque normal (carrega energia), **golpe especial** (3⚡, dano ×1.9 + apresentação visual) e troca de carta. Velocidade define quem começa; velocidade maior também aumenta a chance de crítico.
- **Revanche** com novo draft, log de batalha, animações de impacto e efeitos sonoros sintetizados.

## 🚀 Como rodar

Requisitos: **Node.js 18+**

```bash
npm install
npm start
```

Abra `http://localhost:3000` em duas abas/dispositivos:

1. Jogador 1 digita o nome e clica **Criar sala** → recebe um código (ex.: `8RT6T`).
2. Jogador 2 digita o nome + o código e clica **Entrar na sala**.
3. Draft → batalha → revanche!

Para jogar pela rede local, use o IP da máquina (ex.: `http://192.168.0.10:3000`). Para jogar pela internet, hospede em qualquer serviço com suporte a Node/WebSocket (Render, Railway, Fly.io, VPS…) ou use um túnel (ex.: `ngrok http 3000`). A porta pode ser trocada com a variável `PORT`.

## ⬇️ Baixar o jogo

Use **BAIXAR JOGO** na tela inicial para baixar `anime-clash.zip`. Extraia o arquivo, instale o Node.js 18 ou superior e execute dentro da pasta:

```bash
npm install
npm start
```

Depois, abra `http://localhost:3000`. O ZIP contém o código-fonte e os assets; não é um instalador nativo. Para partidas pela internet, o servidor ainda precisa ser hospedado.

## 📱 Android

Anime Clash funciona no Android pelo navegador e pode ser instalado como PWA, sem APK. Abra `https://SEU-DOMINIO/android/index.html` no Chrome e escolha **Instalar app** ou **Adicionar à tela inicial**. A pasta [`android/`](android/) contém a página, o manifesto, o ícone e o service worker; consulte o [guia de instalação](android/README.md). Para instalar, hospede o site via HTTPS; partidas multiplayer sempre precisam de um servidor ativo.

## 🧪 Testes

Com o servidor rodando em `localhost:3000`:

```bash
npm test
```

O teste conecta **2 jogadores simulados via WebSocket** e valida: criação/entrada de sala, rejeição de sala inexistente e de jogadas fora de vez, draft completo, batalha até a derrota de um time, apresentações de ativação sincronizadas para os dois jogadores, revanche e desconexão.

## 🃏 Sistema de ranks e status

| Rank | Multiplicador de dano | Exemplo |
|------|----------------------|---------|
| D    | ×0.70 | Luffy (East Blue) |
| C    | ×0.85 | Naruto (Clássico) |
| B    | ×1.00 | Goku base, Sanji, Yuji |
| A    | ×1.15 | Zoro, Kakashi, Deku 100% |
| S    | ×1.35 | Goku SSJ, Naruto Sábio, All Might |
| SS   | ×1.60 | Luffy Gear 5, Gojo, Sukuna |
| SSS  | ×1.90 | Goku Instinto Superior, Naruto Baryon, Saitama |

Cada carta tem **HP, ATK, DEF e SPD** inspirados na escala de poder do anime. O dano é:

```
dano = ATK × mult_rank × variação(0.85–1.15) × (especial ? 1.9 : 1) − DEF_alvo × 0.45
crítico: chance 5%–25% conforme diferença de SPD (×1.5)
```

## 🎬 Apresentações de combate

Ativações e golpes especiais usam efeitos curtos criados na própria interface para manter o foco na arena e no ritmo da partida. O cliente não incorpora trechos de episódios nem carrega vídeos externos. Os IDs de vídeo ainda presentes nos dados das cartas são metadados legados e não são usados pela interface.

As ilustrações SVG incluídas são silhuetas originais e genéricas, não retratos oficiais nem representações visuais dos personagens licenciados. As animações de entrada, idle e ataque são renderizadas no cliente e respeitam a preferência do sistema por movimento reduzido.

## 🗂️ Estrutura

```
├── server.js          # Servidor HTTP + WebSocket, lógica autoritativa do jogo
├── shared/cards.js    # Banco de cartas (compartilhado entre servidor e cliente)
├── public/
│   ├── index.html     # Telas: lobby, draft, arena 3D estilizada e ações
│   ├── style.css      # Visual dark neon, cores por rank, animações
│   ├── game.js        # Cliente WebSocket, renderização e efeitos
│   ├── fighters/      # Ilustrações SVG originais dos arquétipos de lutador
│   └── download/      # ZIP baixável do código-fonte do jogo
├── android/           # Entrada HTML, manifesto e service worker para instalar no Android
└── test/simulate.js   # Partida completa automatizada com 2 clientes WS
```

## 📄 Licença

MIT — veja [LICENSE](LICENSE).
