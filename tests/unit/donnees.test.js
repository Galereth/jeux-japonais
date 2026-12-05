// Vérifie que les fichiers de données sont complets et cohérents.
// Utile surtout quand on ajoute une leçon : une faute de frappe est repérée tout de suite.
const test = require("node:test");
const assert = require("node:assert/strict");
const { chargerDonnees } = require("./aide");

const { VOCABULAIRE } = chargerDonnees("data/vocabulaire.js");
const { KANA } = chargerDonnees("data/kana.js");
const { KANJI } = chargerDonnees("data/kanji.js");

const HIRAGANA = /^[ぁ-ゟ]+$/;
const KATAKANA = /^[゠-ヿ]+$/;
const KANA_OU_PONCTUATION = /^[ぁ-ヿ・。、？ー\s]+$/;

test.describe("Vocabulaire", () => {
  test.it("contient au moins une leçon, numérotées sans doublon", () => {
    assert.ok(VOCABULAIRE.length > 0);
    const numeros = VOCABULAIRE.map(l => l.lecon);
    assert.equal(new Set(numeros).size, numeros.length, "deux leçons ont le même numéro");
  });

  for (const lecon of VOCABULAIRE) {
    test.describe(`Leçon ${lecon.lecon}`, () => {
      test.it("a un titre et des mots", () => {
        assert.ok(lecon.titre && lecon.titre.trim());
        assert.ok(lecon.mots.length > 0);
      });

      test.it("chaque mot a jp, kana et fr remplis", () => {
        for (const m of lecon.mots) {
          for (const champ of ["jp", "kana", "fr"]) {
            assert.equal(typeof m[champ], "string", `${JSON.stringify(m)} : ${champ} manquant`);
            assert.ok(m[champ].trim(), `${JSON.stringify(m)} : ${champ} vide`);
            assert.equal(m[champ], m[champ].trim(), `${JSON.stringify(m)} : espaces autour de ${champ}`);
          }
        }
      });

      test.it("la lecture n'est écrite qu'en kana", () => {
        for (const m of lecon.mots) {
          assert.match(m.kana, KANA_OU_PONCTUATION, `« ${m.jp} » : lecture « ${m.kana} » contient autre chose que des kana`);
        }
      });

      test.it("n'a pas deux fois le même mot avec la même lecture", () => {
        const vus = new Set();
        for (const m of lecon.mots) {
          const cle = m.jp + "|" + m.kana;
          assert.ok(!vus.has(cle), `doublon : ${m.jp} (${m.kana})`);
          vus.add(cle);
        }
      });
    });
  }
});

test.describe("Kana", () => {
  test.it("contient les 46 kana de base, 25 avec ゛/゜ et 33 combinés", () => {
    const tailles = Object.fromEntries(KANA.map(g => [g.id, g.kana.length]));
    assert.deepEqual(tailles, { base: 46, dakuten: 25, combines: 33 });
  });

  const tous = KANA.flatMap(g => g.kana);

  test.it("hiragana et katakana sont bien dans la bonne écriture", () => {
    for (const k of tous) {
      assert.match(k.hira, HIRAGANA, `${k.hira} n'est pas en hiragana`);
      assert.match(k.kata, KATAKANA, `${k.kata} n'est pas en katakana`);
    }
  });

  test.it("aucun kana n'apparaît deux fois", () => {
    const hira = tous.map(k => k.hira);
    const kata = tous.map(k => k.kata);
    assert.equal(new Set(hira).size, hira.length);
    assert.equal(new Set(kata).size, kata.length);
  });

  test.it("chaque rōmaji (et variante) est en minuscules, sans espace", () => {
    for (const k of tous) {
      for (const r of [k.r, ...k.alt]) assert.match(r, /^[a-z]+$/, `${k.hira} : « ${r} »`);
      assert.ok(!k.alt.includes(k.r), `${k.hira} : la variante répète la lecture principale`);
    }
  });

  test.it("hiragana et katakana d'une même ligne se correspondent (décalage Unicode de 0x60)", () => {
    for (const k of tous) {
      const converti = [...k.hira].map(c => String.fromCharCode(c.charCodeAt(0) + 0x60)).join("");
      assert.equal(converti, k.kata, `${k.hira} ↔ ${k.kata}`);
    }
  });
});

test.describe("Kanji", () => {
  const tous = KANJI.flatMap(f => f.kanji.map(k => ({ ...k, fiche: f.id })));

  test.it("les fiches ont un identifiant unique", () => {
    const ids = KANJI.map(f => f.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  test.it("chaque kanji n'apparaît que dans une seule fiche", () => {
    const vus = new Map();
    for (const k of tous) {
      assert.ok(!vus.has(k.k), `${k.k} est dans ${vus.get(k.k)} et ${k.fiche}`);
      vus.set(k.k, k.fiche);
    }
  });

  test.it("chaque kanji est un seul caractère kanji", () => {
    for (const k of tous) assert.match(k.k, /^[一-龯]$/, `« ${k.k} »`);
  });

  test.it("a au moins une lecture : kun en hiragana, on en katakana", () => {
    for (const k of tous) {
      assert.ok(k.kun.length + k.on.length > 0, `${k.k} n'a aucune lecture`);
      for (const l of k.kun) assert.match(l.replace(/[()]/g, ""), HIRAGANA, `${k.k} : kun « ${l} »`);
      for (const l of k.on) assert.match(l, KATAKANA, `${k.k} : on « ${l} »`);
    }
  });

  test.it("a un sens et des exemples complets qui contiennent le kanji", () => {
    for (const k of tous) {
      assert.ok(k.sens.trim(), `${k.k} : sens vide`);
      assert.ok(k.ex.length > 0, `${k.k} : aucun exemple`);
      for (const [mot, lecture, fr] of k.ex) {
        assert.ok(mot.includes(k.k), `${k.k} : l'exemple « ${mot} » ne contient pas le kanji`);
        assert.match(lecture, KANA_OU_PONCTUATION, `${k.k} : lecture « ${lecture} »`);
        assert.ok(fr.trim(), `${k.k} : traduction vide pour « ${mot} »`);
      }
    }
  });

  test.it("deux kanji d'une même fiche n'ont pas le même sens (sinon le QCM serait ambigu)", () => {
    for (const f of KANJI) {
      const sens = f.kanji.map(k => k.sens);
      assert.equal(new Set(sens).size, sens.length, `fiche ${f.id}`);
    }
  });
});

test.describe("Compteurs", () => {
  const { COMPTEURS, CHIFFRES } = chargerDonnees("data/compteurs.js");

  test.it("les quatre compteurs de la leçon 3 sont là", () => {
    assert.deepEqual(Array.from(COMPTEURS, c => c.k), ["人", "匹", "頭", "羽"]);
  });

  test.it("chaque compteur a 10 lectures en hiragana et la question « combien ? »", () => {
    for (const c of COMPTEURS) {
      assert.equal(c.lectures.length, 10, c.k);
      for (const l of [...c.lectures, c.question, c.base]) assert.match(l, HIRAGANA, `${c.k} : « ${l} »`);
      assert.ok(c.question.startsWith("なん"), c.k);
    }
  });

  test.it("les lectures du cours sont recopiées sans erreur (contrôle de quelques pièges)", () => {
    const l = k => COMPTEURS.find(c => c.k === k).lectures;
    assert.deepEqual([l("人")[0], l("人")[1], l("人")[3], l("人")[6]], ["ひとり", "ふたり", "よにん", "しちにん"]);
    assert.deepEqual([l("匹")[0], l("匹")[2], l("匹")[5], l("匹")[7], l("匹")[9]], ["いっぴき", "さんびき", "ろっぴき", "はっぴき", "じゅっぴき"]);
    assert.deepEqual([l("頭")[0], l("頭")[5], l("頭")[7], l("頭")[9]], ["いっとう", "ろくとう", "はっとう", "じゅっとう"]);
    assert.deepEqual([l("羽")[0], l("羽")[2], l("羽")[5], l("羽")[7], l("羽")[9]], ["いちわ", "さんば", "ろっぱ", "はっぱ", "じゅうわ"]);
  });

  test.it("chaque chose à compter a un emoji, un mot, sa lecture et le français au singulier et au pluriel", () => {
    const vus = new Set();
    for (const c of COMPTEURS) {
      assert.ok(c.choses.length > 0, c.k);
      for (const x of c.choses) {
        assert.ok(x.emoji && x.jp && x.kana, JSON.stringify(x));
        assert.match(x.kana, HIRAGANA, `${x.jp} : « ${x.kana} »`);
        assert.equal(x.fr.length, 2, x.jp);
        assert.ok(!vus.has(x.jp), `${x.jp} est rangé sous deux compteurs`);
        vus.add(x.jp);
      }
    }
  });

  test.it("les chiffres vont de 一 à 十", () => {
    assert.equal(CHIFFRES.map(c => c[0]).join(""), "一二三四五六七八九十");
  });
});

test.describe("Famille", () => {
  const { FAMILLE, FAMILLE_RANGEES } = chargerDonnees("data/famille.js");

  test.it("chaque membre a ses deux formes (ma famille / votre famille) avec leur lecture", () => {
    for (const m of FAMILLE) {
      for (const r of ["moi", "vous"]) {
        assert.ok(m[r].jp && m[r].kana, `${m.id} : forme ${r} incomplète`);
        assert.match(m[r].kana, HIRAGANA, `${m.id} : « ${m[r].kana} »`);
      }
      assert.notEqual(m.moi.jp, m.vous.jp, `${m.id} : les deux formes sont identiques`);
      assert.equal(m.fr.length, 2, m.id);
      assert.match(m.fr[0], /^(mon|ma|mes) /, `${m.id} : « ${m.fr[0]} »`);
      assert.match(m.fr[1], /^(votre|vos) /, `${m.id} : « ${m.fr[1]} »`);
    }
  });

  test.it("aucun mot n'apparaît deux fois (le QCM serait ambigu)", () => {
    const mots = FAMILLE.flatMap(m => [m.moi.jp, m.vous.jp]);
    assert.equal(new Set(mots).size, mots.length);
    const ids = FAMILLE.map(m => m.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  test.it("les formes polies de « votre famille » suivent le cours", () => {
    const vous = id => FAMILLE.find(m => m.id === id).vous.jp;
    assert.equal(vous("mere"), "お母さん");
    assert.equal(vous("grande-soeur"), "お姉さん");
    assert.equal(vous("epouse"), "奥さん");
    assert.equal(vous("mari"), "ご主人");
    assert.equal(vous("petit-frere"), "弟さん");
  });

  test.it("l'arbre n'a pas deux personnes à la même place (sauf mari / femme, selon qui est au centre)", () => {
    const places = new Map();
    for (const m of FAMILLE.filter(x => x.arbre)) {
      const [rang, col] = m.arbre;
      assert.ok(rang >= 1 && rang <= FAMILLE_RANGEES.length && col >= 1 && col <= 5, m.id);
      assert.ok(!(rang === 3 && col === 3), `${m.id} est à la place du centre`);
      const cle = `${rang}-${col}-${m.conjoint || ""}`;
      assert.ok(!places.has(cle), `${m.id} et ${places.get(cle)} se superposent`);
      places.set(cle, m.id);
    }
  });
});

test.describe("Adjectifs", () => {
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");
  const tous = ADJECTIFS.flatMap(l => l.adjectifs);

  test.it("chaque adjectif a son écriture, sa lecture, sa traduction et sa famille", () => {
    for (const a of tous) {
      assert.ok(a.jp && a.kana && a.fr, JSON.stringify(a));
      assert.match(a.kana, KANA_OU_PONCTUATION, `${a.jp} : « ${a.kana} »`);
      assert.ok(["i", "na"].includes(a.type), `${a.jp} : famille « ${a.type} »`);
    }
  });

  test.it("les adjectifs en い finissent bien par い (écriture et lecture)", () => {
    for (const a of tous.filter(x => x.type === "i")) {
      assert.ok(a.jp.endsWith("い") && a.kana.endsWith("い"), a.jp);
    }
  });

  test.it("les pièges marqués sont des adjectifs en な dont la lecture finit par い", () => {
    const pieges = tous.filter(a => a.piege).map(a => a.jp);
    assert.deepEqual([...pieges].sort(), ["きれい", "有名"].sort());
    for (const a of tous.filter(x => x.piege)) {
      assert.equal(a.type, "na", a.jp);
      assert.ok(a.kana.endsWith("い"), a.jp);
    }
  });

  test.it("aucun adjectif en double", () => {
    const mots = tous.map(a => a.jp);
    assert.equal(new Set(mots).size, mots.length);
  });

  test.it("la liste du cours 9 est complète (20 en い, 10 en な, plus 便利)", () => {
    const l2 = ADJECTIFS.find(l => l.lecon === 2).adjectifs;
    assert.equal(l2.filter(a => a.type === "i").length, 20);
    assert.equal(l2.filter(a => a.type === "na").length, 11);
  });
});

test.describe("Adjectifs : liaisons (cours 12)", () => {
  const { ADJECTIFS, ADJECTIFS_CONTRAIRES } = chargerDonnees("data/adjectifs.js");
  const tous = ADJECTIFS.flatMap(l => l.adjectifs);

  test.it("les connotations valent « + » ou « - », et chaque leçon a des qualités et des défauts", () => {
    for (const a of tous.filter(x => x.conno)) assert.ok(["+", "-"].includes(a.conno), a.jp);
    for (const l of ADJECTIFS) {
      assert.ok(l.adjectifs.some(a => a.conno === "+"), `leçon ${l.lecon} : aucune qualité`);
      assert.ok(l.adjectifs.some(a => a.conno === "-"), `leçon ${l.lecon} : aucun défaut`);
    }
  });

  test.it("chaque leçon a des sujets complets", () => {
    for (const l of ADJECTIFS) {
      assert.ok(l.sujets.length > 0, `leçon ${l.lecon}`);
      for (const s of l.sujets) assert.ok(s.jp && s.kana && s.fr, JSON.stringify(s));
    }
  });

  test.it("les paires contradictoires ne citent que des adjectifs existants", () => {
    const mots = new Set(tous.map(a => a.jp));
    for (const [x, y] of ADJECTIFS_CONTRAIRES) assert.ok(mots.has(x) && mots.has(y), `${x} / ${y}`);
  });
});

test.describe("Adjectifs : devant un nom (cours 9)", () => {
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");

  test.it("chaque leçon a des noms à qualifier, complets", () => {
    for (const l of ADJECTIFS) {
      assert.ok(l.noms.length > 0, `leçon ${l.lecon}`);
      for (const n of l.noms) {
        assert.ok(n.jp && n.kana && n.fr, JSON.stringify(n));
        assert.match(n.kana, HIRAGANA, n.jp);
      }
    }
  });

  test.it("les adjectifs exclus (sansNom) et les traductions dédiées (frNom) sont cohérents", () => {
    const tous = ADJECTIFS.flatMap(l => l.adjectifs);
    for (const a of tous.filter(x => x.frNom)) assert.ok(a.frNom.trim() && !a.sansNom, a.jp);
    assert.deepEqual(Array.from(tous.filter(a => a.sansNom), a => a.jp).sort(), ["短い", "長い"].sort());
  });
});

test.describe("どう / どんな", () => {
  const { INTERROGATIFS } = chargerDonnees("data/interrogatifs.js");
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");

  test.it("chaque thème a son nom (町, 国, 人) et une leçon d'adjectifs existante", () => {
    for (const t of INTERROGATIFS.themes) {
      assert.ok(t.jp && t.kana && t.fr, JSON.stringify(t));
      assert.ok(INTERROGATIFS.noms[t.nom], `${t.jp} : nom « ${t.nom} » inconnu`);
      assert.ok(ADJECTIFS.some(l => l.lecon === t.lecon), `${t.jp} : leçon ${t.lecon}`);
    }
  });

  test.it("les thèmes du cours 12 sont là (日本, 京都, タイ, 田中さん)", () => {
    const jp = INTERROGATIFS.themes.map(t => t.jp);
    for (const x of ["日本", "京都", "タイ", "田中さん"]) assert.ok(jp.includes(x), x);
  });
});

test.describe("Adjectifs : personnes à décrire (leçon 3)", () => {
  const { ADJECTIFS } = chargerDonnees("data/adjectifs.js");
  test.it("les personnes ont écriture, lecture, traduction et genre", () => {
    const L3 = ADJECTIFS.find(l => l.lecon === 3);
    assert.ok(L3.personnes.length >= 4);
    for (const p of L3.personnes) {
      assert.ok(p.jp && p.kana && p.fr, JSON.stringify(p));
      assert.ok(["m", "f"].includes(p.genre), p.jp);
      assert.match(p.kana, HIRAGANA, p.jp);
    }
  });
  test.it("les adjectifs « personne » de la leçon 2 ont une connotation", () => {
    for (const a of ADJECTIFS.find(l => l.lecon === 2).adjectifs.filter(x => x.personne)) assert.ok(a.conno, a.jp);
  });
});
