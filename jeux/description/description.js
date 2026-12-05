(() => {
  const $ = id => document.getElementById(id);
  const { themes: THEMES, noms: NOMS } = window.INTERROGATIFS;
  const CONTRAIRES = window.ADJECTIFS_CONTRAIRES || [];
  // Adjectifs de la leçon 2 qui décrivent bien une ville ou un pays.
  // (いい et 興味深い donnent des phrases bizarres : « pas très bon », « pas très très intéressant ».)
  const EXCLUS = ["いい", "興味深い"];
  const L2 = window.ADJECTIFS.find(l => l.lecon === 2), L3 = window.ADJECTIFS.find(l => l.lecon === 3);
  const utilisable = a => a.conno && !a.sansNom && !EXCLUS.includes(a.jp);
  // Deux « domaines » : les villes et pays (leçon 2, nom 町 ou 国), les personnes (leçon 3, nom 人).
  // Pour les personnes : adjectifs de la leçon 3, plus ceux de la leçon 2 qui conviennent pour quelqu'un.
  // (ハンサム est écarté : il ne se dit que des hommes.)
  const DOMAINES = {
    lieux: { sujets: THEMES.filter(t => t.lecon === 2), nom: t => NOMS[t.nom],
      paires: Logique.pairesAdjectifs(L2.adjectifs.filter(utilisable), CONTRAIRES) },
    personnes: { sujets: L3.personnes, nom: () => NOMS.hito,
      paires: Logique.pairesAdjectifs([...L3.adjectifs.filter(a => utilisable(a) && a.jp !== "ハンサム"), ...L2.adjectifs.filter(a => utilisable(a) && a.personne)], CONTRAIRES) }
  };
  const NOMS_STRUCTURES = { "te-nom": "① くて / で + nom", "ga-nom": "② nom + ですが", "ga-amari": "③ ですが、あまり" };

  // Le même code sert deux jeux : « Décrire une ville » (lieux) et « Décrire une personne » (personnes).
  const DOMAINE = document.body.dataset.domaine === "personnes" ? "personnes" : "lieux";
  const CLE_STATS = DOMAINE === "personnes" ? "personne-stats" : "description-stats";
  const stats = Commun.lire(CLE_STATS, {});
  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let construction = null;
  let enAttente = false;
  let opts = {};

  const hasard = t => t[Math.floor(Math.random() * t.length)];
  const sens = a => a.frNom || a.fr.split(",")[0].trim();
  const badge = a => `<span class="conno ${a.conno === "+" ? "plus" : "moins"}">${a.conno === "+" ? "+" : "−"}</span>`;

  // --- Questions ---
  function creerQuestion(mode, structure, domaine) {
    const d = DOMAINES[domaine];
    const [a, b] = hasard(d.paires.filter(([x, y]) => Logique.structureValide(structure, x, y)));
    const theme = hasard(d.sujets);
    return { mode, structure, domaine, a, b, theme, nom: d.nom(theme), cle: `${mode}:${structure}` };
  }

  function creerQuestions(mode, structures, nombre, domaines) {
    const modes = mode === "melange" ? ["construire", "phrase"] : [mode];
    const candidats = [];
    for (const m of modes) for (const s of structures) for (const dom of domaines) for (let k = 0; k < 10; k++) candidats.push(creerQuestion(m, s, dom));
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.5);
    return Commun.melanger(Logique.completer(tries, nombre, Commun.melanger(candidats)));
  }

  const structuresChoisies = () => [...document.querySelectorAll("#choix-structures input:checked")].map(i => i.value);
  function majBouton() { $("btn-commencer").disabled = structuresChoisies().length === 0; }

  function commencer(imposees) {
    const mode = document.querySelector("input[name=mode]:checked").value;
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    questions = imposees ? Commun.melanger(imposees) : creerQuestions(mode, structuresChoisies(), nombre, [DOMAINE]);
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  const phrase = (q, champ = "jp") => Logique.descriptionVille(q.theme, q.nom, q.a, q.b, q.structure, champ);

  function carteAdj(a, negatif) {
    return `<div class="carte-adj">${badge(a)}<span class="jp">${a.jp}</span><small>${negatif ? "pas très " : ""}${sens(a)}</small></div>`;
  }

  function poserQuestion() {
    if (index >= questions.length) return terminer();
    const q = questions[index];
    enAttente = false;

    $("retour").textContent = "";
    $("retour").className = "retour";
    $("info").classList.add("cache");
    $("btn-suivant").classList.add("cache");
    $("btn-audio").classList.add("cache");
    $("txt-progression").textContent = `${index + 1} / ${questions.length}`;
    $("barre").style.width = (100 * index / questions.length) + "%";
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";

    // Les pastilles : sujet, nom, et les deux adjectifs avec leur connotation.
    $("paire").innerHTML = `<div class="sujet-adj jp">${q.theme.jp}は</div>`
      + `<div class="carte-adj carte-nom"><span class="jp">${q.nom.jp}</span><small>${q.nom.fr}</small></div>`
      + carteAdj(q.a) + `<div class="plus-adj">＋</div>` + carteAdj(q.b, q.structure === "ga-amari");
    $("cible").textContent = `« ${Logique.francaisDescription(q.theme, q.nom, q.a, q.b, q.structure)} »`;

    const zone = $("reponses");
    zone.innerHTML = "";
    $("construction").classList.toggle("cache", q.mode !== "construire");
    zone.classList.toggle("cache", q.mode === "construire");

    if (q.mode === "construire") {
      $("consigne").textContent = "Construis la phrase en japonais :";
      const m = Logique.morceauxDescription(q.theme, q.nom, q.a, q.b, q.structure);
      construction = { reponse: m.reponse, tuiles: Commun.melanger(m.tuiles), choisies: [] };
      dessinerConstruction();
      $("aide-clavier").textContent = "Touche les étiquettes dans l'ordre · Retour arrière pour effacer · Entrée pour valider";
      choixActuels = [];
      return;
    }

    $("consigne").textContent = "Quelle phrase dit cela en japonais ?";
    const bonne = phrase(q);
    const pieges = Logique.choisirDistracteurs(bonne, Commun.melanger(Logique.piegesDescription(q.theme, q.nom, q.a, q.b, q.structure)), x => x, 3);
    choixActuels = Commun.melanger([bonne, ...pieges]).map(t => ({ texte: t, juste: t === bonne }));
    zone.classList.add("une-colonne");
    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse jp phrase-choix";
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = c.texte;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
    $("aide-clavier").textContent = "Clavier : touches 1 à 4 pour répondre · Entrée pour continuer";
  }

  // --- Construction ---
  function dessinerConstruction() {
    const ligne = $("ligne-reponse");
    ligne.innerHTML = construction.choisies.length
      ? construction.choisies.map(i => `<span class="jp">${construction.tuiles[i]}</span>`).join("")
      : `<span class="vide">Touche les étiquettes ci-dessous…</span>`;
    const zone = $("tuiles");
    zone.innerHTML = "";
    construction.tuiles.forEach((t, i) => {
      const b = document.createElement("button");
      b.className = "tuile-mot jp";
      b.textContent = t;
      b.disabled = enAttente || construction.choisies.includes(i);
      b.addEventListener("click", () => { construction.choisies.push(i); dessinerConstruction(); });
      zone.appendChild(b);
    });
    $("btn-effacer").disabled = enAttente || construction.choisies.length === 0;
    $("btn-valider").disabled = enAttente || construction.choisies.length === 0;
  }
  function effacer() {
    if (!construction || enAttente) return;
    construction.choisies.pop();
    dessinerConstruction();
  }
  function valider() {
    if (!construction || enAttente || construction.choisies.length === 0) return;
    const tape = construction.choisies.map(i => construction.tuiles[i]).join("");
    const juste = tape === construction.reponse.join("");
    $("ligne-reponse").classList.add(juste ? "bon" : "mauvais");
    conclure(juste);
  }

  // --- Réponse ---
  function repondre(i) {
    if (enAttente) return;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (choixActuels[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });
    conclure(choixActuels[i].juste);
  }

  // Les règles appliquées, étape par étape.
  function etapes(q) {
    const { a, b, nom } = q;
    const famille = x => x.type === "i" ? "en い" : "en な";
    const devantNom = x => `<span class="jp">${Logique.adjectifDevantNom(x, nom)}</span> : adjectif ${famille(x)} devant le nom${Logique.besoinDeNa(x) ? " → + な" : ", rien à ajouter"}`;
    const lignes = [];
    if (q.structure === "te-nom") {
      lignes.push(`${badge(a)} ${badge(b)} même connotation → on relie avec くて / で.`);
      lignes.push(`<span class="jp">${Logique.formeTe(a)}</span> : adjectif ${famille(a)} → ${a.type === "i" ? "le い devient くて" : "on ajoute で"}`);
      lignes.push(devantNom(b));
    } else {
      lignes.push(q.structure === "ga-nom"
        ? `${badge(a)} ${badge(b)} connotations opposées → on les oppose avec ですが.`
        : `${badge(a)} ${badge(b)} deux qualités, mais la 2e est niée (« pas très ») → ですが + あまり.`);
      lignes.push(devantNom(a));
      if (q.structure === "ga-amari") {
        lignes.push(`<span class="jp">あまり${Logique.negatifAdjectif(b)}</span> : あまり + forme négative (adjectif ${famille(b)})`);
      }
    }
    if (a.piege || b.piege) lignes.push(`<span class="note-irr">⚠ ${(a.piege ? a : b).jp} finit par い, mais c'est un adjectif en な.</span>`);
    return lignes.map(l => `<li>${l}</li>`).join("");
  }

  function conclure(juste) {
    const q = questions[index];
    enAttente = true;
    stats[q.cle] = Logique.enregistrer(stats[q.cle], juste);
    Commun.ecrire(CLE_STATS, stats);

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ Bravo !";
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(q)) erreurs.push(q);
      $("retour").textContent = "✗ Pas tout à fait…";
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    if (q.mode === "construire") dessinerConstruction();

    const kana = phrase(q, "kana");
    $("info").innerHTML = `<div class="jp phrase-finale">${phrase(q)}</div><div class="jp lect">${kana}</div>
      <div>${Logique.francaisDescription(q.theme, q.nom, q.a, q.b, q.structure)}</div>
      <ol class="etapes">${etapes(q)}</ol>`;
    $("info").classList.remove("cache");
    $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
    $("btn-audio").onclick = () => Commun.prononcer(kana);
    if (opts.audio) Commun.prononcer(kana);
    $("btn-suivant").classList.remove("cache");
    $("btn-suivant").focus({ preventScroll: true });
  }

  function suivant() {
    if (!enAttente) return;
    index += 1;
    $("ligne-reponse").classList.remove("bon", "mauvais");
    poserQuestion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function terminer() {
    afficher("resultat");
    $("score").textContent = `${bonnes} / ${questions.length}`;
    const pct = questions.length ? Math.round(100 * bonnes / questions.length) : 0;
    $("txt-resultat").textContent =
      pct === 100 ? "Sans faute ! 完璧！" :
      pct >= 80 ? `${pct} % de bonnes réponses. よくできました！` :
      pct >= 50 ? `${pct} % de bonnes réponses. がんばって！` :
      `${pct} % de bonnes réponses. Les structures ratées reviendront plus souvent.`;
    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(q => {
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = phrase(q);
      li.children[1].textContent = NOMS_STRUCTURES[q.structure];
      liste.appendChild(li);
    });
    $("btn-revoir").classList.toggle("cache", erreurs.length === 0);
  }

  function afficher(ecran) {
    ["reglages", "jeu", "resultat"].forEach(e => $("ecran-" + e).classList.toggle("cache", e !== ecran));
    $("lien-reglages").classList.toggle("cache", ecran === "reglages");
  }

  $("choix-structures").addEventListener("change", majBouton);
  $("btn-commencer").addEventListener("click", () => commencer());
  $("btn-rejouer").addEventListener("click", () => commencer());
  $("btn-revoir").addEventListener("click", () => commencer(erreurs.slice()));
  $("btn-suivant").addEventListener("click", suivant);
  $("btn-effacer").addEventListener("click", effacer);
  $("btn-valider").addEventListener("click", valider);
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    const q = questions[index];
    if (enAttente) {
      if (e.key === "Enter") { e.preventDefault(); suivant(); }
      return;
    }
    if (q && q.mode === "construire") {
      if (e.key === "Backspace") { e.preventDefault(); effacer(); }
      else if (e.key === "Enter") { e.preventDefault(); valider(); }
      return;
    }
    if (["1", "2", "3", "4"].includes(e.key)) {
      const i = Number(e.key) - 1;
      if (i < choixActuels.length) repondre(i);
    }
  });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
  majBouton();
})();
