(() => {
  const $ = id => document.getElementById(id);
  const { FAMILLE, COMPTEURS, CHIFFRES } = window;

  const CLE_STATS = "ma-famille-stats";
  const stats = Commun.lire(CLE_STATS, {});

  // Une « question » = une famille, avec un trou par phrase.
  let familles = [];      // [{ famille, phrases, trous: [segment…] }]
  let iFamille = 0, iTrou = 0;
  let bonnes = 0, total = 0, serie = 0;
  let erreurs = [];       // [{ item, trou }]
  let choixActuels = [];
  let etat = "question";  // "question" | "reponse" | "fin-famille"
  let opts = {};

  // Pour chaque phrase, le trou le plus souvent raté (un peu de hasard pour varier).
  function preparer(famille) {
    const phrases = Logique.phrasesFamille(famille, FAMILLE, COMPTEURS, CHIFFRES);
    const trous = phrases.map(p => {
      const candidats = p.segments.filter(s => s.trou);
      return Logique.trierParDifficulte(Commun.melanger(candidats), s => stats[s.trou], Math.random, 0.5)[0];
    });
    return { famille, phrases, trous };
  }

  function commencer(imposees) {
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    familles = imposees || Array.from({ length: nombre }, () => preparer(Logique.genererFamille()));
    familles.forEach(x => x.remplis = new Map());
    iFamille = 0; iTrou = 0; bonnes = 0; total = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserFamille();
  }

  const item = () => familles[iFamille];

  function poserFamille() {
    if (iFamille >= familles.length) return terminer();
    iTrou = 0;
    $("dessin").innerHTML = DessinFamille.html(item().famille);
    $("consigne").textContent = `Famille ${iFamille + 1} / ${familles.length} — « 私 » présente sa famille. Complète le texte.`;
    poserTrou();
  }

  // Le texte, avec le trou en cours, les trous déjà remplis (vert ou rouge) et ceux à venir.
  function dessinerTexte() {
    const it = item();
    $("texte").innerHTML = it.phrases.map((p, k) => {
      const contenu = p.segments.map(s => {
        if (s !== it.trous[k]) return `<span>${s.jp}</span>`;
        const rempli = it.remplis.get(s);
        if (rempli) return `<span class="trou ${rempli.juste ? "bon" : "mauvais"}">${rempli.juste ? "" : `<s>${rempli.donne}</s>`}${s.jp}</span>`;
        return `<span class="trou${k === iTrou && etat === "question" ? " actif" : ""}">＿＿</span>`;
      }).join("");
      return `<p class="phrase-famille">${contenu}</p>`;
    }).join("");
  }

  function poserTrou() {
    etat = "question";
    const it = item(), trou = it.trous[iTrou];
    $("retour").textContent = "";
    $("retour").className = "retour";
    $("info").classList.add("cache");
    $("btn-suivant").classList.add("cache");
    $("btn-audio").classList.add("cache");
    const fait = familles.slice(0, iFamille).reduce((t, x) => t + x.trous.length, 0) + iTrou;
    const tout = familles.reduce((t, x) => t + x.trous.length, 0);
    $("txt-progression").textContent = `${fait + 1} / ${tout}`;
    $("barre").style.width = (100 * fait / tout) + "%";
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    dessinerTexte();

    choixActuels = Commun.melanger([trou.jp, ...trou.pieges]).map(t => ({ texte: t, juste: t === trou.jp }));
    const zone = $("reponses");
    zone.innerHTML = "";
    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse jp" + (choixActuels.some(x => x.texte.length > 2) ? " mot-long" : "");
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = c.texte;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
  }

  function repondre(i) {
    if (etat !== "question") return;
    const it = item(), trou = it.trous[iTrou];
    const juste = choixActuels[i].juste;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (choixActuels[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });
    etat = "reponse";
    total += 1;
    stats[trou.trou] = Logique.enregistrer(stats[trou.trou], juste);
    Commun.ecrire(CLE_STATS, stats);
    it.remplis.set(trou, { juste, donne: choixActuels[i].texte });

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ Bravo ! " + trou.regle;
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      erreurs.push({ item: it, trou, phrase: it.phrases[iTrou] });
      $("retour").textContent = "✗ " + trou.regle;
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    dessinerTexte();

    // Dernier trou : le texte complet, avec sa lecture et sa traduction.
    if (iTrou === it.trous.length - 1) {
      etat = "fin-famille";
      const kana = it.phrases.map(p => Logique.textePhrase(p, "kana")).join("");
      $("info").innerHTML = `<div class="lect jp lecture-famille">${kana}</div>
        <div class="traduction-famille">${it.phrases.map(p => p.fr).join(" ")}</div>`;
      $("info").classList.remove("cache");
      $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
      $("btn-audio").onclick = () => Commun.prononcer(kana);
      if (opts.audio) Commun.prononcer(kana);
      $("btn-suivant").textContent = iFamille === familles.length - 1 ? "Voir le résultat →" : "Famille suivante →";
    } else {
      $("btn-suivant").textContent = "Suivant →";
    }
    $("btn-suivant").classList.remove("cache");
    $("btn-suivant").focus({ preventScroll: true });
  }

  function suivant() {
    if (etat === "question") return;
    if (etat === "fin-famille") {
      iFamille += 1;
      poserFamille();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      iTrou += 1;
      poserTrou();
    }
  }

  function terminer() {
    afficher("resultat");
    $("score").textContent = `${bonnes} / ${total}`;
    const pct = total ? Math.round(100 * bonnes / total) : 0;
    $("txt-resultat").textContent =
      pct === 100 ? "Sans faute ! 完璧！" :
      pct >= 80 ? `${pct} % de bonnes réponses. よくできました！` :
      pct >= 50 ? `${pct} % de bonnes réponses. がんばって！` :
      `${pct} % de bonnes réponses. Les trous ratés reviendront plus souvent.`;
    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(e => {
      const li = document.createElement("li");
      li.innerHTML = "<span class='jp'></span><span></span>";
      li.children[0].textContent = Logique.textePhrase(e.phrase);
      li.children[1].textContent = e.trou.regle;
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
  // Revoir : les mêmes familles, avec les mêmes trous.
  $("btn-revoir").addEventListener("click", () => commencer([...new Set(erreurs.map(e => e.item))]));
  $("btn-suivant").addEventListener("click", suivant);
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    if (etat !== "question") {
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
