// Particules à trous (leçons 1 à 3) : は, の, も, が, と, か.
// Dans les phrases, [x] marque une particule qui peut devenir un trou, (x) une particule affichée
// mais jamais en trou (là où une autre particule serait aussi correcte, ex. 母の髪 / 母は髪).
// La traduction française lève les doutes (« aussi » → も).
// jp et kana ont les mêmes marques, dans le même ordre.
window.PARTICULES = {
  liste: ["は", "の", "も", "が", "と", "か"],
  regles: {
    "は": "は marque le thème de la phrase (« en ce qui concerne… »). Elle s'écrit は mais se prononce « wa ».",
    "の": "の relie deux noms : l'appartenance (私の名前) ou la nature (日本語の本).",
    "も": "も veut dire « aussi » : elle remplace は.",
    "が": "が s'emploie avec います (兄がいます), avec une partie du corps (髪が長いです), et ですが veut dire « mais ».",
    "と": "と relie deux noms : « et ».",
    "か": "か à la fin de la phrase en fait une question."
  },
  phrases: [
    // Leçon 1 (cours 2 à 4)
    { jp: "私[は]ソフィーです。", kana: "わたし[は]ソフィーです。", fr: "Je suis Sophie.", lecon: 1 },
    { jp: "あなた[は]フランス人です[か]。", kana: "あなた[は]フランスじんです[か]。", fr: "Es-tu Français(e) ?", lecon: 1 },
    { jp: "あなた[は]田中さんです[か]。", kana: "あなた[は]たなかさんです[か]。", fr: "Êtes-vous Monsieur Tanaka ?", lecon: 1 },
    { jp: "田中さん[は]日本人です。", kana: "たなかさん[は]にほんじんです。", fr: "M. Tanaka est japonais.", lecon: 1 },
    { jp: "私[は]学生です。", kana: "わたし[は]がくせいです。", fr: "Je suis étudiant(e).", lecon: 1 },
    { jp: "あなた[も]学生です[か]。", kana: "あなた[も]がくせいです[か]。", fr: "Toi aussi, tu es étudiant(e) ?", lecon: 1 },
    { jp: "私[も]学生です。", kana: "わたし[も]がくせいです。", fr: "Moi aussi, je suis étudiant(e).", lecon: 1 },
    { jp: "キムさん[は]東大[の]学生です。", kana: "キムさん[は]とうだい[の]がくせいです。", fr: "Kim est étudiante de Tôdai.", lecon: 1 },
    { jp: "トヨタ[の]社員です[か]。", kana: "トヨタ[の]しゃいんです[か]。", fr: "Est-il employé de Toyota ?", lecon: 1 },
    { jp: "スミスさん[は]英語[の]先生です。", kana: "スミスさん[は]えいご[の]せんせいです。", fr: "M. Smith est professeur d'anglais.", lecon: 1 },
    { jp: "私[の]名前[は]ソフィーです。", kana: "わたし[の]なまえ[は]ソフィーです。", fr: "Mon nom est Sophie.", lecon: 1 },
    { jp: "私(は)フランス人です。マリアさん[も]フランス人です。", kana: "わたし(は)フランスじんです。マリアさん[も]フランスじんです。", fr: "Je suis français(e). Maria aussi est française.", lecon: 1 },
    { jp: "私[は]日本人じゃありません。", kana: "わたし[は]にほんじんじゃありません。", fr: "Je ne suis pas japonais(e).", lecon: 1 },
    { jp: "田中さん[は]先生です[か]。", kana: "たなかさん[は]せんせいです[か]。", fr: "M. Tanaka est-il professeur ?", lecon: 1 },
    { jp: "私[の]先生[は]日本人です。", kana: "わたし[の]せんせい[は]にほんじんです。", fr: "Mon professeur est japonais.", lecon: 1 },
    // Leçon 2 (cours 6 à 12)
    { jp: "これ[は]本です。", kana: "これ[は]ほんです。", fr: "Ceci est un livre.", lecon: 2 },
    { jp: "この本[は]日本語[の]本です。", kana: "このほん[は]にほんご[の]ほんです。", fr: "Ce livre est un livre de japonais.", lecon: 2 },
    { jp: "その傘[は]先生[の]傘です。", kana: "そのかさ[は]せんせい[の]かさです。", fr: "Ce parapluie est celui du professeur.", lecon: 2 },
    { jp: "あれ[は]何です[か]。", kana: "あれ[は]なんです[か]。", fr: "Qu'est-ce que c'est, là-bas ?", lecon: 2 },
    { jp: "これ[は]何[の]本です[か]。", kana: "これ[は]なん[の]ほんです[か]。", fr: "C'est un livre de quoi ?", lecon: 2 },
    { jp: "あなた[の]辞書[は]どれです[か]。", kana: "あなた[の]じしょ[は]どれです[か]。", fr: "Lequel est ton dictionnaire ?", lecon: 2 },
    { jp: "私[の]町[は]大きいです。", kana: "わたし[の]まち[は]おおきいです。", fr: "Ma ville est grande.", lecon: 2 },
    { jp: "パリ[は]有名な町です。", kana: "パリ[は]ゆうめいなまちです。", fr: "Paris est une ville célèbre.", lecon: 2 },
    { jp: "東京[も]大きい町です。", kana: "とうきょう[も]おおきいまちです。", fr: "Tôkyô aussi est une grande ville.", lecon: 2 },
    { jp: "奈良[は]静かな町です。", kana: "なら[は]しずかなまちです。", fr: "Nara est une ville calme.", lecon: 2 },
    { jp: "京都[は]どんな町です[か]。", kana: "きょうと[は]どんなまちです[か]。", fr: "Kyôto, c'est quel genre de ville ?", lecon: 2 },
    { jp: "日本[は]どうです[か]。", kana: "にほん[は]どうです[か]。", fr: "Comment trouvez-vous le Japon ?", lecon: 2 },
    { jp: "パリ(は)有名な町です[が]、汚いです。", kana: "パリ(は)ゆうめいなまちです[が]、きたないです。", fr: "Paris est une ville célèbre, mais elle est sale.", lecon: 2 },
    // Leçon 3 (cours 13 à 15)
    { jp: "私(は)兄[と]妹[が]います。", kana: "わたし(は)あに[と]いもうと[が]います。", fr: "J'ai un grand frère et une petite sœur.", lecon: 3 },
    { jp: "父(は)兄(が)一人[と]弟[が]二人います。", kana: "ちち(は)あに(が)ひとり[と]おとうと[が]ふたりいます。", fr: "Mon père a un frère aîné et deux frères cadets.", lecon: 3 },
    { jp: "私[は]兄[が]一人います。", kana: "わたし[は]あに[が]ひとりいます。", fr: "J'ai un grand frère.", lecon: 3 },
    { jp: "母[は]妹[が]二人います。", kana: "はは[は]いもうと[が]ふたりいます。", fr: "Ma mère a deux petites sœurs.", lecon: 3 },
    { jp: "田中さん[は]兄弟[が]います[か]。", kana: "たなかさん[は]きょうだい[が]います[か]。", fr: "Monsieur Tanaka, avez-vous des frères et sœurs ?", lecon: 3 },
    { jp: "家族[は]何人です[か]。", kana: "かぞく[は]なんにんです[か]。", fr: "Ta famille, c'est combien de personnes ?", lecon: 3 },
    { jp: "私[の]家族[は]四人です。", kana: "わたし[の]かぞく[は]よにんです。", fr: "Nous sommes quatre dans ma famille.", lecon: 3 },
    { jp: "父[と]母[と]兄[と]私です。", kana: "ちち[と]はは[と]あに[と]わたしです。", fr: "Mon père, ma mère, mon grand frère et moi.", lecon: 3 },
    { jp: "兄[と]私[は]学生です。", kana: "あに[と]わたし[は]がくせいです。", fr: "Mon grand frère et moi sommes étudiants.", lecon: 3 },
    { jp: "私[の]兄[は]先生です。", kana: "わたし[の]あに[は]せんせいです。", fr: "Mon grand frère est professeur.", lecon: 3 },
    { jp: "私[は]一人っ子です。", kana: "わたし[は]ひとりっこです。", fr: "Je suis enfant unique.", lecon: 3 },
    { jp: "私[は]猫[が]二匹います。", kana: "わたし[は]ねこ[が]にひきいます。", fr: "J'ai deux chats.", lecon: 3 },
    { jp: "あなた[も]猫[が]います[か]。", kana: "あなた[も]ねこ[が]います[か]。", fr: "Toi aussi, tu as un chat ?", lecon: 3 },
    { jp: "子供[が]います。", kana: "こども[が]います。", fr: "Il y a un enfant.", lecon: 3 },
    { jp: "母(は)髪[が]長いです。", kana: "はは(は)かみ[が]ながいです。", fr: "Ma mère a les cheveux longs.", lecon: 3 },
    { jp: "田中さん(は)背[が]高いです。", kana: "たなかさん(は)せ[が]たかいです。", fr: "M. Tanaka est grand.", lecon: 3 },
    { jp: "弟(は)とても頭[が]いいです。", kana: "おとうと(は)とてもあたま[が]いいです。", fr: "Mon petit frère est très intelligent.", lecon: 3 },
    { jp: "私[の]猫(は)足[が]短いです。", kana: "わたし[の]ねこ(は)あし[が]みじかいです。", fr: "Mon chat est court sur pattes.", lecon: 3 },
    { jp: "姉[も]背[が]高いです。", kana: "あね[も]せ[が]たかいです。", fr: "Ma grande sœur aussi est grande.", lecon: 3 }
  ],
  // Lectures des mots de ces phrases qui ne sont pas ailleurs dans les données (pour les furigana).
  mots: [["東大", "とうだい"], ["社員", "しゃいん"], ["英語", "えいご"], ["名前", "なまえ"], ["子供", "こども"], ["兄弟", "きょうだい"], ["背", "せ"], ["何人", "なんにん"], ["四人", "よにん"], ["一人", "ひとり"], ["二人", "ふたり"]]
};
