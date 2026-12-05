// Le corps humain (leçon 3, cours 15 et document « Le corps humain »).
// cible : point du dessin désigné · pastille : côté ("g" / "d") et hauteur de la pastille reliée.
// ex : phrase de description du cours 15 (Individu は Partie du corps が Adjectif です。).
// 肌 (la peau) n'est pas dans le jeu : on ne peut pas la montrer sur le dessin.
window.CORPS = [
  { jp: "頭", kana: "あたま", fr: "la tête", cible: [176, 50], pastille: ["g", 40],
    ex: ["弟は頭がいいです。", "おとうとはあたまがいいです。", "Mon petit frère est intelligent."] },
  { jp: "髪", kana: "かみ", fr: "les cheveux", cible: [230, 72], pastille: ["d", 40],
    ex: ["母は髪が長いです。", "はははかみがながいです。", "Ma mère a les cheveux longs."] },
  { jp: "顔", kana: "かお", fr: "le visage", cible: [214, 130], pastille: ["d", 140],
    ex: ["田中さんは顔が小さいです。", "たなかさんはかおがちいさいです。", "M. Tanaka a un petit visage."] },
  { jp: "目", kana: "め", fr: "les yeux", cible: [160, 110], pastille: ["g", 92],
    ex: ["姉は目が大きいです。", "あねはめがおおきいです。", "Ma grande sœur a de grands yeux."] },
  { jp: "耳", kana: "みみ", fr: "les oreilles", cible: [121, 118], pastille: ["g", 140],
    ex: ["私の犬は耳が長いです。", "わたしのいぬはみみがながいです。", "Mon chien a de longues oreilles."] },
  { jp: "鼻", kana: "はな", fr: "le nez", cible: [182, 127], pastille: ["d", 96],
    ex: ["私の猫は鼻が小さいです。", "わたしのねこははながちいさいです。", "Mon chat a un petit nez."] },
  { jp: "口", kana: "くち", fr: "la bouche", cible: [182, 157], pastille: ["d", 224],
    ex: ["兄は口が大きいです。", "あにはくちがおおきいです。", "Mon grand frère a une grande bouche."] },
  { jp: "歯", kana: "は", fr: "les dents", cible: [186, 146], pastille: ["d", 182],
    ex: ["祖母は歯がきれいです。", "そぼははがきれいです。", "Ma grand-mère a de belles dents."] },
  { jp: "首", kana: "くび", fr: "le cou", cible: [174, 180], pastille: ["g", 196],
    ex: ["母は首が長いです。", "はははくびがながいです。", "Ma mère a un long cou."] },
  { jp: "お腹", kana: "おなか", fr: "le ventre", cible: [192, 290], pastille: ["d", 290],
    ex: ["私の猫はお腹が大きいです。", "わたしのねこはおなかがおおきいです。", "Mon chat a un gros ventre."] },
  { jp: "手", kana: "て", fr: "la main, le bras", cible: [122, 322], pastille: ["g", 322],
    ex: ["妹は手が小さいです。", "いもうとはてがちいさいです。", "Ma petite sœur a de petites mains."] },
  { jp: "足", kana: "あし", fr: "le pied, la jambe", cible: [156, 470], pastille: ["g", 468],
    ex: ["私の猫は足が短いです。", "わたしのねこはあしがみじかいです。", "Mon chat est court sur pattes."] }
];
