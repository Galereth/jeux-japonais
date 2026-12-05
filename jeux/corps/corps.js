(() => {
  const $ = id => document.getElementById(id);
  const PARTIES = window.CORPS;

  const CLE_STATS = "corps-stats";
  const stats = Commun.lire(CLE_STATS, {});
  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let enAttente = false;
  let opts = {};

  const parMot = jp => PARTIES.find(p => p.jp === jp);
  const lecture = p => p.kana !== p.jp ? p.kana : "";

  // Rappel du vocabulaire sur l'écran des réglages.
  $("liste-vocab").innerHTML = PARTIES.map(p => `<li><span class="jp">${p.jp}</span><span>${p.kana} — ${p.fr}</span></li>`).join("");

  // --- Questions : une par partie et par type, les plus ratées d'abord ---
  function creerQuestions(mode, nombre) {
    const modes = mode === "melange" ? ["trouver", "nommer"] : [mode];
    const candidats = modes.flatMap(m => PARTIES.map(p => ({ mode: m, partie: p, cle: `${m}:${p.jp}` })));
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.5);
    return Logique.completer(tries, nombre, Commun.melanger(candidats));
  }

  function commencer(imposees) {
    const mode = document.querySelector("input[name=mode]:checked").value;
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    questions = imposees ? Commun.melanger(imposees) : Commun.melanger(creerQuestions(mode, nombre));
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  function dessiner(q, etats = {}) {
    const p = q.partie;
    $("personnage").innerHTML = q.mode === "trouver"
      ? DessinCorps.svg({ parties: PARTIES, etats })
      : DessinCorps.svg({ parties: PARTIES, pastilles: [p.jp], marque: p.jp, etats });
    $("personnage").classList.toggle("interactif", q.mode === "trouver" && !enAttente);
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

    const p = q.partie;
    const zone = $("reponses");
    zone.innerHTML = "";
    if (q.mode === "trouver") {
      $("consigne").textContent = "Montre sur le personnage (touche la partie ou sa pastille) :";
      $("question").textContent = p.jp;
      $("question").setAttribute("data-sans-furigana", "");
      $("lecture").textContent = lecture(p);
      choixActuels = [];
      $("aide-clavier").textContent = "Entrée pour continuer après la réponse";
    } else {
      $("consigne").textContent = "Comment s'appelle la partie montrée par le « ? » ?";
      $("question").textContent = "";
      $("lecture").textContent = "";
      const pieges = Logique.choisirDistracteurs(p, Commun.melanger(PARTIES), x => x.jp, 3);
      choixActuels = Commun.melanger([p, ...pieges]).map(x => ({ partie: x, juste: x === p }));
      choixActuels.forEach((c, i) => {
        const b = document.createElement("button");
        b.className = "reponse jp";
        b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
        b.lastChild.textContent = c.partie.jp;
        b.addEventListener("click", () => repondre(c.partie));
        zone.appendChild(b);
      });
      $("aide-clavier").textContent = "Clavier : touches 1 à 4 pour répondre · Entrée pour continuer";
    }
    dessiner(q);
  }

  // Clic sur le personnage (mode « montrer ») : une partie du dessin ou une pastille.
  $("personnage").addEventListener("click", e => {
    const q = questions[index];
    if (!q || enAttente || q.mode !== "trouver") return;
    const touchees = DessinCorps.partiesDe(e.target);
    if (!touchees.length) return;
    repondre(touchees.includes(q.partie.jp) ? q.partie : parMot(touchees[0]), touchees);
  });

  function explication(p) {
    const [jp, kana, fr] = p.ex;
    return `<div><span class="jp mot-corps">${p.jp}</span> <span class="jp lect">${lecture(p)}</span> — ${p.fr}</div>
      <div class="jp">${jp}</div>
      <div class="lect jp">${kana}</div>
      <div>${fr}</div>`;
  }

  function repondre(donnee, touchees = [donnee.jp]) {
    if (enAttente) return;
    const q = questions[index], p = q.partie;
    const juste = donnee === p;
    enAttente = true;
    stats[q.cle] = Logique.enregistrer(stats[q.cle], juste);
    Commun.ecrire(CLE_STATS, stats);

    if (q.mode === "nommer") {
      [...$("reponses").children].forEach((b, k) => {
        b.disabled = true;
        if (choixActuels[k].juste) b.classList.add("bon");
        else if (choixActuels[k].partie === donnee) b.classList.add("mauvais");
      });
    }
    const etats = { [p.jp]: "bon" };
    if (!juste) etats[donnee.jp] = "mauvais";
    dessiner(q, etats);

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ Bravo !";
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(q)) erreurs.push(q);
      const noms = touchees.map(parMot).map(x => `${x.jp} (${x.kana}), ${x.fr}`).join(" ou ");
      $("retour").textContent = q.mode === "trouver"
        ? `✗ Là, c'est ${noms}.`
        : `✗ ${donnee.jp} (${donnee.kana}), c'est ${donnee.fr}.`;
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    $("info").innerHTML = explication(p);
    $("info").classList.remove("cache");
    const son = `${p.kana}。${p.ex[1]}`;
    $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
    $("btn-audio").onclick = () => Commun.prononcer(son);
    if (opts.audio) Commun.prononcer(son);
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
      li.innerHTML = "<span class='jp'></span><span></span>";
      li.children[0].textContent = q.partie.jp;
      li.children[1].textContent = `${q.partie.kana} — ${q.partie.fr}`;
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
      if (i < choixActuels.length) repondre(choixActuels[i].partie);
    }
  });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
})();
