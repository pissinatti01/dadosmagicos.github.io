export const RENTAL_PLANS = [
  {
    id: "diaria",
    label: "Diária (24h)",
    shortLabel: "diária",
    days: 1,
    multiplier: 1,
    badge: ""
  },
  {
    id: "fim_de_semana",
    label: "Fim de Semana (3 dias)",
    shortLabel: "fim de semana",
    days: 3,
    multiplier: 1.85,
    badge: "Mais pedido"
  },
  {
    id: "semanal",
    label: "Semanal (7 dias)",
    shortLabel: "semana",
    days: 7,
    multiplier: 3.1,
    badge: "Economize 55%"
  }
];

export const RENTAL_ADDONS = [
  {
    id: "padrao",
    label: "Kit Padrão (incluso)",
    extraPrice: 0
  },
  {
    id: "kit_arcano",
    label: "Com Bandeja + Dados Extras (+R$ 6)",
    extraPrice: 6
  }
];

const GENERIC_GALLERY_EXTRAS = [
  {
    type: "image",
    src: "assets/placeholders/foto-componentes.svg",
    thumb: "assets/placeholders/foto-componentes.svg",
    caption: "Foto genérica 2 — Componentes, cartas e peças (substitua pela foto real)",
    isGeneric: true
  },
  {
    type: "image",
    src: "assets/placeholders/foto-mesa.svg",
    thumb: "assets/placeholders/foto-mesa.svg",
    caption: "Foto genérica 3 — Jogo montado na mesa (substitua pela foto real)",
    isGeneric: true
  },
  {
    type: "image",
    src: "assets/placeholders/foto-caixa-manual.svg",
    thumb: "assets/placeholders/foto-caixa-manual.svg",
    caption: "Foto genérica 4 — Verso da caixa e manual (substitua pela foto real)",
    isGeneric: true
  }
];

export const GAMES_CATALOG = [
  {
    id: "dungeons-and-drinks",
    title: "Dungeons & Drinks",
    category: "Aventura & Humor",
    publisher: "Julián Chab • Buró Jogos",
    tag: "Mais Alugado",
    featured: true,
    isGenericCover: false,
    coverImage: "Pilar d&d.jpeg",
    dailyPrice: 18,
    players: "2 a 6 jogadores",
    playerBuckets: ["2", "3-5", "6+"],
    durationMinutes: 15,
    durationLabel: "15 min",
    ageRating: "15+ anos",
    complexity: "Leve / Party",
    rating: 4.9,
    rentalsCount: 148,
    shortDesc: "Um jogo caótico e hilário onde heróis bebem, monstros bebem e a masmorra gira em torno de brindes e desafios.",
    aboutText:
      "Em Dungeons & Drinks você entra em uma taverna subterrânea cheia de humor ácido e reviravoltas. Ideal para esquentar a noite com os amigos, o jogo mistura referências clássicas de RPG com cartas rápidas de desafio, brindes e sabotagens divertidas.",
    howToPlay: [
      "Cada jogador escolhe sua classe/herói e recebe cartas iniciais na mão.",
      "No seu turno, revele cartas da masmorra para enfrentar monstros, armadilhas ou eventos de taverna.",
      "Cumpra os efeitos das cartas — que envolvem rolar dados, desafiar colegas e tomar goles ou pontos de vida.",
      "Sobreviva até o final da masmorra ou acumule mais glória para vencer!"
    ],
    boxContents: [
      "Baralho temático completo de masmorra, heróis e bebidas (com sleeves protetores)",
      "Marcadores e dados da partida",
      "Manual ilustrado em português"
    ],
    media: [
      {
        type: "image",
        src: "Pilar d&d.jpeg",
        thumb: "Pilar d&d.jpeg",
        caption: "Foto oficial no Pilar Dados Mágicos — Caixa frontal",
        isGeneric: false
      },
      ...GENERIC_GALLERY_EXTRAS,
      {
        type: "video",
        videoUrl: "",
        poster: "assets/placeholders/video-capa.svg",
        caption: "Vídeo genérico do produto — adicione seu .mp4 em js/games-data.js",
        isGeneric: true
      }
    ]
  },
  {
    id: "exploding-kittens-galera",
    title: "Exploding Kittens: Para a Galera",
    category: "Party Games",
    publisher: "Exploding Kittens • 120 Cartas",
    tag: "Top Party",
    featured: true,
    isGenericCover: false,
    coverImage: "pilar exploding kittens.jpeg",
    dailyPrice: 20,
    players: "2 a 10 jogadores",
    playerBuckets: ["2", "3-5", "6+"],
    durationMinutes: 15,
    durationLabel: "15 min",
    ageRating: "8+ anos",
    complexity: "Muito Fácil",
    rating: 5.0,
    rentalsCount: 214,
    shortDesc: "Roleta russa movida a gatinhos explosivos, lasers, cabras e desarmes — agora na versão estendida para até 10 pessoas!",
    aboutText:
      "Exploding Kittens: Para a Galera é garantia absoluta de gargalhadas e tensão a cada compra de carta. Você compra cartas do monte rezando para não tirar um Gatinho Explosivo — a menos que tenha uma carta de Desarme na manga.",
    howToPlay: [
      "Cada jogador começa com cartas de ação e 1 preciosa carta de Desarme.",
      "No seu turno, jogue quantas cartas quiser (para espionar o topo, embaralhar ou pular sua vez) e finalize comprando uma carta.",
      "Se comprar um Exploding Kitten e não puder desarmá-lo, você explode e sai da rodada.",
      "O último jogador sobrevivente vence a partida!"
    ],
    boxContents: [
      "120 cartas oficiais da edição Para a Galera (2 a 10 jogadores)",
      "Cone da Vergonha / marcador de direção",
      "Manual de regras rápido em português"
    ],
    media: [
      {
        type: "image",
        src: "pilar exploding kittens.jpeg",
        thumb: "pilar exploding kittens.jpeg",
        caption: "Foto oficial no Pilar Dados Mágicos — Caixa frontal",
        isGeneric: false
      },
      ...GENERIC_GALLERY_EXTRAS,
      {
        type: "video",
        videoUrl: "",
        poster: "assets/placeholders/video-capa.svg",
        caption: "Vídeo genérico do produto — adicione seu .mp4 em js/games-data.js",
        isGeneric: true
      }
    ]
  },
  {
    id: "taco-gato-cabra-queijo-pizza",
    title: "Taco Gato Cabra Queijo Pizza (Pocket)",
    category: "Rápidos",
    publisher: "Papergames • Edição Pocket",
    tag: "Sucesso Absoluto",
    featured: true,
    isGenericCover: false,
    coverImage: "Pilar taco gato.webp",
    dailyPrice: 14,
    players: "2 a 8 jogadores",
    playerBuckets: ["2", "3-5", "6+"],
    durationMinutes: 10,
    durationLabel: "10 min",
    ageRating: "8+ anos",
    complexity: "Instantâneo",
    rating: 4.9,
    rentalsCount: 263,
    shortDesc: "Guarde estas cinco palavras na cabeça e bata a mão no centro da mesa mais rápido que todo mundo!",
    aboutText:
      "Um dos party games mais frenéticos e viciantes do mundo. Você explica as regras em 30 segundos e em 1 minuto já está todo mundo rindo sem parar tentando não errar a sequência Taco, Gato, Cabra, Queijo, Pizza!",
    howToPlay: [
      "Divida todas as cartas igualmente entre os jogadores, viradas para baixo.",
      "Na sua vez, vire uma carta para o centro dizendo em voz alta a próxima palavra da sequência: Taco -> Gato -> Cabra -> Queijo -> Pizza.",
      "Se a palavra falada coincidir com o desenho da carta virada, todos devem bater a mão no monte central! O último leva todas as cartas.",
      "Fique atento às cartas especiais (Gorila, Marmota e Narval) que exigem gestos antes de bater!"
    ],
    boxContents: [
      "64 cartas ilustradas da edição Pocket com proteção",
      "Caixa compacta super prática para levar para qualquer lugar",
      "Folheto de regras"
    ],
    media: [
      {
        type: "image",
        src: "Pilar taco gato.webp",
        thumb: "Pilar taco gato.webp",
        caption: "Foto oficial no Pilar Dados Mágicos — Caixa frontal",
        isGeneric: false
      },
      ...GENERIC_GALLERY_EXTRAS,
      {
        type: "video",
        videoUrl: "",
        poster: "assets/placeholders/video-capa.svg",
        caption: "Vídeo genérico do produto — adicione seu .mp4 em js/games-data.js",
        isGeneric: true
      }
    ]
  },
  {
    id: "bang",
    title: "BANG!",
    category: "Blefe & Estratégia",
    publisher: "Emiliano Sciarra • dV Games",
    tag: "Clássico do Velho Oeste",
    featured: true,
    isGenericCover: false,
    coverImage: "pilarbang.jpeg",
    dailyPrice: 19,
    players: "4 a 7 jogadores",
    playerBuckets: ["3-5", "6+"],
    durationMinutes: 30,
    durationLabel: "20–40 min",
    ageRating: "10+ anos",
    complexity: "Fácil / Tático",
    rating: 4.8,
    rentalsCount: 175,
    shortDesc: "Tiroteios no Velho Oeste com papéis secretos: Xerife, Foras-da-lei, Renegado e Ajudantes em duelos de pura desconfiança.",
    aboutText:
      "BANG! coloca sua mesa no meio de um faroeste cheio de intrigas. Só o Xerife revela sua identidade — todos os outros jogam às escondidas! Quem está tentando te proteger e quem só espera a chance de sacar um BANG!?",
    howToPlay: [
      "Cada jogador recebe um papel secreto (Xerife, Ajudante, Fora-da-lei ou Renegado) e um personagem com habilidade única.",
      "No seu turno, compre cartas e use armas, cavalos, cervejas e tiros de BANG! respeitando a distância até os alvos.",
      "Os Foras-da-lei vencem se eliminarem o Xerife; o Xerife vence se eliminar todos os Foras-da-lei e o Renegado."
    ],
    boxContents: [
      "Cartas de Papel, Personagens e Ação completas",
      "Tabuleiros individuais e marcadores de bala",
      "Manual oficial de regras"
    ],
    media: [
      {
        type: "image",
        src: "pilarbang.jpeg",
        thumb: "pilarbang.jpeg",
        caption: "Foto oficial no Pilar Dados Mágicos — Caixa frontal",
        isGeneric: false
      },
      ...GENERIC_GALLERY_EXTRAS,
      {
        type: "video",
        videoUrl: "",
        poster: "assets/placeholders/video-capa.svg",
        caption: "Vídeo genérico do produto — adicione seu .mp4 em js/games-data.js",
        isGeneric: true
      }
    ]
  },
  {
    id: "black-stories-crimes-reais",
    title: "Black Stories: Crimes Reais",
    category: "Mistério",
    publisher: "moses. • Galápagos Jogos",
    tag: "50 Enigmas",
    featured: true,
    isGenericCover: false,
    coverImage: "pilarblackstories.jpeg",
    dailyPrice: 15,
    players: "2 a 15+ jogadores",
    playerBuckets: ["2", "3-5", "6+"],
    durationMinutes: 20,
    durationLabel: "15–30 min",
    ageRating: "14+ anos",
    complexity: "Dedução",
    rating: 4.9,
    rentalsCount: 192,
    shortDesc: "50 casos macabros inspirados em crimes reais para sua galera desvendar fazendo apenas perguntas de Sim ou Não.",
    aboutText:
      "Perfeito para jogar no carro, em volta da mesa ou com a luz baixa. Um jogador assume o papel de Mestre do Enigma, lê a cena misteriosa da carta e os detetives precisam reconstruir toda a história através da dedução.",
    howToPlay: [
      "O Mestre escolhe uma das 50 cartas, lê em voz alta o texto da frente e confere a solução no verso em segredo.",
      "Os demais jogadores fazem perguntas que o Mestre só pode responder com 'Sim', 'Não' ou 'Irrelevante'.",
      "Quando a equipe desvendar toda a motivação e a dinâmica do crime, o caso é encerrado!"
    ],
    boxContents: [
      "50 cartas de enigmas macabros inspirados em crimes reais",
      "Caixa rígida temática em português (Galápagos Jogos)"
    ],
    media: [
      {
        type: "image",
        src: "pilarblackstories.jpeg",
        thumb: "pilarblackstories.jpeg",
        caption: "Foto oficial no Pilar Dados Mágicos — Caixa frontal",
        isGeneric: false
      },
      ...GENERIC_GALLERY_EXTRAS,
      {
        type: "video",
        videoUrl: "",
        poster: "assets/placeholders/video-capa.svg",
        caption: "Vídeo genérico do produto — adicione seu .mp4 em js/games-data.js",
        isGeneric: true
      }
    ]
  },
  {
    id: "coup",
    title: "Coup (Foto Genérica)",
    category: "Blefe & Estratégia",
    publisher: "Catálogo Geral • Substitua a foto",
    tag: "Foto Genérica",
    featured: false,
    isGenericCover: true,
    coverImage: "Pilar principal.jpeg",
    dailyPrice: 15,
    players: "2 a 6 jogadores",
    playerBuckets: ["2", "3-5", "6+"],
    durationMinutes: 15,
    durationLabel: "15 min",
    ageRating: "10+ anos",
    complexity: "Blefe Rápido",
    rating: 4.8,
    rentalsCount: 110,
    shortDesc: "Jogo de blefe e manipulação política onde você pode afirmar ter qualquer carta — até alguém pagar para ver.",
    aboutText:
      "Item de catálogo pronto para você substituir a foto genérica pela imagem real do seu estoque. Em Coup, cada jogador começa com 2 influências ocultas e tenta eliminar os adversários usando moedas, poderes e muita cara de pau.",
    howToPlay: [
      "Cada jogador recebe 2 cartas ocultas e 2 moedas.",
      "No turno, declare uma ação de personagem (mesmo que não tenha a carta!).",
      "Qualquer oponente pode contestar: quem mentir perde uma carta; quem contestou errado perde uma carta."
    ],
    boxContents: [
      "Cartas de personagens (Duque, Assassino, Capitão, Embaixador, Condessa)",
      "Moedas de papel-cartão e cartas resumo"
    ],
    media: [
      {
        type: "image",
        src: "Pilar principal.jpeg",
        thumb: "Pilar principal.jpeg",
        caption: "Foto genérica de capa (Pilar principal) — substitua pela foto do jogo",
        isGeneric: true
      },
      ...GENERIC_GALLERY_EXTRAS,
      {
        type: "video",
        videoUrl: "",
        poster: "assets/placeholders/video-capa.svg",
        caption: "Vídeo genérico do produto",
        isGeneric: true
      }
    ]
  },
  {
    id: "catan",
    title: "Catan: O Jogo (Foto Genérica)",
    category: "Blefe & Estratégia",
    publisher: "Catálogo Geral • Substitua a foto",
    tag: "Foto Genérica",
    featured: false,
    isGenericCover: true,
    coverImage: "Pilar principal.jpeg",
    dailyPrice: 28,
    players: "3 a 4 jogadores",
    playerBuckets: ["3-5"],
    durationMinutes: 75,
    durationLabel: "60–90 min",
    ageRating: "10+ anos",
    complexity: "Estratégico",
    rating: 4.9,
    rentalsCount: 134,
    shortDesc: "Colonize a ilha de Catan trocando recursos, construindo estradas, vilas e negociando com toda a mesa.",
    aboutText:
      "Um dos maiores clássicos modernos dos tabuleiros! Substitua esta foto genérica pela foto real da caixa de Catan no seu pilar quando quiser publicar este título no acervo.",
    howToPlay: [
      "Monte o mapa modular de hexágonos e posicione suas duas vilas iniciais.",
      "Role os dados para gerar madeira, tijolo, ovelha, trigo e minério.",
      "Negocie com os outros jogadores e construa estradas, vilas e cidades até atingir 10 pontos de vitória."
    ],
    boxContents: [
      "Tabuleiro modular em hexágonos de terreno e borda marítima",
      "Peças de madeira coloridas, cartas de recurso e desenvolvimento",
      "2 dados e manual completo"
    ],
    media: [
      {
        type: "image",
        src: "Pilar principal.jpeg",
        thumb: "Pilar principal.jpeg",
        caption: "Foto genérica de capa (Pilar principal) — substitua pela foto do jogo",
        isGeneric: true
      },
      ...GENERIC_GALLERY_EXTRAS,
      {
        type: "video",
        videoUrl: "",
        poster: "assets/placeholders/video-capa.svg",
        caption: "Vídeo genérico do produto",
        isGeneric: true
      }
    ]
  },
  {
    id: "dixit",
    title: "Dixit (Foto Genérica)",
    category: "Party Games",
    publisher: "Catálogo Geral • Substitua a foto",
    tag: "Foto Genérica",
    featured: false,
    isGenericCover: true,
    coverImage: "Pilar principal.jpeg",
    dailyPrice: 24,
    players: "3 a 8 jogadores",
    playerBuckets: ["3-5", "6+"],
    durationMinutes: 30,
    durationLabel: "30 min",
    ageRating: "8+ anos",
    complexity: "Criativo",
    rating: 4.9,
    rentalsCount: 96,
    shortDesc: "Dê uma pista poética para uma carta surrealista sem ser óbvio demais nem impossível de acertar.",
    aboutText:
      "Dixit é pura imaginação para reunir família, casais e amigos. Espaço reservado com foto genérica pronto para receber suas fotos reais.",
    howToPlay: [
      "O narrador escolhe uma carta da mão e diz uma frase, palavra ou música relacionada a ela.",
      "Os outros jogadores escolhem uma carta própria que também combine com a dica.",
      "Todos votam secretamente tentando descobrir qual é a carta original do narrador."
    ],
    boxContents: [
      "84 cartas grandes ricamente ilustradas",
      "Tabuleiro de pontuação, marcadores de voto e coelhos de madeira"
    ],
    media: [
      {
        type: "image",
        src: "Pilar principal.jpeg",
        thumb: "Pilar principal.jpeg",
        caption: "Foto genérica de capa (Pilar principal) — substitua pela foto do jogo",
        isGeneric: true
      },
      ...GENERIC_GALLERY_EXTRAS,
      {
        type: "video",
        videoUrl: "",
        poster: "assets/placeholders/video-capa.svg",
        caption: "Vídeo genérico do produto",
        isGeneric: true
      }
    ]
  }
];
