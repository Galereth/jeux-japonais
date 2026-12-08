(() => {
  const $ = id => document.getElementById(id);
  const { traits: TRAITS, adjectifs: ADJECTIFS } = window.PHYSIQUE;
  const PERSONNES = Logique.personnesPhysique(window.PHYSIQUE.personnes, window.FAMILLE);
  const PARTIES = [...new Set(TRAITS.map(t => t.partie))];

  const CLE_STATS = "physique-stats";
  const stats = Commun.lire(CLE_STATS, {});
  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let construction = null;
  let enAttente = false;
  let opts = {};

  const hasard = t => t[Math.floor(Math.random() * t.length)];
  // « Ta mère » sous le dessin : on parle de sa propre famille, mais on s'adresse à la joueuse.
  const nomAffiche = p => p.id ? p.fr.replace(/^mon /, "Ton ").replace(/^ma /, "Ta ") : p.fr;

  // --- Questions : une catégorie par mode et partie du corps ; les plus ratées d'abord ---
  function creerQuestion(mode, trait) {
    return {
      mode, trait, personne: hasard(PERSONNES),
      autrePartie: hasard(PARTIES.filter(x => x !== trait.partie && x !== "背")),
      cle: `${mode}:${trait.partie}`
    };
  }

  function creerQuestions(mode, nombre) {
    const modes = mode === "melange" ? ["construire", "phrase"] : [mode];
    const candidats = modes.flatMap(m => TRAITS.flatMap(t => [creerQuestion(m, t), creerQuestion(m, t)]));
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.5);
    // Pas deux fois le même trait d'affilée dans les premières places.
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

    $("consigne").textContent = q.mode === "construire"
      ? "Qu'est-ce qui distingue cette personne ? Construis la phrase."
      : "Qu'est-ce qui distingue cette personne ? Choisis la bonne phrase.";
    $("dessin").innerHTML = DessinPhysique.svg(q.trait, nomAffiche(q.personne));

    const zone = $("reponses");
    zone.innerHTML = "";
    $("construction").classList.toggle("cache", q.mode !== "construire");
    zone.classList.toggle("cache", q.mode === "construire");
    $("ligne-reponse").className = "ligne-reponse";

    if (q.mode === "construire") {
      const m = Logique.morceauxPhysique(q.personne, q.trait, q.autrePartie, ADJECTIFS);
      construction = { reponse: m.reponse, tuiles: Commun.melanger(m.tuiles), choisies: [] };
      dessinerConstruction();
      $("aide-clavier").textContent = "Touche les étiquettes dans l'ordre · Retour arrière pour effacer · Entrée pour valider";
    } else {
      construction = null;
      const bonne = Logique.phrasePhysique(q.personne, q.trait, ADJECTIFS);
      choixActuels = Commun.melanger([bonne, ...Logique.piegesPhysique(q.personne, q.trait, q.autrePartie)])
        .map(t => ({ texte: t, juste: t === bonne }));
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
    const donne = construction.choisies.map(i => construction.tuiles[i]);
    const juste = donne.join("") === construction.reponse.join("");
    $("ligne-reponse").classList.add(juste ? "bon" : "mauvais");
    conclure(juste, donne.join(""), donne);
  }

  function repondre(i) {
    if (enAttente) return;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (choixActuels[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });
    conclure(choixActuels[i].juste, choixActuels[i].texte);
  }

  // Ce qui ne va pas dans la phrase donnée.
  function retourErreur(q, donne) {
    const P = q.personne, T = q.trait;
    if (P.poli && donne.startsWith(P.poli)) return `✗ Pour sa propre famille, on emploie la forme modeste : ${P.jp}, pas ${P.poli}.`;
    if (donne.includes(`${P.jp}が`) || donne.includes(`${T.partie}は`)) return "✗ は et が sont inversés : は après la personne, が après la partie du corps.";
    if (donne.includes(T.contraire)) return `✗ Compare avec la silhouette grise : ${T.adj}, pas ${T.contraire}.`;
    if (donne.includes("も")) return "✗ も veut dire « aussi » : ici, c'est は.";
    if (!donne.includes(T.partie)) return `✗ Regarde ce qui est entouré : ${T.partie} (${T.kana}).`;
    return "✗ L'ordre est : Personne は Partie du corps が Adjectif です。";
  }

  function conclure(juste, donne) {
    const q = questions[index];
    enAttente = true;
    stats[q.cle] = Logique.enregistrer(stats[q.cle], juste);
    Commun.ecrire(CLE_STATS, stats);
    if (construction) dessinerConstruction();

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ Bravo !";
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(q)) erreurs.push(q);
      $("retour").textContent = retourErreur(q, donne);
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    const phrase = Logique.phrasePhysique(q.personne, q.trait, ADJECTIFS);
    const kana = Logique.phrasePhysique(q.personne, q.trait, ADJECTIFS, "kana");
    $("info").innerHTML = `<div class="jp">${phrase}</div>
      <div class="lect jp">${kana}</div>
      <div>${Logique.francaisPhysique(q.personne, q.trait)}</div>`;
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
      `${pct} % de bonnes réponses. Les questions ratées reviendront plus souvent.`;
    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(q => {
      const li = document.createElement("li");
      li.innerHTML = "<span class='jp'></span><span></span>";
      li.children[0].textContent = Logique.phrasePhysique(q.personne, q.trait, ADJECTIFS);
      li.children[1].textContent = Logique.francaisPhysique(q.personne, q.trait);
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
  $("btn-effacer").addEventListener("click", effacer);
  $("btn-valider").addEventListener("click", valider);
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    if (enAttente) {
      if (e.key === "Enter") { e.preventDefault(); suivant(); }
      return;
    }
    const q = questions[index];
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
})();
