// Furigana sous les kanji pas encore étudiés.
const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }, testInfo) => {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  testInfo.erreurs = [];
  page.on("pageerror", e => testInfo.erreurs.push(e.message));
});
test.afterEach(async ({}, testInfo) => {
  expect(testInfo.erreurs, "erreurs JavaScript dans la page").toEqual([]);
});

const restes = page => page.evaluate(() => Furigana.kanjiSansFurigana(document.getElementById("ecran-jeu")));

// Chaque jeu, réglages les plus larges, quelques questions : aucun kanji non étudié sans lecture,
// ni dans la question, ni dans les choix, ni dans l'explication après la réponse.
for (const jeu of ["flashcards", "quiz-kanji", "compteurs", "famille", "corps", "adjectifs", "liaisons", "interrogatifs", "demonstratifs", "description", "personne", "ma-famille", "dialogue", "nombres", "particules", "physique", "revision"]) {
  test(`furigana : ${jeu}, aucun kanji non étudié sans lecture`, async ({ page }) => {
    await page.goto(`/jeux/${jeu}/`);
    for (const sel of ["#choix-lecons input", "#choix-fiches input", "#choix-compteurs input", "#choix-sujets input"]) {
      for (const c of await page.locator(sel).all()) await c.check();
    }
    for (const v of ["melange", "tout"]) {
      const r = page.locator(`input[value=${v}]`);
      if (await r.count()) await r.first().check();
    }
    await page.getByRole("button", { name: /^Commencer/ }).click();
    for (let i = 0; i < 8; i++) {
      expect(await restes(page)).toEqual([]);
      if (jeu === "flashcards") {
        await page.locator("#carte").click();
        await page.waitForTimeout(500);
        expect(await restes(page)).toEqual([]);
        await page.getByRole("button", { name: "Je savais" }).click();
        continue;
      }
      if (await page.locator("#construction").isVisible()) {
        await page.locator(".tuile-mot").first().click();
        await page.getByRole("button", { name: "Valider" }).click();
      } else if (await page.locator("#personnage.interactif").isVisible()) {
        await page.locator("#personnage .repere .pastille").first().click();
      } else {
        await page.locator(".reponse").first().click();
      }
      await expect(page.getByRole("button", { name: "Suivant" })).toBeVisible();
      expect(await restes(page)).toEqual([]);
      await page.getByRole("button", { name: "Suivant" }).click();
    }
  });
}

test("furigana : affichés sous 田中, absents là où la lecture est la réponse (三匹)", async ({ page }) => {
  await page.goto("/jeux/famille/");
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page.locator("#consigne ruby.furi")).toBeVisible();
  await expect(page.locator("#consigne ruby.furi rt")).toHaveText("たなか");
  const position = await page.locator("#consigne ruby.furi").evaluate(e => getComputedStyle(e).rubyPosition);
  expect(position).toBe("under");

  await page.goto("/jeux/compteurs/");
  await page.getByText("Comment ça se lit ?").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  for (let i = 0; i < 5; i++) {
    await expect(page.locator("#question ruby")).toHaveCount(0);
    await page.locator(".reponse").first().click();
    await page.getByRole("button", { name: "Suivant" }).click();
  }
});

test("furigana : le bouton les masque, le choix est gardé, et on peut les remettre", async ({ page }) => {
  // Jeu de la famille : la consigne contient toujours 田中さん, donc toujours un furigana.
  await page.goto("/jeux/famille/");
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page.locator("#consigne ruby.furi")).toBeVisible();

  await page.locator(".bouton-furigana").click();
  await expect(page.locator("ruby.furi")).toHaveCount(0);

  // Le choix est gardé sur une autre page.
  await page.goto("/jeux/liaisons/");
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page.locator(".bouton-furigana")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("ruby.furi")).toHaveCount(0);

  // Et on peut les remettre.
  await page.goto("/jeux/famille/");
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page.locator("ruby.furi")).toHaveCount(0);
  await page.locator(".bouton-furigana").click();
  await expect(page.locator("#consigne ruby.furi")).toBeVisible();
});

test("furigana : le bouton marche même si le navigateur refuse d'enregistrer le choix", async ({ page }) => {
  // Comme Safari en navigation privée : toute écriture dans le stockage échoue.
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error("QuotaExceededError"); };
  });
  // Jeu de la famille : la consigne contient toujours 田中さん, donc toujours un furigana.
  await page.goto("/jeux/famille/");
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page.locator("#consigne ruby.furi")).toBeVisible();

  await page.locator(".bouton-furigana").click();
  await expect(page.locator("ruby.furi")).toHaveCount(0);
  await expect(page.locator(".bouton-furigana")).toHaveAttribute("aria-pressed", "false");

  // La question suivante reste sans furigana.
  await page.locator(".reponse").first().click();
  await page.getByRole("button", { name: "Suivant" }).click();
  await expect(page.locator("ruby.furi")).toHaveCount(0);

  // Et on peut les remettre.
  await page.locator(".bouton-furigana").click();
  await expect(page.locator(".bouton-furigana")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#consigne ruby.furi")).toBeVisible();
  expect(await page.evaluate(() => Furigana.kanjiSansFurigana(document.getElementById("ecran-jeu")))).toEqual([]);
});
