(() => {
  const $ = id => document.getElementById(id);
  const LECONS = window.ADJECTIFS;
  const CONTRAIRES = window.ADJECTIFS_CONTRAIRES || [];

  const stats = Commun.lire("liaisons-stats", {});
  const reglages = Commun.lire("liaisons-reglages", { lecons: [2] });

  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let construction = null;
  let enAttente = false;
  let opts = {};

  const hasard = t => t[Math.floor(Math.random() * t.length)];
  const sens = a => a.fr.split(",")[0].trim();
  // Catégorie travaillée : くて (adjectif en い), で (adjectif en な) ou ですが (connotations opposées).
  const categorie = (a, b) => Logique.liaisonAttendue(a, b) === "ga" ? "ga" : "te-" + a.type;
  const NOMS = { "te-i": "くて", "te-na": "で", "ga": "ですが" };
  const LIAISONS = [
    { cat: "te-i", texte: "〜くて、", aide: "même connotation, adjectif en い" },
    { cat: "te-na", texte: "〜で、", aide: "même connotation, adjectif en な" },
    { cat: "ga", texte: "〜ですが、", aide: "connotations opposées" }
  ];
  const francais = (q) => Logique.liaisonAttendue(q.a, q.b) === "te"
    ? `${q.sujet.fr} est ${sens(q.a)} et ${sens(q.b)}.`
    : `${q.sujet.fr} est ${sens(q.a)}, mais ${sens(q.b)}.`;
  const badge = a => `<span class="conno ${a.conno === "+" ? "plus" : "moins"}">${a.conno === "+" ? "+" : "−"}</span>`;

  // --- Réglages ---
  function construireReglages() {
    const zone = $("choix-lecons");
    LECONS.forEach(l => {
      const label = document.createElement("label");
      const coche = reglages.lecons.includes(l.lecon) ? "checked" : "";
      const n = l.adjectifs.filter(a => a.conno).length;
      label.innerHTML = `<input type="checkbox" value="${l.lecon}" ${coche}> ${l.nom} <span class="compte">(${n} adjectifs)</span>`;
      zone.appendChild(label);
    });
    zone.addEventListener("change", majBouton);
    majBouton();
  }
  const leconsChoisies = () => [...document.querySelectorAll("#choix-lecons input:checked")].map(i => Number(i.value));
  function majBouton() { $("btn-commencer").disabled = leconsChoisies().length === 0; }

  // --- Questions ---
  // Une question = un mode, un sujet, deux adjectifs. On équilibre les trois catégories (くて, で, ですが),
  // en donnant la priorité à celles qui sont le plus ratées.
  function creerQuestions(mode, nombre, lecons) {
    const modes = mode === "melange" ? ["liaison", "phrase", "construire"] : [mode];
    const parCategorie = { "te-i": [], "te-na": [], "ga": [] };
    for (const l of LECONS.filter(x => lecons.includes(x.lecon))) {
      for (const [a, b] of Logique.pairesAdjectifs(l.adjectifs, CONTRAIRES)) {
        parCategorie[categorie(a, b)].push({ a, b, sujets: l.sujets });
      }
    }
    const candidats = [];
    for (const m of modes) {
      for (const cat of Object.keys(parCategorie)) {
        if (!parCategorie[cat].length) continue;
        for (let k = 0; k < 8; k++) {
          const p = hasard(parCategorie[cat]);
          candidats.push({ mode: m, cat, a: p.a, b: p.b, sujet: hasard(p.sujets), cle: `${m}:${cat}` });
        }
      }
    }
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.5);
    return Commun.melanger(Logique.completer(tries, nombre, Commun.melanger(candidats)));
  }

  function commencer(imposees) {
    const lecons = leconsChoisies();
    const mode = document.querySelector("input[name=mode]:checked").value;
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    Commun.ecrire("liaisons-reglages", { lecons });
    questions = imposees ? Commun.melanger(imposees) : creerQuestions(mode, nombre, lecons);
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  function carteAdj(a) {
    return `<div class="carte-adj"><span class="jp"${a.kana !== a.jp ? " data-sans-furigana" : ""}>${a.jp}</span>${a.kana !== a.jp ? `<small class="jp">${a.kana}</small>` : ""}<small>${sens(a)}</small></div>`;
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
    $("paire").innerHTML = `<div class="sujet-adj jp">${q.sujet.jp}は</div>${carteAdj(q.a)}<div class="plus-adj">＋</div>${carteAdj(q.b)}`;
    // Pas de traduction de la phrase ici : « et » / « mais » donnerait la réponse.
    $("traduction").textContent = "";

    const zone = $("reponses");
    zone.innerHTML = "";
    $("construction").classList.toggle("cache", q.mode !== "construire");
    zone.classList.toggle("cache", q.mode === "construire");

    if (q.mode === "construire") {
      $("consigne").textContent = "Construis la phrase qui relie les deux adjectifs :";
      const m = Logique.morceauxPhraseLiee(q.sujet, q.a, q.b, "kana");
      construction = { reponse: m.reponse, tuiles: Commun.melanger(m.tuiles), choisies: [] };
      dessinerConstruction();
      $("aide-clavier").textContent = "Touche les étiquettes dans l'ordre · Retour arrière pour effacer · Entrée pour valider";
      choixActuels = [];
      return;
    }

    if (q.mode === "liaison") {
      $("consigne").textContent = `Pour relier « ${q.a.jp} » et « ${q.b.jp} » en une phrase, on utilise :`;
      choixActuels = LIAISONS.map(l => ({ texte: l.texte, juste: l.cat === q.cat }));
      $("aide-clavier").textContent = "Clavier : touches 1 à 3 pour répondre · Entrée pour continuer";
    } else {
      $("consigne").textContent = "Quelle phrase relie correctement les deux adjectifs ?";
      const bonne = Logique.phraseLiee(q.sujet, q.a, q.b);
      const pieges = Logique.choisirDistracteurs(bonne, Commun.melanger(Logique.piegesPhraseLiee(q.sujet, q.a, q.b)), x => x, 3);
      choixActuels = Commun.melanger([bonne, ...pieges]).map(t => ({ texte: t, juste: t === bonne }));
      $("aide-clavier").textContent = "Clavier : touches 1 à 4 pour répondre · Entrée pour continuer";
    }

    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse jp" + (q.mode === "liaison" ? " liaison-choix" : " phrase-choix");
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = c.texte;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
    zone.classList.toggle("une-colonne", q.mode === "phrase");
    zone.classList.toggle("trois", q.mode === "liaison");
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

  function explication(q) {
    const { a, b } = q;
    const phrase = Logique.phraseLiee(q.sujet, a, b);
    const kana = Logique.phraseLiee(q.sujet, a, b, "kana");
    let regle;
    if (q.cat === "ga") {
      regle = `${badge(a)} ${a.jp} et ${badge(b)} ${b.jp} ont des connotations opposées : on les oppose avec <b class="jp">ですが、</b> (ni くて / で, ni そして).`;
    } else {
      const forme = a.type === "i"
        ? (a.te ? `⚠ いい devient <b class="jp">よくて</b>` : `${a.jp} est un adjectif en い : le い devient <b class="jp">くて</b> (${Logique.formeTe(a)})`)
        : `${a.jp} est un adjectif en な : on ajoute <b class="jp">で</b> (${Logique.formeTe(a)})`;
      regle = `${badge(a)} ${a.jp} et ${badge(b)} ${b.jp} ont la même connotation. ${forme}.`;
      if (a.piege) regle += ` <span class="note-irr">⚠ ${a.jp} finit par い, mais c'est un adjectif en な.</span>`;
    }
    const soshite = q.cat !== "ga"
      ? `<div class="lect">En deux phrases : <span class="jp">${q.sujet.jp}は${a.jp}です。そして${b.jp}です。</span></div>` : "";
    return {
      html: `<div class="jp phrase-finale">${phrase}</div><div class="jp lect">${kana !== phrase ? kana : ""}</div>
        <div>${francais(q)}</div><div class="regle-appliquee">${regle}</div>${soshite}`,
      son: kana
    };
  }

  function conclure(juste) {
    const q = questions[index];
    enAttente = true;
    stats[q.cle] = Logique.enregistrer(stats[q.cle], juste);
    Commun.ecrire("liaisons-stats", stats);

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

    const ex = explication(q);
    $("info").innerHTML = ex.html;
    $("info").classList.remove("cache");
    $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
    $("btn-audio").onclick = () => Commun.prononcer(ex.son);
    if (opts.audio) Commun.prononcer(ex.son);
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
      `${pct} % de bonnes réponses. Les liaisons ratées reviendront plus souvent.`;
    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(q => {
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = Logique.phraseLiee(q.sujet, q.a, q.b);
      li.children[1].textContent = NOMS[q.cat];
      liste.appendChild(li);
    });
    $("btn-revoir").classList.toggle("cache", erreurs.length === 0);
  }

  function afficher(ecran) {
    ["reglages", "jeu", "resultat"].forEach(e => $("ecran-" + e).classList.toggle("cache", e !== ecran));
    $("lien-reglages").classList.toggle("cache", ecran === "reglages");
  }

  // --- Événements ---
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
  construireReglages();
})();
