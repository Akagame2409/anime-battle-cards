/* Banco de cartas — compatível com Node (require) e navegador (window.ABC_CARDS).
 * Status inspirados na escala de poder mostrada nos animes.
 * rank: D < C < B < A < S < SS < SSS
 * clip: metadado de referência legado; a interface não carrega vídeos externos.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ABC = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const RANK_MULT = { D: 0.7, C: 0.85, B: 1.0, A: 1.15, S: 1.35, SS: 1.6, SSS: 1.9 };
  const RANK_COLOR = {
    D: '#8d99ae', C: '#43aa8b', B: '#4895ef', A: '#9d4edd',
    S: '#ffd60a', SS: '#ff6d00', SSS: '#ff0054'
  };

  const CARDS = [
    // ── One Piece ──────────────────────────────────────────────
    { id: 'luffy', name: 'Monkey D. Luffy', form: 'Base (East Blue)', anime: 'One Piece', rank: 'D',
      hp: 160, atk: 55, def: 45, spd: 50, move: 'Gomu Gomu no Pistol', emoji: '👒',
      colors: ['#e63946', '#1d3557'], clip: 'yB9shgf-PJ0', clipTitle: 'Primeiro Gomu Gomu no Pistol (Ep. 1)' },
    { id: 'luffy-gear2', name: 'Monkey D. Luffy', form: 'Gear 2', anime: 'One Piece', rank: 'A',
      hp: 200, atk: 78, def: 55, spd: 85, move: 'Gomu Gomu no Jet Pistol', emoji: '💨',
      colors: ['#ef476f', '#073b4c'], clip: 'Tpo32yP_Pho', clipTitle: 'Luffy derrota Rob Lucci (Ep. 309)' },
    { id: 'luffy-gear4', name: 'Monkey D. Luffy', form: 'Gear 4: Boundman', anime: 'One Piece', rank: 'S',
      hp: 232, atk: 92, def: 68, spd: 78, move: 'King Kong Gun', emoji: '🦍',
      colors: ['#d62828', '#003049'], clip: 'OEHNTtKaDfQ', clipTitle: 'King Kong Gun vs Doflamingo' },
    { id: 'luffy-gear5', name: 'Monkey D. Luffy', form: 'Gear 5 (Nika)', anime: 'One Piece', rank: 'SS',
      hp: 272, atk: 108, def: 80, spd: 95, move: 'Gomu Gomu no Bajrang Gun', emoji: '☀️',
      colors: ['#f8f9fa', '#ff5d8f'], clip: 'gr8reTtElqc', clipTitle: 'Despertar do Gear 5 vs Kaido (Ep. 1071)' },
    { id: 'zoro', name: 'Roronoa Zoro', form: 'Santoryu', anime: 'One Piece', rank: 'A',
      hp: 200, atk: 84, def: 62, spd: 70, move: 'Santoryu Ogi: Ashura', emoji: '⚔️',
      colors: ['#2d6a4f', '#081c15'], clip: 'pmcKuBUII-0', clipTitle: 'Ashura vs Kaku (Ep. 300)' },
    { id: 'sanji', name: 'Vinsmoke Sanji', form: 'Perna Negra', anime: 'One Piece', rank: 'B',
      hp: 180, atk: 70, def: 52, spd: 76, move: 'Diable Jambe: Premier Haché', emoji: '🦵',
      colors: ['#f77f00', '#003049'], clip: '89Ms2H3DxIg', clipTitle: 'Primeiro Diable Jambe (Ep. 298)' },

    // ── Naruto ─────────────────────────────────────────────────
    { id: 'naruto', name: 'Naruto Uzumaki', form: 'Base (Clássico)', anime: 'Naruto', rank: 'C',
      hp: 184, atk: 60, def: 48, spd: 58, move: 'Rasengan', emoji: '🍥',
      colors: ['#f77f00', '#1d3557'], clip: 'EqmMHY9DIyk', clipTitle: 'Primeiro Rasengan' },
    { id: 'naruto-sage', name: 'Naruto Uzumaki', form: 'Modo Sábio', anime: 'Naruto Shippuden', rank: 'S',
      hp: 240, atk: 90, def: 66, spd: 80, move: 'Senpō: Rasenshuriken', emoji: '🐸',
      colors: ['#e07a5f', '#3d405b'], clip: 'nDmsTIxP5OQ', clipTitle: 'Entrada do Modo Sábio vs Pain (Ep. 162)' },
    { id: 'naruto-baryon', name: 'Naruto Uzumaki', form: 'Modo Baryon', anime: 'Boruto', rank: 'SSS',
      hp: 304, atk: 118, def: 88, spd: 110, move: 'Baryon Rasengan', emoji: '☢️',
      colors: ['#ffb703', '#9d0208'], clip: 'rAwl5ucyQYo', clipTitle: 'Modo Baryon vs Isshiki (Ep. 217)' },
    { id: 'sasuke', name: 'Sasuke Uchiha', form: 'Sharingan', anime: 'Naruto', rank: 'S',
      hp: 232, atk: 92, def: 62, spd: 88, move: 'Chidori', emoji: '⚡',
      colors: ['#5a189a', '#10002b'], clip: 'VBrT4yrT_Xc', clipTitle: 'Chidori vs Rasengan (Vale do Fim)' },
    { id: 'kakashi', name: 'Kakashi Hatake', form: 'Ninja que Copia', anime: 'Naruto', rank: 'A',
      hp: 190, atk: 80, def: 58, spd: 82, move: 'Raikiri (Lâmina Relâmpago)', emoji: '📖',
      colors: ['#6c757d', '#212529'], clip: '5mk74TVBeRc', clipTitle: 'Kakashi libera o Raikiri' },

    // ── Dragon Ball ────────────────────────────────────────────
    { id: 'goku', name: 'Son Goku', form: 'Base', anime: 'Dragon Ball', rank: 'B',
      hp: 192, atk: 72, def: 55, spd: 65, move: 'Kamehameha', emoji: '🐉',
      colors: ['#f77f00', '#003566'], clip: '4uwoWzl0zYU', clipTitle: 'Kamehameha (HD Remaster)' },
    { id: 'goku-ssj', name: 'Son Goku', form: 'Super Saiyajin', anime: 'Dragon Ball Z', rank: 'S',
      hp: 240, atk: 95, def: 65, spd: 85, move: 'Super Kamehameha', emoji: '💛',
      colors: ['#ffd60a', '#7f4f24'], clip: 'c7jvWOfwc1M', clipTitle: 'Primeira transformação Super Saiyajin (Ep. 95)' },
    { id: 'goku-ui', name: 'Son Goku', form: 'Instinto Superior', anime: 'Dragon Ball Super', rank: 'SSS',
      hp: 312, atk: 115, def: 92, spd: 120, move: 'Kamehameha Instintivo', emoji: '🌌',
      colors: ['#c8d5ff', '#3a0ca3'], clip: 'BO-jft5EVSE', clipTitle: 'Instinto Superior vs Kefla (Ep. 116)' },
    { id: 'vegeta', name: 'Vegeta', form: 'Príncipe Saiyajin', anime: 'Dragon Ball Z', rank: 'A',
      hp: 195, atk: 82, def: 60, spd: 68, move: 'Galick Gun', emoji: '👑',
      colors: ['#7209b7', '#240046'], clip: 'mdwTHZXrCaw', clipTitle: 'Galick Gun vs Kamehameha' },
    { id: 'vegeta-blue', name: 'Vegeta', form: 'Super Saiyajin Blue', anime: 'Dragon Ball Super', rank: 'SS',
      hp: 275, atk: 106, def: 82, spd: 98, move: 'Final Flash', emoji: '💙',
      colors: ['#4361ee', '#03045e'], clip: '2J9usTUEmJE', clipTitle: 'Final Flash (Clipe Oficial DBS)' },

    // ── Bleach ─────────────────────────────────────────────────
    { id: 'ichigo', name: 'Ichigo Kurosaki', form: 'Shikai (Zangetsu)', anime: 'Bleach', rank: 'A',
      hp: 205, atk: 82, def: 60, spd: 78, move: 'Getsuga Tenshō', emoji: '🌙',
      colors: ['#f77f00', '#000000'], clip: 'ArJOhl8Fjq0', clipTitle: 'Getsuga Tensho (VIZ)' },
    { id: 'ichigo-bankai', name: 'Ichigo Kurosaki', form: 'Bankai: Tensa Zangetsu', anime: 'Bleach TYBW', rank: 'S',
      hp: 238, atk: 94, def: 64, spd: 96, move: 'Kuroi Getsuga Tenshō', emoji: '🖤',
      colors: ['#212529', '#d00000'], clip: '1HBGXgjZEGk', clipTitle: 'Getsuga Tensho da Bankai Verdadeira (TYBW)' },

    // ── Jujutsu Kaisen ─────────────────────────────────────────
    { id: 'gojo', name: 'Satoru Gojo', form: 'Ilimitado + Seis Olhos', anime: 'Jujutsu Kaisen', rank: 'SS',
      hp: 270, atk: 105, def: 95, spd: 100, move: 'Vazio Roxo (Hollow Purple)', emoji: '🟣',
      colors: ['#7209b7', '#f8f9fa'], clip: 'I6Xb3FLdplQ', clipTitle: 'Hollow Purple (Crunchyroll)' },
    { id: 'sukuna', name: 'Ryomen Sukuna', form: 'Rei das Maldições', anime: 'Jujutsu Kaisen', rank: 'SS',
      hp: 280, atk: 110, def: 78, spd: 96, move: 'Flecha de Fogo (Fuga)', emoji: '🔱',
      colors: ['#9d0208', '#03071e'], clip: 'NvcYfsSTzG4', clipTitle: 'Sukuna vs Jogo — Flecha de Fogo (S2 Ep. 16)' },
    { id: 'yuji', name: 'Yuji Itadori', form: 'Vaso de Sukuna', anime: 'Jujutsu Kaisen', rank: 'B',
      hp: 190, atk: 68, def: 50, spd: 72, move: 'Punho Divergente', emoji: '👊',
      colors: ['#ef476f', '#1d3557'], clip: 'K4yMkkA46p4', clipTitle: 'Punho Divergente (Ep. 9)' },

    // ── Demon Slayer ───────────────────────────────────────────
    { id: 'tanjiro', name: 'Tanjiro Kamado', form: 'Respiração do Sol', anime: 'Demon Slayer', rank: 'B',
      hp: 176, atk: 66, def: 50, spd: 68, move: 'Hinokami Kagura: Enbu', emoji: '🌅',
      colors: ['#2d6a4f', '#e63946'], clip: 'aqAtTnvmQho', clipTitle: 'Hinokami Kagura vs Rui (Ep. 19)' },
    { id: 'zenitsu', name: 'Zenitsu Agatsuma', form: 'Respiração do Trovão', anime: 'Demon Slayer', rank: 'A',
      hp: 168, atk: 80, def: 45, spd: 98, move: 'Thunderclap and Flash', emoji: '🌩️',
      colors: ['#ffd60a', '#7f5539'], clip: 'Ju7T2F-4fKQ', clipTitle: 'Thunderclap and Flash (Ep. 17)' },
    { id: 'rengoku', name: 'Kyojuro Rengoku', form: 'Hashira das Chamas', anime: 'Demon Slayer', rank: 'A',
      hp: 208, atk: 85, def: 64, spd: 74, move: 'Nona Forma: Rengoku', emoji: '🔥',
      colors: ['#d00000', '#ffba08'], clip: 'I_CpKjEcjt0', clipTitle: 'Rengoku vs Akaza (Mugen Train)' },

    // ── Hunter x Hunter ────────────────────────────────────────
    { id: 'gon', name: 'Gon Freecss', form: 'Nen (Jajanken)', anime: 'Hunter x Hunter', rank: 'B',
      hp: 172, atk: 65, def: 48, spd: 66, move: 'Jajanken: Pedra', emoji: '✊',
      colors: ['#2d6a4f', '#1b4332'], clip: 'nJpYdGvq0h8', clipTitle: 'Primeiro Jajanken: Pedra' },
    { id: 'gon-adult', name: 'Gon Freecss', form: 'Forma Adulta (Voto)', anime: 'Hunter x Hunter', rank: 'SS',
      hp: 264, atk: 112, def: 70, spd: 92, move: 'Jajanken: Pedra (Limite)', emoji: '💢',
      colors: ['#081c15', '#95d5b2'], clip: 'zA6WNlpFyvE', clipTitle: 'Gon perde o controle vs Pitou (Netflix)' },

    // ── One Punch Man ──────────────────────────────────────────
    { id: 'saitama', name: 'Saitama', form: 'Herói por Hobby', anime: 'One Punch Man', rank: 'SSS',
      hp: 320, atk: 125, def: 100, spd: 105, move: 'Soco Sério', emoji: '🥊',
      colors: ['#ffd60a', '#d00000'], clip: '-TELl7njlhs', clipTitle: 'Soco Sério vs Boros' },

    // ── My Hero Academia ───────────────────────────────────────
    { id: 'all-might', name: 'All Might', form: 'Símbolo da Paz', anime: 'My Hero Academia', rank: 'S',
      hp: 248, atk: 96, def: 70, spd: 75, move: 'United States of Smash', emoji: '💪',
      colors: ['#003566', '#ffd60a'], clip: 'CDW2ReQZOQU', clipTitle: 'United States of Smash (Ep. 49)' },
    { id: 'deku', name: 'Izuku Midoriya', form: 'One For All 100%', anime: 'My Hero Academia', rank: 'A',
      hp: 192, atk: 84, def: 52, spd: 80, move: 'Detroit Smash 100%', emoji: '💚',
      colors: ['#2d6a4f', '#d00000'], clip: 'cgeRb19cfi4', clipTitle: 'Infinite 100% vs Overhaul (Ep. 76)' },

    // ── Attack on Titan ────────────────────────────────────────
    { id: 'eren-titan', name: 'Eren Yeager', form: 'Titã de Ataque', anime: 'Attack on Titan', rank: 'A',
      hp: 224, atk: 80, def: 70, spd: 55, move: 'Transformação: Titã de Ataque', emoji: '🗿',
      colors: ['#606c38', '#283618'], clip: 'b7rrnwXFmxU', clipTitle: 'Eren se transforma (S4)' }
  ];

  const BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
  return { CARDS, BY_ID, RANK_MULT, RANK_COLOR };
});
