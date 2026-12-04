// どう et どんな (leçon 2, cours 12).
// どう : demander une opinion → 日本はどうですか。
// どんな + nom : demander quel genre de… → 京都はどんな町ですか。
// lecon : leçon des adjectifs à utiliser dans les réponses (data/adjectifs.js).
// genre : pour accorder les adjectifs dans les traductions (« Paris est belle », « un pays sûr »).
window.INTERROGATIFS = {
  noms: {
    machi: { jp: "町", kana: "まち", fr: "ville", genre: "f" },
    kuni: { jp: "国", kana: "くに", fr: "pays", genre: "m" },
    hito: { jp: "人", kana: "ひと", fr: "personne", genre: "f" }
  },
  themes: [
    { jp: "日本", kana: "にほん", fr: "le Japon", genre: "m", nom: "kuni", lecon: 2 },
    { jp: "タイ", kana: "タイ", fr: "la Thaïlande", genre: "f", nom: "kuni", lecon: 2 },
    { jp: "フランス", kana: "フランス", fr: "la France", genre: "f", nom: "kuni", lecon: 2 },
    { jp: "京都", kana: "きょうと", fr: "Kyôto", genre: "f", nom: "machi", lecon: 2 },
    { jp: "奈良", kana: "なら", fr: "Nara", genre: "f", nom: "machi", lecon: 2 },
    { jp: "リヨン", kana: "リヨン", fr: "Lyon", genre: "f", nom: "machi", lecon: 2 },
    { jp: "パリ", kana: "パリ", fr: "Paris", genre: "f", nom: "machi", lecon: 2 },
    { jp: "東京", kana: "とうきょう", fr: "Tôkyô", genre: "f", nom: "machi", lecon: 2 },
    { jp: "田中さん", kana: "たなかさん", fr: "M. Tanaka", genre: "m", nom: "hito", lecon: 3 },
    { jp: "先生", kana: "せんせい", fr: "le professeur", genre: "m", nom: "hito", lecon: 3 }
  ]
};
