const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../../js/logique.js");
const { chargerDonnees, hasardFixe } = require("./aide");

// Vrai si chaque morceau de `reponse` est disponible autant de fois que nécessaire dans `tuiles`.
function constructible(reponse, tuiles) {
  const stock = new Map();
  for (const x of tuiles) stock.set(x, (stock.get(x) || 0) + 1);
  return reponse.every(r => { const n = stock.get(r) || 0; stock.set(r, n - 1); return n > 0; });
}


test.describe("melanger", () => {
  test.it("garde les mêmes éléments sans modifier l'original", () => {
    const original = [1, 2, 3, 4, 5, 6];
    const copie = original.slice();
    const m = L.melanger(original, hasardFixe());
    assert.deepEqual(original, copie);
    assert.deepEqual(m.slice().sort(), copie);
  });

  test.it("fonctionne sur une liste vide ou d'un élément", () => {
    assert.deepEqual(L.melanger([]), []);
    assert.deepEqual(L.melanger(["a"]), ["a"]);
  });
});

test.describe("difficulte / enregistrer", () => {
  test.it("un élément jamais vu vaut 0,5", () => {
    assert.equal(L.difficulte(undefined), 0.5);
  });

  test.it("rater augmente la difficulté, réussir la baisse", () => {
    const rate = L.enregistrer(undefined, false);
    const su = L.enregistrer(undefined, true);
    assert.deepEqual(rate, { vu: 1, rate: 1 });
    assert.deepEqual(su, { vu: 1, rate: 0 });
    assert.ok(L.difficulte(rate) > 0.5);
    assert.ok(L.difficulte(su) < 0.5);
  });

  test.it("enregistrer ne modifie pas la statistique d'origine", () => {
    const s = { vu: 2, rate: 1 };
    L.enregistrer(s, false);
    assert.deepEqual(s, { vu: 2, rate: 1 });
  });
});

test.describe("trierParDifficulte", () => {
  test.it("sans hasard, les éléments les plus ratés passent en premier", () => {
    const stats = { a: { vu: 10, rate: 0 }, b: { vu: 10, rate: 9 }, c: undefined };
    const ordre = L.trierParDifficulte(["a", "b", "c"], e => stats[e], () => 0);
    assert.deepEqual(ordre, ["b", "c", "a"]);
  });
});

test.describe("completer", () => {
  test.it("coupe une liste trop longue", () => {
    assert.deepEqual(L.completer([1, 2, 3, 4], 2, [9]), [1, 2]);
  });
  test.it("complète une liste trop courte avec la réserve", () => {
    assert.deepEqual(L.completer([1, 2], 5, [7, 8]), [1, 2, 7, 8, 7]);
  });
  test.it("ne boucle pas si la réserve est vide", () => {
    assert.deepEqual(L.completer([1], 3, []), [1]);
  });
});

test.describe("choisirDistracteurs", () => {
  const val = x => x.r;

  test.it("ne propose jamais la bonne réponse ni deux fois la même", () => {
    const cible = { r: "ji" };
    const candidats = [{ r: "ji" }, { r: "zu" }, { r: "zu" }, { r: "da" }, { r: "de" }, { r: "do" }];
    const d = L.choisirDistracteurs(cible, candidats, val, 3);
    assert.deepEqual(d.map(val), ["zu", "da", "de"]);
  });

  test.it("renvoie moins de choix s'il n'y a pas assez de candidats", () => {
    assert.equal(L.choisirDistracteurs({ r: "a" }, [{ r: "a" }, { r: "i" }], val, 3).length, 1);
  });

  test.it("piège じ/ぢ : avec les vrais kana, ぢ n'est jamais proposé contre じ", () => {
    const { KANA } = chargerDonnees("data/kana.js");
    const tous = KANA.flatMap(g => g.kana);
    const ji = tous.find(k => k.hira === "じ");
    for (let essai = 0; essai < 50; essai++) {
      const d = L.choisirDistracteurs(ji, L.melanger(tous), val, 3);
      assert.equal(d.length, 3);
      assert.ok(d.every(k => k.r !== "ji"), d.map(k => k.hira).join(","));
    }
  });
});

test.describe("rōmaji tapé", () => {
  const shi = { r: "shi", alt: ["si"] };
  const n = { r: "n", alt: ["nn"] };

  test.it("accepte la lecture Hepburn et les variantes", () => {
    assert.ok(L.romajiAccepte(shi, "shi"));
    assert.ok(L.romajiAccepte(shi, "si"));
    assert.ok(L.romajiAccepte(n, "nn"));
  });

  test.it("ignore majuscules, espaces et signes", () => {
    assert.ok(L.romajiAccepte(shi, "  SHI "));
    assert.ok(L.romajiAccepte(shi, "shi!"));
    assert.equal(L.normaliserRomaji(" Tsu-"), "tsu");
  });

  test.it("refuse une mauvaise lecture ou une réponse vide", () => {
    assert.ok(!L.romajiAccepte(shi, "chi"));
    assert.ok(!L.romajiAccepte(shi, ""));
    assert.ok(!L.romajiAccepte(shi, "  "));
    assert.ok(!L.romajiAccepte({ r: "ka", alt: [] }, "kaa"));
  });

  test.it("tous les kana des données acceptent leur propre lecture et leurs variantes", () => {
    const { KANA } = chargerDonnees("data/kana.js");
    for (const k of KANA.flatMap(g => g.kana)) {
      assert.ok(L.romajiAccepte(k, k.r), k.hira);
      for (const a of k.alt) assert.ok(L.romajiAccepte(k, a), `${k.hira} / ${a}`);
    }
  });
});

test.describe("lectures de kanji", () => {
  const dai = { k: "大", kun: ["おお(きい)"], on: ["ダイ"] };
  const ichi = { k: "一", kun: [], on: ["イチ"] };

  test.it("affiche kun puis on", () => {
    assert.equal(L.lecturesKanji(dai), "おお(きい) · ダイ");
    assert.equal(L.lecturesKanji(ichi), "イチ");
  });

  test.it("prononce la première lecture sans parenthèses", () => {
    assert.equal(L.lectureAPrononcer(dai), "おおきい");
    assert.equal(L.lectureAPrononcer(ichi), "イチ");
  });

  test.it("ne garde que la première de plusieurs lectures", () => {
    assert.equal(L.premiereLecture("なな・しち"), "なな");
    assert.equal(L.premiereLecture("ねこ"), "ねこ");
  });
});

test.describe("memory", () => {
  const mots = [
    { jp: "猫", kana: "ねこ", fr: "Chat" },
    { jp: "うさぎ", kana: "うさぎ", fr: "Lapin" },
    { jp: "私は日本人です。", kana: "わたしはにほんじんです。", fr: "Je suis Japonais(e)." },
    { jp: "ありがとうございます", kana: "ありがとうございます", fr: "Merci beaucoup" },
    { jp: "カッコイイ", kana: "カッコイイ", fr: "Cool, stylé" }
  ];

  test.it("écarte les phrases et les mots trop longs", () => {
    assert.deepEqual(L.motsPourMemory(mots, "vocab").map(m => m.jp), ["猫", "うさぎ", "カッコイイ"]);
  });

  test.it("en mode lecture, ne garde que les mots écrits avec un kanji", () => {
    assert.deepEqual(L.motsPourMemory(mots, "lecture").map(m => m.jp), ["猫"]);
  });

  test.it("ne met jamais deux cartes au texte identique", () => {
    const candidats = [
      { a: "私", b: "Je, moi" },
      { a: "私", b: "Je (formel)" },   // même recto
      { a: "僕", b: "Je, moi" },        // même verso
      { a: "猫", b: "Chat" },
      { a: "犬", b: "Chien" }
    ];
    const p = L.selectionnerPaires(candidats, 10);
    assert.deepEqual(p.map(x => x.a), ["私", "猫", "犬"]);
    const textes = p.flatMap(x => [x.a, x.b]);
    assert.equal(new Set(textes).size, textes.length);
    assert.deepEqual(p.map(x => x.id), [0, 1, 2]);
  });

  test.it("avec les vraies données, on peut toujours faire 10 paires par leçon", () => {
    const { VOCABULAIRE } = chargerDonnees("data/vocabulaire.js");
    for (const l of VOCABULAIRE) {
      for (const type of ["vocab", "lecture"]) {
        const utilisables = L.motsPourMemory(l.mots, type);
        const candidats = utilisables.map(m => ({ a: m.jp, b: type === "lecture" ? m.kana : m.fr }));
        assert.ok(L.selectionnerPaires(candidats, 10).length === 10, `leçon ${l.lecon}, ${type}`);
      }
    }
  });

  test.it("record : moins de coups, puis moins de temps", () => {
    assert.ok(L.estNouveauRecord(undefined, 20, 60));
    assert.ok(L.estNouveauRecord({ coups: 12, secondes: 60 }, 10, 90));
    assert.ok(L.estNouveauRecord({ coups: 12, secondes: 60 }, 12, 50));
    assert.ok(!L.estNouveauRecord({ coups: 12, secondes: 60 }, 12, 60));
    assert.ok(!L.estNouveauRecord({ coups: 12, secondes: 60 }, 13, 10));
  });

  test.it("formate le temps en minutes:secondes", () => {
    assert.equal(L.formatTemps(0), "0:00");
    assert.equal(L.formatTemps(65), "1:05");
    assert.equal(L.formatTemps(600.7), "10:00");
  });
});

test.describe("flashcards", () => {
  test.it("une carte ratée revient 3 à 5 cartes plus loin, ou à la fin si la série est courte", () => {
    assert.equal(L.positionCarteRatee(20, () => 0), 3);
    assert.equal(L.positionCarteRatee(20, () => 0.99), 5);
    assert.equal(L.positionCarteRatee(1, () => 0.5), 1);
    assert.equal(L.positionCarteRatee(0, () => 0.5), 0);
  });
});

test.describe("compteurs", () => {
  const { COMPTEURS, CHIFFRES } = chargerDonnees("data/compteurs.js");
  const hiki = COMPTEURS.find(c => c.k === "匹");
  const wa = COMPTEURS.find(c => c.k === "羽");
  const nin = COMPTEURS.find(c => c.k === "人");

  test.it("donne la lecture du tableau, et refuse un nombre hors tableau", () => {
    assert.equal(L.lectureCompteur(hiki, 3), "さんびき");
    assert.equal(L.lectureCompteur(nin, 1), "ひとり");
    assert.throws(() => L.lectureCompteur(hiki, 0), RangeError);
    assert.throws(() => L.lectureCompteur(hiki, 11), RangeError);
  });

  test.it("repère les lectures irrégulières", () => {
    assert.equal(L.lectureNaive(hiki, 3, CHIFFRES), "さんひき");
    assert.ok(L.estIrreguliere(hiki, 3, CHIFFRES));
    assert.ok(!L.estIrreguliere(hiki, 2, CHIFFRES));
    assert.ok(L.estIrreguliere(wa, 6, CHIFFRES));
    assert.ok(!L.estIrreguliere(wa, 1, CHIFFRES));
    assert.ok(L.estIrreguliere(nin, 1, CHIFFRES));
  });

  test.it("les pièges commencent par la lecture naïve et ne contiennent jamais la bonne réponse", () => {
    for (const c of COMPTEURS) {
      for (let n = 1; n <= 10; n++) {
        const pieges = L.piegesCompteur(c, n, CHIFFRES);
        assert.ok(!pieges.includes(L.lectureCompteur(c, n)), `${c.k} ${n}`);
        assert.equal(new Set(pieges).size, pieges.length, `${c.k} ${n} : doublon`);
        if (L.estIrreguliere(c, n, CHIFFRES)) assert.equal(pieges[0], L.lectureNaive(c, n, CHIFFRES), `${c.k} ${n}`);
      }
    }
  });

  test.it("aucun piège impossible en japonais (っ devant わ, に, ひ…)", () => {
    for (const c of COMPTEURS) {
      for (let n = 1; n <= 10; n++) {
        for (const p of L.piegesCompteur(c, n, CHIFFRES)) {
          assert.ok(!/っ[^かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(p), `${c.k} ${n} : ${p}`);
        }
      }
    }
  });

  test.it("exemples de pièges attendus", () => {
    assert.ok(L.piegesCompteur(hiki, 1, CHIFFRES).includes("いちひき"));
    assert.ok(L.piegesCompteur(wa, 3, CHIFFRES).includes("さんわ"));
    assert.ok(L.piegesCompteur(nin, 2, CHIFFRES).includes("ににん"));
  });
});

test.describe("révision du jour", () => {
  test.it("donne la date du jour au format AAAA-MM-JJ, en heure locale", () => {
    assert.equal(L.dateDuJour(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
    assert.equal(L.dateDuJour(new Date(2026, 11, 31, 0, 1)), "2026-12-31");
  });

  test.it("compte les jours entre deux dates, y compris d'une année à l'autre et au changement d'heure", () => {
    assert.equal(L.joursEntre("2026-12-03", "2026-12-04"), 1);
    assert.equal(L.joursEntre("2026-12-31", "2027-01-01"), 1);
    assert.equal(L.joursEntre("2026-03-28", "2026-03-30"), 2);
    assert.equal(L.joursEntre("2026-12-04", "2026-12-03"), -1);
  });

  test.it("série : premier jour, jour suivant, même jour, jour sauté", () => {
    const j1 = L.majSerie(null, "2026-12-03");
    assert.deepEqual(j1, { dernier: "2026-12-03", serie: 1 });
    const j2 = L.majSerie(j1, "2026-12-04");
    assert.deepEqual(j2, { dernier: "2026-12-04", serie: 2 });
    assert.deepEqual(L.majSerie(j2, "2026-12-04"), j2, "deux révisions le même jour comptent pour un jour");
    assert.deepEqual(L.majSerie(j2, "2026-12-06"), { dernier: "2026-12-06", serie: 1 }, "un jour sauté remet à 1");
  });

  test.it("série affichée : gardée jusqu'au lendemain, perdue ensuite", () => {
    const etat = { dernier: "2026-12-03", serie: 5 };
    assert.equal(L.serieEnCours(etat, "2026-12-03"), 5);
    assert.equal(L.serieEnCours(etat, "2026-12-04"), 5);
    assert.equal(L.serieEnCours(etat, "2026-12-05"), 0);
    assert.equal(L.serieEnCours(null, "2026-12-05"), 0);
  });

  test.it("repartir pioche tour à tour dans chaque sujet", () => {
    assert.deepEqual(L.repartir([[1, 2, 3, 4], ["a"], ["x", "y"]], 6), [1, "a", "x", 2, "y", 3]);
    assert.deepEqual(L.repartir([[1, 2], []], 5), [1, 2], "s'arrête quand tout est épuisé");
    assert.deepEqual(L.repartir([], 3), []);
  });

  test.it("repartir ne modifie pas les listes données", () => {
    const a = [1, 2, 3];
    L.repartir([a], 2);
    assert.deepEqual(a, [1, 2, 3]);
  });

  test.it("« à revoir » : raté et pas encore rattrapé", () => {
    assert.ok(!L.estARevoir(undefined), "jamais vu");
    assert.ok(!L.estARevoir({ vu: 3, rate: 0 }), "toujours réussi");
    assert.ok(L.estARevoir({ vu: 1, rate: 1 }));
    assert.ok(L.estARevoir({ vu: 3, rate: 1 }));
    assert.ok(!L.estARevoir({ vu: 6, rate: 1 }), "rattrapé depuis");
  });
});

test.describe("famille", () => {
  const { FAMILLE } = chargerDonnees("data/famille.js");
  const soeur = FAMILLE.find(m => m.id === "grande-soeur");

  test.it("les 4 choix : la bonne forme, la même personne dans l'autre registre, deux autres membres", () => {
    for (const registre of ["moi", "vous"]) {
      for (let essai = 0; essai < 30; essai++) {
        const choix = L.choixFamille(soeur, registre, FAMILLE);
        assert.equal(choix.length, 4);
        assert.equal(choix.filter(c => c.juste).length, 1);
        const bonne = choix.find(c => c.juste);
        assert.equal(bonne.membre, soeur);
        assert.equal(bonne.registre, registre);
        assert.ok(choix.some(c => c.membre === soeur && c.registre === L.autreRegistre(registre)), "le piège de registre est là");
        const mots = choix.map(c => c.membre[c.registre].jp);
        assert.equal(new Set(mots).size, 4, mots.join(","));
      }
    }
  });

  test.it("fonctionne même avec seulement trois membres", () => {
    const trois = FAMILLE.slice(0, 3);
    const choix = L.choixFamille(trois[0], "moi", trois);
    assert.equal(choix.length, 4);
  });

  test.it("tutoie : ma → ta, mon → ton, mes → tes", () => {
    assert.equal(L.tutoyer("ma grande sœur"), "ta grande sœur");
    assert.equal(L.tutoyer("mon cousin / ma cousine"), "ton cousin / ta cousine");
    assert.equal(L.tutoyer("mes parents"), "tes parents");
    assert.equal(L.tutoyer("maman"), "maman");
  });

  test.it("autreRegistre inverse moi et vous", () => {
    assert.equal(L.autreRegistre("moi"), "vous");
    assert.equal(L.autreRegistre("vous"), "moi");
  });
});

test.describe("adjectifs au négatif", () => {
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");
  const tous = ADJECTIFS.flatMap(l => l.adjectifs);
  const adj = jp => tous.find(a => a.jp === jp);

  test.it("applique les règles du cours 10", () => {
    assert.equal(L.negatifAdjectif(adj("小さい")), "小さくないです");
    assert.equal(L.negatifAdjectif(adj("小さい"), "kana"), "ちいさくないです");
    assert.equal(L.negatifAdjectif(adj("静か")), "静かじゃありません");
    assert.equal(L.negatifAdjectif(adj("きれい")), "きれいじゃありません");
    assert.equal(L.negatifAdjectif(adj("有名"), "kana"), "ゆうめいじゃありません");
  });

  test.it("いい → よくないです (exception)", () => {
    assert.equal(L.negatifAdjectif(adj("いい")), "よくないです");
    assert.equal(L.negatifAdjectif(adj("いい"), "kana"), "よくないです");
  });

  test.it("l'affirmatif ajoute です", () => {
    assert.equal(L.affirmatifAdjectif(adj("静か")), "静かです");
    assert.equal(L.affirmatifAdjectif(adj("大きい"), "kana"), "おおきいです");
  });

  test.it("les pièges ne contiennent jamais une forme correcte (même hors programme, comme 〜ではありません)", () => {
    for (const a of tous) {
      for (const champ of ["jp", "kana"]) {
        const pieges = L.piegesNegatif(a, champ);
        assert.ok(pieges.length >= 3, `${a.jp} : seulement ${pieges.length} pièges`);
        const correctes = L.negationsCorrectes(a, champ);
        for (const p of pieges) assert.ok(!correctes.includes(p), `${a.jp} : « ${p} » est correct`);
        assert.equal(new Set(pieges).size, pieges.length, `${a.jp} : doublon`);
      }
    }
  });

  test.it("le piège principal est présent : appliquer la règle de l'autre famille", () => {
    assert.ok(L.piegesNegatif(adj("大きい")).includes("大きいじゃありません"));
    assert.ok(L.piegesNegatif(adj("きれい")).includes("きれくないです"));
    assert.ok(L.piegesNegatif(adj("いい")).includes("いくないです"));
  });

  test.it("les étiquettes permettent de construire la bonne réponse, et seulement avec les étiquettes données", () => {
    for (const a of tous) {
      for (const champ of ["jp", "kana"]) {
        const { reponse, tuiles } = L.morceauxNegatif(a, champ);
        assert.equal(reponse.join(""), L.negatifAdjectif(a, champ), a.jp);
        assert.ok(constructible(reponse, tuiles), `${a.jp} : impossible à construire avec ${tuiles.join("・")}`);
      }
    }
  });

  test.it("les étiquettes ne trahissent pas la famille : le い final est toujours séparé", () => {
    const kirei = L.morceauxNegatif(adj("きれい"), "kana").tuiles;
    const chiisai = L.morceauxNegatif(adj("小さい"), "kana").tuiles;
    assert.ok(kirei.includes("きれ") && kirei.includes("い"));
    assert.ok(chiisai.includes("ちいさ") && chiisai.includes("い"));
  });
});

test.describe("relier deux adjectifs", () => {
  const { ADJECTIFS, ADJECTIFS_CONTRAIRES } = chargerDonnees("data/adjectifs.js");
  const tous = ADJECTIFS.flatMap(l => l.adjectifs);
  const adj = jp => tous.find(a => a.jp === jp);
  const paris = { jp: "パリ", kana: "パリ", fr: "Paris" };
  const nara = { jp: "奈良", kana: "なら", fr: "Nara" };

  test.it("forme de liaison : くて pour les adjectifs en い, で pour ceux en な, よくて pour いい", () => {
    assert.equal(L.formeTe(adj("煩い")), "煩くて");
    assert.equal(L.formeTe(adj("煩い"), "kana"), "うるさくて");
    assert.equal(L.formeTe(adj("静か")), "静かで");
    assert.equal(L.formeTe(adj("きれい")), "きれいで");
    assert.equal(L.formeTe(adj("いい")), "よくて");
  });

  test.it("reproduit les exemples du cours 12", () => {
    assert.equal(L.phraseLiee(paris, adj("煩い"), adj("汚い")), "パリは煩くて、汚いです。");
    assert.equal(L.phraseLiee(paris, adj("有名"), adj("汚い")), "パリは有名ですが、汚いです。");
    assert.equal(L.phraseLiee(nara, adj("静か"), adj("きれい")), "奈良は静かで、きれいです。");
    assert.equal(L.phraseLiee(nara, adj("静か"), adj("きれい"), "kana"), "ならはしずかで、きれいです。");
  });

  test.it("liaison attendue selon les connotations", () => {
    assert.equal(L.liaisonAttendue(adj("煩い"), adj("汚い")), "te");
    assert.equal(L.liaisonAttendue(adj("きれい"), adj("おしゃれ")), "te");
    assert.equal(L.liaisonAttendue(adj("有名"), adj("汚い")), "ga");
    assert.equal(L.liaisonAttendue(adj("汚い"), adj("有名")), "ga");
  });

  test.it("pièges : jamais la bonne phrase, jamais « そして » quand c'est correct, et au moins 3", () => {
    const paires = L.pairesAdjectifs(tous, ADJECTIFS_CONTRAIRES);
    for (const [a, b] of paires) {
      for (const champ of ["jp", "kana"]) {
        const juste = L.phraseLiee(paris, a, b, champ);
        const pieges = L.piegesPhraseLiee(paris, a, b, champ);
        assert.ok(pieges.length >= 3, `${a.jp}/${b.jp} : ${pieges.length} pièges`);
        assert.ok(!pieges.includes(juste), `${a.jp}/${b.jp}`);
        if (L.liaisonAttendue(a, b) === "te") {
          assert.ok(!pieges.some(p => p.includes("そして")), `${a.jp}/${b.jp} : そして est correct ici`);
        }
      }
    }
  });

  test.it("avec des connotations opposées, くて/で et そして sont des pièges", () => {
    const pieges = L.piegesPhraseLiee(paris, adj("有名"), adj("汚い"));
    assert.ok(pieges.includes("パリは有名で、汚いです。"));
    assert.ok(pieges.includes("パリは有名です。そして汚いです。"));
  });

  test.it("les étiquettes reconstituent la bonne phrase, pour toutes les paires", () => {
    for (const [a, b] of L.pairesAdjectifs(tous, ADJECTIFS_CONTRAIRES)) {
      for (const champ of ["jp", "kana"]) {
        const { reponse, tuiles } = L.morceauxPhraseLiee(paris, a, b, champ);
        assert.equal(reponse.join(""), L.phraseLiee(paris, a, b, champ), `${a.jp}/${b.jp}`);
        assert.ok(constructible(reponse, tuiles), `${a.jp}/${b.jp} : impossible à construire avec ${tuiles.join("・")}`);
      }
    }
  });

  test.it("paires : connotation connue, pas de contradiction, pas deux fois le même sens", () => {
    const paires = L.pairesAdjectifs(tous, ADJECTIFS_CONTRAIRES);
    const cles = new Set(paires.map(([a, b]) => a.jp + "|" + b.jp));
    assert.ok(paires.length > 100);
    assert.ok(paires.every(([a, b]) => a.conno && b.conno && a !== b));
    assert.ok(!cles.has("静か|にぎやか") && !cles.has("にぎやか|静か"));
    assert.ok(!cles.has("きれい|汚い") && !cles.has("汚い|きれい"));
    assert.ok(!cles.has("優しい|親切"), "deux fois « gentil »");
    assert.ok(cles.has("有名|汚い"));
  });
});

test.describe("あまり + négatif", () => {
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");
  const tous = ADJECTIFS.flatMap(l => l.adjectifs);
  const adj = jp => tous.find(a => a.jp === jp);
  const ville = { jp: "この町", kana: "このまち", fr: "Cette ville" };

  test.it("reproduit les exemples du cours 10", () => {
    assert.equal(L.phraseAmari(ville, adj("大きい")), "この町はあまり大きくないです。");
    assert.equal(L.phraseAmari(ville, adj("有名")), "この町はあまり有名じゃありません。");
    assert.equal(L.phraseAmari(ville, adj("いい")), "この町はあまりよくないです。");
    assert.equal(L.phraseAmari(ville, adj("静か"), "kana"), "このまちはあまりしずかじゃありません。");
  });

  test.it("les deux pièges du cours sont toujours en tête : あまり + affirmatif, puis négatif sans あまり", () => {
    for (const a of tous) {
      const [affirmatif, sansAmari] = L.piegesAmari(ville, a);
      assert.equal(affirmatif, `この町はあまり${L.affirmatifAdjectif(a)}。`, a.jp);
      assert.equal(sansAmari, `この町は${L.negatifAdjectif(a)}。`, a.jp);
    }
  });

  test.it("au moins 3 pièges, tous différents de la bonne phrase", () => {
    for (const a of tous) {
      for (const champ of ["jp", "kana"]) {
        const pieges = L.piegesAmari(ville, a, champ);
        assert.ok(pieges.length >= 3, a.jp);
        assert.ok(!pieges.includes(L.phraseAmari(ville, a, champ)), a.jp);
        assert.equal(new Set(pieges).size, pieges.length, a.jp);
      }
    }
  });
});

test.describe("étiquettes : cas du double い", () => {
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");
  const tous = ADJECTIFS.flatMap(l => l.adjectifs);
  const adj = jp => tous.find(a => a.jp === jp);
  test.it("いいですが : les deux い sont disponibles", () => {
    const { reponse, tuiles } = L.morceauxPhraseLiee({ jp: "パリ", kana: "パリ" }, adj("いい"), adj("汚い"), "kana");
    assert.deepEqual(reponse.slice(1, 4), ["い", "い", "ですが"]);
    assert.equal(tuiles.filter(x => x === "い").length, 2);
    assert.ok(constructible(reponse, tuiles));
  });
});

test.describe("adjectif devant un nom", () => {
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");
  const tous = ADJECTIFS.flatMap(l => l.adjectifs);
  const adj = jp => tous.find(a => a.jp === jp);
  const machi = { jp: "町", kana: "まち", fr: "quartier" };
  const kuni = { jp: "国", kana: "くに", fr: "pays" };
  const hito = { jp: "人", kana: "ひと", fr: "quelqu'un" };

  test.it("reproduit les exemples du cours 9", () => {
    assert.equal(L.adjectifDevantNom(adj("大きい"), machi), "大きい町");
    assert.equal(L.adjectifDevantNom(adj("小さい"), kuni), "小さい国");
    assert.equal(L.adjectifDevantNom(adj("にぎやか"), machi), "にぎやかな町");
    assert.equal(L.adjectifDevantNom(adj("静か"), machi, "kana"), "しずかなまち");
    assert.equal(L.adjectifDevantNom(adj("安全"), kuni), "安全な国");
  });

  test.it("な seulement pour les adjectifs en な, y compris les pièges きれい et 有名", () => {
    for (const a of tous) assert.equal(L.besoinDeNa(a), a.type === "na", a.jp);
    assert.equal(L.adjectifDevantNom(adj("きれい"), machi), "きれいな町");
    assert.equal(L.adjectifDevantNom(adj("有名"), machi), "有名な町");
    assert.equal(L.adjectifDevantNom(adj("いい"), machi), "いい町");
  });

  test.it("traduit avec l'adjectif à la bonne place et l'élision", () => {
    assert.equal(L.francaisDevantNom(adj("大きい"), machi), "C'est un grand quartier.");
    assert.equal(L.francaisDevantNom(adj("静か"), machi), "C'est un quartier calme.");
    assert.equal(L.francaisDevantNom(adj("いい"), machi), "C'est un bon quartier.");
    assert.equal(L.francaisDevantNom(adj("親切"), hito), "C'est quelqu'un de gentil.");
    assert.equal(L.francaisDevantNom(adj("元気"), hito), "C'est quelqu'un d'énergique.");
  });
});

test.describe("どう / どんな", () => {
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");
  const { INTERROGATIFS } = chargerDonnees("data/interrogatifs.js");
  const tous = ADJECTIFS.flatMap(l => l.adjectifs);
  const adj = jp => tous.find(a => a.jp === jp);
  const { machi, kuni, hito } = INTERROGATIFS.noms;
  const theme = jp => INTERROGATIFS.themes.find(t => t.jp === jp);

  test.it("reproduit les questions du cours 12", () => {
    assert.equal(L.questionDou(theme("日本")), "日本はどうですか。");
    assert.equal(L.questionDonna(theme("京都"), machi), "京都はどんな町ですか。");
    assert.equal(L.questionDonna(theme("タイ"), kuni), "タイはどんな国ですか。");
    assert.equal(L.questionDonna(theme("田中さん"), hito), "田中さんはどんな人ですか。");
    assert.equal(L.questionDonna(theme("京都"), machi, "kana"), "きょうとはどんなまちですか。");
  });

  test.it("les questions fausses ne sont jamais une question correcte", () => {
    for (const t of INTERROGATIFS.themes) {
      const nom = INTERROGATIFS.noms[t.nom];
      const fausses = L.questionsFausses(t, nom);
      assert.ok(!fausses.includes(L.questionDou(t)) && !fausses.includes(L.questionDonna(t, nom)), t.jp);
      assert.ok(fausses.some(f => f.includes("どんなです")), "どんな sans nom");
      assert.ok(fausses.some(f => f.includes("どうな")), "どう devant un nom");
    }
  });

  test.it("réponse à どんな : adjectif devant le nom demandé", () => {
    assert.equal(L.reponseDonna(adj("静か"), machi), "静かな町です。");
    assert.equal(L.reponseDonna(adj("大きい"), kuni), "大きい国です。");
    assert.equal(L.reponseDonna(adj("親切"), hito), "親切な人です。");
  });

  test.it("pièges de réponse à どんな : な mal placé, autre nom, な sans nom — jamais la bonne", () => {
    for (const a of tous.filter(x => !x.sansNom)) {
      const pieges = L.piegesReponseDonna(a, machi, kuni);
      assert.equal(pieges.length, 3, a.jp);
      assert.ok(!pieges.includes(L.reponseDonna(a, machi)), a.jp);
      assert.ok(pieges.includes(L.reponseDonna(a, kuni)), `${a.jp} : piège « autre nom »`);
    }
  });
});

test.describe("furigana", () => {
  const F = require("../../js/furigana.js");
  const fichiers = ["data/vocabulaire.js", "data/adjectifs.js", "data/famille.js", "data/compteurs.js", "data/interrogatifs.js", "data/demonstratifs.js", "data/corps.js", "data/particules.js", "data/physique.js", "data/kanji.js"];
  const win = Object.assign({}, ...fichiers.map(f => chargerDonnees(f)));
  const lexique = F.construireLexique(win);
  const connus = F.kanjiConnus(win);
  // Kanji non étudiés restés hors furigana dans un texte.
  const oublis = texte => {
    const html = F.enHtml(texte, lexique) || texte;
    return [...html.replace(/<ruby[^>]*>.*?<\/ruby>/g, "")].filter(c => /[一-龯]/.test(c) && !connus.has(c));
  };

  test.it("les 44 kanji étudiés sont connus, et un mot qui n'utilise qu'eux n'a pas de furigana", () => {
    assert.equal(connus.size, 44);
    assert.equal(F.enHtml("大きい山です。", lexique), null);
    assert.ok(!F.aKanjiInconnu("先生", connus));
    assert.ok(F.aKanjiInconnu("東京", connus));
  });

  test.it("place la lecture sur les kanji seulement, pas sur le kana autour", () => {
    assert.deepEqual({ ...F.decouper("珍しい", "めずらしい") }, { avant: "", kanji: "珍", lecture: "めずら", apres: "しい" });
    assert.deepEqual({ ...F.decouper("お寺", "おてら") }, { avant: "お", kanji: "寺", lecture: "てら", apres: "" });
    assert.equal(F.enHtml("東京", lexique), '<ruby class="furi">東京<rt>とうきょう</rt></ruby>');
  });

  test.it("何 se lit なん devant です (それは何ですか。)", () => {
    const html = F.enHtml("それは何ですか。", lexique);
    assert.ok(html === null || html.includes("<rt>なん</rt>"), html);
  });

  test.it("le mot le plus long l'emporte (三匹 → さんびき, pas 匹 seul)", () => {
    assert.ok(F.enHtml("猫が三匹います。", lexique).includes("<rt>さんびき</rt>"));
  });

  test.it("tous les mots des données qui ont un kanji non étudié reçoivent leur lecture", () => {
    const mots = [
      ...win.VOCABULAIRE.flatMap(l => l.mots.map(m => m.jp)),
      ...win.ADJECTIFS.flatMap(l => [...l.adjectifs, ...l.sujets, ...l.noms].map(x => x.jp)),
      ...win.FAMILLE.flatMap(m => [m.moi.jp, m.vous.jp]),
      ...win.COMPTEURS.flatMap(c => c.choses.map(x => x.jp)),
      ...win.INTERROGATIFS.themes.map(t => t.jp)
    ];
    const manques = mots.filter(m => oublis(m).length);
    assert.deepEqual(manques, []);
  });

  test.it("toutes les phrases fabriquées par les jeux sont couvertes", () => {
    const tous = win.ADJECTIFS.flatMap(l => l.adjectifs);
    const phrases = [];
    for (const l of win.ADJECTIFS) {
      for (const s of l.sujets) {
        for (const [a, b] of L.pairesAdjectifs(l.adjectifs, win.ADJECTIFS_CONTRAIRES)) {
          phrases.push(L.phraseLiee(s, a, b), ...L.piegesPhraseLiee(s, a, b));
        }
        for (const a of l.adjectifs) phrases.push(L.phraseAmari(s, a), ...L.piegesAmari(s, a));
      }
      for (const n of l.noms) for (const a of l.adjectifs) phrases.push(L.adjectifDevantNom(a, n));
    }
    for (const a of tous) phrases.push(L.negatifAdjectif(a), ...L.piegesNegatif(a), L.affirmatifAdjectif(a));
    for (const t of win.INTERROGATIFS.themes) {
      const nom = win.INTERROGATIFS.noms[t.nom];
      phrases.push(L.questionDou(t), L.questionDonna(t, nom), ...L.questionsFausses(t, nom));
    }
    for (const m of win.FAMILLE) phrases.push(`私は${m.moi.jp}がいます。`, `田中さんは${m.vous.jp}がいますか。`);
    // Décrire une personne
    const hito = win.INTERROGATIFS.noms.hito;
    const L3 = win.ADJECTIFS.find(l => l.lecon === 3);
    const adjsPersonnes = [...L3.adjectifs, ...win.ADJECTIFS.find(l => l.lecon === 2).adjectifs.filter(a => a.personne)].filter(a => a.conno && !a.sansNom);
    for (const p of L3.personnes) for (const [a, b] of L.pairesAdjectifs(adjsPersonnes, win.ADJECTIFS_CONTRAIRES)) {
      for (const st of ["te-nom", "ga-nom", "ga-amari"]) if (L.structureValide(st, a, b)) phrases.push(L.descriptionVille(p, hito, a, b, st), ...L.piegesDescription(p, hito, a, b, st));
    }
    for (const c of win.COMPTEURS) for (const x of c.choses) for (let n = 1; n <= 10; n++) phrases.push(`${x.jp}が${win.CHIFFRES[n - 1][0]}${c.k}います。`);
    // これ / それ / あれ
    for (const s of ["ko", "so", "a"]) {
      phrases.push(L.questionDemonstrative(s));
      for (const o of win.DEMONSTRATIFS.objets) {
        phrases.push(L.phraseDemonstrative(s, o), ...L.piegesGroupeDemonstratif(s, o));
        for (const p of win.DEMONSTRATIFS.proprietaires) phrases.push(L.phraseGroupeDemonstratif(s, o, p));
      }
    }
    for (const p of win.CORPS) phrases.push(p.jp, p.ex[0]);
    for (const p of win.PARTICULES.phrases) phrases.push(L.texteParticules(p));
    {
      const personnes = L.personnesPhysique(win.PHYSIQUE.personnes, win.FAMILLE);
      for (const pe of personnes) for (const t of win.PHYSIQUE.traits) {
        phrases.push(L.phrasePhysique(pe, t, win.PHYSIQUE.adjectifs), ...L.piegesPhysique(pe, t, "目"), ...L.morceauxPhysique(pe, t, "目", win.PHYSIQUE.adjectifs).tuiles);
      }
    }
    // Dialogue どう / どんな
    {
      const L2 = win.ADJECTIFS.find(l => l.lecon === 2);
      const paires = L.pairesAdjectifs(L2.adjectifs.filter(a => a.conno && !a.sansNom && !["いい", "興味深い"].includes(a.jp)), win.ADJECTIFS_CONTRAIRES);
      const hasardD = hasardFixe(4);
      for (let i = 0; i < 100; i++) {
        for (const r of L.creerDialogue(win.INTERROGATIFS.themes.filter(t => t.lecon === 2), win.INTERROGATIFS.noms, paires, hasardD)) phrases.push(r.jp, ...r.pieges);
      }
    }
    // Décrire ma famille : textes et pièges de nombreuses familles.
    const hasardF = hasardFixe(7);
    for (let i = 0; i < 200; i++) {
      for (const p of L.phrasesFamille(L.genererFamille(hasardF), win.FAMILLE, win.COMPTEURS, win.CHIFFRES, hasardF)) {
        phrases.push(L.textePhrase(p), ...p.segments.flatMap(x => x.pieges || []));
      }
    }
    const manques = [...new Set(phrases.filter(p => oublis(p).length))];
    assert.deepEqual(manques.slice(0, 10), []);
  });
});

test.describe("décrire une ville", () => {
  const { ADJECTIFS, ADJECTIFS_CONTRAIRES } = chargerDonnees("data/adjectifs.js");
  const { INTERROGATIFS } = chargerDonnees("data/interrogatifs.js");
  const adjs = ADJECTIFS.find(l => l.lecon === 2).adjectifs;
  const adj = jp => adjs.find(a => a.jp === jp);
  const theme = jp => INTERROGATIFS.themes.find(t => t.jp === jp);
  const nomDe = t => INTERROGATIFS.noms[t.nom];
  const STRUCTURES = ["te-nom", "ga-nom", "ga-amari"];

  test.it("reproduit les phrases des cours 9 à 12", () => {
    const nara = theme("奈良"), paris = theme("パリ");
    assert.equal(L.descriptionVille(nara, nomDe(nara), adj("静か"), adj("かわいい"), "te-nom"), "奈良は静かで、かわいい町です。");
    assert.equal(L.descriptionVille(paris, nomDe(paris), adj("有名"), adj("汚い"), "ga-nom"), "パリは有名な町ですが、汚いです。");
    assert.equal(L.descriptionVille(paris, nomDe(paris), adj("有名"), adj("きれい"), "ga-amari"), "パリは有名な町ですが、あまりきれいじゃありません。");
    assert.equal(L.descriptionVille(paris, nomDe(paris), adj("煩い"), adj("汚い"), "te-nom"), "パリは煩くて、汚い町です。");
  });

  test.it("structures valides selon les connotations", () => {
    assert.ok(L.structureValide("te-nom", adj("静か"), adj("きれい")));
    assert.ok(!L.structureValide("te-nom", adj("有名"), adj("汚い")));
    assert.ok(L.structureValide("ga-nom", adj("有名"), adj("汚い")));
    assert.ok(L.structureValide("ga-amari", adj("有名"), adj("きれい")));
    assert.ok(!L.structureValide("ga-amari", adj("有名"), adj("汚い")), "あまり + défaut nié n'oppose rien");
  });

  // Toutes les combinaisons possibles du jeu.
  const cas = [];
  for (const t of INTERROGATIFS.themes.filter(x => x.lecon === 2)) {
    for (const [a, b] of L.pairesAdjectifs(adjs.filter(x => x.conno && !x.sansNom), ADJECTIFS_CONTRAIRES)) {
      for (const s of STRUCTURES) if (L.structureValide(s, a, b)) cas.push([t, nomDe(t), a, b, s]);
    }
  }

  test.it("toutes les structures ont des paires possibles", () => {
    for (const s of STRUCTURES) assert.ok(cas.some(c => c[4] === s), s);
  });

  test.it("les étiquettes permettent toujours de construire la bonne phrase", () => {
    for (const [t, n, a, b, s] of cas) {
      const { reponse, tuiles } = L.morceauxDescription(t, n, a, b, s);
      assert.equal(reponse.join(""), L.descriptionVille(t, n, a, b, s));
      assert.ok(constructible(reponse, tuiles), `${t.jp} ${a.jp}/${b.jp} ${s}`);
    }
  });

  test.it("au moins 3 pièges, jamais la bonne phrase", () => {
    for (const [t, n, a, b, s] of cas) {
      const pieges = L.piegesDescription(t, n, a, b, s);
      assert.ok(pieges.length >= 3, `${a.jp}/${b.jp} ${s}`);
      assert.ok(!pieges.includes(L.descriptionVille(t, n, a, b, s)), `${a.jp}/${b.jp} ${s}`);
    }
  });

  test.it("traduit en accordant avec le sujet et le nom", () => {
    const paris = theme("パリ"), japon = theme("日本");
    assert.equal(L.francaisDescription(paris, nomDe(paris), adj("有名"), adj("きれい"), "ga-amari"), "Paris est une ville célèbre, mais elle n'est pas très belle.");
    assert.equal(L.francaisDescription(japon, nomDe(japon), adj("安全"), adj("煩い"), "ga-nom"), "Le Japon est un pays sûr, mais il est bruyant.");
    assert.equal(L.francaisDescription(paris, nomDe(paris), adj("危険"), adj("汚い"), "te-nom"), "Paris est dangereuse et c'est une ville sale.");
    assert.equal(L.feminin("ennuyeux"), "ennuyeuse");
    assert.equal(L.feminin("beau"), "belle");
    assert.equal(L.feminin("calme"), "calme");
  });
});

test.describe("décrire une personne", () => {
  const { ADJECTIFS, ADJECTIFS_CONTRAIRES } = chargerDonnees("data/adjectifs.js");
  const { INTERROGATIFS } = chargerDonnees("data/interrogatifs.js");
  const L2 = ADJECTIFS.find(l => l.lecon === 2), L3 = ADJECTIFS.find(l => l.lecon === 3);
  const hito = INTERROGATIFS.noms.hito;
  const adj = jp => [...L2.adjectifs, ...L3.adjectifs].find(a => a.jp === jp);
  const personne = jp => L3.personnes.find(p => p.jp === jp);
  const adjs = [...L3.adjectifs.filter(a => a.conno && !a.sansNom && a.jp !== "ハンサム"), ...L2.adjectifs.filter(a => a.conno && a.personne && a.jp !== "いい")];
  const paires = L.pairesAdjectifs(adjs, ADJECTIFS_CONTRAIRES);

  test.it("reproduit les exemples de l'idée (leçon 3)", () => {
    assert.equal(L.descriptionVille(personne("田中さん"), hito, adj("優しい"), adj("明るい"), "te-nom"), "田中さんは優しくて、明るい人です。");
    assert.equal(L.descriptionVille(personne("私の兄"), hito, adj("真面目"), adj("元気"), "ga-amari"), "私の兄は真面目な人ですが、あまり元気じゃありません。");
    assert.equal(L.descriptionVille(personne("私の兄"), hito, adj("真面目"), adj("つまらない"), "ga-nom"), "私の兄は真面目な人ですが、つまらないです。");
  });

  test.it("les trois structures sont possibles avec des personnes", () => {
    for (const s of ["te-nom", "ga-nom", "ga-amari"]) assert.ok(paires.some(([a, b]) => L.structureValide(s, a, b)), s);
  });

  test.it("toutes les combinaisons sont constructibles et ont 3 pièges", () => {
    for (const p of L3.personnes) for (const [a, b] of paires) for (const s of ["te-nom", "ga-nom", "ga-amari"]) {
      if (!L.structureValide(s, a, b)) continue;
      const { reponse, tuiles } = L.morceauxDescription(p, hito, a, b, s);
      assert.ok(constructible(reponse, tuiles), `${p.jp} ${a.jp}/${b.jp} ${s}`);
      const pieges = L.piegesDescription(p, hito, a, b, s);
      assert.ok(pieges.length >= 3 && !pieges.includes(L.descriptionVille(p, hito, a, b, s)), `${a.jp}/${b.jp} ${s}`);
    }
  });

  test.it("accorde la traduction avec la personne (il / elle)", () => {
    assert.equal(L.francaisDescription(personne("私の母"), hito, adj("真面目"), adj("煩い"), "ga-nom"), "Ma mère est une personne sérieuse, mais elle est bruyante.");
    assert.equal(L.francaisDescription(personne("田中さん"), hito, adj("親切"), adj("面白い"), "ga-amari"), "M. Tanaka est une personne gentille, mais il n'est pas très intéressant.");
    assert.equal(L.francaisDescription(personne("私の姉"), hito, adj("優しい"), adj("明るい"), "te-nom"), "Ma grande sœur est gentille et c'est une personne gaie.");
  });
});

test.describe("これ / それ / あれ", () => {
  const { DEMONSTRATIFS } = chargerDonnees("data/demonstratifs.js");
  const hon = { jp: "本", kana: "ほん" }, kasa = { jp: "傘", kana: "かさ" };
  const sensei = { jp: "先生", kana: "せんせい" };

  test.it("près de celui qui parle → これ, près de l'autre → それ, loin → あれ", () => {
    assert.equal(L.serieDemonstrative("gauche", "gauche"), "ko");
    assert.equal(L.serieDemonstrative("droite", "droite"), "ko");
    assert.equal(L.serieDemonstrative("droite", "gauche"), "so");
    assert.equal(L.serieDemonstrative("gauche", "droite"), "so");
    assert.equal(L.serieDemonstrative("loin", "gauche"), "a");
    assert.equal(L.serieDemonstrative("loin", "droite"), "a");
  });

  test.it("dans un dialogue, これ et それ s'échangent, あれ reste あれ", () => {
    assert.equal(L.serieReponse("ko"), "so");
    assert.equal(L.serieReponse("so"), "ko");
    assert.equal(L.serieReponse("a"), "a");
    // Cohérent avec la scène : celui qui répond voit l'objet de son côté.
    for (const position of ["gauche", "droite", "loin"]) {
      const question = L.serieDemonstrative(position, "gauche");
      assert.equal(L.serieReponse(question), L.serieDemonstrative(position, "droite"), position);
    }
  });

  test.it("les phrases du cours 6", () => {
    assert.equal(L.phraseDemonstrative("ko", hon), "これは本です。");
    assert.equal(L.phraseDemonstrative("so", kasa, "kana"), "それはかさです。");
    assert.equal(L.questionDemonstrative("a"), "あれは何ですか。");
    assert.equal(L.questionDemonstrative("so", "kana"), "それはなんですか。");
    assert.equal(L.groupeDemonstratif("a", hon), "あの本");
    assert.equal(L.phraseGroupeDemonstratif("ko", hon, sensei), "この本は先生の本です。");
    assert.equal(L.phraseGroupeDemonstratif("so", kasa, sensei, "kana"), "そのかさはせんせいのかさです。");
  });

  test.it("pièges : les deux autres séries et le pronom collé au nom (これ本)", () => {
    for (const s of ["ko", "so", "a"]) {
      const pieges = L.piegesGroupeDemonstratif(s, hon);
      assert.equal(pieges.length, 3);
      assert.ok(!pieges.includes(L.groupeDemonstratif(s, hon)), s);
      assert.ok(pieges.includes(L.pronomDemonstratif(s) + "本"), s);
      assert.equal(new Set(pieges).size, 3);
    }
  });

  test.it("données : objets du cours 6, deux personnages, propriétaires", () => {
    const jp = DEMONSTRATIFS.objets.map(o => o.jp);
    for (const x of ["本", "傘", "辞書", "地図"]) assert.ok(jp.includes(x), x);
    for (const o of DEMONSTRATIFS.objets) {
      assert.ok(o.jp && o.kana && o.fr && o.emoji, JSON.stringify(o));
      assert.ok(["m", "f"].includes(o.genre), o.jp);
      assert.match(o.kana, /^[ぁ-ゖー]+$/, o.jp);
    }
    assert.equal(DEMONSTRATIFS.personnages.length, 2);
    for (const p of DEMONSTRATIFS.proprietaires) assert.ok(p.jp && p.kana && p.fr, JSON.stringify(p));
    assert.deepEqual(Object.keys(DEMONSTRATIFS.series).sort(), ["a", "ko", "so"]);
  });
});

test.describe("Le corps humain", () => {
  const { CORPS } = chargerDonnees("data/corps.js");
  const { DessinCorps } = chargerDonnees("js/corps-dessin.js");

  test.it("les 12 parties du cours 15, avec lecture, sens et phrase d'exemple", () => {
    const jp = CORPS.map(p => p.jp);
    for (const x of ["頭", "髪", "顔", "目", "耳", "鼻", "口", "歯", "首", "お腹", "手", "足"]) assert.ok(jp.includes(x), x);
    assert.equal(new Set(jp).size, jp.length);
    for (const p of CORPS) {
      assert.match(p.kana, /^[ぁ-ゖ]+$/, p.jp);
      assert.ok(p.fr, p.jp);
      // Individu は Partie du corps が Adjectif です。
      assert.ok(p.ex[0].includes(p.jp + "が") && p.ex[0].endsWith("です。"), p.ex[0]);
      assert.ok(p.ex[1].includes(p.kana + "が"), p.ex[1]);
      assert.ok(p.ex[2], p.jp);
    }
  });

  test.it("les pastilles sont bien espacées (faciles à toucher) et les points sont dans le dessin", () => {
    for (const cote of ["g", "d"]) {
      const ys = CORPS.filter(p => p.pastille[0] === cote).map(p => p.pastille[1]).sort((a, b) => a - b);
      for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 40, `${cote} : ${ys[i - 1]} / ${ys[i]}`);
      assert.ok(ys[0] >= 20 && ys[ys.length - 1] <= 480, cote);
    }
    for (const p of CORPS) {
      const [x, y] = p.cible;
      assert.ok(x > 60 && x < 300 && y > 30 && y < 490, p.jp);
    }
  });

  test.it("le dessin : toutes les pastilles, ou une seule marquée d'un « ? »", () => {
    const tout = DessinCorps.svg({ parties: CORPS });
    assert.equal((tout.match(/class="repere /g) || []).length, CORPS.length);
    // Chaque partie est cliquable au moins par sa pastille, et jamais annotée de furigana.
    for (const p of CORPS) assert.ok(tout.includes(`data-partie="${p.jp}"`), p.jp);
    assert.ok(tout.includes("data-sans-furigana"));
    const une = DessinCorps.svg({ parties: CORPS, pastilles: ["鼻"], marque: "鼻" });
    assert.equal((une.match(/class="repere /g) || []).length, 1);
    assert.ok(une.includes(">?</text>"));
    // Après la réponse, la pastille affiche le mot.
    const apres = DessinCorps.svg({ parties: CORPS, pastilles: ["鼻"], marque: "鼻", etats: { "鼻": "bon" } });
    assert.ok(apres.includes(">鼻</text>") && apres.includes("repere bon"));
  });
});

test.describe("Décrire ma famille", () => {
  const win = Object.assign({}, chargerDonnees("data/famille.js"), chargerDonnees("data/compteurs.js"));
  const texte = (f, rand) => L.phrasesFamille(f, win.FAMILLE, win.COMPTEURS, win.CHIFFRES, rand);

  test.it("l'exemple du cours 13 : 父と母と兄と私です。", () => {
    const f = { ageMoi: 10, grandsParents: [], fratrie: [{ id: "grand-frere", age: 15 }], animal: null };
    const p = texte(f);
    assert.equal(L.personnesFamille(f), 4);
    assert.deepEqual(p.map(x => L.textePhrase(x)), ["私の家族は四人です。", "父と母と兄と私です。", "私は兄が一人います。"]);
    assert.equal(L.textePhrase(p[0], "kana"), "わたしのかぞくはよにんです。");
    assert.equal(p[2].fr, "J'ai un grand frère.");
  });

  test.it("と entre les groupes, 一人っ子, et les animaux avec 匹", () => {
    const f = { ageMoi: 10, grandsParents: ["grand-mere"], animal: { jp: "猫", kana: "ねこ", fr: ["chat", "chats"], emoji: "🐈", n: 2 },
      fratrie: [{ id: "grand-frere", age: 15 }, { id: "petite-soeur", age: 6 }, { id: "petite-soeur", age: 3 }] };
    const p = texte(f);
    assert.equal(L.textePhrase(p[0]), "私の家族は七人です。");
    assert.equal(L.textePhrase(p[1]), "祖母と父と母と兄と妹と私です。");
    assert.equal(L.textePhrase(p[2]), "私は兄が一人と妹が二人います。");
    assert.equal(L.textePhrase(p[2], "kana"), "わたしはあにがひとりといもうとがふたりいます。");
    assert.equal(p[2].fr, "J'ai un grand frère et deux petites sœurs.");
    assert.equal(L.textePhrase(p[3]), "私は猫が二匹います。");
    assert.equal(L.textePhrase(p[3], "kana"), "わたしはねこがにひきいます。");
    assert.equal(p[3].fr, "J'ai deux chats.");
    const seul = texte({ ageMoi: 9, grandsParents: [], fratrie: [], animal: null });
    assert.equal(L.textePhrase(seul[2]), "私は一人っ子です。");
  });

  test.it("chaque trou a une seule bonne réponse parmi 4, et une explication", () => {
    const rand = hasardFixe(3);
    for (let i = 0; i < 300; i++) {
      const f = L.genererFamille(rand);
      const ids = [...f.grandsParents, "pere", "mere", ...f.fratrie.map(x => x.id)];
      for (const p of texte(f, rand)) {
        const trous = p.segments.filter(x => x.trou);
        assert.ok(trous.length >= 1, L.textePhrase(p));
        for (const t of trous) {
          assert.equal(t.pieges.length, 3, `${t.trou} ${t.jp}`);
          assert.equal(new Set([t.jp, ...t.pieges]).size, 4, `${t.trou} ${t.jp} ${t.pieges}`);
          assert.ok(t.regle, t.trou);
          // Les membres proposés en piège ne font pas partie de cette famille.
          if (t.trou === "membre") {
            for (const x of t.pieges.slice(1)) assert.ok(!ids.some(id => win.FAMILLE.find(m => m.id === id).moi.jp === x), x);
          }
        }
      }
    }
  });

  test.it("familles tirées : âges distincts, aînés plus âgés, et chaque type de trou peut être imposé", () => {
    const rand = hasardFixe(11);
    for (let i = 0; i < 300; i++) {
      const f = L.genererFamille(rand);
      const ages = [f.ageMoi, ...f.fratrie.map(x => x.age)];
      assert.equal(new Set(ages).size, ages.length);
      for (const x of f.fratrie) {
        assert.ok(x.age >= 1);
        assert.equal(x.id.startsWith("grand"), x.age > f.ageMoi, JSON.stringify(x));
      }
      assert.ok(L.personnesFamille(f) <= 10);
    }
    for (const type of ["nombre", "membre", "enfant-unique", "frere-soeur", "compteur-personnes", "to", "animal", "compteur-animaux"]) {
      const f = L.genererFamille(rand, type);
      assert.ok(L.typesTrousFamille(f).includes(type), type);
      assert.ok(texte(f).some(p => p.segments.some(x => x.trou === type)), type);
    }
  });
});

test.describe("Dialogue どう / どんな", () => {
  const win = Object.assign({}, chargerDonnees("data/interrogatifs.js"), chargerDonnees("data/adjectifs.js"));
  const L2 = win.ADJECTIFS.find(l => l.lecon === 2);
  const paires = L.pairesAdjectifs(Array.from(L2.adjectifs).filter(a => a.conno && !a.sansNom && !["いい", "興味深い"].includes(a.jp)), win.ADJECTIFS_CONTRAIRES);
  const lieux = Array.from(win.INTERROGATIFS.themes).filter(t => t.lecon === 2);
  const adj = jp => L2.adjectifs.find(a => a.jp === jp);
  const kyoto = lieux.find(t => t.jp === "京都"), paris = lieux.find(t => t.jp === "パリ");

  test.it("les traductions des réponses à どう", () => {
    assert.equal(L.francaisLiee(kyoto, adj("きれい"), adj("静か")), "Kyôto est belle et calme.");
    assert.equal(L.francaisLiee(paris, adj("有名"), adj("汚い")), "Paris est célèbre, mais elle est sale.");
    assert.equal(L.francaisQuestion("dou", kyoto, win.INTERROGATIFS.noms.machi), "Comment trouvez-vous Kyôto ?");
    assert.equal(L.francaisQuestion("donna", kyoto, win.INTERROGATIFS.noms.machi), "Kyôto, c'est quel genre de ville ?");
  });

  test.it("4 répliques : question de A, réponse de B, question de B, réponse de A", () => {
    const rand = hasardFixe(5);
    for (let i = 0; i < 200; i++) {
      const d = L.creerDialogue(lieux, win.INTERROGATIFS.noms, paires, rand);
      assert.deepEqual(d.map(r => [r.qui, r.role]), [[0, "question"], [1, "reponse"], [1, "question"], [0, "reponse"]]);
      assert.notEqual(d[0].theme, d[2].theme);
      for (const [q, r] of [[d[0], d[1]], [d[2], d[3]]]) {
        // La réponse va avec la question : même lieu, même type.
        assert.equal(r.theme, q.theme);
        assert.equal(r.type, q.type);
        if (q.type === "dou") assert.equal(q.jp, `${q.theme.jp}はどうですか。`);
        else {
          assert.equal(q.jp, `${q.theme.jp}はどんな${q.nom.jp}ですか。`);
          assert.ok(r.jp.includes(q.nom.jp), r.jp);               // on reprend 町 / 国
        }
        // Deux adjectifs reliés selon leur connotation.
        if (L.liaisonAttendue(r.a, r.b) === "ga") assert.ok(r.jp.includes("ですが、"), r.jp);
        else assert.ok(/くて、|で、/.test(r.jp), r.jp);
      }
      for (const r of d) {
        assert.equal(r.pieges.length, 3, r.jp);
        assert.equal(new Set([r.jp, ...r.pieges]).size, 4, `${r.jp} ${r.pieges}`);
        assert.ok(r.kana && r.fr && r.cle, r.jp);
      }
    }
  });

  test.it("les deux types de questions apparaissent", () => {
    const rand = hasardFixe(9);
    const cles = new Set();
    for (let i = 0; i < 50; i++) for (const r of L.creerDialogue(lieux, win.INTERROGATIFS.noms, paires, rand)) cles.add(r.cle);
    assert.deepEqual([...cles].sort(), ["question:donna", "question:dou", "reponse:donna", "reponse:dou"]);
  });
});

test.describe("Les nombres", () => {
  test.it("les lectures du cours 5 (exercices et tableaux)", () => {
    const attendu = {
      11: "じゅういち", 23: "にじゅうさん", 95: "きゅうじゅうご", 46: "よんじゅうろく", 52: "ごじゅうに",
      39: "さんじゅうきゅう", 81: "はちじゅういち", 67: "ろくじゅうなな",
      100: "ひゃく", 300: "さんびゃく", 600: "ろっぴゃく", 800: "はっぴゃく", 400: "よんひゃく",
      1000: "せん", 3000: "さんぜん", 8000: "はっせん", 4000: "よんせん", 6000: "ろくせん",
      10000: "いちまん", 80000: "はちまん", 110000: "じゅういちまん", 190000: "じゅうきゅうまん",
      100000: "じゅうまん", 1000000: "ひゃくまん", 3000000: "さんびゃくまん", 6000000: "ろっぴゃくまん", 8000000: "はっぴゃくまん"
    };
    for (const [n, kana] of Object.entries(attendu)) assert.equal(L.lectureNombre(Number(n)), kana, n);
  });

  test.it("l'écriture en kanji des exercices du cours 5", () => {
    const attendu = {
      15: "十五", 34: "三十四", 86: "八十六", 51: "五十一", 197: "百九十七", 653: "六百五十三",
      7800: "七千八百", 320: "三百二十", 29405: "二万九千四百五", 63199: "六万三千百九十九",
      178000: "十七万八千", 553010: "五十五万三千十", 10000: "一万", 1000000: "百万", 1100: "千百"
    };
    for (const [n, k] of Object.entries(attendu)) assert.equal(L.kanjiNombre(Number(n)), k, n);
    assert.equal(L.lectureNombre(178000), "じゅうななまんはっせん");
    assert.equal(L.lectureNombre(553010), "ごじゅうごまんさんぜんじゅう");
  });

  test.it("découpage et parties irrégulières", () => {
    const p = L.partiesNombre(7800);
    assert.deepEqual(p.map(x => [x.valeur, x.kanji, x.kana, x.irreguliere]), [[7000, "七千", "ななせん", false], [800, "八百", "はっぴゃく", true]]);
    const q = L.partiesNombre(178000);
    assert.deepEqual(q.map(x => [x.valeur, x.kanji, x.kana]), [[170000, "十七万", "じゅうななまん"], [8000, "八千", "はっせん"]]);
    assert.equal(L.ecrireNombre(178000), "178 000");
    assert.equal(L.ecrireNombre(7800), "7 800");
    assert.equal(L.ecrireNombre(95), "95");
  });

  test.it("les pièges : la lecture « régulière » d'abord, et toujours 3 pièges différents et faux", () => {
    assert.equal(L.piegesLectureNombre(8000)[0], "はちせん");
    assert.equal(L.piegesLectureNombre(1000)[0], "いちせん");
    assert.equal(L.piegesLectureNombre(300)[0], "さんひゃく");
    assert.equal(L.piegesKanjiNombre(197)[0], "一百九十七");
    assert.ok(L.piegesKanjiNombre(45).includes("四五"));
    const rand = hasardFixe(21);
    for (let i = 0; i < 400; i++) {
      const n = L.tirerNombre(["dizaines", "milliers", "man"][i % 3], rand);
      for (const [bonne, pieges] of [
        [L.lectureNombre(n), L.piegesLectureNombre(n)],
        [L.kanjiNombre(n), L.piegesKanjiNombre(n)],
        [n, L.piegesValeurNombre(n)]
      ]) {
        assert.equal(pieges.length, 3, `${n} ${pieges}`);
        assert.equal(new Set([bonne, ...pieges]).size, 4, `${n} ${pieges}`);
      }
      // Chaque piège de lecture est la lecture « régulière » fautive ou celle d'un nombre voisin
      // (jamais une autre lecture possible du même nombre, comme しじゅう).
      const permis = new Set([L.lectureNombre(n, true), ...L.nombresVoisins(n).map(x => L.lectureNombre(x))]);
      for (const x of L.piegesLectureNombre(n)) assert.ok(permis.has(x), `${n} ${x}`);
    }
  });

  test.it("nombres tirés : dans la bonne tranche", () => {
    const rand = hasardFixe(2);
    for (let i = 0; i < 500; i++) {
      const d = L.tirerNombre("dizaines", rand), m = L.tirerNombre("milliers", rand), w = L.tirerNombre("man", rand);
      assert.ok(d >= 1 && d < 100, d);
      assert.ok(m >= 100 && m < 10000, m);
      assert.ok(w >= 10000 && w < 10000000, w);
      assert.equal(L.tailleNombre(d), "dizaines"); assert.equal(L.tailleNombre(m), "milliers"); assert.equal(L.tailleNombre(w), "man");
    }
  });
});

test.describe("Particules à trous", () => {
  const { PARTICULES } = chargerDonnees("data/particules.js");

  test.it("découpage d'une phrase en morceaux et particules", () => {
    const p = { jp: "母(は)髪[が]長いです。", kana: "はは(は)かみ[が]ながいです。" };
    assert.deepEqual(L.segmentsParticules(p).map(x => [x.jp, x.kana, x.particule || null, x.trou || false]), [
      ["母", "はは", null, false], ["は", "は", "は", false], ["髪", "かみ", null, false], ["が", "が", "が", true], ["長いです。", "ながいです。", null, false]
    ]);
    assert.equal(L.texteParticules(p), "母は髪が長いです。");
    assert.equal(L.texteParticules(p, "kana"), "はははかみがながいです。");
    assert.deepEqual(L.trousParticules([p]).map(t => [t.particule, t.index]), [["が", 3]]);
  });

  test.it("les phrases : marques identiques en kanji et en kana, au moins un trou, et les 6 particules présentes", () => {
    const vues = new Set();
    for (const p of PARTICULES.phrases) {
      const seg = L.segmentsParticules(p);               // lève une erreur si les marques diffèrent
      const marques = x => (x.match(/[[(][^\])]+[\])]/g) || []).join("");
      assert.equal(marques(p.jp), marques(p.kana), p.jp);
      assert.ok(seg.some(x => x.trou), p.jp);
      assert.ok(p.fr && [1, 2, 3].includes(p.lecon), p.jp);
      for (const x of seg) if (x.particule) {
        assert.ok(PARTICULES.liste.includes(x.particule), x.particule);
        if (x.trou) vues.add(x.particule);
      } else assert.ok(!/[\[\]()]/.test(x.jp + x.kana), x.jp);
    }
    assert.deepEqual([...vues].sort(), [...PARTICULES.liste].sort());
    for (const p of PARTICULES.liste) assert.ok(PARTICULES.regles[p], p);
  });

  test.it("も : la traduction dit « aussi » quand le trou est も", () => {
    for (const t of L.trousParticules(PARTICULES.phrases)) {
      if (t.particule === "も") assert.match(t.phrase.fr, /aussi/, t.phrase.jp);
      if (t.particule === "か") assert.match(t.phrase.fr, /\?/, t.phrase.jp);
      if (t.particule === "と") assert.match(t.phrase.fr, /\bet\b|,/, t.phrase.jp);
    }
  });
});

test.describe("Décrire le physique", () => {
  const win = Object.assign({}, chargerDonnees("data/physique.js"), chargerDonnees("data/famille.js"));
  const { traits, adjectifs } = win.PHYSIQUE;
  const personnes = L.personnesPhysique(win.PHYSIQUE.personnes, win.FAMILLE);
  const mere = personnes.find(p => p.id === "mere"), tanaka = personnes.find(p => p.jp === "田中さん");
  const trait = (partie, adj) => traits.find(t => t.partie === partie && t.adj === adj);

  test.it("les exemples du cours 15", () => {
    assert.equal(L.phrasePhysique(mere, trait("髪", "長い"), adjectifs), "母は髪が長いです。");
    assert.equal(L.phrasePhysique(mere, trait("髪", "長い"), adjectifs, "kana"), "はははかみがながいです。");
    assert.equal(L.phrasePhysique(tanaka, trait("背", "高い"), adjectifs), "田中さんは背が高いです。");
    assert.equal(L.francaisPhysique(mere, trait("髪", "長い")), "Ma mère a les cheveux longs.");
    assert.equal(L.francaisPhysique(tanaka, trait("背", "高い")), "M. Tanaka est grand.");
    assert.equal(L.francaisPhysique(mere, trait("背", "低い")), "Ma mère est petite.");
  });

  test.it("étiquettes : la réponse dans l'ordre, et des leurres (contraire, autre partie, も, forme polie)", () => {
    const m = L.morceauxPhysique(mere, trait("首", "長い"), "目", adjectifs);
    assert.deepEqual(m.reponse, ["母", "は", "首", "が", "長い", "です。"]);
    for (const x of ["短い", "目", "も", "お母さん"]) assert.ok(m.tuiles.includes(x), x);
    assert.ok(!L.morceauxPhysique(tanaka, trait("首", "長い"), "目", adjectifs).tuiles.includes(null));
  });

  test.it("pièges : は / が inversés, contraire, forme polie ; jamais la bonne phrase", () => {
    assert.deepEqual(L.piegesPhysique(mere, trait("目", "大きい"), "耳"), ["母が目は大きいです。", "母は目が小さいです。", "お母さんは目が大きいです。"]);
    assert.equal(L.piegesPhysique(tanaka, trait("目", "大きい"), "耳")[2], "田中さんは耳が大きいです。");
    for (const p of personnes) for (const t of traits) {
      const bonne = L.phrasePhysique(p, t, adjectifs);
      const pieges = L.piegesPhysique(p, t, t.partie === "目" ? "耳" : "目");
      assert.equal(new Set([bonne, ...pieges]).size, 4, bonne);
    }
  });

  test.it("données : chaque trait a son contraire, sa lecture et un dessin ; les adjectifs sont lus", () => {
    for (const t of traits) {
      assert.ok(adjectifs[t.adj] && adjectifs[t.contraire], t.adj);
      assert.notEqual(t.adj, t.contraire);
      assert.ok(t.kana && t.fr && Object.keys(t.dessin).length === 1, t.partie);
    }
    assert.equal(personnes.length, win.PHYSIQUE.personnes.length);
    for (const p of personnes) assert.ok(p.jp && p.kana && p.fr && ["m", "f"].includes(p.genre), JSON.stringify(p));
  });
});
