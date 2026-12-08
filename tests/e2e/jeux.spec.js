// Joue une partie complète de chaque jeu, comme une vraie personne.
const { test, expect } = require("@playwright/test");

// Avant chaque test : pas de police Google (inutile et parfois lente), et on relève les erreurs JavaScript.
test.beforeEach(async ({ page }, testInfo) => {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  // Ces tests lisent le texte des pages : sans furigana (testés à part dans furigana.spec.js).
  await page.addInitScript(() => { try { localStorage.setItem("jeux-japonais:furigana", "non"); } catch (e) { /* rien */ } });
  testInfo.erreurs = [];
  page.on("pageerror", e => testInfo.erreurs.push(e.message));
});

test.afterEach(async ({}, testInfo) => {
  expect(testInfo.erreurs, "erreurs JavaScript dans la page").toEqual([]);
});

test("l'accueil mène à tous les jeux, rangés par dossier, et à la révision", async ({ page }) => {
  const jeux = [
    ["Écriture", "Quiz de kana"], ["Écriture", "Quiz de kanji"],
    ["Vocabulaire", "Flashcards"], ["Vocabulaire", "Memory"], ["Vocabulaire", "Compteurs"], ["Vocabulaire", "La famille"], ["Vocabulaire", "Le corps humain"], ["Vocabulaire", "Les nombres"],
    ["Grammaire", "Particules à trous"], ["Grammaire", "これ・それ・あれ"], ["Grammaire", "Les adjectifs"], ["Grammaire", "Relier deux adjectifs"], ["Grammaire", "どう ou どんな"], ["Grammaire", "Dialogue どう・どんな"], ["Grammaire", "Décrire une ville"],
    ["Grammaire", "Décrire une personne"], ["Grammaire", "Décrire le physique"], ["Grammaire", "Décrire ma famille"]
  ];
  for (const [dossier, jeu] of jeux) {
    await page.goto("/");
    await page.locator("#dossiers .tuile", { hasText: dossier }).click();
    await expect(page.locator("#titre-dossier")).toContainText(dossier);
    await page.locator("#jeux .tuile", { hasText: jeu }).click();
    await expect(page.locator("h1")).toContainText(jeu);
    // Le lien de retour ramène dans le dossier du jeu.
    await expect(page.locator("header.entete a").first()).toHaveText(`← ${dossier}`);
  }
  await page.goto("/");
  await page.locator("a.bandeau-revision").click();
  await expect(page.locator("h1")).toContainText("Révision du jour");
});

test("dossiers : ouvrir, revenir, et chaque jeu est dans un seul dossier", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#dossiers .tuile")).toHaveCount(3);
  const total = await page.locator("#jeux .tuile").count();
  const parDossier = await page.locator("#jeux .tuile[data-dossier]").count();
  expect(parDossier).toBe(total);

  await page.locator("#dossiers .tuile", { hasText: "Grammaire" }).click();
  await expect(page).toHaveURL(/#grammaire$/);
  await expect(page.locator("#jeux .tuile:visible")).toHaveCount(10);
  await expect(page.locator("#dossiers")).toBeHidden();

  // Depuis un jeu, « ← Grammaire » ramène dans le dossier.
  await page.locator("#jeux .tuile", { hasText: "Décrire une ville" }).click();
  await page.locator("header.entete a").first().click();
  await expect(page).toHaveURL(/#grammaire$/);
  await expect(page.locator("#titre-dossier")).toContainText("Grammaire");

  await page.getByText("← Tous les dossiers").click();
  await expect(page.locator("#dossiers")).toBeVisible();
  await expect(page.locator("#jeux")).toBeHidden();
});

test("flashcards : une série de 10 cartes jusqu'au résultat", async ({ page }) => {
  await page.goto("/jeux/flashcards/");
  await page.getByText("10", { exact: true }).click();
  await page.getByRole("button", { name: "Commencer" }).click();

  await expect(page.locator("#txt-progression")).toHaveText("0 / 10");
  await expect(page.locator("#recto-principal")).not.toBeEmpty();

  // On retourne la carte : le dos affiche la traduction.
  await page.locator("#carte").click();
  await expect(page.locator("#carte")).toHaveClass(/retournee/);
  await expect(page.locator("#dos-principal")).not.toBeEmpty();

  // Une carte ratée revient : il faut donc plus de 10 réponses.
  await page.getByRole("button", { name: "À revoir" }).click();
  for (let i = 0; i < 20 && !(await page.locator("#ecran-resultat").isVisible()); i++) {
    await page.getByRole("button", { name: "Je savais" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
  await expect(page.locator("#score")).toHaveText("9 / 10");
  await expect(page.locator("#liste-erreurs li")).toHaveCount(1);
});

// Bouton de réponse dont le texte (hors chiffre du raccourci) vaut exactement `texte`.
const reponse = (page, texte) =>
  page.locator(".reponse").filter({ has: page.locator("span:last-child").getByText(texte, { exact: true }) });
// Bouton à deux lignes (mot + lecture) dont le mot vaut exactement `texte`.
const reponseDouble = (page, texte) =>
  page.locator(".reponse").filter({ has: page.locator(".r-texte").getByText(texte, { exact: true }) });
const autreReponse = (page, texte) =>
  page.locator(".reponse").filter({ hasNot: page.locator("span:last-child").getByText(texte, { exact: true }) }).first();

// Lit la bonne réponse d'une question de kana dans les données de la page.
async function bonneLecture(page) {
  const car = await page.locator("#question").innerText();
  return page.evaluate(c => {
    for (const g of window.KANA) for (const k of g.kana) if (k.hira === c || k.kata === c) return k.r;
  }, car);
}

test("quiz de kana (QCM) : bonnes et mauvaises réponses", async ({ page }) => {
  await page.goto("/jeux/quiz-kana/");
  await page.getByRole("button", { name: "Commencer" }).click();

  let bonnes = 0;
  for (let i = 0; i < 20; i++) {
    await expect(page.locator(".reponse")).toHaveCount(4);
    const r = await bonneLecture(page);
    const bouton = i % 4 === 0 ? autreReponse(page, r) : reponse(page, r);
    await bouton.click();
    if (i % 4 === 0) {
      await expect(page.locator("#retour")).toContainText(`se lit « ${r} »`);
      await page.getByRole("button", { name: "Suivant" }).click();
    } else {
      bonnes++;
      await expect(page.locator("#retour")).toContainText("✓");
    }
    if (i < 19) await expect(page.locator("#txt-progression")).toHaveText(`${i + 2} / 20`);
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
  await expect(page.locator("#score")).toHaveText(`${bonnes} / 20`);
});

test("quiz de kana (saisie) : accepte les variantes comme « si »", async ({ page }) => {
  await page.goto("/jeux/quiz-kana/");
  await page.getByText("je tape la réponse").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  // On tape la variante quand il y en a une (« si » pour し), et en majuscules.
  for (let i = 0; i < 20; i++) {
    const r = await bonneLecture(page);
    const variante = await page.evaluate(c => {
      for (const g of window.KANA) for (const k of g.kana) if (k.hira === c || k.kata === c) return k.alt[0] || null;
    }, await page.locator("#question").innerText());
    await page.locator("#champ").fill((variante || r).toUpperCase());
    await page.keyboard.press("Enter");
    await expect(page.locator("#retour")).toContainText("✓");
    if (i < 19) await expect(page.locator("#txt-progression")).toHaveText(`${i + 2} / 20`);
  }
  await expect(page.locator("#score")).toHaveText("20 / 20");
});

test("quiz de kanji : la fiche du kanji s'affiche après la réponse", async ({ page }) => {
  await page.goto("/jeux/quiz-kanji/");
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 10; i++) {
    const kanji = await page.locator("#question").innerText();
    const sens = await page.evaluate(c => window.KANJI.flatMap(f => f.kanji).find(k => k.k === c).sens, kanji);
    await reponse(page, sens).click();
    await expect(page.locator("#fiche")).toBeVisible();
    await expect(page.locator("#fiche")).toContainText(sens);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("10 / 10");
});

test("memory : trouver toutes les paires", async ({ page }) => {
  await page.goto("/jeux/memory/");
  await page.getByText("8 paires").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  const cartes = page.locator(".memo");
  await expect(cartes).toHaveCount(16);
  const paires = await cartes.evaluateAll(els => els.map(e => e.dataset.paire));

  // Une erreur pour commencer : les deux cartes se retournent.
  const autre = paires.findIndex(p => p !== paires[0]);
  await cartes.nth(0).click();
  await cartes.nth(autre).click();
  await expect(cartes.nth(0)).not.toHaveClass(/visible/, { timeout: 3000 });

  // Puis toutes les paires sans faute.
  const faites = new Set();
  for (let i = 0; i < paires.length; i++) {
    if (faites.has(i)) continue;
    const j = paires.findIndex((p, k) => k !== i && p === paires[i]);
    await cartes.nth(i).click();
    await cartes.nth(j).click();
    faites.add(i); faites.add(j);
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
  await expect(page.locator("#score")).toHaveText("9 coups");
});

test("compteurs : 10 questions, la bonne réponse est toujours unique", async ({ page }) => {
  await page.goto("/jeux/compteurs/");
  await page.getByText("Revoir le tableau des compteurs").click();
  await expect(page.locator(".tableaux table")).toHaveCount(4);
  await expect(page.locator(".tableaux .irr", { hasText: "さんば" })).toBeVisible();

  await page.getByText("Un peu de tout").click();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 10; i++) {
    await expect(page.locator(".reponse")).toHaveCount(4);
    await page.locator(".reponse").nth(i % 4).click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await expect(page.locator("#phrase")).toContainText("います。");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});

test("révision du jour : une erreur au quiz de kana remonte dans la révision, et la série démarre", async ({ page }) => {
  // Une erreur volontaire sur la première question du quiz de kana.
  await page.goto("/jeux/quiz-kana/");
  await page.getByRole("button", { name: "Commencer" }).click();
  const r = await bonneLecture(page);
  const rate = await page.locator("#question").innerText();
  await autreReponse(page, r).click();
  await expect(page.getByRole("button", { name: "Suivant" })).toBeVisible();

  // Le bilan de la révision le signale.
  await page.goto("/jeux/revision/");
  await expect(page.locator("#b-serie")).toHaveText("0");
  await expect(page.locator("#b-arevoir")).toHaveText("1");
  await expect(page.locator("#choix-sujets")).toContainText("1 à revoir");

  // Révision express : uniquement les kana, le kana raté doit être posé.
  for (const sujet of ["Vocabulaire", "Kanji", "Compteurs", "Famille", "Adjectifs", "Relier deux adjectifs", "どう ou どんな", "Décrire une ville", "Décrire une personne", "これ・それ・あれ", "Le corps humain", "Décrire ma famille", "Dialogue どう・どんな", "Les nombres", "Particules", "Décrire le physique"]) await page.locator("#choix-sujets label", { hasText: new RegExp(sujet) }).click();
  await page.getByText("Express").click();
  await page.getByRole("button", { name: "Commencer la révision" }).click();

  const vus = [];
  for (let i = 0; i < 10; i++) {
    vus.push(await page.locator("#question").innerText());
    await expect(page.locator("#sujet")).toHaveText("Kana");
    await reponse(page, await bonneLecture(page)).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  expect(vus).toContain(rate);
  await expect(page.locator("#score")).toHaveText("10 / 10");
  await expect(page.locator("#txt-serie-jours")).toContainText("Premier jour");

  // L'accueil affiche la série.
  await page.goto("/");
  await expect(page.locator("#bandeau-texte")).toContainText("Faite aujourd'hui");
});

test("famille : arbre généalogique, la case « ？ » se révèle après la réponse", async ({ page }) => {
  await page.goto("/jeux/famille/");
  await page.getByText("Revoir le tableau").click();
  await expect(page.locator("#tableau-famille")).toContainText("お母さん");

  await page.getByText("L'arbre généalogique").click();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 10; i++) {
    await expect(page.locator("#arbre .cible")).toContainText("？");
    // Bonne réponse lue dans les données de la page.
    const bonne = await page.evaluate(() => {
      const consigne = document.getElementById("consigne").textContent;
      const registre = consigne.startsWith("C'est ta famille") ? "moi" : "vous";
      const emoji = document.querySelector("#arbre .cible .arbre-emoji").textContent;
      const centreHomme = document.querySelector("#arbre .centre small").textContent === "un homme";
      const m = window.FAMILLE.find(x => x.arbre && x.emoji === emoji && (!x.conjoint || x.conjoint === (centreHomme ? "homme" : "femme")));
      return m[registre].jp;
    });
    await reponseDouble(page, bonne).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator("#arbre .cible")).toContainText(bonne);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("10 / 10");
});

test("famille : se tromper de registre est expliqué", async ({ page }) => {
  await page.goto("/jeux/famille/");
  await page.getByRole("button", { name: "Commencer" }).click();
  const consigne = await page.locator("#consigne").innerText();
  const moi = consigne.startsWith("Tu parles de ta famille");
  // On choisit la même personne dans le mauvais registre.
  const piege = await page.evaluate(estMoi => {
    const texte = document.getElementById("question").textContent;
    const m = window.FAMILLE.find(x => texte.includes(x.fr[estMoi ? 0 : 1].replace(/^./, c => c.toUpperCase())));
    return m[estMoi ? "vous" : "moi"].jp;
  }, moi);
  await reponseDouble(page, piege).click();
  await expect(page.locator("#retour")).toContainText("C'est la bonne personne");
});

test("adjectifs : construire la forme négative avec les étiquettes", async ({ page }) => {
  await page.goto("/jeux/adjectifs/");
  await page.getByText("Revoir les règles").click();
  await expect(page.locator(".regles")).toContainText("よくない");

  await page.getByText("Construire la forme négative").click();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 10; i++) {
    const reponse = await page.evaluate(() => {
      const t = document.getElementById("question").textContent;
      const a = window.ADJECTIFS.flatMap(l => l.adjectifs).find(x => t.startsWith(x.jp + "です"));
      return Logique.morceauxNegatif(a, "kana").reponse;
    });
    // Une erreur volontaire puis effacement, sur la première question.
    if (i === 0) {
      await page.locator(".tuile-mot", { hasText: /^な$/ }).click();
      await page.getByRole("button", { name: "Effacer" }).click();
      await expect(page.locator("#ligne-reponse")).toContainText("Touche les étiquettes");
    }
    for (const morceau of reponse) {
      await page.locator(".tuile-mot:not([disabled])").filter({ hasText: new RegExp(`^${morceau}$`) }).first().click();
    }
    await page.getByRole("button", { name: "Valider" }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("10 / 10");
});

test("adjectifs : きれい est un piège expliqué", async ({ page }) => {
  await page.goto("/jeux/adjectifs/");
  await page.getByText("い ou な ?").click();
  await page.getByText("20 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  // Les pièges reviennent deux fois plus : on cherche きれい ou 有名 dans la série
  // (et on relance une série si le hasard n'en a pas tiré, pour que le test reste fiable).
  for (let serie = 0; serie < 5; serie++) {
    for (let i = 0; i < 20; i++) {
      const mot = await page.locator("#question").innerText();
      const estPiege = /きれい|有名/.test(mot);
      // Bonne réponse pour les adjectifs ordinaires (sinon ils reviendraient en priorité et chasseraient les pièges).
      const type = await page.evaluate(m => window.ADJECTIFS.flatMap(l => l.adjectifs).find(a => m.split("\n")[0] === a.jp).type, mot);
      await page.getByRole("button", { name: estPiege ? "Adjectif en い" : (type === "i" ? "Adjectif en い" : "Adjectif en な") }).click();
      if (estPiege) {
        await expect(page.locator("#retour")).toContainText("Non, c'est un adjectif en な");
        await expect(page.locator("#info")).toContainText("Piège");
        return;
      }
      await page.getByRole("button", { name: "Suivant" }).click();
    }
    await page.getByRole("button", { name: "Nouveau quiz" }).click();
  }
  throw new Error("aucun piège dans 5 séries de 20 questions");
});

test("relier deux adjectifs : la bonne liaison, sans que la traduction ne la donne", async ({ page }) => {
  await page.goto("/jeux/liaisons/");
  await page.getByText("Quelle liaison ?").click();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 10; i++) {
    await expect(page.locator("#traduction")).toHaveText("");
    const attendue = await page.evaluate(() => {
      const mots = [...document.querySelectorAll("#paire .carte-adj .jp:first-child")].map(e => e.textContent);
      const tous = window.ADJECTIFS.flatMap(l => l.adjectifs);
      const [a, b] = mots.map(m => tous.find(x => x.jp === m));
      return Logique.liaisonAttendue(a, b) === "ga" ? "〜ですが、" : a.type === "i" ? "〜くて、" : "〜で、";
    });
    await page.locator(".reponse", { hasText: attendue }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator("#info")).toContainText("connotation");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("10 / 10");
});

test("relier deux adjectifs : construire la phrase avec les étiquettes", async ({ page }) => {
  await page.goto("/jeux/liaisons/");
  await page.getByText("Construire la phrase").click();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 5; i++) {
    const reponse = await page.evaluate(() => {
      const mots = [...document.querySelectorAll("#paire .carte-adj .jp:first-child")].map(e => e.textContent);
      const sujetJp = document.querySelector("#paire .sujet-adj").textContent.replace(/は$/, "");
      const lecon = window.ADJECTIFS.find(l => l.sujets.some(s => s.jp === sujetJp));
      const sujet = lecon.sujets.find(s => s.jp === sujetJp);
      const tous = window.ADJECTIFS.flatMap(l => l.adjectifs);
      const [a, b] = mots.map(m => tous.find(x => x.jp === m));
      return Logique.morceauxPhraseLiee(sujet, a, b, "kana").reponse;
    });
    for (const morceau of reponse) {
      await page.locator(".tuile-mot:not([disabled])").filter({ hasText: new RegExp(`^${morceau}$`) }).first().click();
    }
    await page.getByRole("button", { name: "Valider" }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
});

test("révision du jour : les liaisons d'adjectifs y figurent", async ({ page }) => {
  await page.goto("/jeux/revision/");
  for (const label of await page.locator("#choix-sujets label").all()) {
    if (!(await label.innerText()).includes("Relier deux adjectifs")) await label.click();
  }
  await page.getByRole("button", { name: "Commencer la révision" }).click();
  // 6 éléments : 3 liaisons (くて, で, ですが) × 2 types de question.
  for (let i = 0; i < 6; i++) {
    await expect(page.locator("#sujet")).toHaveText("Relier deux adjectifs");
    await page.locator(".reponse").first().click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await expect(page.locator("#info")).toContainText("connotation");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});

test("adjectifs : あまり, avec un message adapté à chaque erreur", async ({ page }) => {
  await page.goto("/jeux/adjectifs/");
  await page.locator("input[name=mode][value=amari]").check();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  // 1re question : la phrase sans あまり → message « Il manque あまり ».
  await page.locator(".reponse").filter({ hasNotText: "あまり" }).click();
  await expect(page.locator("#retour")).toContainText("Il manque あまり");
  await expect(page.locator("#info")).toContainText("toujours avec le négatif");
  await page.getByRole("button", { name: "Suivant" }).click();

  // 2e question : あまり + affirmatif, calculé exactement (un filtre sur « ない » échouait avec つまらない).
  const affirmatifTexte = await page.evaluate(() => {
    const fr = document.getElementById("question").textContent;
    const jp = document.querySelector("#traduction .jp").textContent;
    for (const l of window.ADJECTIFS) for (const s of l.sujets) for (const a of l.adjectifs) {
      if (a.jp === jp && fr.includes(`${s.fr} n'est pas tellement`)) return `${s.jp}はあまり${Logique.affirmatifAdjectif(a)}。`;
    }
  });
  await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d?${affirmatifTexte}$`) }).click();
  await expect(page.locator("#retour")).toContainText("toujours avec la forme négative");
  await page.getByRole("button", { name: "Suivant" }).click();

  // Les suivantes : la bonne phrase, calculée depuis la page.
  for (let i = 2; i < 10; i++) {
    // L'adjectif à utiliser est indiqué sous la question (つまらない et たいくつ veulent tous deux dire « ennuyeux »).
    const bonne = await page.evaluate(() => {
      const fr = document.getElementById("question").textContent;
      const jp = document.querySelector("#traduction .jp").textContent;
      for (const l of window.ADJECTIFS) for (const s of l.sujets) for (const a of l.adjectifs) {
        if (a.jp === jp && fr.includes(`${s.fr} n'est pas tellement`)) return Logique.phraseAmari(s, a);
      }
    });
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d?${bonne}$`) }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("8 / 10");
});

test("adjectifs : devant un nom, な ou pas", async ({ page }) => {
  await page.goto("/jeux/adjectifs/");
  await page.getByText("Revoir les règles").click();
  await expect(page.locator(".regles")).toContainText("静かな町");

  await page.locator("input[name=mode][value=nom]").check();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 10; i++) {
    const [adjJp, nomJp] = (await page.locator("#question > span").first().evaluate(e => e.childNodes[0].textContent + "|" + e.childNodes[2].textContent)).split("|");
    const type = await page.evaluate(j => window.ADJECTIFS.flatMap(l => l.adjectifs).find(a => a.jp === j).type, adjJp);
    // Première question : volontairement fausse, pour vérifier le message.
    const juste = i > 0;
    const veutNa = type === "na";
    await page.getByRole("button", { name: (veutNa === juste) ? "Ajouter な" : "Rien à ajouter" }).click();
    if (juste) {
      await expect(page.locator("#retour")).toContainText("✓");
    } else {
      await expect(page.locator("#retour")).toContainText(veutNa ? "il faut な devant le nom" : "rien à ajouter");
    }
    await expect(page.locator("#info")).toContainText(adjJp + (veutNa ? "な" : "") + nomJp + "です。");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("9 / 10");
});

test("どう ou どんな : la bonne question puis la bonne réponse", async ({ page }) => {
  await page.goto("/jeux/interrogatifs/");
  await page.getByText("Revoir la règle").click();
  await expect(page.locator(".regles")).toContainText("京都はどんな町ですか。");

  await page.getByText("Un peu de tout").click();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 10; i++) {
    // Bonne réponse calculée depuis la page : la question (FR ou JP) donne le thème et le type.
    const bonne = await page.evaluate(() => {
      const { themes, noms } = window.INTERROGATIFS;
      const consigne = document.getElementById("consigne").textContent;
      const texte = document.getElementById("question").textContent;
      const choix = [...document.querySelectorAll(".reponse span:last-child")].map(e => e.textContent);
      if (consigne.startsWith("Comment pose-t-on")) {
        const t = themes.find(x => texte.includes(x.fr.charAt(0).toUpperCase() + x.fr.slice(1)) || texte.includes(x.fr));
        return texte.includes("quel genre") ? Logique.questionDonna(t, noms[t.nom]) : Logique.questionDou(t);
      }
      // Réponse : la seule qui n'est pas un piège connu.
      const t = themes.find(x => texte.startsWith(x.jp + "は"));
      if (texte.includes("どんな")) {
        const nom = noms[t.nom];
        return choix.find(c => window.ADJECTIFS.flatMap(l => l.adjectifs).some(a => Logique.reponseDonna(a, nom) === c));
      }
      const adjs = window.ADJECTIFS.flatMap(l => l.adjectifs);
      return choix.find(c => Logique.pairesAdjectifs(adjs, window.ADJECTIFS_CONTRAIRES).some(([a, b]) => Logique.phraseLiee(t, a, b) === c));
    });
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d?${bonne}$`) }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator("#info .dialogue")).toBeVisible();
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("10 / 10");
});

test("どう ou どんな : どう devant un nom est expliqué", async ({ page }) => {
  await page.goto("/jeux/interrogatifs/");
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  // Une forme où どう est devant le nom (どうな町 ou どう町, selon le tirage).
  await page.locator(".reponse").filter({ hasText: "どう" }).filter({ hasNotText: "どうですか" }).first().click();
  await expect(page.locator("#retour")).toContainText("どう ne se place jamais devant un nom");
});

test("décrire une ville : construire la phrase avec les étiquettes", async ({ page }) => {
  await page.goto("/jeux/description/");
  await page.getByText("Revoir les trois structures").click();
  await expect(page.locator(".regles")).toContainText("奈良は静かで、小さい町です。");
  await page.getByText("5 phrases").click();
  await page.getByRole("button", { name: "Commencer" }).click();

  for (let i = 0; i < 5; i++) {
    // Bonne réponse : on retrouve thème, adjectifs et structure à partir des pastilles et de la phrase cible.
    const reponse = await page.evaluate(() => {
      const { themes, noms } = window.INTERROGATIFS;
      const sujet = document.querySelector("#paire .sujet-adj").textContent.replace(/は$/, "");
      const t = themes.find(x => x.jp === sujet);
      const [ja, jb] = [...document.querySelectorAll("#paire .carte-adj:not(.carte-nom) .jp")].map(e => e.textContent);
      const tous = window.ADJECTIFS.flatMap(l => l.adjectifs);
      const a = tous.find(x => x.jp === ja), b = tous.find(x => x.jp === jb);
      const cible = document.getElementById("cible").textContent;
      const s = cible.includes("pas très") ? "ga-amari" : cible.includes("mais") ? "ga-nom" : "te-nom";
      return Logique.morceauxDescription(t, noms[t.nom], a, b, s).reponse;
    });
    for (const morceau of reponse) {
      await page.locator(".tuile-mot:not([disabled])").filter({ hasText: new RegExp(`^${morceau}$`) }).first().click();
    }
    await page.getByRole("button", { name: "Valider" }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator("#info .etapes li").first()).toBeVisible();
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("5 / 5");
});

test("décrire une ville : la bonne phrase parmi 4", async ({ page }) => {
  await page.goto("/jeux/description/");
  await page.getByText("La bonne phrase (4 choix)").click();
  await page.getByText("5 phrases").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 5; i++) {
    await expect(page.locator(".reponse")).toHaveCount(4);
    await page.locator(".reponse").nth(i % 4).click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});

test("décrire une personne : construire la phrase", async ({ page }) => {
  await page.goto("/jeux/personne/");
  await page.getByText("5 phrases").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 5; i++) {
    await expect(page.locator("#paire .carte-nom")).toContainText("人");
    const reponse = await page.evaluate(() => {
      const L3 = window.ADJECTIFS.find(l => l.lecon === 3);
      const sujet = document.querySelector("#paire .sujet-adj").textContent.replace(/は$/, "");
      const p = L3.personnes.find(x => x.jp === sujet);
      const [ja, jb] = [...document.querySelectorAll("#paire .carte-adj:not(.carte-nom) .jp")].map(e => e.textContent);
      const tous = window.ADJECTIFS.flatMap(l => l.adjectifs);
      const a = tous.find(x => x.jp === ja), b = tous.find(x => x.jp === jb);
      const cible = document.getElementById("cible").textContent;
      const s = cible.includes("pas très") ? "ga-amari" : cible.includes("mais") ? "ga-nom" : "te-nom";
      return Logique.morceauxDescription(p, window.INTERROGATIFS.noms.hito, a, b, s).reponse;
    });
    for (const morceau of reponse) {
      await page.locator(".tuile-mot:not([disabled])").filter({ hasText: new RegExp(`^${morceau}$`) }).first().click();
    }
    await page.getByRole("button", { name: "Valider" }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("5 / 5");
});

// これ・それ・あれ : la bonne réponse se lit dans la scène (qui parle, où est l'objet).
async function reponseDemonstratif(page) {
  return page.evaluate(() => {
    const objet = document.querySelector("#scene .objet-scene");
    const position = objet.closest(".fond") ? "loin" : [...document.querySelectorAll("#scene .place")].indexOf(objet.closest(".place")) === 0 ? "gauche" : "droite";
    const locuteur = document.querySelector("#scene .perso.parle").dataset.cote;
    const o = window.DEMONSTRATIFS.objets.find(x => x.jp === objet.querySelector(".nom-objet").textContent);
    const serie = Logique.serieDemonstrative(position, locuteur);
    const consigne = document.getElementById("consigne").textContent;
    const choix = [...document.querySelectorAll(".reponse span:last-child")].map(e => e.textContent);
    if (choix.length === 3 && choix.every(c => c.endsWith("です。"))) {
      const question = Logique.questionDemonstrative(Logique.serieDemonstrative(position, locuteur === "gauche" ? "droite" : "gauche"));
      return { texte: Logique.phraseDemonstrative(serie, o), serie, question, o };
    }
    if (consigne.includes("＿＿は") && choix.some(c => c.length > 2)) return { texte: Logique.groupeDemonstratif(serie, o), serie, o };
    return { texte: Logique.pronomDemonstratif(serie), serie, o };
  });
}

test("これ・それ・あれ : un peu de tout, la scène donne la réponse", async ({ page }) => {
  await page.goto("/jeux/demonstratifs/");
  await page.getByText("Revoir la règle").click();
  await expect(page.locator(".regles")).toContainText("この本は先生の本です。");
  await page.getByText("Un peu de tout").click();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 10; i++) {
    await expect(page.locator("#scene .perso")).toHaveCount(2);
    await expect(page.locator("#scene .objet-scene")).toHaveCount(1);
    const { texte } = await reponseDemonstratif(page);
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d?${texte}$`) }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator("#info .regle-appliquee")).toBeVisible();
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("10 / 10");
});

test("これ・それ・あれ : これ本 et le changement de point de vue sont expliqués", async ({ page }) => {
  await page.goto("/jeux/demonstratifs/");
  await page.locator("input[name=mode][value=adjectif]").check();
  await page.getByText("10 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page.locator(".reponse")).toHaveCount(4);
  await page.locator(".reponse").filter({ hasText: /^\d?(これ|それ|あれ)/ }).click();
  await expect(page.locator("#retour")).toContainText("s'emploient seuls");

  await page.getByRole("link", { name: "Changer les réglages" }).click();
  await page.locator("input[name=mode][value=reponse]").check();
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 10; i++) {
    const { serie, question } = await reponseDemonstratif(page);
    await expect(page.locator("#scene .bulle.jp")).toHaveText(question);
    if (serie === "a") {
      await page.locator(".reponse").filter({ hasText: /あれは/ }).click();
      await page.getByRole("button", { name: "Suivant" }).click();
      continue;
    }
    // Répéter le mot de celui qui demande : faux, le point de vue change.
    await page.locator(".reponse").filter({ hasText: new RegExp(question.slice(0, 2) + "は") }).click();
    await expect(page.locator("#retour")).toContainText("Le point de vue change");
    await expect(page.locator("#info .dialogue")).toBeVisible();
    break;
  }
});

test("révision du jour : これ・それ・あれ y figure", async ({ page }) => {
  await page.goto("/jeux/revision/");
  for (const label of await page.locator("#choix-sujets label").all()) {
    if (!(await label.innerText()).includes("これ・それ・あれ")) await label.click();
  }
  await page.getByRole("button", { name: "Commencer la révision" }).click();
  // 9 éléments : 3 types de question × これ / それ / あれ.
  for (let i = 0; i < 9; i++) {
    await expect(page.locator("#sujet")).toHaveText("これ・それ・あれ");
    await page.locator(".reponse").first().click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});

test("le corps humain : montrer chaque partie sur le personnage", async ({ page }) => {
  await page.goto("/jeux/corps/");
  await page.getByText("Revoir le vocabulaire").click();
  await expect(page.locator("#liste-vocab li")).toHaveCount(12);
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 12; i++) {
    await expect(page.locator("#personnage .repere")).toHaveCount(12);
    const mot = await page.locator("#question").innerText();
    // Une question sur deux par la pastille, l'autre en touchant le dessin quand la partie y est seule.
    const surDessin = i % 2 === 1 && ["目", "耳", "首", "手", "足", "お腹"].includes(mot);
    if (surDessin) await page.locator(`#personnage .dessin [data-partie="${mot}"]`).first().click();
    else await page.locator(`#personnage .repere[data-partie="${mot}"] .pastille`).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator(`#personnage .repere.bon text`)).toHaveText(mot);
    await expect(page.locator("#info")).toContainText("が");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("12 / 12");
});

test("le corps humain : une erreur dit ce qu'on a touché, et nommer la partie montrée", async ({ page }) => {
  await page.goto("/jeux/corps/");
  await page.getByRole("button", { name: "Commencer" }).click();
  const mot = await page.locator("#question").innerText();
  const autre = mot === "耳" ? "鼻" : "耳";
  await page.locator(`#personnage .repere[data-partie="${autre}"] .pastille`).click();
  await expect(page.locator("#retour")).toContainText(`Là, c'est ${autre}`);
  await expect(page.locator("#personnage .repere.mauvais text")).toHaveText(autre);
  await expect(page.locator("#personnage .repere.bon text")).toHaveText(mot);

  await page.getByRole("link", { name: "Changer les réglages" }).click();
  await page.locator("input[name=mode][value=nommer]").check();
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 12; i++) {
    await expect(page.locator("#personnage .repere")).toHaveCount(1);
    await expect(page.locator("#personnage .repere.marque text")).toHaveText("?");
    const mot = await page.locator("#personnage .repere").getAttribute("data-partie");
    await expect(page.locator(".reponse")).toHaveCount(4);
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${mot}$`) }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("12 / 12");
});

test("révision du jour : le corps humain, avec le personnage", async ({ page }) => {
  await page.goto("/jeux/revision/");
  for (const label of await page.locator("#choix-sujets label").all()) {
    if (!(await label.innerText()).includes("Le corps humain")) await label.click();
  }
  await page.getByRole("button", { name: "Commencer la révision" }).click();
  for (let i = 0; i < 12; i++) {
    await expect(page.locator("#sujet")).toHaveText("Le corps humain");
    await expect(page.locator("#illustration .repere")).toHaveCount(1);
    const mot = await page.locator("#illustration .repere").getAttribute("data-partie");
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${mot}$`) }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
  // Les autres sujets n'ont pas d'illustration.
  await page.goto("/jeux/revision/");
  await expect(page.locator("#illustration")).toBeHidden();
});

// Décrire ma famille : la bonne réponse se déduit du dessin (on reconstruit la famille).
async function reponseMaFamille(page) {
  return page.evaluate(() => {
    const rangees = [...document.querySelectorAll("#dessin .rangee-famille:not(.animaux)")];
    const emojis = r => [...r.querySelectorAll(".membre .emoji")].map(e => e.textContent);
    const grandsParents = rangees.length === 3 ? emojis(rangees[0]).map(e => e === "👴" ? "grand-pere" : "grand-mere") : [];
    const enfants = [...rangees[rangees.length - 1].querySelectorAll(".membre")];
    const ageDe = m => Number(m.querySelector(".legende").textContent.match(/(\d+) ans/)[1]);
    const ageMoi = ageDe(enfants.find(m => m.classList.contains("moi")));
    const fratrie = enfants.filter(m => !m.classList.contains("moi")).map(m => {
      const age = ageDe(m), fille = m.querySelector(".emoji").textContent === "👧";
      return { id: age > ageMoi ? (fille ? "grande-soeur" : "grand-frere") : (fille ? "petite-soeur" : "petit-frere"), age };
    });
    const animaux = [...document.querySelectorAll("#dessin .animaux .emoji")].map(e => e.textContent);
    const animal = animaux.length ? { jp: animaux[0] === "🐈" ? "猫" : "犬", kana: animaux[0] === "🐈" ? "ねこ" : "いぬ", fr: ["", ""], emoji: animaux[0], n: animaux.length } : null;
    const phrases = Logique.phrasesFamille({ ageMoi, grandsParents, fratrie, animal }, window.FAMILLE, window.COMPTEURS, window.CHIFFRES);
    const trou = document.querySelector("#texte .trou.actif");
    const p = [...document.querySelectorAll("#texte .phrase-famille")].indexOf(trou.parentElement);
    const i = [...trou.parentElement.children].indexOf(trou);
    return phrases[p].segments[i].jp;
  });
}

test("décrire ma famille : compléter le texte de 3 familles d'après le dessin", async ({ page }) => {
  await page.goto("/jeux/ma-famille/");
  await page.getByText("Revoir la règle").click();
  await expect(page.locator(".regles")).toContainText("私は兄が一人と妹が二人います。");
  await page.getByRole("button", { name: "Commencer" }).click();
  let trous = 0;
  for (let famille = 0; famille < 3; famille++) {
    await expect(page.locator("#dessin .membre.moi")).toHaveCount(1);
    for (;;) {
      const bonne = await reponseMaFamille(page);
      await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${bonne}$`) }).click();
      await expect(page.locator("#retour")).toContainText("✓");
      trous += 1;
      const texteBouton = await page.locator("#btn-suivant").innerText();
      if (texteBouton.startsWith("Suivant")) { await page.locator("#btn-suivant").click(); continue; }
      // Fin de la famille : plus aucun trou vide, texte en kana et traduction.
      await expect(page.locator("#texte .trou.bon")).toHaveCount(await page.locator("#texte .phrase-famille").count());
      await expect(page.locator("#info .traduction-famille")).toContainText("dans ma famille");
      await page.locator("#btn-suivant").click();
      break;
    }
  }
  await expect(page.locator("#score")).toHaveText(`${trous} / ${trous}`);
});

test("décrire ma famille : une erreur montre la bonne réponse et l'explication", async ({ page }) => {
  await page.goto("/jeux/ma-famille/");
  await page.getByRole("button", { name: "Commencer" }).click();
  const bonne = await reponseMaFamille(page);
  await page.locator(".reponse").filter({ hasNotText: new RegExp(`^\\d${bonne}$`) }).first().click();
  await expect(page.locator("#retour")).toContainText("✗");
  await expect(page.locator("#texte .trou.mauvais s")).toHaveCount(1);
  await expect(page.locator("#texte .trou.mauvais")).toContainText(bonne);
});

test("révision du jour : décrire ma famille, avec le dessin", async ({ page }) => {
  await page.goto("/jeux/revision/");
  for (const label of await page.locator("#choix-sujets label").all()) {
    if (!(await label.innerText()).includes("Décrire ma famille")) await label.click();
  }
  await page.getByRole("button", { name: "Commencer la révision" }).click();
  for (let i = 0; i < 8; i++) {
    await expect(page.locator("#sujet")).toHaveText("Décrire ma famille");
    await expect(page.locator("#illustration .membre.moi")).toHaveCount(1);
    await expect(page.locator("#question")).toContainText("＿＿");
    await page.locator(".reponse").first().click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});

// Dialogue どう / どんな : la bonne réplique se déduit de l'intention affichée dans la bulle.
async function repliqueAttendue(page) {
  return page.evaluate(() => {
    const bulle = document.querySelector("#conversation .bulle-dialogue.actif");
    const intention = bulle.querySelector(".intention").textContent;
    const choix = [...document.querySelectorAll(".reponse span:last-child")].map(e => e.textContent);
    if (intention.includes("veut savoir")) {
      return choix.find(c => intention.includes("ce que") ? /はどうですか。$/.test(c) : /はどんな(町|国)ですか。$/.test(c));
    }
    const repliques = [...document.querySelectorAll("#conversation .replique")];
    const question = repliques[repliques.length - 2].querySelector(".bulle-dialogue > span.jp").textContent;
    const { themes, noms } = window.INTERROGATIFS;
    const theme = themes.find(t => question.startsWith(t.jp + "は"));
    const L2 = window.ADJECTIFS.find(l => l.lecon === 2).adjectifs;
    const [a, b] = [...bulle.querySelectorAll(".intention .jp")].map(e => L2.find(x => x.jp === e.textContent));
    if (question.includes("どうですか")) return Logique.phraseLiee(theme, a, b);
    return Logique.descriptionVille(theme, noms[theme.nom], a, b, a.conno === b.conno ? "te-nom" : "ga-nom");
  });
}

test("dialogue どう・どんな : compléter 3 conversations de 4 répliques", async ({ page }) => {
  await page.goto("/jeux/dialogue/");
  await page.getByText("Revoir la règle").click();
  await expect(page.locator(".regles")).toContainText("奈良はどんな町ですか。");
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let d = 0; d < 3; d++) {
    for (let k = 0; k < 4; k++) {
      await expect(page.locator("#conversation .replique")).toHaveCount(k + 1);
      const bonne = await repliqueAttendue(page);
      await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${bonne}$`) }).click();
      await expect(page.locator("#retour")).toContainText("✓");
      await page.locator("#btn-suivant").click();
      if (k < 3) continue;
    }
  }
  await expect(page.locator("#score")).toHaveText("12 / 12");
});

test("dialogue どう・どんな : à la fin, le dialogue entier ; une erreur est expliquée", async ({ page }) => {
  await page.goto("/jeux/dialogue/");
  await page.getByRole("button", { name: "Commencer" }).click();
  // Première réplique : une mauvaise question.
  const bonne = await repliqueAttendue(page);
  await page.locator(".reponse").filter({ hasNotText: new RegExp(`^\\d${bonne}$`) }).first().click();
  await expect(page.locator("#retour")).toContainText("✗");
  await expect(page.locator("#conversation .bulle-dialogue.mauvais s")).toHaveCount(1);
  await page.locator("#btn-suivant").click();
  for (let k = 1; k < 4; k++) {
    const b = await repliqueAttendue(page);
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${b}$`) }).click();
    if (k < 3) await page.locator("#btn-suivant").click();
  }
  await expect(page.locator("#info .dialogue .fr-replique")).toHaveCount(4);
  await expect(page.locator("#btn-suivant")).toHaveText("Dialogue suivant →");
});

test("révision du jour : dialogue どう・どんな y figure", async ({ page }) => {
  await page.goto("/jeux/revision/");
  for (const label of await page.locator("#choix-sujets label").all()) {
    if (!(await label.innerText()).includes("Dialogue どう・どんな")) await label.click();
  }
  await page.getByRole("button", { name: "Commencer la révision" }).click();
  for (let i = 0; i < 4; i++) {
    await expect(page.locator("#sujet")).toHaveText("Dialogue どう・どんな");
    await page.locator(".reponse").first().click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});

// Les nombres : la bonne réponse se calcule à partir de ce qui est affiché (ou prononcé).
async function reponseNombre(page) {
  return page.evaluate(() => {
    const affiche = document.getElementById("question").textContent;
    const choix = [...document.querySelectorAll(".reponse span:last-child")].map(e => e.textContent);
    const lire = t => Number(t.replace(/\s/g, ""));
    const consigne = document.getElementById("consigne").textContent;
    if (consigne.includes("se lit")) return Logique.lectureNombre(lire(affiche));
    if (consigne.includes("kanji")) return Logique.kanjiNombre(lire(affiche));
    const dit = consigne.startsWith("Écoute") ? window.__dit[window.__dit.length - 1] : affiche;
    return choix.find(c => [Logique.kanjiNombre(lire(c)), Logique.lectureNombre(lire(c))].includes(dit));
  });
}

test("les nombres : un peu de tout, avec 万, sans rien taper", async ({ page }) => {
  // On note ce que la synthèse vocale prononce (pour le mode « À l'oreille »).
  await page.addInitScript(() => {
    window.__dit = [];
    speechSynthesis.speak = u => window.__dit.push(u.text);
    speechSynthesis.cancel = () => {};
  });
  await page.goto("/jeux/nombres/");
  await page.getByText("Revoir la règle").click();
  await expect(page.locator(".regles")).toContainText("はっせん");
  await expect(page.locator("input[type=text], input:not([type])")).toHaveCount(0);
  await page.getByText("Un peu de tout").click();
  await page.getByText("Tout", { exact: true }).click();
  await page.getByText("20 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 20; i++) {
    const bonne = await reponseNombre(page);
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${bonne.replace(/\s/g, "\\s")}$`) }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator("#info .decomposition li").first()).toBeVisible();
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("20 / 20");
});

test("les nombres : la lecture régulière fautive est expliquée", async ({ page }) => {
  await page.goto("/jeux/nombres/");
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 10; i++) {
    const n = await page.evaluate(() => Number(document.getElementById("question").textContent.replace(/\s/g, "")));
    const naif = await page.evaluate(n => Logique.lectureNombre(n, true), n);
    const bonne = await page.evaluate(n => Logique.lectureNombre(n), n);
    if (naif !== bonne && /(さん|ろく|はち)(ひゃく|せん)/.test(naif)) {
      await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${naif}$`) }).click();
      await expect(page.locator("#retour")).toContainText("lectures irrégulières");
      await expect(page.locator("#info .irregulier").first()).toBeVisible();
      return;
    }
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${bonne}$`) }).click();
    await page.getByRole("button", { name: "Suivant" }).click();
  }
});

test("révision du jour : les nombres y figurent", async ({ page }) => {
  await page.goto("/jeux/revision/");
  for (const label of await page.locator("#choix-sujets label").all()) {
    if (!(await label.innerText()).includes("Les nombres")) await label.click();
  }
  await page.getByRole("button", { name: "Commencer la révision" }).click();
  for (let i = 0; i < 9; i++) {
    await expect(page.locator("#sujet")).toHaveText("Les nombres");
    await page.locator(".reponse").first().click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});

// Particules à trous : la phrase se retrouve par sa traduction, le trou par sa place.
async function particuleAttendue(page) {
  return page.evaluate(() => {
    const fr = document.getElementById("traduction").textContent;
    const trou = document.querySelector("#phrase .trou.actif");
    const i = [...document.getElementById("phrase").children].indexOf(trou);
    const phrase = window.PARTICULES.phrases.find(p => p.fr === fr && Logique.segmentsParticules(p)[i]?.trou);
    return Logique.segmentsParticules(phrase)[i].particule;
  });
}

test("particules à trous : 24 questions, les 6 particules proposées à chaque fois", async ({ page }) => {
  await page.goto("/jeux/particules/");
  await page.getByText("Revoir les particules").click();
  await expect(page.locator("#liste-regles li")).toHaveCount(6);
  await page.getByText("24 questions").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  const vues = new Set();
  for (let i = 0; i < 24; i++) {
    await expect(page.locator(".reponse")).toHaveCount(6);
    await expect(page.locator("#phrase .trou.actif")).toHaveCount(1);
    const p = await particuleAttendue(page);
    vues.add(p);
    await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${p}$`) }).click();
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator("#phrase .trou.bon")).toHaveText(p);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("24 / 24");
  // Les particules tournent : toutes les six sont apparues.
  expect(vues.size).toBe(6);
});

test("particules à trous : une erreur barrée, l'explication, et seulement la leçon choisie", async ({ page }) => {
  await page.goto("/jeux/particules/");
  await page.locator("input[name=lecon][value='1']").uncheck();
  await page.locator("input[name=lecon][value='2']").uncheck();
  await page.getByRole("button", { name: "Commencer" }).click();
  const fr = await page.locator("#traduction").innerText();
  const lecon = await page.evaluate(fr => window.PARTICULES.phrases.find(p => p.fr === fr).lecon, fr);
  expect(lecon).toBe(3);
  const p = await particuleAttendue(page);
  const faux = p === "は" ? "の" : "は";
  await page.keyboard.press(String(["は", "の", "も", "が", "と", "か"].indexOf(faux) + 1));
  await expect(page.locator("#retour")).toContainText(`✗ C'est ${p}`);
  await expect(page.locator("#phrase .trou.mauvais s")).toHaveText(faux);
  await expect(page.locator("#info .lecture-phrase")).toBeVisible();
});

test("révision du jour : les particules y figurent", async ({ page }) => {
  await page.goto("/jeux/revision/");
  for (const label of await page.locator("#choix-sujets label").all()) {
    if (!(await label.innerText()).includes("Particules")) await label.click();
  }
  await page.getByRole("button", { name: "Commencer la révision" }).click();
  for (let i = 0; i < 6; i++) {
    await expect(page.locator("#sujet")).toHaveText("Particules");
    await expect(page.locator(".reponse")).toHaveCount(6);
    await page.locator(".reponse").first().click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});

// Décrire le physique : la phrase attendue, d'après le trait dessiné et le nom sous la personne.
async function phrasePhysiqueAttendue(page) {
  return page.evaluate(() => {
    const [partie, adj] = document.querySelector("#dessin svg").dataset.trait.split(":");
    const trait = window.PHYSIQUE.traits.find(t => t.partie === partie && t.adj === adj);
    const nom = document.querySelector("#dessin .legende.nom").textContent;
    const personnes = Logique.personnesPhysique(window.PHYSIQUE.personnes, window.FAMILLE);
    const p = personnes.find(x => (x.id ? x.fr.replace(/^mon /, "Ton ").replace(/^ma /, "Ta ") : x.fr) === nom);
    return Logique.morceauxPhysiqueReponse(p, trait, window.PHYSIQUE.adjectifs);
  });
}

test("décrire le physique : construire et choisir, un peu de tout", async ({ page }) => {
  await page.goto("/jeux/physique/");
  await page.getByText("Revoir la règle").click();
  await expect(page.locator(".regles")).toContainText("母は髪が長いです。");
  await page.getByText("Un peu de tout").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 10; i++) {
    await expect(page.locator("#dessin .legende")).toHaveCount(2);
    const morceaux = await phrasePhysiqueAttendue(page);
    if (await page.locator("#construction").isVisible()) {
      for (const m of morceaux) await page.locator(".tuile-mot:not([disabled])").filter({ hasText: new RegExp(`^${m}$`) }).first().click();
      await page.getByRole("button", { name: "Valider" }).click();
    } else {
      await page.locator(".reponse").filter({ hasText: new RegExp(`^\\d${morceaux.join("")}$`) }).click();
    }
    await expect(page.locator("#retour")).toContainText("✓");
    await expect(page.locator("#info")).toContainText(morceaux.join(""));
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#score")).toHaveText("10 / 10");
});

test("décrire le physique : は et が inversés sont expliqués", async ({ page }) => {
  await page.goto("/jeux/physique/");
  await page.getByRole("button", { name: "Commencer" }).click();
  const [p, ha, partie, ga, ...reste] = await phrasePhysiqueAttendue(page);
  for (const m of [p, ga, partie, ha, ...reste]) await page.locator(".tuile-mot:not([disabled])").filter({ hasText: new RegExp(`^${m}$`) }).first().click();
  await page.getByRole("button", { name: "Valider" }).click();
  await expect(page.locator("#retour")).toContainText("は et が sont inversés");
  await expect(page.locator("#ligne-reponse")).toHaveClass(/mauvais/);
});

test("révision du jour : décrire le physique, avec le dessin", async ({ page }) => {
  await page.goto("/jeux/revision/");
  for (const label of await page.locator("#choix-sujets label").all()) {
    if (!(await label.innerText()).includes("Décrire le physique")) await label.click();
  }
  await page.getByRole("button", { name: "Commencer la révision" }).click();
  // Une question par partie du corps (11), dans la limite de la série de révision.
  while (!(await page.locator("#ecran-resultat").isVisible())) {
    await expect(page.locator("#sujet")).toHaveText("Décrire le physique");
    await expect(page.locator("#illustration svg.physique")).toHaveCount(1);
    await page.locator(".reponse").first().click();
    await expect(page.locator(".reponse.bon")).toHaveCount(1);
    await page.getByRole("button", { name: "Suivant" }).click();
  }
  await expect(page.locator("#ecran-resultat")).toBeVisible();
});
