# ⚔️ Anime Battle Cards

Battle card **multiplayer online** de anime: escolha cartas de personagens lendários (e suas transformações), cada uma com status baseados no anime e **rank de D a SSS** — e ao ativar a carta, assista a um **clipe do golpe famoso** dela no YouTube (Kamehameha do Goku, despertar do Gear 5 do Luffy, Rasengan do Naruto e mais).

## ✨ Funcionalidades

- **Multiplayer em tempo real** via WebSocket: crie uma sala, compartilhe o código de 5 letras e batalhe com um amigo.
- **30 cartas** de 10 animes: One Piece, Dragon Ball, Naruto/Boruto, Bleach, Jujutsu Kaisen, Demon Slayer, Hunter x Hunter, One Punch Man, My Hero Academia e Attack on Titan.
- **Transformações com ranks próprios**: Luffy base é rank **D**, Gear 2 é **A**, Gear 4 é **S** e Gear 5 é **SS**. Goku base **B** → Super Saiyajin **S** → Instinto Superior **SSS**.
- **Clipe do golpe famoso**: ao ativar uma carta (entrada/troca) ou usar o golpe especial, abre um player do YouTube embutido com a cena icônica daquele personagem.
- **Draft estratégico**: 14 cartas sorteadas, escolha alternada em ordem serpente até cada jogador montar seu time de 5.
- **Batalha por turnos**: ataque normal (carrega energia), **golpe especial** (3⚡, dano ×1.9 + clipe) e troca de carta. Velocidade define quem começa; velocidade maior também aumenta a chance de crítico.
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

## 🧪 Testes

Com o servidor rodando em `localhost:3000`:

```bash
npm test
```

O teste conecta **2 jogadores simulados via WebSocket** e valida: criação/entrada de sala, rejeição de sala inexistente e de jogadas fora de vez, draft completo, batalha até a derrota de um time, golpes especiais com clipes sincronizados para os dois jogadores, revanche e desconexão.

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

## 🎬 Sobre os clipes

Os clipes são **embeds oficiais do YouTube** (canais como Crunchyroll, VIZ, Netflix Anime e Toei), carregados sob demanda no player do YouTube — nenhum vídeo é baixado ou redistribuído. Se um vídeo sair do ar, basta trocar o campo `clip` da carta em `shared/cards.js` pelo ID de outro vídeo do YouTube. Os personagens e cenas pertencem aos seus respectivos autores/estúdios; este projeto é um fã-game sem fins comerciais.

## 🗂️ Estrutura

```
├── server.js          # Servidor HTTP + WebSocket, lógica autoritativa do jogo
├── shared/cards.js    # Banco de cartas (compartilhado entre servidor e cliente)
├── public/
│   ├── index.html     # Telas: lobby, draft, arena, modal do clipe
│   ├── style.css      # Visual dark neon, cores por rank, animações
│   └── game.js        # Cliente WebSocket, renderização e efeitos
└── test/simulate.js   # Partida completa automatizada com 2 clientes WS
```

## 📄 Licença

MIT — veja [LICENSE](LICENSE).
