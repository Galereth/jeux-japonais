// Adjectifs des cours 9 et 10 (leçon 2), et de la leçon 3.
// type : "i" (adjectif en い) ou "na" (adjectif en な). piege : finit par い mais c'est un adjectif en な (⚠ du cours 9).
window.ADJECTIFS = [
  {
    lecon: 2, nom: "Leçon 2 — Mon pays, ma ville (cours 9 et 10)",
    adjectifs: [
      { jp: "大きい", kana: "おおきい", fr: "grand", type: "i" },
      { jp: "小さい", kana: "ちいさい", fr: "petit", type: "i" },
      { jp: "高い", kana: "たかい", fr: "cher, élevé, haut", type: "i" },
      { jp: "安い", kana: "やすい", fr: "bon marché", type: "i" },
      { jp: "低い", kana: "ひくい", fr: "bas", type: "i" },
      { jp: "暑い", kana: "あつい", fr: "chaud", type: "i" },
      { jp: "寒い", kana: "さむい", fr: "froid", type: "i" },
      { jp: "いい", kana: "いい", fr: "bien", type: "i", exception: { jp: "よくないです", kana: "よくないです" } },
      { jp: "汚い", kana: "きたない", fr: "sale", type: "i" },
      { jp: "煩い", kana: "うるさい", fr: "bruyant", type: "i" },
      { jp: "広い", kana: "ひろい", fr: "vaste, spacieux", type: "i" },
      { jp: "狭い", kana: "せまい", fr: "étroit", type: "i" },
      { jp: "新しい", kana: "あたらしい", fr: "nouveau, neuf", type: "i" },
      { jp: "古い", kana: "ふるい", fr: "vieux, ancien", type: "i" },
      { jp: "かわいい", kana: "かわいい", fr: "mignon", type: "i" },
      { jp: "面白い", kana: "おもしろい", fr: "intéressant, rigolo", type: "i" },
      { jp: "つまらない", kana: "つまらない", fr: "ennuyeux, sans intérêt", type: "i" },
      { jp: "興味深い", kana: "きょうみぶかい", fr: "très intéressant", type: "i" },
      { jp: "すばらしい", kana: "すばらしい", fr: "magnifique", type: "i" },
      { jp: "珍しい", kana: "めずらしい", fr: "rare, insolite", type: "i" },
      { jp: "静か", kana: "しずか", fr: "calme", type: "na" },
      { jp: "にぎやか", kana: "にぎやか", fr: "animé", type: "na" },
      { jp: "安全", kana: "あんぜん", fr: "sûr", type: "na" },
      { jp: "危険", kana: "きけん", fr: "dangereux", type: "na" },
      { jp: "有名", kana: "ゆうめい", fr: "célèbre", type: "na", piege: true },
      { jp: "きれい", kana: "きれい", fr: "beau, propre", type: "na", piege: true },
      { jp: "すてき", kana: "すてき", fr: "ravissant", type: "na" },
      { jp: "おしゃれ", kana: "おしゃれ", fr: "élégant, chic", type: "na" },
      { jp: "たいくつ", kana: "たいくつ", fr: "ennuyeux, monotone", type: "na" },
      { jp: "へいぼん", kana: "へいぼん", fr: "banal", type: "na" },
      { jp: "便利", kana: "べんり", fr: "pratique", type: "na" }
    ]
  },
  {
    lecon: 3, nom: "Leçon 3 — Décrire quelqu'un",
    adjectifs: [
      { jp: "明るい", kana: "あかるい", fr: "gai, joyeux", type: "i" },
      { jp: "温かい", kana: "あたたかい", fr: "chaleureux", type: "i" },
      { jp: "冷たい", kana: "つめたい", fr: "froid (personne)", type: "i" },
      { jp: "優しい", kana: "やさしい", fr: "gentil, doux", type: "i" },
      { jp: "若い", kana: "わかい", fr: "jeune", type: "i" },
      { jp: "長い", kana: "ながい", fr: "long", type: "i" },
      { jp: "短い", kana: "みじかい", fr: "court", type: "i" },
      { jp: "太い", kana: "ふとい", fr: "gros", type: "i" },
      { jp: "元気", kana: "げんき", fr: "en forme", type: "na" },
      { jp: "親切", kana: "しんせつ", fr: "gentil, aimable", type: "na" },
      { jp: "真面目", kana: "まじめ", fr: "sérieux", type: "na" },
      { jp: "ハンサム", kana: "ハンサム", fr: "beau (homme)", type: "na" }
    ]
  }
];
