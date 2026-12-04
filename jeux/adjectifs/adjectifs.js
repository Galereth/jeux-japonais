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
    const modes = mode === "melange" ? ["famille", "negatif", "construire"] : [mode];
    const candidats = modes.flatMap(m => adjectifs.flatMap(a => {
      const q = { mode: m, adj: a, cle: `${m}:${a.jp}` };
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

    if (q.mode === "famille") {
      $("consigne").textContent = "Quelle famille d'adjectif ?";
      $("question").innerHTML = `${a.jp}${lecture}`;
      $("traduction").textContent = a.fr;
      choixActuels = [
        { texte: "Adjectif en い", juste: a.type === "i" },
        { texte: "Adjectif en な", juste: a.type === "na" }
      ];
      $("aide-clavier").textContent = "Clavier : 1 = い · 2 = な · Entrée pour continuer";
    } else if (q.mode === "negatif") {
      $("consigne").textContent = "Mets à la forme négative :";
      $("question").innerHTML = `${Logique.affirmatifAdjectif(a)}${a.kana !== a.jp ? ` <span class="mot-lecture">${Logique.affirmatifAdjectif(a, "kana")}</span>` : ""}`;
      $("traduction").textContent = `${ouiFr(a)} → ${nonFr(a)}`;
      const bonne = Logique.negatifAdjectif(a);
      const pieges = Logique.choisirDistracteurs(bonne, Commun.melanger(Logique.piegesNegatif(a)), x => x, 3);
      choixActuels = Commun.melanger([bonne, ...pieges]).map(t => ({ texte: t, juste: t === bonne }));
      $("aide-clavier").textContent = "Clavier : touches 1 à 4 pour répondre · Entrée pour continuer";
    } else {
      $("consigne").textContent = "Construis la forme négative :";
      $("question").innerHTML = `${Logique.affirmatifAdjectif(a)}${a.kana !== a.jp ? ` <span class="mot-lecture">${Logique.affirmatifAdjectif(a, "kana")}</span>` : ""}`;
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
      b.className = "reponse" + (q.mode === "famille" ? " texte famille-adj" : " jp lecture-seule") + (c.texte.length > 9 ? " long" : "");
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
      $("retour").textContent = q.mode === "famille" ? `✓ Oui, c'est un ${FAMILLE_NOM[a.type]}.` : "✓ Bravo !";
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(q)) erreurs.push(q);
      $("retour").textContent = q.mode === "famille"
        ? `✗ Non, c'est un ${FAMILLE_NOM[a.type]}.`
        : q.mode === "construire" ? `✗ Il fallait : ${Logique.negatifAdjectif(a, "kana")}` : "✗ Pas tout à fait…";
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    if (q.mode === "construire") dessinerConstruction();

    const ex = explication(a);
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
      li.children[0].textContent = `${q.adj.jp} → ${Logique.negatifAdjectif(q.adj)}`;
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
