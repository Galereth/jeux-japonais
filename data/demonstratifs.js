// これ / それ / あれ et この / その / あの (leçon 2, cours 6).
// これ / この : près de celui qui parle · それ / その : près de celui qui écoute · あれ / あの : loin des deux.
// objets : vocabulaire du cours 6 (本, 傘, 辞書, 地図), plus les animaux de compagnie (leçon 3).
// genre : pour « un / une » dans les traductions.
window.DEMONSTRATIFS = {
  series: {
    ko: { pronom: "これ", adjectif: "この", lieu: "près de celui qui parle" },
    so: { pronom: "それ", adjectif: "その", lieu: "près de celui qui écoute" },
    a: { pronom: "あれ", adjectif: "あの", lieu: "loin des deux" }
  },
  objets: [
    { jp: "本", kana: "ほん", fr: "livre", genre: "m", emoji: "📕", lecon: 2 },
    { jp: "傘", kana: "かさ", fr: "parapluie", genre: "m", emoji: "☂️", lecon: 2 },
    { jp: "辞書", kana: "じしょ", fr: "dictionnaire", genre: "m", emoji: "📘", lecon: 2 },
    { jp: "地図", kana: "ちず", fr: "carte", genre: "f", emoji: "🗺️", lecon: 2 },
    { jp: "猫", kana: "ねこ", fr: "chat", genre: "m", emoji: "🐈", lecon: 3 },
    { jp: "犬", kana: "いぬ", fr: "chien", genre: "m", emoji: "🐕", lecon: 3 }
  ],
  // Les deux personnages de la scène (ceux de l'exercice du cours 6).
  personnages: [
    { jp: "マリア", fr: "Maria", genre: "f", emoji: "👩" },
    { jp: "ヤニック", fr: "Yannick", genre: "m", emoji: "👨" }
  ],
  // À qui est l'objet (« この本は先生の本です。 »).
  proprietaires: [
    { jp: "先生", kana: "せんせい", fr: "du professeur" },
    { jp: "田中さん", kana: "たなかさん", fr: "de M. Tanaka" },
    { jp: "私", kana: "わたし", fr: "le mien" }
  ]
};
