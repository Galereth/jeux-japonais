// Logique des jeux, sans affichage : ces fonctions sont testées (tests/unit).
// Fonctionne dans le navigateur (window.Logique) et dans Node (require).
(function (racine) {
  // Mélange (Fisher-Yates). `hasard` est remplaçable pour les tests.
  function melanger(tableau, hasard = Math.random) {
    const t = tableau.slice();
    for (let i = t.length - 1; i > 0; i--) {
      const j = Math.floor(hasard() * (i + 1));
      [t[i], t[j]] = [t[j], t[i]];
    }
    return t;
  }

  // Probabilité estimée de rater un élément, d'après { vu, rate }.
  // Jamais vu : 0,5. Lissage pour qu'une seule erreur ne domine pas tout.
  function difficulte(stat) {
    if (!stat) return 0.5;
    return (stat.rate + 1) / (stat.vu + 2);
  }

  // Met à jour une statistique après une réponse (renvoie un nouvel objet).
  function enregistrer(stat, juste) {
    const s = stat ? { ...stat } : { vu: 0, rate: 0 };
    s.vu += 1;
    if (!juste) s.rate += 1;
    return s;
  }

  // Trie pour que les éléments les plus ratés passent d'abord (avec un peu de hasard).
  function trierParDifficulte(elements, statDe, hasard = Math.random, alea = 0.25) {
    return elements
      .map(e => ({ e, poids: difficulte(statDe(e)) + hasard() * alea }))
      .sort((a, b) => b.poids - a.poids)
      .map(x => x.e);
  }

  // Prend `n` éléments dans `liste`, en repiochant dans `reserve` si la liste est trop courte.
  function completer(liste, n, reserve) {
    let r = liste.slice();
    if (!reserve.length) return r.slice(0, n);
    while (r.length < n) r = r.concat(reserve);
    return r.slice(0, n);
  }

  // Mauvaises réponses d'un QCM : parcourt `candidats` dans l'ordre donné
  // et garde ceux dont la valeur affichée diffère de la bonne réponse et des autres choix.
  function choisirDistracteurs(cible, candidats, valeur, nombre) {
    const exclues = new Set([valeur(cible)]);
    const resultat = [];
    for (const c of candidats) {
      if (resultat.length >= nombre) break;
      const v = valeur(c);
      if (!exclues.has(v)) { exclues.add(v); resultat.push(c); }
    }
    return resultat;
  }

  // --- Kana ---
  function normaliserRomaji(texte) {
    return String(texte).trim().toLowerCase().replace(/[^a-z]/g, "");
  }

  function romajiAccepte(kana, tape) {
    const t = normaliserRomaji(tape);
    return t !== "" && (t === kana.r || (kana.alt || []).includes(t));
  }

  // --- Kanji ---
  function lecturesKanji(k) {
    return [...k.kun, ...k.on].join(" · ");
  }

  // Texte à prononcer : première lecture, sans les parenthèses (« おお(きい) » → « おおきい »).
  function lectureAPrononcer(k) {
    return (k.kun[0] || k.on[0] || "").replace(/[()]/g, "");
  }

  // Pour la synthèse vocale : « なな・しち » → « なな ».
  function premiereLecture(kana) {
    return String(kana).split("・")[0];
  }

  // --- Memory ---
  const KANJI_REGEX = /[一-龯]/;

  // Les phrases entières ne tiennent pas sur une carte : on garde les mots courts.
  // Pour les paires kanji ↔ lecture, il faut en plus un mot qui contient un kanji.
  function motsPourMemory(mots, type) {
    return mots.filter(m => {
      if (m.jp.length > 6 || m.fr.length > 26 || /[。？]/.test(m.jp)) return false;
      if (type === "lecture") return m.jp !== m.kana && KANJI_REGEX.test(m.jp);
      return true;
    });
  }

  // Choisit `nombre` paires sans qu'un même texte apparaisse sur deux cartes.
  function selectionnerPaires(candidats, nombre) {
    const vus = new Set();
    const choisies = [];
    for (const c of candidats) {
      if (choisies.length >= nombre) break;
      if (c.a === c.b || vus.has(c.a) || vus.has(c.b)) continue;
      vus.add(c.a); vus.add(c.b);
      choisies.push(c);
    }
    return choisies.map((c, i) => ({ ...c, id: i }));
  }

  // --- Flashcards ---
  // Position où remettre une carte ratée : 3 à 5 cartes plus loin (ou à la fin).
  function positionCarteRatee(tailleFile, hasard = Math.random) {
    return Math.min(tailleFile, 3 + Math.floor(hasard() * 3));
  }

  function formatTemps(secondes) {
    const s = Math.max(0, Math.floor(secondes));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  // Meilleur résultat au memory : moins de coups, puis moins de temps.
  function estNouveauRecord(ancien, coups, secondes) {
    return !ancien || coups < ancien.coups || (coups === ancien.coups && secondes < ancien.secondes);
  }

  const Logique = {
    melanger, difficulte, enregistrer, trierParDifficulte, completer, choisirDistracteurs,
    normaliserRomaji, romajiAccepte, lecturesKanji, lectureAPrononcer, premiereLecture,
    motsPourMemory, selectionnerPaires, positionCarteRatee, formatTemps, estNouveauRecord
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Logique;
  else racine.Logique = Logique;
})(typeof window !== "undefined" ? window : globalThis);
