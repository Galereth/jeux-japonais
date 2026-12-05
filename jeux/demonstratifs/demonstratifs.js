(() => {
  const $ = id => document.getElementById(id);
  const { series: SERIES, objets: OBJETS, personnages: PERSONNAGES, proprietaires: PROPRIETAIRES } = window.DEMONSTRATIFS;

  const CLE_STATS = "demonstratifs-stats";
  const stats = Commun.lire(CLE_STATS, {});
  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let enAttente = false;
  let opts = {};

  const hasard = t => t[Math.floor(Math.random() * t.length)];
  const autreCote = c => c === "gauche" ? "droite" : "gauche";
  const echapper = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Petits mots français accordés.
  const le = o => o.genre === "f" ? "la" : "le";
  const ce = o => o.genre === "f" ? "Cette" : "Ce";
  const un = o => o.genre === "f" ? "une" : "un";
  const elle = p => p.genre === "f" ? "elle" : "lui";
  const appartient = (o, p) => p.jp === "私"
    ? (o.genre === "f" ? "la mienne" : "le mien")
    : `${o.genre === "f" ? "celle" : "celui"} ${p.fr}`;

  // --- Fabrication des questions ---
  // locuteur : côté de celui pour qui on choisit le mot (celui qui parle, ou celui qui répond).
  // La place de l'objet découle de la série attendue : à côté de lui (ko), à côté de l'autre (so), au loin (a).
  function creerQuestion(mode, attendue) {
    const locuteur = hasard(["gauche", "droite"]);
    const position = attendue === "a" ? "loin" : attendue === "ko" ? locuteur : autreCote(locuteur);
    const [p1, p2] = Commun.melanger(PERSONNAGES);
    return {
      mode, position, locuteur, serie: attendue,
      persos: { gauche: p1, droite: p2 },
      objet: hasard(OBJETS), proprio: hasard(PROPRIETAIRES),
      cle: `${mode}:${attendue}`
    };
  }

  function creerQuestions(mode, nombre) {
    const modes = mode === "melange" ? ["pronom", "adjectif", "reponse"] : [mode];
    const candidats = [];
    for (const m of modes) for (const s of ["ko", "so", "a"]) for (let k = 0; k < 8; k++) candidats.push(creerQuestion(m, s));
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.5);
    return Commun.melanger(Logique.completer(tries, nombre, Commun.melanger(candidats)));
  }

  function commencer(imposees) {
    const mode = document.querySelector("input[name=mode]:checked").value;
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    questions = imposees ? Commun.melanger(imposees) : creerQuestions(mode, nombre);
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  // Dans le mode « répondre », celui qui pose la question est l'autre personnage.
  const parleur = q => q.persos[q.locuteur];
  const demandeur = q => q.persos[autreCote(q.locuteur)];
  const serieQuestion = q => Logique.serieDemonstrative(q.position, autreCote(q.locuteur));

  // La phrase complète attendue (pour l'explication et l'audio).
  function phraseAttendue(q, champ = "jp") {
    if (q.mode === "adjectif") return Logique.phraseGroupeDemonstratif(q.serie, q.objet, q.proprio, champ);
    return Logique.phraseDemonstrative(q.serie, q.objet, champ);
  }

  // --- La scène : deux personnages en bas, l'objet à côté de l'un d'eux ou au fond ---
  function htmlObjet(q) {
    return `<div class="objet-scene"><span class="emoji">${q.objet.emoji}</span><span class="jp nom-objet">${echapper(q.objet.jp)}</span></div>`;
  }
  function htmlPerso(q, cote) {
    const p = q.persos[cote];
    let bulle = "";
    if (q.mode === "reponse") {
      bulle = cote === q.locuteur ? `<div class="bulle">？</div>` : `<div class="bulle jp">${echapper(Logique.questionDemonstrative(serieQuestion(q)))}</div>`;
    } else if (cote === q.locuteur) {
      bulle = `<div class="bulle">💬</div>`;
    }
    const role = cote === q.locuteur ? " parle" : "";
    return `<div class="perso${role}" data-cote="${cote}">${bulle}<span class="emoji">${p.emoji}</span><span class="jp nom-perso">${echapper(p.jp)}</span></div>`;
  }
  function htmlScene(q) {
    return `<div class="fond">${q.position === "loin" ? htmlObjet(q) : ""}</div>
      <div class="rangee">
        ${htmlPerso(q, "gauche")}
        <div class="place">${q.position === "gauche" ? htmlObjet(q) : ""}</div>
        <div class="place">${q.position === "droite" ? htmlObjet(q) : ""}</div>
        ${htmlPerso(q, "droite")}
      </div>`;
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

    const p = parleur(q), o = q.objet;
    let bonne, pieges, consigne, trou = "";
    if (q.mode === "pronom") {
      consigne = `${p.fr} parle de ${le(o)} ${o.fr}. Quel mot dit-${p.genre === "f" ? "elle" : "il"} ?`;
      trou = `＿＿は${o.jp}です。`;
      bonne = Logique.pronomDemonstratif(q.serie);
      pieges = ["ko", "so", "a"].filter(s => s !== q.serie).map(Logique.pronomDemonstratif);
    } else if (q.mode === "adjectif") {
      consigne = `${p.fr} dit : « ${ce(o)} ${o.fr} est ${appartient(o, q.proprio)}. »`;
      trou = `＿＿は${q.proprio.jp}の${o.jp}です。`;
      bonne = Logique.groupeDemonstratif(q.serie, o);
      pieges = Logique.piegesGroupeDemonstratif(q.serie, o);
    } else {
      consigne = `${demandeur(q).fr} demande ce que c'est. Que répond ${p.fr} ?`;
      bonne = Logique.phraseDemonstrative(q.serie, o);
      pieges = ["ko", "so", "a"].filter(s => s !== q.serie).map(s => Logique.phraseDemonstrative(s, o));
    }
    $("consigne").innerHTML = echapper(consigne) + (trou ? `<div class="jp phrase-trou">${echapper(trou)}</div>` : "");
    $("scene").innerHTML = htmlScene(q);

    choixActuels = (q.mode === "pronom" ? ["ko", "so", "a"].map(Logique.pronomDemonstratif) : Commun.melanger([bonne, ...pieges]))
      .map(t => ({ texte: t, juste: t === bonne }));
    const zone = $("reponses");
    zone.innerHTML = "";
    zone.classList.toggle("une-colonne", q.mode === "reponse");
    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse jp" + (q.mode === "reponse" ? " phrase-choix" : "");
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = c.texte;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
    $("aide-clavier").textContent = `Clavier : touches 1 à ${choixActuels.length} pour répondre · Entrée pour continuer`;
  }

  function retourErreur(q, donne) {
    const o = q.objet;
    if (q.mode === "adjectif" && /^(これ|それ|あれ)/.test(donne)) {
      return "✗ これ・それ・あれ s'emploient seuls. Devant un nom, on dit この・その・あの.";
    }
    if (q.mode === "reponse" && q.serie !== "a" && donne.startsWith(Logique.pronomDemonstratif(serieQuestion(q)))) {
      return `✗ Le point de vue change : pour ${parleur(q).fr}, ${le(o)} ${o.fr} est ${q.serie === "ko" ? "près de " + elle(parleur(q)) : "près de " + demandeur(q).fr}.`;
    }
    return "✗ Regarde qui parle et où est l'objet : près de lui, près de l'autre, ou loin des deux ?";
  }

  // Où est l'objet, vu par celui qui parle.
  function lieu(q) {
    const o = q.objet, p = parleur(q);
    if (q.serie === "a") return `${le(o)} ${o.fr} est loin des deux`;
    if (q.serie === "ko") return `${le(o)} ${o.fr} est près de ${p.fr} (${p.genre === "f" ? "celle" : "celui"} qui parle)`;
    const autre = demandeur(q);
    return `${le(o)} ${o.fr} est près de ${autre.fr} (${autre.genre === "f" ? "celle" : "celui"} qui écoute)`;
  }

  function explication(q) {
    const phrase = phraseAttendue(q), kana = phraseAttendue(q, "kana");
    const o = q.objet;
    const mot = q.mode === "adjectif" ? Logique.adjectifDemonstratif(q.serie) : Logique.pronomDemonstratif(q.serie);
    let html;
    if (q.mode === "reponse") {
      const question = Logique.questionDemonstrative(serieQuestion(q));
      const qKana = Logique.questionDemonstrative(serieQuestion(q), "kana");
      const changement = q.serie === "a"
        ? "Loin des deux : あれ pour l'un comme pour l'autre."
        : `${demandeur(q).fr} dit <b class="jp">${Logique.pronomDemonstratif(serieQuestion(q))}</b>, ${parleur(q).fr} répond <b class="jp">${mot}</b> : le point de vue change.`;
      html = `<div class="dialogue">
          <div><span class="qui nom">${echapper(demandeur(q).jp)}</span><span class="jp">${question}</span></div>
          <div class="lect jp">${qKana}</div>
          <div><span class="qui nom">${echapper(parleur(q).jp)}</span><span class="jp">${phrase}</span></div>
          <div class="lect jp">${kana !== phrase ? kana : ""}</div>
        </div>
        <div>« Qu'est-ce que c'est ? » — « C'est ${un(o)} ${o.fr}. »</div>
        <div class="regle-appliquee">${maj(lieu(q))}. ${changement}</div>`;
    } else {
      const fr = q.mode === "adjectif" ? `${ce(o)} ${o.fr} est ${appartient(o, q.proprio)}.` : `Ceci est ${un(o)} ${o.fr}.`;
      html = `<div class="jp">${phrase}</div>
        <div class="lect jp">${kana !== phrase ? kana : ""}</div>
        <div>${fr}</div>
        <div class="regle-appliquee">${maj(lieu(q))} → <b class="jp">${mot}</b>${q.mode === "adjectif" ? " + nom" : ""}.</div>`;
    }
    return { html, son: kana };
  }
  const maj = t => t.charAt(0).toUpperCase() + t.slice(1);

  function repondre(i) {
    if (enAttente) return;
    const q = questions[index];
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (choixActuels[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });
    const juste = choixActuels[i].juste;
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
      $("retour").textContent = retourErreur(q, choixActuels[i].texte);
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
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
      `${pct} % de bonnes réponses. Les questions ratées reviendront plus souvent.`;
    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(q => {
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = phraseAttendue(q);
      li.children[1].textContent = SERIES[q.serie].lieu;
      liste.appendChild(li);
    });
    $("btn-revoir").classList.toggle("cache", erreurs.length === 0);
  }

  function afficher(ecran) {
    ["reglages", "jeu", "resultat"].forEach(e => $("ecran-" + e).classList.toggle("cache", e !== ecran));
    $("lien-reglages").classList.toggle("cache", ecran === "reglages");
  }

  $("btn-commencer").addEventListener("click", () => commencer());
  $("btn-rejouer").addEventListener("click", () => commencer());
  $("btn-revoir").addEventListener("click", () => commencer(erreurs.slice()));
  $("btn-suivant").addEventListener("click", suivant);
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    if (enAttente) {
      if (e.key === "Enter") { e.preventDefault(); suivant(); }
      return;
    }
    if (["1", "2", "3", "4"].includes(e.key)) {
      const i = Number(e.key) - 1;
      if (i < choixActuels.length) repondre(i);
    }
  });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
})();
