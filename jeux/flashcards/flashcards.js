(() => {
  const $ = id => document.getElementById(id);

  // Statistiques par mot : { id: { vu, rate } }, gardées d'une session à l'autre.
  const stats = Commun.lire("flashcards-stats", {});
  const reglages = Commun.lire("flashcards-reglages", { lecons: [1, 2, 3] });

  let file = [];        // cartes restant à voir
  let total = 0;        // nombre de cartes de la série
  let reussies = 0;     // cartes sues du premier coup
  let erreurs = [];     // cartes ratées au moins une fois
  let carteActuelle = null;
  let sens = "jp-fr";
  let opts = {};

  // --- Écran de réglages ---
  function construireChoixLecons() {
    const zone = $("choix-lecons");
    zone.innerHTML = "";
    window.VOCABULAIRE.forEach(l => {
      const label = document.createElement("label");
      const coche = reglages.lecons.includes(l.lecon) ? "checked" : "";
      label.innerHTML = `<input type="checkbox" value="${l.lecon}" ${coche}> ${l.titre} <span class="compte">(${l.mots.length})</span>`;
      zone.appendChild(label);
    });
    zone.addEventListener("change", majBoutonCommencer);
    majBoutonCommencer();
  }

  function leconsChoisies() {
    return [...document.querySelectorAll("#choix-lecons input:checked")].map(i => Number(i.value));
  }

  function majBoutonCommencer() {
    $("btn-commencer").disabled = leconsChoisies().length === 0;
  }

  function difficulte(mot) {
    const s = stats[mot.id];
    if (!s) return 0.5; // jamais vu : priorité moyenne
    return (s.rate + 1) / (s.vu + 2);
  }

  function commencer(motsImposes) {
    const lecons = leconsChoisies();
    sens = document.querySelector("input[name=sens]:checked").value;
    opts = {
      lecture: $("opt-lecture").checked,
      priorite: $("opt-priorite").checked,
      audio: $("opt-audio").checked
    };
    Commun.ecrire("flashcards-reglages", { lecons });

    let mots;
    if (motsImposes) {
      mots = Commun.melanger(motsImposes);
    } else {
      mots = Commun.melanger(Commun.motsDesLecons(lecons));
      if (opts.priorite) {
        // Tri par difficulté, avec un peu de hasard pour varier les séries.
        mots = mots
          .map(m => ({ m, poids: difficulte(m) + Math.random() * 0.25 }))
          .sort((a, b) => b.poids - a.poids)
          .map(x => x.m);
      }
      const nombre = document.querySelector("input[name=nombre]:checked").value;
      if (nombre !== "tout") mots = mots.slice(0, Number(nombre));
      mots = Commun.melanger(mots);
    }

    file = mots;
    total = mots.length;
    reussies = 0;
    erreurs = [];
    afficher("jeu");
    carteSuivante();
  }

  // --- Jeu ---
  function carteSuivante() {
    if (file.length === 0) return terminer();
    carteActuelle = file.shift();
    const m = carteActuelle;
    const montrerLectureSurJp = m.kana !== m.jp;

    $("carte").classList.remove("retournee");

    // Laisser la carte finir de se retourner avant de changer le texte du dos.
    setTimeout(() => {
      if (sens === "jp-fr") {
        remplir("recto", m.jp, "jp", opts.lecture && montrerLectureSurJp ? m.kana : "");
        remplir("dos", m.fr, "fr", montrerLectureSurJp ? m.kana : "");
        if (opts.audio) Commun.prononcer(m.kana);
      } else {
        remplir("recto", m.fr, "fr", "");
        remplir("dos", m.jp, "jp", montrerLectureSurJp ? m.kana : "");
      }
      $("badge-recto").textContent = "Leçon " + m.lecon;
      $("badge-dos").textContent = "Leçon " + m.lecon;
    }, 150);

    // Cartes terminées = cartes de la série qui ne sont plus ni en cours ni à revoir.
    const vues = total - new Set([m, ...file]).size;
    $("txt-progression").textContent = `${vues} / ${total}`;
    $("barre").style.width = (100 * vues / total) + "%";
  }

  function remplir(face, texte, langue, lecture) {
    const el = $(face + "-principal");
    el.textContent = texte;
    el.className = "principal " + (langue === "jp" ? "jp" : "fr");
    $(face + "-lecture").textContent = lecture;
  }

  function retourner() {
    const carte = $("carte");
    const etaitRetournee = carte.classList.contains("retournee");
    carte.classList.toggle("retournee");
    if (!etaitRetournee && sens === "fr-jp" && opts.audio) Commun.prononcer(carteActuelle.kana);
  }

  function repondre(su) {
    if (!carteActuelle) return;
    const m = carteActuelle;
    const premiereFois = !erreurs.includes(m);

    const s = stats[m.id] || { vu: 0, rate: 0 };
    s.vu += 1;
    if (!su) s.rate += 1;
    stats[m.id] = s;
    Commun.ecrire("flashcards-stats", stats);

    if (su) {
      if (premiereFois) reussies += 1;
    } else {
      if (premiereFois) erreurs.push(m);
      // La carte ratée revient un peu plus loin dans la série.
      const position = Math.min(file.length, 3 + Math.floor(Math.random() * 3));
      file.splice(position, 0, m);
    }
    carteActuelle = null;
    carteSuivante();
  }

  function terminer() {
    afficher("resultat");
    $("barre").style.width = "100%";
    $("score").textContent = `${reussies} / ${total}`;
    const pct = total ? Math.round(100 * reussies / total) : 0;
    $("txt-resultat").textContent =
      pct === 100 ? "Parfait, tout juste du premier coup ! 素晴らしい！" :
      pct >= 75 ? `Très bien : ${pct} % du premier coup. よくできました！` :
      pct >= 50 ? `${pct} % du premier coup. Encore un petit effort, がんばって！` :
      `${pct} % du premier coup. Les mots ratés reviendront plus souvent.`;

    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(m => {
      const li = document.createElement("li");
      li.innerHTML = `<span></span><span></span>`;
      li.children[0].textContent = m.jp + (m.kana !== m.jp ? ` (${m.kana})` : "");
      li.children[1].textContent = m.fr;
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
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });
  $("carte").addEventListener("click", e => { if (!e.target.closest("[data-audio]")) retourner(); });
  document.querySelectorAll("[data-audio]").forEach(b =>
    b.addEventListener("click", () => carteActuelle && Commun.prononcer(carteActuelle.kana)));
  $("btn-rate").addEventListener("click", () => repondre(false));
  $("btn-su").addEventListener("click", () => repondre(true));

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    if (e.code === "Space") { e.preventDefault(); retourner(); }
    else if (e.key === "ArrowLeft") repondre(false);
    else if (e.key === "ArrowRight") repondre(true);
    else if (e.key.toLowerCase() === "a" && carteActuelle) Commun.prononcer(carteActuelle.kana);
  });

  if (!Commun.audioDisponible()) document.querySelectorAll("[data-audio]").forEach(b => b.classList.add("cache"));
  $("opt-audio").closest("label").classList.toggle("cache", !Commun.audioDisponible());

  construireChoixLecons();
})();
