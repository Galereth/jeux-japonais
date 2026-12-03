(() => {
  const $ = id => document.getElementById(id);

  const stats = Commun.lire("kanji-stats", {});
  const reglages = Commun.lire("kanji-reglages", { fiches: window.KANJI.map(f => f.id) });

  const MODES = {
    sens:    { consigne: "Que signifie ce kanji ?",       reponse: k => k.sens,    jp: false },
    lecture: { consigne: "Comment se lit ce kanji ?",     reponse: k => lectures(k), jp: true },
    inverse: { consigne: "Quel kanji veut dire…",          reponse: k => k.k,       jp: true }
  };

  let questions = [];   // { kanji, mode }
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let pool = [];
  let modeChoisi = "sens";
  let opts = {};
  let enAttente = false;
  let choixActuels = [];

  const lectures = k => [...k.kun, ...k.on].join(" · ");
  // Texte à prononcer : première lecture, sans les parenthèses (« おお(きい) » → « おおきい »).
  const aPrononcer = k => (k.kun[0] || k.on[0] || "").replace(/[()]/g, "");

  // --- Réglages ---
  function construireFiches() {
    const zone = $("choix-fiches");
    window.KANJI.forEach(f => {
      const label = document.createElement("label");
      const coche = reglages.fiches.includes(f.id) ? "checked" : "";
      const apercu = f.kanji.slice(0, 4).map(k => k.k).join("");
      label.innerHTML = `<input type="checkbox" value="${f.id}" ${coche}> ${f.nom} <span class="compte jp">${apercu}${f.kanji.length > 4 ? "…" : ""}</span>`;
      zone.appendChild(label);
    });
    zone.addEventListener("change", majBouton);
    majBouton();
  }

  const fichesChoisies = () => [...document.querySelectorAll("#choix-fiches input:checked")].map(i => i.value);
  function majBouton() { $("btn-commencer").disabled = fichesChoisies().length === 0; }

  function construirePool(fiches) {
    return window.KANJI
      .filter(f => fiches.includes(f.id))
      .flatMap(f => f.kanji.map(k => ({ ...k, fiche: f.id, lecon: f.lecon })));
  }

  // Toujours au moins 4 kanji pour les mauvaises réponses, même avec une seule petite fiche.
  const tousLesKanji = () => window.KANJI.flatMap(f => f.kanji.map(k => ({ ...k, fiche: f.id, lecon: f.lecon })));

  const cleStat = (k, mode) => mode + ":" + k.k;
  function difficulte(q) {
    const s = stats[cleStat(q.kanji, q.mode)];
    if (!s) return 0.5;
    return (s.rate + 1) / (s.vu + 2);
  }

  function commencer(imposees) {
    const fiches = fichesChoisies();
    modeChoisi = document.querySelector("input[name=mode]:checked").value;
    opts = { priorite: $("opt-priorite").checked, audio: $("opt-audio").checked };
    Commun.ecrire("kanji-reglages", { fiches });

    pool = construirePool(fiches);
    const modeDe = () => modeChoisi === "melange"
      ? ["sens", "lecture", "inverse"][Math.floor(Math.random() * 3)]
      : modeChoisi;

    let liste;
    if (imposees) {
      liste = Commun.melanger(imposees);
    } else {
      liste = Commun.melanger(pool).map(k => ({ kanji: k, mode: modeDe() }));
      if (opts.priorite) {
        liste = liste
          .map(q => ({ q, poids: difficulte(q) + Math.random() * 0.3 }))
          .sort((a, b) => b.poids - a.poids)
          .map(x => x.q);
      }
      const nombre = document.querySelector("input[name=nombre]:checked").value;
      if (nombre !== "tout") {
        const n = Number(nombre);
        while (liste.length < n) liste = liste.concat(Commun.melanger(pool).map(k => ({ kanji: k, mode: modeDe() })));
        liste = liste.slice(0, n);
      }
      liste = Commun.melanger(liste);
    }

    questions = liste;
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  // --- Questions ---
  function mauvaisesReponses(k, mode, nombre) {
    const valeur = MODES[mode].reponse;
    const exclues = new Set([valeur(k)]);
    const sources = [
      Commun.melanger(pool.filter(p => p.fiche === k.fiche)),
      Commun.melanger(pool.filter(p => p.fiche !== k.fiche && p.lecon === k.lecon)),
      Commun.melanger(pool.filter(p => p.lecon !== k.lecon)),
      Commun.melanger(tousLesKanji())
    ].flat();
    const resultat = [];
    for (const p of sources) {
      if (resultat.length >= nombre) break;
      const v = valeur(p);
      if (!exclues.has(v)) { exclues.add(v); resultat.push(p); }
    }
    return resultat;
  }

  function poserQuestion() {
    if (index >= questions.length) return terminer();
    const { kanji: k, mode } = questions[index];
    const m = MODES[mode];
    enAttente = false;

    $("retour").textContent = "";
    $("retour").className = "retour";
    $("fiche").classList.add("cache");
    $("btn-suivant").classList.add("cache");
    $("btn-audio").classList.add("cache");
    $("txt-progression").textContent = `${index + 1} / ${questions.length}`;
    $("barre").style.width = (100 * index / questions.length) + "%";
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";

    $("consigne").textContent = m.consigne;
    const question = $("question");
    if (mode === "inverse") {
      question.textContent = k.sens;
      question.className = "kana-question sens";
    } else {
      question.textContent = k.k;
      question.className = "kana-question jp";
    }

    choixActuels = Commun.melanger([k, ...mauvaisesReponses(k, mode, 3)]);
    const zone = $("reponses");
    zone.innerHTML = "";
    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse" + (m.jp ? " jp" : " texte") + (mode === "lecture" ? " lecture" : "");
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = m.reponse(c);
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
  }

  function afficherFiche(k) {
    const fiche = $("fiche");
    const lignes = [];
    if (k.kun.length) lignes.push(`<div><span class="etiq">kun</span><span class="jp">${k.kun.join(" · ")}</span></div>`);
    if (k.on.length) lignes.push(`<div><span class="etiq">on</span><span class="jp">${k.on.join(" · ")}</span></div>`);
    lignes.push(`<div><span class="etiq">sens</span><span>${k.sens}</span></div>`);
    const exemples = k.ex.filter(([mot]) => mot !== k.k)
      .map(([mot, lect, fr]) => `<li><span class="jp">${mot}</span> <span class="jp lect">${lect}</span> — ${fr}</li>`).join("");
    fiche.innerHTML = `<div class="grand jp">${k.k}</div><div class="infos">${lignes.join("")}${exemples ? `<ul>${exemples}</ul>` : ""}</div>`;
    fiche.classList.remove("cache");
  }

  function repondre(choix) {
    if (enAttente) return;
    const { kanji: k, mode } = questions[index];
    const valeur = MODES[mode].reponse;
    const juste = valeur(choixActuels[choix]) === valeur(k);

    [...$("reponses").children].forEach((b, i) => {
      b.disabled = true;
      if (valeur(choixActuels[i]) === valeur(k)) b.classList.add("bon");
      else if (i === choix) b.classList.add("mauvais");
    });

    enAttente = true;
    const cle = cleStat(k, mode);
    const s = stats[cle] || { vu: 0, rate: 0 };
    s.vu += 1;
    if (!juste) s.rate += 1;
    stats[cle] = s;
    Commun.ecrire("kanji-stats", stats);

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ Bravo !";
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(questions[index])) erreurs.push(questions[index]);
      $("retour").textContent = "✗ Pas tout à fait…";
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    afficherFiche(k);
    $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
    if (opts.audio) Commun.prononcer(aPrononcer(k));

    // Ici on attend toujours « Suivant » : la fiche du kanji mérite d'être lue.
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
      `${pct} % de bonnes réponses. Les kanji ratés reviendront plus souvent.`;

    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    const vus = new Set();
    erreurs.forEach(({ kanji: k }) => {
      if (vus.has(k.k)) return;
      vus.add(k.k);
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = `${k.k}  ${lectures(k)}`;
      li.children[1].textContent = k.sens;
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
  $("btn-audio").addEventListener("click", () => Commun.prononcer(aPrononcer(questions[index].kanji)));
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    if (!enAttente && ["1", "2", "3", "4"].includes(e.key)) {
      const i = Number(e.key) - 1;
      if (i < choixActuels.length) repondre(i);
    } else if (e.key === "Enter" && enAttente) {
      e.preventDefault();
      suivant();
    }
  });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
  construireFiches();
})();
