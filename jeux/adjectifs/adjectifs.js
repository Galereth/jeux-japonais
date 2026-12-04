(() => {
  const $ = id => document.getElementById(id);
  const LECONS = window.ADJECTIFS;

  const stats = Commun.lire("adjectifs-stats", {});
  const reglages = Commun.lire("adjectifs-reglages", { lecons: [2] });

  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];      // { texte, juste }
  let construction = null;    // { reponse, tuiles, choisies: [indices] }
  let enAttente = false;
  let opts = {};

  const FAMILLE_NOM = { i: "adjectif en い", na: "adjectif en な" };
  // De qui / de quoi on parle dans les phrases avec あまり : les sujets de la leçon de l'adjectif.
  const SUJETS_DE = new Map(LECONS.flatMap(l => l.adjectifs.map(a => [a, l.sujets || []])));
  const NOMS_DE = new Map(LECONS.flatMap(l => l.adjectifs.map(a => [a, l.noms || []])));
  const sens = a => a.fr.split(",")[0].trim();
  const pasTellement = (q) => `${q.sujet.fr} n'est pas tellement ${sens(q.adj)}.`;
  const pasDuTout = (q) => `${q.sujet.fr} n'est pas ${sens(q.adj)}.`;
  const nonFr = a => `Ce n'est pas ${a.fr.split(",")[0]}.`;
  const ouiFr = a => `C'est ${a.fr.split(",")[0]}.`;

  // --- Réglages ---
  function construireReglages() {
    const zone = $("choix-lecons");
    LECONS.forEach(l => {
      const label = document.createElement("label");
      const coche = reglages.lecons.includes(l.lecon) ? "checked" : "";
      const nI = l.adjectifs.filter(a => a.type === "i").length;
      label.innerHTML = `<input type="checkbox" value="${l.lecon}" ${coche}> ${l.nom} <span class="compte">(${nI} en い, ${l.adjectifs.length - nI} en な)</span>`;
      zone.appendChild(label);
    });
    zone.addEventListener("change", majBouton);
    majBouton();
  }
  const leconsChoisies = () => [...document.querySelectorAll("#choix-lecons input:checked")].map(i => Number(i.value));
  function majBouton() { $("btn-commencer").disabled = leconsChoisies().length === 0; }

  // --- Questions ---
  function creerQuestions(mode, nombre, adjectifs) {
    const modes = mode === "melange" ? ["famille", "negatif", "construire", "amari", "nom"] : [mode];
    const auHasard = t => t[Math.floor(Math.random() * t.length)];
    const candidats = modes.flatMap(m => adjectifs.flatMap(a => {
      if (m === "nom" && a.sansNom) return [];
      const q = { mode: m, adj: a, cle: `${m}:${a.jp}`, sujet: auHasard(SUJETS_DE.get(a) || []), nom: auHasard(NOMS_DE.get(a) || []) };
      // Les pièges (きれい, 有名) et l'exception (いい) reviennent deux fois plus souvent.
      return a.piege || a.exception ? [q, { ...q }] : [q];
    }));
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.3);
    return Commun.melanger(Logique.completer(tries, nombre, Commun.melanger(candidats)));
  }

  function commencer(imposees) {
    const lecons = leconsChoisies();
    const mode = document.querySelector("input[name=mode]:checked").value;
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    Commun.ecrire("adjectifs-reglages", { lecons });
    const adjectifs = LECONS.filter(l => lecons.includes(l.lecon)).flatMap(l => l.adjectifs);
    questions = imposees ? Commun.melanger(imposees) : creerQuestions(mode, nombre, adjectifs);
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  function poserQuestion() {
    if (index >= questions.length) return terminer();
    const q = questions[index];
    const a = q.adj;
    enAttente = false;

    $("retour").textContent = "";
    $("retour").className = "retour";
    $("info").classList.add("cache");
    $("btn-suivant").classList.add("cache");
    $("btn-audio").classList.add("cache");
    $("txt-progression").textContent = `${index + 1} / ${questions.length}`;
    $("barre").style.width = (100 * index / questions.length) + "%";
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";

    const lecture = a.kana !== a.jp ? ` <span class="mot-lecture">${a.kana}</span>` : "";
    const zone = $("reponses");
    zone.innerHTML = "";
    $("construction").classList.toggle("cache", q.mode !== "construire");
    zone.classList.toggle("cache", q.mode === "construire");
    zone.classList.toggle("une-colonne", q.mode === "amari");

    $("question").className = "kana-question jp moyen";
    if (q.mode === "famille") {
      $("consigne").textContent = "Quelle famille d'adjectif ?";
      $("question").innerHTML = `<span${lecture ? " data-sans-furigana" : ""}>${a.jp}</span>${lecture}`;
      $("traduction").textContent = a.fr;
      choixActuels = [
        { texte: "Adjectif en い", juste: a.type === "i" },
        { texte: "Adjectif en な", juste: a.type === "na" }
      ];
      $("aide-clavier").textContent = "Clavier : 1 = い · 2 = な · Entrée pour continuer";
    } else if (q.mode === "nom") {
      $("consigne").textContent = "Devant un nom : faut-il ajouter な ?";
      $("question").innerHTML = `<span data-sans-furigana>${a.jp}<span class="trou">？</span>${q.nom.jp}</span>`
        + `<span class="mot-lecture">${a.kana}＿${q.nom.kana}</span>`;
      $("traduction").textContent = Logique.francaisDevantNom(a, q.nom);
      choixActuels = [
        { texte: `Ajouter な`, juste: Logique.besoinDeNa(a) },
        { texte: `Rien à ajouter`, juste: !Logique.besoinDeNa(a) }
      ];
      $("aide-clavier").textContent = "Clavier : 1 = ajouter な · 2 = rien · Entrée pour continuer";
    } else if (q.mode === "amari") {
      $("consigne").textContent = "Comment dit-on en japonais ?";
      $("question").innerHTML = `« ${pasTellement(q)} »`;
      $("question").className = "kana-question sens";
      $("traduction").innerHTML = `<span class="jp">${a.jp}</span>${a.kana !== a.jp ? `（<span class="jp">${a.kana}</span>）` : ""} : ${a.fr}`;
      const bonne = Logique.phraseAmari(q.sujet, a);
      // Toujours les deux pièges du cours (あまり + affirmatif, négatif sans あまり), plus une forme négative fausse.
      const [affirmatif, sansAmari, ...autres] = Logique.piegesAmari(q.sujet, a);
      const pieges = [affirmatif, sansAmari, Commun.melanger(autres)[0]];
      choixActuels = Commun.melanger([bonne, ...pieges]).map(t => ({ texte: t, juste: t === bonne }));
      $("aide-clavier").textContent = "Clavier : touches 1 à 4 pour répondre · Entrée pour continuer";
    } else if (q.mode === "negatif") {
      $("consigne").textContent = "Mets à la forme négative :";
      $("question").innerHTML = `<span${a.kana !== a.jp ? " data-sans-furigana" : ""}>${Logique.affirmatifAdjectif(a)}</span>${a.kana !== a.jp ? ` <span class="mot-lecture">${Logique.affirmatifAdjectif(a, "kana")}</span>` : ""}`;
      $("traduction").textContent = `${ouiFr(a)} → ${nonFr(a)}`;
      const bonne = Logique.negatifAdjectif(a);
      const pieges = Logique.choisirDistracteurs(bonne, Commun.melanger(Logique.piegesNegatif(a)), x => x, 3);
      choixActuels = Commun.melanger([bonne, ...pieges]).map(t => ({ texte: t, juste: t === bonne }));
      $("aide-clavier").textContent = "Clavier : touches 1 à 4 pour répondre · Entrée pour continuer";
    } else {
      $("consigne").textContent = "Construis la forme négative :";
      $("question").innerHTML = `<span${a.kana !== a.jp ? " data-sans-furigana" : ""}>${Logique.affirmatifAdjectif(a)}</span>${a.kana !== a.jp ? ` <span class="mot-lecture">${Logique.affirmatifAdjectif(a, "kana")}</span>` : ""}`;
      $("traduction").textContent = `${ouiFr(a)} → ${nonFr(a)}`;
      const m = Logique.morceauxNegatif(a, "kana");
      construction = { reponse: m.reponse, tuiles: Commun.melanger(m.tuiles), choisies: [] };
      dessinerConstruction();
      $("aide-clavier").textContent = "Touche les étiquettes dans l'ordre · Retour arrière pour effacer · Entrée pour valider";
      choixActuels = [];
      return;
    }

    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse" + (q.mode === "famille" || q.mode === "nom" ? " texte famille-adj" : q.mode === "amari" ? " jp phrase-choix" : " jp lecture-seule")
        + (q.mode !== "amari" && c.texte.length > 9 ? " long" : "");
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = c.texte;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
  }

  // --- Construction par étiquettes ---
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
    conclure(juste, tape);
  }

  // --- Réponse ---
  function repondre(i) {
    if (enAttente) return;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (choixActuels[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });
    conclure(choixActuels[i].juste, choixActuels[i].texte);
  }

  function explicationNom(q) {
    const a = q.adj;
    const groupe = Logique.adjectifDevantNom(a, q.nom);
    const kana = Logique.adjectifDevantNom(a, q.nom, "kana");
    const regle = Logique.besoinDeNa(a)
      ? `Adjectif en な : on ajoute <b class="jp">な</b> entre l'adjectif et le nom.`
      : `Adjectif en い : il se place directement devant le nom, sans rien ajouter.`;
    const piege = a.piege ? `<div class="note-irr">⚠ ${a.jp}（${a.kana}）finit par い, mais c'est un adjectif en な.</div>` : "";
    const sansNom = Logique.besoinDeNa(a)
      ? `<div class="lect">Mais sans nom, pas de な : <span class="jp">${a.jp}です。</span></div>` : "";
    return {
      html: `<div class="jp phrase-finale">${groupe}です。</div><div class="jp lect">${kana}です。</div>
        <div>${Logique.francaisDevantNom(a, q.nom)}</div><div class="regle-appliquee">${regle}</div>${piege}${sansNom}`,
      son: kana + "です"
    };
  }

  // Message adapté à l'erreur faite avec あまり.
  function retourAmari(q, donne) {
    if (!donne.includes("あまり")) return `✗ Il manque あまり : sans lui, la phrase veut dire « ${pasDuTout(q)} »`;
    if (donne === `${q.sujet.jp}はあまり${Logique.affirmatifAdjectif(q.adj)}。`) return "✗ あまり s'emploie toujours avec la forme négative.";
    return "✗ あまり est bien là, mais la forme négative n'est pas la bonne.";
  }

  function explicationAmari(q) {
    const a = q.adj;
    const phrase = Logique.phraseAmari(q.sujet, a);
    const kana = Logique.phraseAmari(q.sujet, a, "kana");
    const regle = a.exception ? " (⚠ いい → よくない)" : a.type === "i" ? " (adjectif en い : 〜くないです)" : " (adjectif en な : 〜じゃありません)";
    return {
      html: `<div class="jp phrase-finale">${phrase}</div><div class="jp lect">${kana !== phrase ? kana : ""}</div>
        <div>${pasTellement(q)}</div>
        <div class="regle-appliquee">あまり (« pas tellement ») s'emploie <b>toujours avec le négatif</b> : あまり + forme négative${regle}.</div>
        <div class="lect">Sans あまり : <span class="jp">${q.sujet.jp}は${Logique.negatifAdjectif(a)}。</span> = ${pasDuTout(q)}</div>`,
      son: kana
    };
  }

  function explication(a) {
    const neg = Logique.negatifAdjectif(a);
    const negKana = Logique.negatifAdjectif(a, "kana");
    const regle = a.exception
      ? "⚠ Exception du cours : いいです → よくないです."
      : a.type === "i"
        ? "Adjectif en い : le い final devient くない, et on garde です."
        : "Adjectif en な : l'adjectif ne change pas, です devient じゃありません.";
    const piege = a.piege ? `<div class="note-irr">⚠ Piège : ${a.jp}（${a.kana}）finit par い, mais c'est un adjectif en な.</div>` : "";
    const avecNom = a.type === "i" ? `${a.jp}町（まち）` : `${a.jp}な町（まち）`;
    return {
      html: `<div class="duo">
          <div><small>affirmatif</small><span class="jp">${Logique.affirmatifAdjectif(a)}</span><small>${ouiFr(a)}</small></div>
          <div class="actif"><small>négatif</small><span class="jp">${neg}</span><small class="jp">${negKana !== neg ? negKana : ""}</small><small>${nonFr(a)}</small></div>
        </div>
        <div>${regle}</div>${piege}
        <div class="lect">Devant un nom : <span class="jp">${avecNom}</span></div>`,
      son: negKana
    };
  }

  function conclure(juste, donne) {
    const q = questions[index];
    const a = q.adj;
    enAttente = true;
    stats[q.cle] = Logique.enregistrer(stats[q.cle], juste);
    Commun.ecrire("adjectifs-stats", stats);

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = q.mode === "famille" || q.mode === "nom" ? `✓ Oui, c'est un ${FAMILLE_NOM[a.type]}.` : "✓ Bravo !";
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(q)) erreurs.push(q);
      $("retour").textContent = q.mode === "famille"
        ? `✗ Non, c'est un ${FAMILLE_NOM[a.type]}.`
        : q.mode === "construire" ? `✗ Il fallait : ${Logique.negatifAdjectif(a, "kana")}`
        : q.mode === "amari" ? retourAmari(q, donne)
        : q.mode === "nom" ? (Logique.besoinDeNa(a) ? `✗ ${a.jp} est un adjectif en な : il faut な devant le nom.` : `✗ ${a.jp} est un adjectif en い : rien à ajouter.`)
        : "✗ Pas tout à fait…";
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    if (q.mode === "construire") dessinerConstruction();

    const ex = q.mode === "amari" ? explicationAmari(q) : q.mode === "nom" ? explicationNom(q) : explication(a);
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
      `${pct} % de bonnes réponses. Les questions ratées reviendront plus souvent.`;
    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    const vus = new Set();
    erreurs.forEach(q => {
      if (vus.has(q.adj.jp)) return;
      vus.add(q.adj.jp);
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = q.mode === "amari" ? Logique.phraseAmari(q.sujet, q.adj)
        : q.mode === "nom" ? Logique.adjectifDevantNom(q.adj, q.nom) : `${q.adj.jp} → ${Logique.negatifAdjectif(q.adj)}`;
      li.children[1].textContent = `${FAMILLE_NOM[q.adj.type]} · ${q.adj.fr}`;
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
