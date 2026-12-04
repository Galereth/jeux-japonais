(() => {
  const $ = id => document.getElementById(id);
  const { themes: THEMES, noms: NOMS } = window.INTERROGATIFS;
  const CONTRAIRES = window.ADJECTIFS_CONTRAIRES || [];
  const ADJ_DE_LECON = n => (window.ADJECTIFS.find(l => l.lecon === n) || { adjectifs: [] }).adjectifs;

  const stats = Commun.lire("interrogatifs-stats", {});
  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let enAttente = false;
  let opts = {};

  const hasard = t => t[Math.floor(Math.random() * t.length)];
  const sens = a => a.fr.split(",")[0].trim();
  const maj = t => t.charAt(0).toUpperCase() + t.slice(1);
  const nomDe = theme => NOMS[theme.nom];
  const autreNom = theme => NOMS[hasard(Object.keys(NOMS).filter(k => k !== theme.nom))];

  // Questions en français, comme dans le cours.
  const frDou = t => `Comment trouvez-vous ${t.fr} ?`;
  const frDonna = t => t.nom === "hito"
    ? `${maj(t.fr)}, c'est quel genre de personne ?`
    : `${maj(t.fr)}, c'est quel genre de ${nomDe(t).fr} ?`;

  // --- Fabrication des questions ---
  // type : "dou" ou "donna". Pour une réponse à どう : deux adjectifs reliés (devoir du cours 12) ;
  // pour une réponse à どんな : un adjectif devant le nom demandé.
  function creerQuestion(mode, type) {
    const theme = hasard(THEMES);
    const adjectifs = ADJ_DE_LECON(theme.lecon).filter(a => a.conno && !a.sansNom);
    const q = { mode, type, theme, cle: `${mode}:${type}` };
    // L'explication montre toujours un exemple de réponse : deux adjectifs pour どう, un pour どんな.
    if (type === "dou") {
      const [a, b] = hasard(Logique.pairesAdjectifs(adjectifs, CONTRAIRES));
      Object.assign(q, { a, b });
    } else {
      q.a = hasard(adjectifs);
    }
    return q;
  }

  function creerQuestions(mode, nombre) {
    const modes = mode === "melange" ? ["question", "reponse"] : [mode];
    const candidats = [];
    for (const m of modes) for (const type of ["dou", "donna"]) for (let k = 0; k < 10; k++) candidats.push(creerQuestion(m, type));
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

  // La question japonaise attendue, et la bonne réponse japonaise.
  const laQuestion = (q, champ = "jp") => q.type === "dou" ? Logique.questionDou(q.theme, champ) : Logique.questionDonna(q.theme, nomDe(q.theme), champ);
  const laReponse = (q, champ = "jp") => q.type === "dou"
    ? Logique.phraseLiee(q.theme, q.a, q.b, champ)
    : Logique.reponseDonna(q.a, nomDe(q.theme), champ);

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

    let bonne, pieges;
    if (q.mode === "question") {
      $("consigne").textContent = "Comment pose-t-on cette question en japonais ?";
      $("question").textContent = `« ${q.type === "dou" ? frDou(q.theme) : frDonna(q.theme)} »`;
      $("question").className = "kana-question sens";
      $("traduction").textContent = "";
      bonne = laQuestion(q);
      // L'autre question (juste, mais elle ne demande pas la même chose) + deux formes fausses.
      const autre = q.type === "dou" ? Logique.questionDonna(q.theme, nomDe(q.theme)) : Logique.questionDou(q.theme);
      pieges = [autre, ...Commun.melanger(Logique.questionsFausses(q.theme, nomDe(q.theme))).slice(0, 2)];
    } else {
      $("consigne").textContent = "Quelle réponse va avec cette question ?";
      $("question").textContent = laQuestion(q);
      $("question").className = "kana-question jp petit";
      $("traduction").textContent = `« ${q.type === "dou" ? frDou(q.theme) : frDonna(q.theme)} »`;
      bonne = laReponse(q);
      pieges = q.type === "dou"
        ? Logique.choisirDistracteurs(bonne, Commun.melanger(Logique.piegesPhraseLiee(q.theme, q.a, q.b)), x => x, 3)
        : Logique.piegesReponseDonna(q.a, nomDe(q.theme), autreNom(q.theme));
    }
    choixActuels = Commun.melanger([bonne, ...pieges]).map(t => ({ texte: t, juste: t === bonne }));

    const zone = $("reponses");
    zone.innerHTML = "";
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

  function retourErreur(q, donne) {
    if (q.mode === "question") {
      if (donne.includes("どう") && !donne.includes("どうですか")) return "✗ どう ne se place jamais devant un nom.";
      if (donne.includes("どんなです")) return "✗ どんな se place toujours devant un nom : どんな町, どんな国, どんな人.";
      return q.type === "dou"
        ? "✗ Cette question demande « quel genre de… ». Pour demander une opinion, on utilise どう."
        : "✗ Cette question demande une opinion. Pour « quel genre de… », on utilise どんな + nom.";
    }
    if (q.type === "donna") {
      if (!donne.includes(nomDe(q.theme).jp)) return `✗ La question porte sur un ${nomDe(q.theme).jp} : on reprend ce nom dans la réponse.`;
      return "✗ Attention à な : adjectif en な + な + nom, adjectif en い + nom directement.";
    }
    return "✗ Regarde les connotations : くて / で pour deux qualités (ou deux défauts), ですが pour les opposer.";
  }

  function explication(q) {
    const question = laQuestion(q), questionKana = laQuestion(q, "kana");
    const reponse = laReponse(q), reponseKana = laReponse(q, "kana");
    const regle = q.type === "dou"
      ? `<b class="jp">どう</b> demande une opinion : on répond avec des adjectifs.`
      : `<b class="jp">どんな</b> se place devant un nom (« quel genre de ${nomDe(q.theme).fr} ») : on répond avec un adjectif devant ce nom.`;
    const adjs = q.b ? `${q.a.jp} (${sens(q.a)}) + ${q.b.jp} (${sens(q.b)})` : `${q.a.jp} (${sens(q.a)})`;
    return {
      html: `<div class="dialogue">
          <div><span class="qui">Q</span><span class="jp">${question}</span></div>
          <div class="lect jp">${questionKana !== question ? questionKana : ""}</div>
          <div><span class="qui">R</span><span class="jp">${reponse}</span></div>
          <div class="lect jp">${reponseKana !== reponse ? reponseKana : ""}</div>
        </div>
        <div>${q.type === "dou" ? frDou(q.theme) : frDonna(q.theme)} — ${adjs}</div>
        <div class="regle-appliquee">${regle}</div>`,
      son: q.mode === "question" ? questionKana : reponseKana
    };
  }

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
    Commun.ecrire("interrogatifs-stats", stats);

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
      li.children[0].textContent = q.mode === "question" ? laQuestion(q) : `${laQuestion(q)} → ${laReponse(q)}`;
      li.children[1].textContent = q.type === "dou" ? "どう : opinion" : "どんな + nom";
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
