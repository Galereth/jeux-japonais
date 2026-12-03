// Kanji des fiches kanji des cours, rangés par fiche.
// kun = lectures japonaises (hiragana), on = lectures sino-japonaises (katakana),
// ex = mots d'exemple de la fiche.
window.KANJI = [
  {
    id: "l1-chiffres", lecon: 1, nom: "Leçon 1 — Les chiffres",
    kanji: [
      { k: "一", kun: [], on: ["イチ"], sens: "un", ex: [["一月", "いちがつ", "janvier"]] },
      { k: "二", kun: [], on: ["ニ"], sens: "deux", ex: [["二回", "にかい", "deux fois"]] },
      { k: "三", kun: [], on: ["サン"], sens: "trois", ex: [["三十", "さんじゅう", "trente"]] },
      { k: "四", kun: ["よん"], on: ["シ"], sens: "quatre", ex: [["四月", "しがつ", "avril"]] },
      { k: "五", kun: [], on: ["ゴ"], sens: "cinq", ex: [["五千", "ごせん", "cinq mille"]] },
      { k: "六", kun: [], on: ["ロク"], sens: "six", ex: [["六万", "ろくまん", "soixante mille"]] },
      { k: "七", kun: ["なな"], on: ["シチ"], sens: "sept", ex: [["七月", "しちがつ", "juillet"]] },
      { k: "八", kun: [], on: ["ハチ"], sens: "huit", ex: [["八千", "はっせん", "huit mille"]] },
      { k: "九", kun: [], on: ["キュウ", "ク"], sens: "neuf", ex: [["九月", "くがつ", "septembre"]] },
      { k: "十", kun: [], on: ["ジュウ"], sens: "dix", ex: [["十分", "じゅっぷん", "dix minutes"]] },
      { k: "百", kun: [], on: ["ヒャク"], sens: "cent", ex: [["百万", "ひゃくまん", "un million"]] },
      { k: "千", kun: [], on: ["セン"], sens: "mille", ex: [["千年", "せんねん", "mille ans"]] },
      { k: "万", kun: [], on: ["マン"], sens: "dix mille", ex: [["二万", "にまん", "vingt mille"]] }
    ]
  },
  {
    id: "l1-cours2-4", lecon: 1, nom: "Leçon 1 — Cours 2, 3 et 4",
    kanji: [
      { k: "先", kun: [], on: ["セン"], sens: "précédent ; bout", ex: [["先生", "せんせい", "professeur"]] },
      { k: "生", kun: [], on: ["セイ"], sens: "vie ; élève", ex: [["先生", "せんせい", "professeur"], ["大学生", "だいがくせい", "étudiant(e)"]] },
      { k: "人", kun: ["ひと"], on: ["ジン"], sens: "homme ; humain", ex: [["フランス人", "フランスじん", "personne française"], ["男の人", "おとこのひと", "homme"]] },
      { k: "男", kun: ["おとこ"], on: [], sens: "garçon ; homme", ex: [["男の子", "おとこのこ", "petit garçon"]] },
      { k: "女", kun: ["おんな"], on: [], sens: "fille ; femme", ex: [["女の子", "おんなのこ", "petite fille"]] }
    ]
  },
  {
    id: "l2-cours7-8", lecon: 2, nom: "Leçon 2 — Cours 7 et 8",
    kanji: [
      { k: "国", kun: ["くに"], on: ["コク", "ゴク"], sens: "pays", ex: [["私の国", "わたしのくに", "mon pays"], ["中国", "ちゅうごく", "Chine"]] },
      { k: "町", kun: ["まち"], on: [], sens: "ville ; quartier", ex: [["私の町", "わたしのまち", "ma ville"]] },
      { k: "私", kun: ["わたし"], on: [], sens: "je ; moi", ex: [["私の名前", "わたしのなまえ", "mon prénom"]] }
    ]
  },
  {
    id: "l2-cours9-10", lecon: 2, nom: "Leçon 2 — Cours 9 et 10",
    kanji: [
      { k: "大", kun: ["おお(きい)"], on: ["ダイ"], sens: "grand", ex: [["大きい", "おおきい", "grand"], ["大事", "だいじ", "important"]] },
      { k: "小", kun: ["ちい(さい)"], on: ["ショウ"], sens: "petit", ex: [["小さい", "ちいさい", "petit"], ["小事", "しょうじ", "peu important"]] },
      { k: "高", kun: ["たか(い)"], on: ["コウ"], sens: "cher ; élevé ; haut", ex: [["高い", "たかい", "haut"], ["高校", "こうこう", "lycée"]] },
      { k: "新", kun: ["あたら(しい)"], on: ["シン"], sens: "neuf ; nouveau ; frais", ex: [["新しい", "あたらしい", "nouveau"], ["新聞", "しんぶん", "journal"]] },
      { k: "古", kun: ["ふる(い)"], on: [], sens: "vieux ; ancien", ex: [["古い", "ふるい", "vieux"]] },
      { k: "長", kun: ["なが(い)"], on: ["チョウ"], sens: "long", ex: [["長い", "ながい", "long"]] }
    ]
  },
  {
    id: "l2-cours11", lecon: 2, nom: "Leçon 2 — Cours 11",
    kanji: [
      { k: "山", kun: ["やま"], on: ["サン"], sens: "montagne", ex: [["富士山", "ふじさん", "mont Fuji"]] },
      { k: "川", kun: ["かわ"], on: [], sens: "rivière", ex: [["川", "かわ", "rivière"]] },
      { k: "田", kun: ["た"], on: [], sens: "rizière", ex: [["田", "た", "rizière"]] },
      { k: "木", kun: ["き"], on: [], sens: "arbre", ex: [["木", "き", "arbre"]] },
      { k: "森", kun: ["もり"], on: [], sens: "forêt", ex: [["森", "もり", "forêt"]] }
    ]
  },
  {
    id: "l3-cours13", lecon: 3, nom: "Leçon 3 — Cours 13",
    kanji: [
      { k: "父", kun: ["ちち"], on: [], sens: "père ; (mon) père", ex: [["父", "ちち", "mon père"]] },
      { k: "母", kun: ["はは"], on: [], sens: "mère ; (ma) mère", ex: [["母", "はは", "ma mère"]] },
      { k: "子", kun: ["こ"], on: [], sens: "enfant", ex: [["子犬", "こいぬ", "chiot"]] }
    ]
  },
  {
    id: "l3-cours14", lecon: 3, nom: "Leçon 3 — Cours 14",
    kanji: [
      { k: "白", kun: ["しろ(い)"], on: [], sens: "blanc", ex: [["白い", "しろい", "blanc (adjectif)"]] },
      { k: "黒", kun: ["くろ(い)"], on: [], sens: "noir", ex: [["黒い", "くろい", "noir (adjectif)"]] },
      { k: "赤", kun: ["あか(い)"], on: [], sens: "rouge", ex: [["赤い", "あかい", "rouge (adjectif)"]] },
      { k: "青", kun: ["あお(い)"], on: [], sens: "bleu (vert)", ex: [["青い", "あおい", "bleu, parfois vert (adjectif)"]] }
    ]
  },
  {
    id: "l3-cours15", lecon: 3, nom: "Leçon 3 — Cours 15",
    kanji: [
      { k: "口", kun: ["くち"], on: [], sens: "bouche", ex: [["口", "くち", "bouche"]] },
      { k: "目", kun: ["め"], on: [], sens: "œil", ex: [["目", "め", "œil"]] },
      { k: "耳", kun: ["みみ"], on: [], sens: "oreille", ex: [["耳", "みみ", "oreille"]] },
      { k: "手", kun: ["て"], on: [], sens: "main", ex: [["手", "て", "main"]] },
      { k: "足", kun: ["あし"], on: [], sens: "pied ; jambe", ex: [["足", "あし", "pied ; jambe"]] }
    ]
  }
];
