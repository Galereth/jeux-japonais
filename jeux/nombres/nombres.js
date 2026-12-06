(() => {
  const $ = id => document.getElementById(id);

  const CLE_STATS = "nombres-stats";
  const stats = Commun.lire(CLE_STATS, {});
  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let enAttente = false;
  let opts = {};

  const AUDIO = Commun.audioDisponible();
  const TAILLES = ["dizaines", "milliers", "man"];

  // --- Questions : chaque catégorie (type × taille) a sa statistique ; les plus ratées d'abord ---
  function creerQuestions(mode, taille, nombre) {
    const modes = mode === "melange" ? ["lecture", "kanji", "nombre", ...(AUDIO ? ["oreille"] : [])] : [mode];
    const tailles = taille === "tout" ? TAILLES : [taille];
    const candidats = [];
    for (const m of modes) for (const t of tailles) for (let k = 0; k < 6; k++) {
      const n = Logique.tirerNombre(t);
      // « Kanji ou lecture → nombre » : une fois sur deux on montre les kanji, sinon la lecture.
      candidats.push({ mode: m, n, cle: `${m}:${t}`, montre: Math.random() < 0.5 ? "kanji" : "kana" });
    }
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.5);
    return Commun.melanger(Logique.completer(tries, nombre, Commun.melanger(candidats)));
  }

  function commencer(imposees) {
    const mode = document.querySelector("input[name=mode]:checked").value;
    const taille = document.querySelector("input[name=taille]:checked").value;
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    questions = imposees ? Commun.melanger(imposees) : creerQuestions(mode, taille, nombre);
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

    const n = q.n, ecrit = Logique.ecrireNombre(n);
    let bonne, pieges, consigne, affiche, classe = "";
    if (q.mode === "lecture") {
      consigne = "Comment se lit ce nombre ?";
      affiche = ecrit;
      bonne = Logique.lectureNombre(n); pieges = Logique.piegesLectureNombre(n);
    } else if (q.mode === "kanji") {
      consigne = "Comment s'écrit ce nombre en kanji ?";
      affiche = ecrit;
      bonne = Logique.kanjiNombre(n); pieges = Logique.piegesKanjiNombre(n);
    } else if (q.mode === "nombre") {
      consigne = "Quel est ce nombre ?";
      affiche = q.montre === "kanji" ? Logique.kanjiNombre(n) : Logique.lectureNombre(n);
      classe = "jp";
      bonne = ecrit; pieges = Logique.piegesValeurNombre(n).map(Logique.ecrireNombre);
    } else {
      consigne = "Écoute : quel est ce nombre ?";
      affiche = "🔊";
      bonne = ecrit; pieges = Logique.piegesValeurNombre(n).map(Logique.ecrireNombre);
    }
    $("consigne").textContent = consigne;
    $("question").textContent = affiche;
    $("question").className = "nombre-question " + classe + (affiche.length > 9 ? " long" : "");
    if (q.mode === "oreille") {
      $("question").onclick = () => Commun.prononcer(Logique.lectureNombre(n));
      $("btn-audio").classList.remove("cache");
      $("btn-audio").onclick = () => Commun.prononcer(Logique.lectureNombre(n));
      Commun.prononcer(Logique.lectureNombre(n));
    } else {
      $("question").onclick = null;
    }

    choixActuels = Commun.melanger([bonne, ...pieges]).map(t => ({ texte: t, juste: t === bonne }));
    const zone = $("reponses");
    zone.innerHTML = "";
    const longs = choixActuels.some(c => c.texte.length > 8);
    zone.classList.toggle("une-colonne", longs);
    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse" + (q.mode === "lecture" || q.mode === "kanji" ? " jp" : " chiffres") + (longs ? " phrase-choix" : "");
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = c.texte;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
  }

  function retourErreur(q, donne) {
    const n = q.n;
    if (q.mode === "lecture") {
      if (donne === Logique.lectureNombre(n, true)) {
        return /いち(ひゃく|せん|じゅう)/.test(donne) && !/(さん|ろく|はち)(ひゃく|せん)/.test(donne)
          ? "✗ 10, 100 et 1 000 se disent じゅう, ひゃく et せん, sans いち (mais 10 000 = いちまん)."
          : "✗ Attention aux lectures irrégulières : さんびゃく, ろっぴゃく, はっぴゃく, さんぜん, はっせん.";
      }
    }
    if (q.mode === "kanji") {
      if (/一[十百千]/.test(donne)) return "✗ On n'écrit pas 一 devant 十, 百 ou 千 (mais on écrit 一万).";
      if (donne.length < Logique.kanjiNombre(n).length && !donne.includes("十") && Logique.kanjiNombre(n).includes("十")) return "✗ Les dizaines s'écrivent avec 十 : 四十五 pour 45.";
    }
    return n >= 10000
      ? "✗ Regarde bien le rang de chaque chiffre. Avec 万, on compte par blocs de 4 chiffres."
      : "✗ Regarde bien le rang de chaque chiffre : 千 (milliers), 百 (centaines), 十 (dizaines).";
  }

  // Le nombre découpé : 7 800 = 七千 ななせん + 八百 はっぴゃく ⚠
  function explication(n) {
    const parties = Logique.partiesNombre(n);
    const lignes = parties.map(p => `<li><span class="valeur">${Logique.ecrireNombre(p.valeur)}</span>
        <span class="jp">${p.kanji}</span> <span class="jp lect">${p.kana}</span>${p.irreguliere ? ' <span class="irregulier">⚠ irrégulier</span>' : ""}</li>`).join("");
    const man = n >= 10000
      ? `<div class="astuce">Blocs de 4 chiffres : ${Logique.ecrireNombre(Math.floor(n / 10000))} | ${String(n % 10000).padStart(4, "0")} → ${Logique.kanjiNombre(Math.floor(n / 10000))}万 + ${n % 10000 ? Logique.kanjiNombre(n % 10000) : "rien"}</div>`
      : "";
    return `<div class="nombre-complet"><span>${Logique.ecrireNombre(n)}</span> = <span class="jp">${Logique.kanjiNombre(n)}</span></div>
      <div class="jp lect lecture-nombre">${Logique.lectureNombre(n)}</div>
      <ul class="decomposition">${lignes}</ul>${man}`;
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
    Commun.ecrire(CLE_STATS, stats);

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
    if (q.mode === "oreille") $("question").textContent = Logique.ecrireNombre(q.n);
    $("info").innerHTML = explication(q.n);
    $("info").classList.remove("cache");
    const son = Logique.lectureNombre(q.n);
    $("btn-audio").classList.toggle("cache", !AUDIO);
    $("btn-audio").onclick = () => Commun.prononcer(son);
    if (opts.audio && q.mode !== "oreille") Commun.prononcer(son);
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
      li.innerHTML = "<span></span><span class='jp'></span>";
      li.children[0].textContent = Logique.ecrireNombre(q.n);
      li.children[1].textContent = `${Logique.kanjiNombre(q.n)} · ${Logique.lectureNombre(q.n)}`;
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

  // Sans synthèse vocale : pas de mode « À l'oreille », ni d'option de prononciation.
  if (!AUDIO) {
    $("choix-oreille").classList.add("cache");
    $("opt-audio").closest("label").classList.add("cache");
  }
})();
