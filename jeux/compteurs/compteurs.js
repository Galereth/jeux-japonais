(() => {
  const $ = id => document.getElementById(id);
  const COMPTEURS = window.COMPTEURS;
  const CHIFFRES = window.CHIFFRES;

  const stats = Commun.lire("compteurs-stats", {});
  const reglages = Commun.lire("compteurs-reglages", { compteurs: COMPTEURS.map(c => c.id) });

  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];   // { texte, lecture, juste }
  let enAttente = false;
  let opts = {};

  const lecture = (c, n) => Logique.lectureCompteur(c, n);
  const expression = (c, n) => CHIFFRES[n - 1][0] + c.k;
  const hasard = tableau => tableau[Math.floor(Math.random() * tableau.length)];

  // --- Réglages ---
  function construireReglages() {
    const zone = $("choix-compteurs");
    COMPTEURS.forEach(c => {
      const label = document.createElement("label");
      const coche = reglages.compteurs.includes(c.id) ? "checked" : "";
      label.innerHTML = `<input type="checkbox" value="${c.id}" ${coche}> <span class="jp">${c.k}</span> ${c.nom} <span class="compte">${c.choses.map(x => x.emoji).join("")}</span>`;
      zone.appendChild(label);
    });
    zone.addEventListener("change", majBouton);
    majBouton();

    // Tableau de rappel, comme dans le cours.
    $("tableaux").innerHTML = COMPTEURS.map(c => `
      <table>
        <caption><span class="jp">${c.k}</span> ${c.nom}</caption>
        ${c.lectures.map((l, i) => `<tr><td class="jp">${expression(c, i + 1)}</td><td class="jp ${Logique.estIrreguliere(c, i + 1, CHIFFRES) ? "irr" : ""}">${l}</td></tr>`).join("")}
        <tr><td class="jp">何${c.k}</td><td class="jp">${c.question}</td></tr>
      </table>`).join("");
  }

  const compteursChoisis = () => [...document.querySelectorAll("#choix-compteurs input:checked")].map(i => COMPTEURS.find(c => c.id === i.value));
  function majBouton() { $("btn-commencer").disabled = compteursChoisis().length === 0; }

  // --- Fabrication des questions ---
  function creerQuestions(compteurs, mode, max, nombre) {
    const modes = mode === "melange" ? ["combien", "lecture", "compteur"] : [mode];
    const candidats = [];
    for (const m of modes) {
      for (const c of compteurs) {
        if (m === "compteur") {
          for (const chose of c.choses) candidats.push({ mode: m, c, chose, n: 1 + Math.floor(Math.random() * max), cle: `${m}:${chose.jp}` });
        } else {
          for (let n = 1; n <= max; n++) {
            const q = { mode: m, c, n, chose: hasard(c.choses), cle: `${m}:${c.id}:${n}` };
            candidats.push(q);
            // Les lectures irrégulières comptent double.
            if (opts.irr && Logique.estIrreguliere(c, n, CHIFFRES)) candidats.push({ ...q, chose: hasard(c.choses) });
          }
        }
      }
    }
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.35);
    return Commun.melanger(Logique.completer(tries, nombre, Commun.melanger(candidats)));
  }

  function commencer(imposees) {
    const compteurs = compteursChoisis();
    const mode = document.querySelector("input[name=mode]:checked").value;
    const max = Number(document.querySelector("input[name=nombres]:checked").value);
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { irr: $("opt-irr").checked, audio: $("opt-audio").checked };
    Commun.ecrire("compteurs-reglages", { compteurs: compteurs.map(c => c.id) });

    questions = imposees ? Commun.melanger(imposees) : creerQuestions(compteurs, mode, max, nombre);
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  // Les 4 choix d'une question : { texte, lecture, juste }.
  function choixPour(q) {
    const { c, n } = q;
    if (q.mode === "compteur") {
      return Commun.melanger(COMPTEURS.map(x => ({ texte: x.k, lecture: x.base, juste: x.id === c.id })));
    }
    const bonne = lecture(c, n);
    const autresNombres = Commun.melanger(c.lectures.filter((_, i) => i !== n - 1));
    if (q.mode === "lecture") {
      const pieges = Logique.choisirDistracteurs(bonne, [...Commun.melanger(Logique.piegesCompteur(c, n, CHIFFRES)), ...autresNombres], x => x, 3);
      return Commun.melanger([bonne, ...pieges].map(l => ({ texte: l, lecture: "", juste: l === bonne })));
    }
    // « Combien ? » : la bonne réponse, deux autres compteurs, et un piège de lecture.
    const autresCompteurs = Commun.melanger(COMPTEURS.filter(x => x.id !== c.id)).slice(0, 2)
      .map(x => ({ texte: expression(x, n), lecture: lecture(x, n), juste: false }));
    const piege = Logique.piegesCompteur(c, n, CHIFFRES)[0] || autresNombres[0];
    return Commun.melanger([
      { texte: expression(c, n), lecture: bonne, juste: true },
      ...autresCompteurs,
      { texte: expression(c, n), lecture: piege, juste: false }
    ]);
  }

  function poserQuestion() {
    if (index >= questions.length) return terminer();
    const q = questions[index];
    enAttente = false;

    $("retour").textContent = "";
    $("retour").className = "retour";
    $("phrase").classList.add("cache");
    $("btn-suivant").classList.add("cache");
    $("btn-audio").classList.add("cache");
    $("txt-progression").textContent = `${index + 1} / ${questions.length}`;
    $("barre").style.width = (100 * index / questions.length) + "%";
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";

    const scene = $("scene");
    const question = $("question");
    // Pas de furigana là où la lecture est la réponse.
    question.toggleAttribute("data-sans-furigana", q.mode === "lecture");
    // Les choix affichent déjà leur lecture (三匹 さんびき, 匹 ひき).
    $("reponses").setAttribute("data-sans-furigana", "");
    if (q.mode === "combien") {
      $("consigne").textContent = "Combien y en a-t-il ?";
      scene.innerHTML = `<div class="emojis">${Array(q.n).fill(`<span>${q.chose.emoji}</span>`).join("")}</div>`;
      question.innerHTML = `<span class="mot" data-sans-furigana>${q.chose.jp}</span> <span class="mot-lecture">${q.chose.kana}</span>`;
      question.className = "kana-question jp petit";
    } else if (q.mode === "lecture") {
      $("consigne").textContent = "Comment ça se lit ?";
      scene.innerHTML = "";
      question.textContent = expression(q.c, q.n);
      question.className = "kana-question jp";
    } else {
      $("consigne").textContent = "Quel compteur utilise-t-on ?";
      scene.innerHTML = `<div class="emojis"><span>${q.chose.emoji}</span></div>`;
      question.innerHTML = `<span class="mot" data-sans-furigana>${q.chose.jp}</span> <span class="mot-lecture">${q.chose.kana} · ${q.chose.fr[0]}</span>`;
      question.className = "kana-question jp petit";
    }

    choixActuels = choixPour(q);
    const zone = $("reponses");
    zone.innerHTML = "";
    choixActuels.forEach((ch, i) => {
      const b = document.createElement("button");
      b.className = "reponse jp" + (ch.lecture ? " double" : "") + (q.mode === "lecture" ? " lecture-seule" : "");
      b.innerHTML = `<span class="touche">${i + 1}</span><span><span class="r-texte"></span><span class="r-lecture"></span></span>`;
      b.querySelector(".r-texte").textContent = ch.texte;
      b.querySelector(".r-lecture").textContent = ch.lecture;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
  }

  function phraseExemple(q) {
    const { c, n, chose } = q;
    const l = lecture(c, n);
    const jp = `${chose.jp}が${expression(c, n)}います。`;
    const kana = `${chose.kana}が${l}います。`;
    const fr = `Il y a ${n} ${n > 1 ? chose.fr[1] : chose.fr[0]}.`;
    let note = "";
    if (q.mode !== "compteur" && Logique.estIrreguliere(c, n, CHIFFRES)) {
      note = `<div class="note-irr">⚠️ Lecture irrégulière : pas « ${Logique.lectureNaive(c, n, CHIFFRES)} » mais « ${l} ».</div>`;
    } else if (q.mode === "compteur") {
      note = `<div class="note-irr">${chose.fr[0][0].toUpperCase() + chose.fr[0].slice(1)} → <span class="jp">${c.k}</span> (${c.base}) : ${c.nom.toLowerCase()}.</div>`;
    }
    return { html: `<div class="jp">${jp}</div><div class="jp lect">${kana}</div><div>${fr}</div>${note}`, kana };
  }

  function repondre(i) {
    if (enAttente) return;
    const q = questions[index];
    const juste = choixActuels[i].juste;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (choixActuels[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });

    enAttente = true;
    stats[q.cle] = Logique.enregistrer(stats[q.cle], juste);
    Commun.ecrire("compteurs-stats", stats);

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

    const ex = phraseExemple(q);
    $("phrase").innerHTML = ex.html;
    $("phrase").classList.remove("cache");
    $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
    $("btn-audio").onclick = () => Commun.prononcer(ex.kana);
    if (opts.audio) Commun.prononcer(ex.kana);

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
      if (q.mode === "compteur") {
        li.children[0].textContent = `${q.chose.emoji} ${q.chose.jp} → ${q.c.k}`;
        li.children[1].textContent = q.c.nom;
      } else {
        li.children[0].textContent = `${expression(q.c, q.n)}  ${lecture(q.c, q.n)}`;
        li.children[1].textContent = `${q.n} — ${q.c.nom.toLowerCase()}`;
      }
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
  construireReglages();
})();
