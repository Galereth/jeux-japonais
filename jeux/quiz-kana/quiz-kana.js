(() => {
  const $ = id => document.getElementById(id);

  const stats = Commun.lire("kana-stats", {});
  const reglages = Commun.lire("kana-reglages", { groupes: ["base"] });

  let questions = [];
  let index = 0;
  let bonnes = 0;
  let serie = 0;
  let erreurs = [];
  let pool = [];        // tous les kana disponibles pour les mauvaises réponses
  let mode = "qcm";
  let opts = {};
  let enAttente = false; // true quand la réponse est donnée et qu'on attend « Suivant »
  let choixActuels = [];

  // --- Réglages ---
  function construireGroupes() {
    const zone = $("choix-groupes");
    window.KANA.forEach(g => {
      const label = document.createElement("label");
      const coche = reglages.groupes.includes(g.id) ? "checked" : "";
      label.innerHTML = `<input type="checkbox" value="${g.id}" ${coche}> ${g.nom} <span class="compte">(${g.kana.length})</span>`;
      zone.appendChild(label);
    });
    document.querySelectorAll("#ecran-reglages input").forEach(i => i.addEventListener("change", majBouton));
    majBouton();
  }

  const coches = sel => [...document.querySelectorAll(sel + ":checked")].map(i => i.value);

  function majBouton() {
    $("btn-commencer").disabled = coches("#choix-groupes input").length === 0 || coches("input[name=ecriture]").length === 0;
  }

  // Liste des kana (un élément par kana et par écriture).
  function construirePool(groupes, ecritures) {
    return window.KANA
      .filter(g => groupes.includes(g.id))
      .flatMap(g => g.kana.flatMap(k => ecritures.map(e => ({
        car: k[e], r: k.r, alt: k.alt, lecture: k.hira, ecriture: e, groupe: g.id, id: e + ":" + k[e]
      }))));
  }

  function difficulte(q) {
    const s = stats[q.id];
    if (!s) return 0.5;
    return (s.rate + 1) / (s.vu + 2);
  }

  function commencer(imposees) {
    const groupes = coches("#choix-groupes input");
    const ecritures = coches("input[name=ecriture]");
    mode = document.querySelector("input[name=mode]:checked").value;
    opts = { priorite: $("opt-priorite").checked, audio: $("opt-audio").checked };
    Commun.ecrire("kana-reglages", { groupes });

    pool = construirePool(groupes, ecritures);
    let liste;
    if (imposees) {
      liste = Commun.melanger(imposees);
    } else {
      liste = Commun.melanger(pool);
      if (opts.priorite) {
        liste = liste
          .map(q => ({ q, poids: difficulte(q) + Math.random() * 0.3 }))
          .sort((a, b) => b.poids - a.poids)
          .map(x => x.q);
      }
      const nombre = document.querySelector("input[name=nombre]:checked").value;
      if (nombre !== "tout") {
        const n = Number(nombre);
        // S'il y a moins de kana que de questions, on en repose certains.
        while (liste.length < n) liste = liste.concat(Commun.melanger(pool));
        liste = liste.slice(0, n);
      }
      liste = Commun.melanger(liste);
    }

    questions = liste;
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    $("form-saisie").classList.toggle("cache", mode !== "saisie");
    $("reponses").classList.toggle("cache", mode === "saisie");
    $("aide-clavier").textContent = mode === "saisie"
      ? "Clavier : Entrée pour valider puis pour continuer"
      : "Clavier : touches 1 à 4 pour répondre · Entrée pour continuer";
    poserQuestion();
  }

  // --- Questions ---
  function mauvaisesReponses(q, nombre) {
    // On évite les doublons de lecture (じ/ぢ se lisent tous les deux « ji »).
    const exclues = new Set([q.r]);
    const memeEcriture = pool.filter(p => p.ecriture === q.ecriture);
    const memeGroupe = Commun.melanger(memeEcriture.filter(p => p.groupe === q.groupe));
    const autres = Commun.melanger(memeEcriture.filter(p => p.groupe !== q.groupe));
    const resultat = [];
    for (const p of [...memeGroupe, ...autres]) {
      if (resultat.length >= nombre) break;
      if (!exclues.has(p.r)) { exclues.add(p.r); resultat.push(p); }
    }
    return resultat;
  }

  function poserQuestion() {
    if (index >= questions.length) return terminer();
    const q = questions[index];
    enAttente = false;
    $("retour").textContent = "";
    $("retour").className = "retour";
    $("btn-suivant").classList.add("cache");
    $("txt-progression").textContent = `${index + 1} / ${questions.length}`;
    $("barre").style.width = (100 * index / questions.length) + "%";
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";

    const question = $("question");
    if (mode === "inverse") {
      question.textContent = q.r;
      question.className = "kana-question romaji";
    } else {
      question.textContent = q.car;
      question.className = "kana-question jp";
    }
    $("btn-audio").classList.add("cache");

    if (mode === "saisie") {
      const champ = $("champ");
      champ.value = "";
      champ.disabled = false;
      champ.className = "";
      champ.focus();
    } else {
      choixActuels = Commun.melanger([q, ...mauvaisesReponses(q, 3)]);
      const zone = $("reponses");
      zone.innerHTML = "";
      choixActuels.forEach((c, i) => {
        const b = document.createElement("button");
        b.className = "reponse" + (mode === "inverse" ? " jp" : "");
        b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
        b.lastChild.textContent = mode === "inverse" ? c.car : c.r;
        b.addEventListener("click", () => repondre(i));
        zone.appendChild(b);
      });
    }
  }

  function normaliser(t) {
    return t.trim().toLowerCase().replace(/[^a-z]/g, "");
  }

  function repondre(choix) {
    if (enAttente) return;
    const q = questions[index];
    let juste;

    if (mode === "saisie") {
      const tape = normaliser($("champ").value);
      if (!tape) return;
      juste = tape === q.r || q.alt.includes(tape);
      $("champ").disabled = true;
      $("champ").className = juste ? "bon" : "mauvais";
    } else {
      juste = choixActuels[choix].r === q.r;
      [...$("reponses").children].forEach((b, i) => {
        b.disabled = true;
        if (choixActuels[i].r === q.r) b.classList.add("bon");
        else if (i === choix) b.classList.add("mauvais");
      });
    }

    enAttente = true;
    const s = stats[q.id] || { vu: 0, rate: 0 };
    s.vu += 1;
    if (!juste) s.rate += 1;
    stats[q.id] = s;
    Commun.ecrire("kana-stats", stats);

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ " + (mode === "inverse" ? `${q.car} = ${q.r}` : "Bravo !");
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(q)) erreurs.push(q);
      $("retour").textContent = `✗ ${q.car} se lit « ${q.r} »`;
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
    if (opts.audio) Commun.prononcer(q.lecture);

    if (juste) {
      setTimeout(() => { if (enAttente && questions[index] === q) suivant(); }, 900);
    } else {
      $("btn-suivant").classList.remove("cache");
      $("btn-suivant").focus();
    }
  }

  function suivant() {
    if (!enAttente) return;
    index += 1;
    poserQuestion();
  }

  function terminer() {
    afficher("resultat");
    $("score").textContent = `${bonnes} / ${questions.length}`;
    const pct = questions.length ? Math.round(100 * bonnes / questions.length) : 0;
    $("txt-resultat").textContent =
      pct === 100 ? "Sans faute ! 完璧！" :
      pct >= 80 ? `${pct} % de bonnes réponses. よくできました！` :
      pct >= 50 ? `${pct} % de bonnes réponses. がんばって！` :
      `${pct} % de bonnes réponses. Les kana ratés reviendront plus souvent.`;

    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(q => {
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = q.car;
      li.children[0].style.fontSize = "1.4rem";
      li.children[1].textContent = q.r;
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
  $("btn-audio").addEventListener("click", () => Commun.prononcer(questions[index].lecture));
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });
  $("form-saisie").addEventListener("submit", e => {
    e.preventDefault();
    if (enAttente) suivant(); else repondre();
  });

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    if (mode !== "saisie" && !enAttente && ["1", "2", "3", "4"].includes(e.key)) {
      const i = Number(e.key) - 1;
      if (i < choixActuels.length) repondre(i);
    } else if (e.key === "Enter" && enAttente && mode !== "saisie") {
      e.preventDefault();
      suivant();
    }
  });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
  construireGroupes();
})();
