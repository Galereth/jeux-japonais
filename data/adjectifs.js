// Adjectifs des cours 9 et 10 (leçon 2), et de la leçon 3.
// type : "i" (adjectif en い) ou "na" (adjectif en な). piege : finit par い mais c'est un adjectif en な (⚠ du cours 9).
// conno : connotation "+" (qualité) ou "-" (défaut), pour relier deux adjectifs (cours 12). Absente = neutre, pas utilisé pour les liaisons.
// sujets : de qui ou de quoi on parle dans les phrases de la leçon.
// personne : adjectif de la leçon 2 qui convient aussi pour décrire quelqu'un (jeu « Décrire »).
// frNom : traduction devant un nom (« un bon quartier »). sansNom : pas d'exercice « devant un nom » (« quelqu'un de long »).
window.ADJECTIFS = [
  {
    lecon: 2, nom: "Leçon 2 — Mon pays, ma ville (cours 9 et 10)",
    // Noms à qualifier (cours 9) : 大きい町, 静かな町. fr = nom masculin, pour accorder simplement.
    noms: [
      { jp: "町", kana: "まち", fr: "quartier" }, { jp: "国", kana: "くに", fr: "pays" },
      { jp: "公園", kana: "こうえん", fr: "parc" }, { jp: "建物", kana: "たてもの", fr: "bâtiment" },
      { jp: "お寺", kana: "おてら", fr: "temple" }
    ],
    sujets: [
      { jp: "パリ", kana: "パリ", fr: "Paris" }, { jp: "リヨン", kana: "リヨン", fr: "Lyon" },
      { jp: "東京", kana: "とうきょう", fr: "Tôkyô" }, { jp: "京都", kana: "きょうと", fr: "Kyôto" },
      { jp: "奈良", kana: "なら", fr: "Nara" }, { jp: "大阪", kana: "おおさか", fr: "Ôsaka" },
      { jp: "私の町", kana: "わたしのまち", fr: "Mon quartier" }, { jp: "この公園", kana: "このこうえん", fr: "Ce parc" }
    ],
    adjectifs: [
      { jp: "大きい", kana: "おおきい", fr: "grand", type: "i" },
      { jp: "小さい", kana: "ちいさい", fr: "petit", type: "i" },
      { jp: "高い", kana: "たかい", fr: "cher, élevé, haut", type: "i" },
      { jp: "安い", kana: "やすい", fr: "bon marché", type: "i" },
      { jp: "低い", kana: "ひくい", fr: "bas", type: "i" },
      { jp: "暑い", kana: "あつい", fr: "chaud", type: "i" },
      { jp: "寒い", kana: "さむい", fr: "froid", type: "i" },
      { jp: "いい", kana: "いい", fr: "bien", conno: "+", frNom: "bon", type: "i", exception: { jp: "よくないです", kana: "よくないです" }, te: { jp: "よくて", kana: "よくて" } },
      { jp: "汚い", kana: "きたない", fr: "sale", conno: "-", type: "i" },
      { jp: "煩い", kana: "うるさい", fr: "bruyant", conno: "-", personne: true, type: "i" },
      { jp: "広い", kana: "ひろい", fr: "vaste, spacieux", conno: "+", type: "i" },
      { jp: "狭い", kana: "せまい", fr: "étroit", conno: "-", type: "i" },
      { jp: "新しい", kana: "あたらしい", fr: "nouveau, neuf", type: "i" },
      { jp: "古い", kana: "ふるい", fr: "vieux, ancien", type: "i" },
      { jp: "かわいい", kana: "かわいい", fr: "mignon", conno: "+", personne: true, type: "i" },
      { jp: "面白い", kana: "おもしろい", fr: "intéressant, rigolo", conno: "+", personne: true, type: "i" },
      { jp: "つまらない", kana: "つまらない", fr: "ennuyeux, sans intérêt", conno: "-", personne: true, type: "i" },
      { jp: "興味深い", kana: "きょうみぶかい", fr: "très intéressant", conno: "+", type: "i" },
      { jp: "すばらしい", kana: "すばらしい", fr: "magnifique", conno: "+", type: "i" },
      { jp: "珍しい", kana: "めずらしい", fr: "rare, insolite", frNom: "insolite", type: "i" },
      { jp: "静か", kana: "しずか", fr: "calme", conno: "+", type: "na" },
      { jp: "にぎやか", kana: "にぎやか", fr: "animé", conno: "+", type: "na" },
      { jp: "安全", kana: "あんぜん", fr: "sûr", conno: "+", type: "na" },
      { jp: "危険", kana: "きけん", fr: "dangereux", conno: "-", type: "na" },
      { jp: "有名", kana: "ゆうめい", fr: "célèbre", conno: "+", personne: true, type: "na", piege: true },
      { jp: "きれい", kana: "きれい", fr: "beau, propre", conno: "+", personne: true, type: "na", piege: true },
      { jp: "すてき", kana: "すてき", fr: "ravissant", conno: "+", personne: true, type: "na" },
      { jp: "おしゃれ", kana: "おしゃれ", fr: "élégant, chic", conno: "+", personne: true, type: "na" },
      { jp: "たいくつ", kana: "たいくつ", fr: "ennuyeux, monotone", conno: "-", type: "na" },
      { jp: "へいぼん", kana: "へいぼん", fr: "banal", conno: "-", personne: true, type: "na" },
      { jp: "便利", kana: "べんり", fr: "pratique", conno: "+", type: "na" }
    ]
  },
  {
    lecon: 3, nom: "Leçon 3 — Décrire quelqu'un",
    noms: [{ jp: "人", kana: "ひと", fr: "quelqu'un" }],
    // Personnes à décrire (jeu « Décrire ») : genre pour accorder la traduction.
    personnes: [
      { jp: "田中さん", kana: "たなかさん", fr: "M. Tanaka", genre: "m" }, { jp: "先生", kana: "せんせい", fr: "le professeur", genre: "m" },
      { jp: "私の兄", kana: "わたしのあに", fr: "mon grand frère", genre: "m" }, { jp: "私の姉", kana: "わたしのあね", fr: "ma grande sœur", genre: "f" },
      { jp: "私の父", kana: "わたしのちち", fr: "mon père", genre: "m" }, { jp: "私の母", kana: "わたしのはは", fr: "ma mère", genre: "f" }
    ],
    sujets: [
      { jp: "田中さん", kana: "たなかさん", fr: "M. Tanaka" }, { jp: "私の兄", kana: "わたしのあに", fr: "Mon grand frère" },
      { jp: "私の父", kana: "わたしのちち", fr: "Mon père" }, { jp: "先生", kana: "せんせい", fr: "Le professeur" }
    ],
    adjectifs: [
      { jp: "明るい", kana: "あかるい", fr: "gai, joyeux", conno: "+", type: "i" },
      { jp: "温かい", kana: "あたたかい", fr: "chaleureux", conno: "+", type: "i" },
      { jp: "冷たい", kana: "つめたい", fr: "froid (personne)", conno: "-", frNom: "froid", type: "i" },
      { jp: "優しい", kana: "やさしい", fr: "gentil, doux", conno: "+", type: "i" },
      { jp: "若い", kana: "わかい", fr: "jeune", type: "i" },
      { jp: "長い", kana: "ながい", fr: "long", sansNom: true, type: "i" },
      { jp: "短い", kana: "みじかい", fr: "court", sansNom: true, type: "i" },
      { jp: "太い", kana: "ふとい", fr: "gros", type: "i" },
      { jp: "元気", kana: "げんき", fr: "en forme", conno: "+", frNom: "énergique", type: "na" },
      { jp: "親切", kana: "しんせつ", fr: "gentil, aimable", conno: "+", type: "na" },
      { jp: "真面目", kana: "まじめ", fr: "sérieux", conno: "+", type: "na" },
      { jp: "ハンサム", kana: "ハンサム", fr: "beau (homme)", conno: "+", frNom: "beau", type: "na" }
    ]
  }
];

// Paires qui se contredisent (« calme et animé », « calme mais bruyant ») : jamais proposées ensemble.
window.ADJECTIFS_CONTRAIRES = [
  ["静か", "にぎやか"], ["静か", "煩い"], ["きれい", "汚い"], ["安全", "危険"], ["広い", "狭い"],
  ["面白い", "つまらない"], ["面白い", "たいくつ"], ["興味深い", "つまらない"], ["興味深い", "たいくつ"],
  ["すばらしい", "へいぼん"], ["すてき", "へいぼん"], ["温かい", "冷たい"], ["優しい", "冷たい"], ["親切", "冷たい"],
  ["明るい", "冷たい"]
];
