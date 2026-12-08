// Décrire le physique (leçon 3, cours 15) : Personne は Partie du corps が Adjectif です。
// Chaque trait : la partie du corps, l'adjectif, son contraire, la traduction (« a les cheveux longs »)
// et ce qu'il faut exagérer sur le dessin.
window.PHYSIQUE = {
  adjectifs: {
    "長い": "ながい", "短い": "みじかい", "大きい": "おおきい", "小さい": "ちいさい", "高い": "たかい", "低い": "ひくい"
  },
  traits: [
    { partie: "髪", kana: "かみ", adj: "長い", contraire: "短い", fr: "a les cheveux longs", dessin: { cheveux: "longs" } },
    { partie: "髪", kana: "かみ", adj: "短い", contraire: "長い", fr: "a les cheveux courts", dessin: { cheveux: "courts" } },
    { partie: "目", kana: "め", adj: "大きい", contraire: "小さい", fr: "a de grands yeux", dessin: { yeux: 1.8 } },
    { partie: "目", kana: "め", adj: "小さい", contraire: "大きい", fr: "a de petits yeux", dessin: { yeux: 0.45 } },
    { partie: "耳", kana: "みみ", adj: "大きい", contraire: "小さい", fr: "a de grandes oreilles", dessin: { oreilles: 1.9 } },
    { partie: "口", kana: "くち", adj: "大きい", contraire: "小さい", fr: "a une grande bouche", dessin: { bouche: 1.8 } },
    { partie: "口", kana: "くち", adj: "小さい", contraire: "大きい", fr: "a une petite bouche", dessin: { bouche: 0.5 } },
    { partie: "鼻", kana: "はな", adj: "大きい", contraire: "小さい", fr: "a un grand nez", dessin: { nez: 2.2 } },
    { partie: "手", kana: "て", adj: "大きい", contraire: "小さい", fr: "a de grandes mains", dessin: { mains: 1.9 } },
    { partie: "手", kana: "て", adj: "小さい", contraire: "大きい", fr: "a de petites mains", dessin: { mains: 0.5 } },
    { partie: "顔", kana: "かお", adj: "小さい", contraire: "大きい", fr: "a un petit visage", dessin: { visage: 0.72 } },
    { partie: "首", kana: "くび", adj: "長い", contraire: "短い", fr: "a un long cou", dessin: { cou: 80 } },
    { partie: "首", kana: "くび", adj: "短い", contraire: "長い", fr: "a un cou court", dessin: { cou: 12 } },
    { partie: "足", kana: "あし", adj: "長い", contraire: "短い", fr: "a de longues jambes", dessin: { jambes: 210 } },
    { partie: "足", kana: "あし", adj: "短い", contraire: "長い", fr: "a des jambes courtes", dessin: { jambes: 80 } },
    // 背が高い / 背が低い : être grand / petit (la taille).
    { partie: "背", kana: "せ", adj: "高い", contraire: "低い", fr: ["est grand", "est grande"], dessin: { taille: 1.2 } },
    { partie: "背", kana: "せ", adj: "低い", contraire: "高い", fr: ["est petit", "est petite"], dessin: { taille: 0.74 } }
  ],
  // Les personnes décrites : la famille (forme modeste, comme dans le cours) et 田中さん.
  personnes: [
    { id: "mere", genre: "f" }, { id: "pere", genre: "m" }, { id: "grand-frere", genre: "m" }, { id: "grande-soeur", genre: "f" },
    { id: "petit-frere", genre: "m" }, { id: "petite-soeur", genre: "f" }, { id: "grand-mere", genre: "f" }, { id: "grand-pere", genre: "m" },
    { jp: "田中さん", kana: "たなかさん", fr: "M. Tanaka", genre: "m" }
  ]
};
