(() => {
  const $ = id => document.getElementById(id);
  const { liste: PARTICULES, regles: REGLES, phrases: PHRASES } = window.PARTICULES;

  const CLE_STATS = "particules-stats";
  const stats = Commun.lire(CLE_STATS, {});
  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let enAttente = false;
  let opts = {};

  $("liste-regles").innerHTML = PARTICULES.map(p => `<li><span class="jp">${p}</span><span>${REGLES[p]}</span></li>`).join("");

  // Les particules tournent à tour de rôle (les plus ratées d'abord), pour que は, très fréquente,
  // ne prenne pas toute la place ; pour chacune, un trou au hasard, sans répéter une phrase.
  function creerQuestions(lecons, nombre) {
    const trous = Logique.trousParticules(PHRASES.filter(p => lecons.includes(p.lecon)));
    const parParticule = new Map();
    for (const t of Commun.melanger(trous)) {
      if (!parParticule.has(t.particule)) parParticule.set(t.particule, []);
      parParticule.get(t.particule).push(t);
    }
    const ordre = Logique.trierParDifficulte(Commun.melanger([...parParticule.keys()]), p => stats[p], Math.random, 0.5);
    const choisies = [], phrasesVues = new Set();
    for (let tour = 0; choisies.length < nombre && tour < 50; tour++) {
      for (const p of ordre) {
        if (choisies.length >= nombre) break;
        const pile = parParticule.get(p);
        const k = pile.findIndex(t => !phrasesVues.has(t.phrase));
        const t = k >= 0 ? pile.splice(k, 1)[0] : pile.shift();
        if (!t) continue;
        phrasesVues.add(t.phrase);
        if (phrasesVues.size >= PHRASES.length) phrasesVues.clear();
        choisies.push(t);
      }
      if ([...parParticule.values()].every(p => !p.length)) {
        // Plus de trous neufs : on recommence avec les mêmes.
        for (const t of Commun.melanger(trous)) parParticule.get(t.particule).push(t);
      }
    }
    return Commun.melanger(choisies);
  }

  function commencer(imposees) {
    const lecons = [...document.querySelectorAll("input[name=lecon]:checked")].map(c => Number(c.value));
    if (!imposees && !lecons.length) return;
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    questions = imposees ? Commun.melanger(imposees) : creerQuestions(lecons, nombre);
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  // La phrase, avec le trou (vide, ou rempli en vert / rouge).
  function dessinerPhrase(q, rempli = null) {
    $("phrase").innerHTML = Logique.segmentsParticules(q.phrase).map((s, i) => {
      if (i !== q.index) return `<span${s.particule ? ' class="particule-fixe"' : ""}>${s.jp}</span>`;
      if (!rempli) return `<span class="trou actif">＿</span>`;
      return `<span class="trou ${rempli.juste ? "bon" : "mauvais"}">${rempli.juste ? "" : `<s>${rempli.donne}</s>`}${s.jp}</span>`;
    }).join("");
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
    dessinerPhrase(q);
    $("traduction").textContent = q.phrase.fr;

    // Toujours les 6 particules, dans le même ordre : on apprend à les distinguer toutes.
    const zone = $("reponses");
    zone.innerHTML = "";
    PARTICULES.forEach((p, i) => {
      const b = document.createElement("button");
      b.className = "reponse jp";
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = p;
      b.addEventListener("click", () => repondre(p));
      zone.appendChild(b);
    });
  }

  function repondre(donne) {
    if (enAttente) return;
    const q = questions[index];
    const juste = donne === q.particule;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (PARTICULES[k] === q.particule) b.classList.add("bon");
      else if (PARTICULES[k] === donne) b.classList.add("mauvais");
    });
    enAttente = true;
    stats[q.particule] = Logique.enregistrer(stats[q.particule], juste);
    Commun.ecrire(CLE_STATS, stats);
    dessinerPhrase(q, { juste, donne });

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ " + REGLES[q.particule];
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(q)) erreurs.push(q);
      const piege = donne === "は" && q.particule === "も" ? " La traduction dit « aussi » : も."
        : donne === "も" && q.particule === "は" ? " Il n'y a pas « aussi » dans la traduction : は."
        : donne === "は" && q.particule === "が" ? " Avec います ou une partie du corps, c'est が."
        : "";
      $("retour").textContent = `✗ C'est ${q.particule}.${piege} ${REGLES[q.particule]}`;
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    const kana = Logique.texteParticules(q.phrase, "kana");
    $("info").innerHTML = `<div class="lect jp lecture-phrase">${kana}</div>`;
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
      `${pct} % de bonnes réponses. Les particules ratées reviendront plus souvent.`;
    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(q => {
      const li = document.createElement("li");
      li.innerHTML = "<span class='jp'></span><span></span>";
      li.children[0].textContent = Logique.texteParticules(q.phrase);
      li.children[1].textContent = `${q.particule} — ${q.phrase.fr}`;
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
    const i = Number(e.key) - 1;
    if (i >= 0 && i < PARTICULES.length) repondre(PARTICULES[i]);
  });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
})();
