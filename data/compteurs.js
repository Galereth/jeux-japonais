// Compteurs de la leçon 3 (cours 13 et 14), lectures de 1 à 10 telles que dans les cours.
// `lectures[n - 1]` = lecture pour n.
window.COMPTEURS = [
  {
    id: "nin", k: "人", base: "にん", nom: "Personnes", question: "なんにん", cours: 13,
    lectures: ["ひとり", "ふたり", "さんにん", "よにん", "ごにん", "ろくにん", "しちにん", "はちにん", "きゅうにん", "じゅうにん"],
    choses: [
      { emoji: "🧑", jp: "人", kana: "ひと", fr: ["personne", "personnes"] },
      { emoji: "👦", jp: "弟", kana: "おとうと", fr: ["petit frère", "petits frères"] },
      { emoji: "👧", jp: "妹", kana: "いもうと", fr: ["petite sœur", "petites sœurs"] },
      { emoji: "🧒", jp: "子供", kana: "こども", fr: ["enfant", "enfants"] },
      { emoji: "👨", jp: "兄", kana: "あに", fr: ["grand frère", "grands frères"] },
      { emoji: "👩", jp: "姉", kana: "あね", fr: ["grande sœur", "grandes sœurs"] }
    ]
  },
  {
    id: "hiki", k: "匹", base: "ひき", nom: "Petits animaux", question: "なんびき", cours: 14,
    lectures: ["いっぴき", "にひき", "さんびき", "よんひき", "ごひき", "ろっぴき", "ななひき", "はっぴき", "きゅうひき", "じゅっぴき"],
    choses: [
      { emoji: "🐕", jp: "犬", kana: "いぬ", fr: ["chien", "chiens"] },
      { emoji: "🐈", jp: "猫", kana: "ねこ", fr: ["chat", "chats"] },
      { emoji: "🐁", jp: "鼠", kana: "ねずみ", fr: ["souris", "souris"] },
      { emoji: "🐟", jp: "魚", kana: "さかな", fr: ["poisson", "poissons"] },
      { emoji: "🐢", jp: "亀", kana: "かめ", fr: ["tortue", "tortues"] },
      { emoji: "🐍", jp: "蛇", kana: "へび", fr: ["serpent", "serpents"] },
      { emoji: "🦊", jp: "狐", kana: "きつね", fr: ["renard", "renards"] },
      { emoji: "🕷️", jp: "蜘蛛", kana: "くも", fr: ["araignée", "araignées"] }
    ]
  },
  {
    id: "tou", k: "頭", base: "とう", nom: "Gros animaux", question: "なんとう", cours: 14,
    lectures: ["いっとう", "にとう", "さんとう", "よんとう", "ごとう", "ろくとう", "ななとう", "はっとう", "きゅうとう", "じゅっとう"],
    choses: [
      { emoji: "🐄", jp: "牛", kana: "うし", fr: ["vache", "vaches"] },
      { emoji: "🐎", jp: "馬", kana: "うま", fr: ["cheval", "chevaux"] },
      { emoji: "🐖", jp: "豚", kana: "ぶた", fr: ["cochon", "cochons"] },
      { emoji: "🐑", jp: "羊", kana: "ひつじ", fr: ["mouton", "moutons"] },
      { emoji: "🐐", jp: "山羊", kana: "やぎ", fr: ["chèvre", "chèvres"] }
    ]
  },
  {
    id: "wa", k: "羽", base: "わ", nom: "Oiseaux et lapins", question: "なんわ", cours: 14,
    lectures: ["いちわ", "にわ", "さんば", "よんわ", "ごわ", "ろっぱ", "ななわ", "はっぱ", "きゅうわ", "じゅうわ"],
    choses: [
      { emoji: "🐦", jp: "鳥", kana: "とり", fr: ["oiseau", "oiseaux"] },
      { emoji: "🐇", jp: "うさぎ", kana: "うさぎ", fr: ["lapin", "lapins"] }
    ]
  }
];

// Chiffres de 1 à 10 en kanji et en lecture « simple » (sert à fabriquer les pièges).
window.CHIFFRES = [
  ["一", "いち"], ["二", "に"], ["三", "さん"], ["四", "よん"], ["五", "ご"],
  ["六", "ろく"], ["七", "なな"], ["八", "はち"], ["九", "きゅう"], ["十", "じゅう"]
];
