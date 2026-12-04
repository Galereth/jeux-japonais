// どう et どんな (leçon 2, cours 12).
// どう : demander une opinion → 日本はどうですか。
// どんな + nom : demander quel genre de… → 京都はどんな町ですか。
// lecon : leçon des adjectifs à utiliser dans les réponses (data/adjectifs.js).
window.INTERROGATIFS = {
  noms: {
    machi: { jp: "町", kana: "まち", fr: "ville" },
    kuni: { jp: "国", kana: "くに", fr: "pays" },
    hito: { jp: "人", kana: "ひと", fr: "personne" }
  },
  themes: [
    { jp: "日本", kana: "にほん", fr: "le Japon", nom: "kuni", lecon: 2 },
    { jp: "タイ", kana: "タイ", fr: "la Thaïlande", nom: "kuni", lecon: 2 },
    { jp: "フランス", kana: "フランス", fr: "la France", nom: "kuni", lecon: 2 },
    { jp: "京都", kana: "きょうと", fr: "Kyôto", nom: "machi", lecon: 2 },
    { jp: "奈良", kana: "なら", fr: "Nara", nom: "machi", lecon: 2 },
    { jp: "リヨン", kana: "リヨン", fr: "Lyon", nom: "machi", lecon: 2 },
    { jp: "パリ", kana: "パリ", fr: "Paris", nom: "machi", lecon: 2 },
    { jp: "東京", kana: "とうきょう", fr: "Tôkyô", nom: "machi", lecon: 2 },
    { jp: "田中さん", kana: "たなかさん", fr: "M. Tanaka", nom: "hito", lecon: 3 },
    { jp: "先生", kana: "せんせい", fr: "le professeur", nom: "hito", lecon: 3 }
  ]
};
