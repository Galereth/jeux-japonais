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
