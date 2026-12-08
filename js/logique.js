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

  // --- Compteurs ---
  // Lecture exacte de n (1 à 10) avec un compteur, d'après les tableaux du cours.
  function lectureCompteur(compteur, n) {
    if (!Number.isInteger(n) || n < 1 || n > compteur.lectures.length) throw new RangeError(`nombre hors tableau : ${n}`);
    return compteur.lectures[n - 1];
  }

  // Lecture « naïve » : chiffre + compteur collés, sans changement de son (三 + ひき → さんひき).
  function lectureNaive(compteur, n, chiffres) {
    return chiffres[n - 1][1] + compteur.base;
  }

  // Une lecture est irrégulière quand elle diffère de la lecture naïve (いっぴき, さんば, ひとり…).
  function estIrreguliere(compteur, n, chiffres) {
    return lectureCompteur(compteur, n) !== lectureNaive(compteur, n, chiffres);
  }

  // Débuts possibles de chaque nombre, et variantes de son des compteurs : de quoi fabriquer des pièges crédibles.
  const DEBUTS = [["いち", "いっ"], ["に"], ["さん"], ["よん", "よ", "し"], ["ご"], ["ろく", "ろっ"], ["なな", "しち"], ["はち", "はっ"], ["きゅう", "く"], ["じゅう", "じゅっ"]];
  const VARIANTES = { "ひき": ["ひき", "びき", "ぴき"], "わ": ["わ", "ば", "ぱ"], "とう": ["とう", "どう"], "にん": ["にん"] };

  // Mauvaises lectures plausibles pour n avec ce compteur, la lecture naïve en premier.
  function piegesCompteur(compteur, n, chiffres) {
    const juste = lectureCompteur(compteur, n);
    const pieges = [lectureNaive(compteur, n, chiffres)];
    for (const debut of DEBUTS[n - 1]) {
      for (const fin of VARIANTES[compteur.base] || [compteur.base]) pieges.push(debut + fin);
    }
    if (compteur.base === "にん" && n <= 2) pieges.push(["ひとにん", "ふたにん"][n - 1]);
    // Le petit っ ne se place que devant k, s, t ou p : on écarte les formes impossibles (いっわ, ろっにん…).
    const possible = p => !/っ[^かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(p);
    return [...new Set(pieges)].filter(p => p !== juste && possible(p));
  }

  // --- Révision du jour ---
  // Date du jour au format AAAA-MM-JJ, en heure locale.
  function dateDuJour(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // Nombre de jours entre deux dates AAAA-MM-JJ (b - a).
  function joursEntre(a, b) {
    const enJours = s => { const [y, m, j] = s.split("-").map(Number); return Date.UTC(y, m - 1, j) / 86400000; };
    return Math.round(enJours(b) - enJours(a));
  }

  // Série de jours de révision d'affilée, mise à jour quand on finit la révision `aujourdhui`.
  function majSerie(etat, aujourdhui) {
    if (!etat || !etat.dernier) return { dernier: aujourdhui, serie: 1 };
    const ecart = joursEntre(etat.dernier, aujourdhui);
    if (ecart <= 0) return { ...etat };
    return { dernier: aujourdhui, serie: ecart === 1 ? etat.serie + 1 : 1 };
  }

  // Série à afficher avant de réviser : elle est perdue si le dernier jour date d'avant-hier ou plus.
  function serieEnCours(etat, aujourdhui) {
    if (!etat || !etat.dernier) return 0;
    return joursEntre(etat.dernier, aujourdhui) <= 1 ? etat.serie : 0;
  }

  // Prend `total` éléments en piochant tour à tour dans chaque liste (déjà triées par priorité),
  // pour mélanger les sujets même si l'un d'eux a beaucoup plus d'éléments.
  function repartir(listes, total) {
    const files = listes.map(l => l.slice()).filter(l => l.length);
    const resultat = [];
    while (resultat.length < total && files.some(f => f.length)) {
      for (const f of files) {
        if (resultat.length >= total) break;
        if (f.length) resultat.push(f.shift());
      }
    }
    return resultat;
  }

  // Un élément est « à revoir » s'il a été raté au moins une fois et pas encore bien rattrapé.
  function estARevoir(stat) {
    return !!stat && stat.rate > 0 && difficulte(stat) >= 0.4;
  }

  // --- Famille ---
  // « moi » = ma famille (母), « vous » = la famille des autres (お母さん).
  const autreRegistre = r => (r === "moi" ? "vous" : "moi");

  // Les 4 choix d'une question famille : la bonne forme, la même personne dans l'autre registre
  // (le piège principal), et deux autres membres dans le bon registre.
  function choixFamille(membre, registre, membres, hasard = Math.random) {
    const bonne = { membre, registre, juste: true };
    const jumelle = { membre, registre: autreRegistre(registre), juste: false };
    const vus = new Set([membre[registre].jp, membre[autreRegistre(registre)].jp]);
    const autres = [];
    for (const m of melanger(membres, hasard)) {
      if (autres.length >= 2) break;
      if (m.id === membre.id || vus.has(m[registre].jp)) continue;
      vus.add(m[registre].jp);
      autres.push({ membre: m, registre, juste: false });
    }
    return melanger([bonne, jumelle, ...autres], hasard);
  }

  // « ma grande sœur » → « ta grande sœur » (pour s'adresser à la joueuse).
  function tutoyer(texte) {
    return texte.replace(/\bmon\b/g, "ton").replace(/\bma\b/g, "ta").replace(/\bmes\b/g, "tes");
  }

  // --- Adjectifs ---
  // Forme négative polie, selon le cours 10 : 小さい → 小さくないです, 静か → 静かじゃありません, いい → よくないです.
  // `champ` : "jp" (écriture usuelle) ou "kana" (lecture).
  function negatifAdjectif(adj, champ = "jp") {
    if (adj.exception) return adj.exception[champ];
    const mot = adj[champ];
    return adj.type === "i" ? mot.slice(0, -1) + "くないです" : mot + "じゃありません";
  }

  function affirmatifAdjectif(adj, champ = "jp") {
    return adj[champ] + "です";
  }

  // Autres négations correctes : jamais proposées comme pièges.
  function negationsCorrectes(adj, champ = "jp") {
    const mot = adj[champ];
    if (adj.exception) return [adj.exception[champ], "よくありません"];
    if (adj.type === "i") return [mot.slice(0, -1) + "くないです", mot.slice(0, -1) + "くありません"];
    return [mot + "じゃありません", mot + "ではありません", mot + "じゃないです", mot + "ではないです"];
  }

  // Erreurs typiques : appliquer la règle de l'autre famille, garder le い, ajouter な…
  function piegesNegatif(adj, champ = "jp") {
    const mot = adj[champ];
    const sansI = mot.endsWith("い") ? mot.slice(0, -1) : mot;
    const pieges = adj.type === "i"
      ? [mot + "じゃありません", mot + "くないです", mot + "ないです", sansI + "くないじゃありません", sansI + "じゃありません"]
      : [sansI + "くないです", mot + "くないです", mot + "なじゃありません", mot + "ないです", mot + "くないじゃありません"];
    if (adj.exception) pieges.unshift("いくないです", "よいじゃありません");
    const correctes = new Set(negationsCorrectes(adj, champ));
    return [...new Set(pieges)].filter(p => !correctes.has(p));
  }

  // Étiquettes pour construire la forme négative. `reponse` = la bonne suite d'étiquettes.
  // On coupe toujours le い final (même pour きれい) pour ne pas trahir la famille de l'adjectif.
  function morceauxNegatif(adj, champ = "jp") {
    const mot = adj[champ];
    let reponse;
    if (adj.exception) reponse = ["よ", "く", "ない", "です"];
    else if (adj.type === "i") reponse = [mot.slice(0, -1), "く", "ない", "です"];
    else if (mot.endsWith("い")) reponse = [mot.slice(0, -1), "い", "じゃ", "ありません"];
    else reponse = [mot, "じゃ", "ありません"];
    const base = mot.endsWith("い") ? [mot.slice(0, -1), "い"] : [mot];
    const leurres = [...new Set([...base, "く", "ない", "です", "じゃ", "ありません", "な"])].filter(t => !reponse.includes(t));
    const tuiles = [...reponse, ...leurres];
    return { reponse, tuiles };
  }

  // --- Adjectif devant un nom (cours 9) ---
  // Adjectif en い + nom (大きい町) ; adjectif en な + な + nom (静かな町).
  function besoinDeNa(adj) {
    return adj.type === "na";
  }

  function adjectifDevantNom(adj, nom, champ = "jp") {
    return adj[champ] + (besoinDeNa(adj) ? "な" : "") + nom[champ];
  }

  // Adjectifs français qui se placent avant le nom (« un grand parc »).
  const AVANT_LE_NOM = ["grand", "petit", "beau", "vieux", "nouveau", "jeune", "gros", "long", "court", "bon"];

  // « C'est un parc calme. », « C'est un grand parc. », « C'est quelqu'un de gentil. »
  function francaisDevantNom(adj, nom) {
    const sens = adj.frNom || adj.fr.split(",")[0].trim();
    if (nom.fr === "quelqu'un") return `C'est quelqu'un ${/^[aeéèêiîoôuh]/i.test(sens) ? "d'" : "de "}${sens}.`;
    return AVANT_LE_NOM.includes(sens) ? `C'est un ${sens} ${nom.fr}.` : `C'est un ${nom.fr} ${sens}.`;
  }

  // --- どう / どんな (cours 12) ---
  // どう : opinion (日本はどうですか。) ; どんな + nom : quel genre de… (京都はどんな町ですか。)
  function questionDou(theme, champ = "jp") {
    return `${theme[champ]}はどうですか。`;
  }

  function questionDonna(theme, nom, champ = "jp") {
    return `${theme[champ]}はどんな${nom[champ]}ですか。`;
  }

  // Questions fausses : どんな sans nom, どう devant un nom.
  function questionsFausses(theme, nom, champ = "jp") {
    return [
      `${theme[champ]}はどんなですか。`,
      `${theme[champ]}はどうな${nom[champ]}ですか。`,
      `${theme[champ]}はどう${nom[champ]}ですか。`
    ];
  }

  // Réponse à どんな : adjectif devant le nom demandé (静かな町です。).
  function reponseDonna(adj, nom, champ = "jp") {
    return adjectifDevantNom(adj, nom, champ) + "です。";
  }

  // Pièges : な mal placé, autre nom que celui demandé, な sans nom.
  function piegesReponseDonna(adj, nom, autreNom, champ = "jp") {
    const a = adj[champ];
    const pieges = [
      `${a}${besoinDeNa(adj) ? "" : "な"}${nom[champ]}です。`,
      reponseDonna(adj, autreNom, champ),
      `${a}なです。`
    ];
    const juste = reponseDonna(adj, nom, champ);
    return [...new Set(pieges)].filter(p => p !== juste);
  }

  // --- Décrire une ville en une phrase (cours 9 à 12) ---
  // Trois structures :
  //   "te-nom"   : même connotation        → 奈良は静かで、小さい町です。
  //   "ga-nom"   : connotations opposées   → パリは有名な町ですが、汚いです。
  //   "ga-amari" : deux qualités, la 2e niée avec あまり → パリは有名な町ですが、あまりきれいじゃありません。
  function structureValide(structure, a, b) {
    if (structure === "te-nom") return a.conno === b.conno;
    if (structure === "ga-nom") return a.conno !== b.conno;
    if (structure === "ga-amari") return a.conno === "+" && b.conno === "+";
    return false;
  }

  const sansI = (adj, champ) => adj[champ].slice(0, -1);
  // Morceaux de chaque partie de la phrase (pour les étiquettes).
  function morceauxTe(adj, champ) {
    if (adj.te) return [adj.te[champ].slice(0, -2), "くて、"];
    return adj.type === "i" ? [sansI(adj, champ), "くて、"] : [adj[champ], "で、"];
  }
  function morceauxDevantNom(adj, nom, champ) {
    return besoinDeNa(adj) ? [adj[champ], "な", nom[champ]] : [adj[champ], nom[champ]];
  }
  function morceauxNegatifPhrase(adj, champ) {
    if (adj.exception) return ["よ", "くないです。"];
    return adj.type === "i" ? [sansI(adj, champ), "くないです。"] : [adj[champ], "じゃありません。"];
  }

  function morceauxDescriptionReponse(theme, nom, a, b, structure, champ = "jp") {
    const debut = [theme[champ] + "は"];
    if (structure === "te-nom") return [...debut, ...morceauxTe(a, champ), ...morceauxDevantNom(b, nom, champ), "です。"];
    if (structure === "ga-nom") return [...debut, ...morceauxDevantNom(a, nom, champ), "ですが、", b[champ], "です。"];
    return [...debut, ...morceauxDevantNom(a, nom, champ), "ですが、", "あまり", ...morceauxNegatifPhrase(b, champ)];
  }

  function descriptionVille(theme, nom, a, b, structure, champ = "jp") {
    return morceauxDescriptionReponse(theme, nom, a, b, structure, champ).join("");
  }

  // Étiquettes : la réponse, plus des leurres (autres liaisons, な, l'adjectif entier ou son radical…).
  function morceauxDescription(theme, nom, a, b, structure, champ = "jp") {
    const reponse = morceauxDescriptionReponse(theme, nom, a, b, structure, champ);
    const formes = adj => adj.type === "i" && !adj.exception ? [adj[champ], sansI(adj, champ)] : [adj[champ]];
    const leurres = [...new Set([
      ...formes(a), ...formes(b), "くて、", "で、", "ですが、", "な", "です。",
      ...(structure === "ga-amari" ? ["くないです。", "じゃありません。"] : ["あまり"])
    ])].filter(t => !reponse.includes(t));
    return { reponse, tuiles: [...reponse, ...leurres] };
  }

  // Phrases fausses typiques pour le QCM.
  function piegesDescription(theme, nom, a, b, structure, champ = "jp") {
    const s = theme[champ] + "は";
    const A = a[champ], B = b[champ], N = nom[champ];
    const groupe = (adj, faux) => (besoinDeNa(adj) !== !!faux ? adj[champ] + "な" : adj[champ]) + N;  // faux : な inversé
    const teFaux = a.type === "i" ? A + "で、" : (A.endsWith("い") ? A.slice(0, -1) : A) + "くて、";
    let pieges;
    if (structure === "te-nom") {
      pieges = [
        `${s}${groupe(a)}ですが、${B}です。`,            // ですが alors que les connotations sont les mêmes
        `${s}${teFaux}${groupe(b)}です。`,               // くて / で inversés
        `${s}${morceauxTe(a, champ).join("")}${groupe(b, true)}です。`  // な oublié ou en trop devant le nom
      ];
    } else if (structure === "ga-nom") {
      pieges = [
        `${s}${morceauxTe(a, champ).join("")}${groupe(b)}です。`.replace(groupe(b), B),  // くて / で alors qu'elles s'opposent
        `${s}${groupe(a, true)}ですが、${B}です。`,      // な oublié ou en trop
        `${s}${groupe(a)}です。そして${B}です。`          // そして avec des connotations opposées
      ];
    } else {
      pieges = [
        `${s}${groupe(a)}ですが、あまり${B}です。`,                       // あまり sans négatif
        `${s}${groupe(a)}ですが、${morceauxNegatifPhrase(b, champ).join("")}`, // sans あまり : « pas B » au lieu de « pas très B »
        `${s}${groupe(a)}ですが、あまり${piegesNegatif(b, champ)[0]}。`    // forme négative fausse
      ];
    }
    const juste = descriptionVille(theme, nom, a, b, structure, champ);
    return [...new Set(pieges)].filter(p => p !== juste);
  }

  // Accord au féminin des adjectifs français utilisés (« une ville calme et belle »).
  function feminin(fr) {
    const speciaux = { beau: "belle", nouveau: "nouvelle", vieux: "vieille", bon: "bonne", gentil: "gentille", mignon: "mignonne", banal: "banale" };
    if (speciaux[fr]) return speciaux[fr];
    if (fr.endsWith("e")) return fr;
    if (fr.endsWith("eux")) return fr.slice(0, -3) + "euse";
    return fr + "e";
  }

  function francaisDescription(theme, nom, a, b, structure) {
    const sens = adj => adj.frNom || adj.fr.split(",")[0].trim();
    const accord = (adj, genre) => {
      const s = sens(adj);
      return genre === "f" ? s.split(" ").map((m, i, t) => i === t.length - 1 ? feminin(m) : m).join(" ") : s;
    };
    const sujet = theme.fr.charAt(0).toUpperCase() + theme.fr.slice(1);
    const un = nom.genre === "f" ? "une" : "un";
    const pronom = theme.genre === "f" ? "elle" : "il";
    const groupe = adj => AVANT_LE_NOM.includes(sens(adj)) ? `${un} ${accord(adj, nom.genre)} ${nom.fr}` : `${un} ${nom.fr} ${accord(adj, nom.genre)}`;
    if (structure === "te-nom") return `${sujet} est ${accord(a, theme.genre)} et c'est ${groupe(b)}.`;
    if (structure === "ga-nom") return `${sujet} est ${groupe(a)}, mais ${pronom} est ${accord(b, theme.genre)}.`;
    return `${sujet} est ${groupe(a)}, mais ${pronom} n'est pas très ${accord(b, theme.genre)}.`;
  }

  // --- あまり + négatif (cours 10) ---
  // « Ce n'est pas tellement grand » : この町はあまり大きくないです。 あまり s'emploie toujours avec le négatif.
  function phraseAmari(sujet, adj, champ = "jp") {
    return `${sujet[champ]}はあまり${negatifAdjectif(adj, champ)}。`;
  }

  // Pièges : あまり avec l'affirmatif (l'erreur que le cours signale), le négatif sans あまり
  // (« ce n'est pas grand » au lieu de « pas tellement »), et あまり avec une forme négative fausse.
  function piegesAmari(sujet, adj, champ = "jp") {
    const s = sujet[champ];
    const pieges = [
      `${s}はあまり${affirmatifAdjectif(adj, champ)}。`,
      `${s}は${negatifAdjectif(adj, champ)}。`,
      ...piegesNegatif(adj, champ).map(p => `${s}はあまり${p}。`)
    ];
    const juste = phraseAmari(sujet, adj, champ);
    return [...new Set(pieges)].filter(p => p !== juste);
  }

  // --- Relier deux adjectifs (cours 12) ---
  // Forme de liaison : 煩い → 煩くて, 静か → 静かで (いい → よくて).
  function formeTe(adj, champ = "jp") {
    if (adj.te) return adj.te[champ];
    const mot = adj[champ];
    return adj.type === "i" ? mot.slice(0, -1) + "くて" : mot + "で";
  }

  // Même connotation → くて / で ; connotations opposées → ですが.
  function liaisonAttendue(a, b) {
    return a.conno === b.conno ? "te" : "ga";
  }

  // La phrase correcte, en une seule phrase.
  function phraseLiee(sujet, a, b, champ = "jp") {
    return liaisonAttendue(a, b) === "te"
      ? `${sujet[champ]}は${formeTe(a, champ)}、${b[champ]}です。`
      : `${sujet[champ]}は${a[champ]}ですが、${b[champ]}です。`;
  }

  // Phrases fausses typiques : mauvaise liaison, mauvaise forme, そして avec des connotations opposées…
  function piegesPhraseLiee(sujet, a, b, champ = "jp") {
    const s = sujet[champ], x = a[champ], y = b[champ];
    const sansI = x.endsWith("い") ? x.slice(0, -1) : x;
    const autreTe = a.type === "i" ? x + "で" : sansI + "くて";   // la forme de l'autre famille
    const pieges = liaisonAttendue(a, b) === "te"
      ? [
          `${s}は${x}ですが、${y}です。`,           // が alors que les connotations sont les mêmes
          `${s}は${autreTe}、${y}です。`,           // くて / で inversés
          `${s}は${x}くて、${y}です。`,             // le い (ou rien) gardé devant くて
          `${s}は${x}で、${y}です。`,
          `${s}は${x}、${y}です。`                  // pas de liaison
        ]
      : [
          `${s}は${formeTe(a, champ)}、${y}です。`, // くて / で alors que les connotations s'opposent
          `${s}は${x}です。そして${y}です。`,        // そして interdit avec des connotations opposées
          `${s}は${x}なですが、${y}です。`,
          `${s}は${x}が、${y}です。`                // です oublié avant が
        ];
    const juste = phraseLiee(sujet, a, b, champ);
    // そして avec deux phrases de même connotation est correct (cours 12) : jamais un piège.
    const aussiJuste = `${s}は${x}です。そして${y}です。`;
    return [...new Set(pieges)].filter(p => p !== juste && !(liaisonAttendue(a, b) === "te" && p === aussiJuste));
  }

  // Étiquettes pour construire la phrase liée. Le い final du 1er adjectif est séparé pour ne rien trahir.
  function morceauxPhraseLiee(sujet, a, b, champ = "jp") {
    const x = a[champ];
    const base = x.endsWith("い") ? [x.slice(0, -1), "い"] : [x];
    let reponse;
    if (liaisonAttendue(a, b) === "te") {
      if (a.te) reponse = [sujet[champ] + "は", a.te[champ].slice(0, -2), "くて", "、", b[champ], "です。"];
      else if (a.type === "i") reponse = [sujet[champ] + "は", x.slice(0, -1), "くて", "、", b[champ], "です。"];
      else reponse = [sujet[champ] + "は", ...base, "で", "、", b[champ], "です。"];
    } else {
      reponse = [sujet[champ] + "は", ...base, "ですが", "、", b[champ], "です。"];
    }
    // Toutes les étiquettes de la réponse (même en double, comme い・い pour いいですが), puis des leurres.
    const leurres = [...new Set([...base, "くて", "で", "ですが", "、", "な"])].filter(t => !reponse.includes(t));
    const tuiles = [...reponse, ...leurres];
    return { reponse, tuiles };
  }

  // Paires d'adjectifs à relier : connotation connue, sens différents, pas contradictoires.
  function pairesAdjectifs(adjectifs, contraires = []) {
    const interdit = new Set(contraires.flatMap(([x, y]) => [x + "|" + y, y + "|" + x]));
    const premierSens = a => a.fr.split(",")[0].trim();
    const avecConno = adjectifs.filter(a => a.conno);
    const paires = [];
    for (const a of avecConno) {
      for (const b of avecConno) {
        if (a === b || interdit.has(a.jp + "|" + b.jp) || premierSens(a) === premierSens(b)) continue;
        paires.push([a, b]);
      }
    }
    return paires;
  }


  // --- これ / それ / あれ (leçon 2, cours 6) ---
  const SERIES_DEMONSTRATIVES = {
    ko: { pronom: "これ", adjectif: "この" },
    so: { pronom: "それ", adjectif: "その" },
    a: { pronom: "あれ", adjectif: "あの" }
  };

  // Série à employer selon la place de l'objet ("gauche", "droite" ou "loin") et le côté de celui qui parle.
  function serieDemonstrative(position, locuteur) {
    if (position === "loin") return "a";
    return position === locuteur ? "ko" : "so";
  }

  // Dans un dialogue, celui qui répond voit l'objet de l'autre côté : これ ↔ それ, あれ reste あれ.
  function serieReponse(serie) {
    return serie === "ko" ? "so" : serie === "so" ? "ko" : "a";
  }

  const pronomDemonstratif = serie => SERIES_DEMONSTRATIVES[serie].pronom;
  const adjectifDemonstratif = serie => SERIES_DEMONSTRATIVES[serie].adjectif;

  // これは本です。
  function phraseDemonstrative(serie, objet, champ = "jp") {
    return `${pronomDemonstratif(serie)}は${objet[champ]}です。`;
  }

  // それは何ですか。 (何 se lit なん devant です)
  function questionDemonstrative(serie, champ = "jp") {
    return `${pronomDemonstratif(serie)}は${champ === "kana" ? "なん" : "何"}ですか。`;
  }

  // この本
  function groupeDemonstratif(serie, objet, champ = "jp") {
    return adjectifDemonstratif(serie) + objet[champ];
  }

  // この本は先生の本です。
  function phraseGroupeDemonstratif(serie, objet, proprietaire, champ = "jp") {
    return `${groupeDemonstratif(serie, objet, champ)}は${proprietaire[champ]}の${objet[champ]}です。`;
  }

  // Les deux autres séries, et l'erreur classique : le pronom directement devant le nom (これ本).
  function piegesGroupeDemonstratif(serie, objet, champ = "jp") {
    const autres = Object.keys(SERIES_DEMONSTRATIVES).filter(s => s !== serie).map(s => groupeDemonstratif(s, objet, champ));
    return [...autres, pronomDemonstratif(serie) + objet[champ]];
  }


  // --- Décrire ma famille (leçon 3, cours 13 et 14) ---
  const FRATRIE = ["grand-frere", "grande-soeur", "petit-frere", "petite-soeur"];
  const FEMININ_FAMILLE = new Set(["mere", "grand-mere", "grande-soeur", "petite-soeur"]);
  const ANIMAUX_FAMILLE = [
    { jp: "猫", kana: "ねこ", fr: ["chat", "chats"], emoji: "🐈" },
    { jp: "犬", kana: "いぬ", fr: ["chien", "chiens"], emoji: "🐕" }
  ];
  const NOMBRES_FR = { m: ["un", "deux", "trois"], f: ["une", "deux", "trois"] };

  // Une famille tirée au hasard, vue par « 私 ».
  // contrainte : type de trou qui doit exister dans le texte (pour la révision), ou null.
  function genererFamille(rand = Math.random, contrainte = null) {
    const entier = (a, b) => a + Math.floor(rand() * (b - a + 1));
    for (let essai = 0; essai < 500; essai++) {
      const ageMoi = entier(8, 15);
      const grandsParents = ["grand-pere", "grand-mere"].filter(() => rand() < 0.3);
      const nb = rand() < 0.2 ? 0 : entier(1, 3);
      const fratrie = [];
      const ages = new Set([ageMoi]);
      for (let i = 0; i < nb; i++) {
        const aine = rand() < 0.5, fille = rand() < 0.5;
        const age = aine ? ageMoi + entier(2, 9) : ageMoi - entier(2, 7);
        if (age < 1 || ages.has(age)) continue;
        ages.add(age);
        fratrie.push({ id: aine ? (fille ? "grande-soeur" : "grand-frere") : (fille ? "petite-soeur" : "petit-frere"), age });
      }
      fratrie.sort((a, b) => b.age - a.age);
      const animal = rand() < 0.6 ? { ...ANIMAUX_FAMILLE[entier(0, 1)], n: entier(1, 3) } : null;
      const famille = { ageMoi, grandsParents, fratrie, animal };
      if (!contrainte || typesTrousFamille(famille).includes(contrainte)) return famille;
    }
    throw new Error(`pas de famille pour « ${contrainte} »`);
  }

  // Nombre de personnes de la famille, 私 compris (les animaux ne comptent pas).
  const personnesFamille = f => 1 + 2 + f.grandsParents.length + f.fratrie.length;

  // Fratrie regroupée dans l'ordre du cours : 兄, 姉, 弟, 妹 → [{ id, n }].
  function groupesFratrie(f) {
    return FRATRIE.map(id => ({ id, n: f.fratrie.filter(x => x.id === id).length })).filter(g => g.n > 0);
  }

  function typesTrousFamille(f) {
    const types = ["nombre", "membre"];
    const groupes = groupesFratrie(f);
    if (!groupes.length) types.push("enfant-unique");
    else types.push("frere-soeur", "compteur-personnes");
    if (groupes.length >= 2) types.push("to");
    if (f.animal) types.push("animal", "compteur-animaux");
    return types;
  }

  // 二人 (ふたり), 三匹 (さんびき)…
  function quantite(compteur, n, chiffres) {
    return { jp: chiffres[n - 1][0] + compteur.k, kana: lectureCompteur(compteur, n) };
  }

  // Le texte de la famille, en phrases. Chaque phrase : { segments, fr }.
  // Un segment est { jp, kana } ; ceux qui peuvent devenir un trou ont aussi
  // { trou: type, pieges: [jp…], regle: "explication" }.
  // membres = window.FAMILLE, compteurs = window.COMPTEURS, chiffres = window.CHIFFRES, rand : ordre des pièges.
  function phrasesFamille(f, membres, compteurs, chiffres, rand = Math.random) {
    const m = id => membres.find(x => x.id === id);
    const cpt = k => compteurs.find(c => c.k === k);
    const t = (jp, kana = jp) => ({ jp, kana });
    const phrases = [];
    const maj = x => x.charAt(0).toUpperCase() + x.slice(1);

    // 1. 私の家族は五人です。
    const N = personnesFamille(f);
    const nombres = [N - 1, N + 1, N - 2, N + 2, N + 3].filter(x => x >= 1 && x <= 10 && x !== N).slice(0, 3);
    phrases.push({
      segments: [t("私の家族は", "わたしのかぞくは"), {
        ...quantite(cpt("人"), N, chiffres), trou: "nombre",
        pieges: nombres.map(x => quantite(cpt("人"), x, chiffres).jp),
        regle: `On compte tout le monde, toi compris : ${N} personnes.`
      }, t("です。")],
      fr: `Nous sommes ${N} dans ma famille.`
    });

    // 2. 祖母と父と母と兄と私です。 (chaque membre une fois, même s'il y a deux 姉)
    const ids = [...new Set([...f.grandsParents, "pere", "mere", ...f.fratrie.map(x => x.id)])];
    // Pièges : la forme polie, et deux membres absents de cette famille (la réponse reste unique).
    const absents = melanger(["grand-pere", "grand-mere", ...FRATRIE].filter(o => !ids.includes(o)), rand);
    const segs = [];
    ids.forEach(id => {
      const x = m(id);
      // Famille très nombreuse : on complète avec la forme polie d'un autre membre (toujours fausse ici).
      const autres = [...absents.map(o => m(o).moi.jp), ...ids.filter(o => o !== id).map(o => m(o).vous.jp)].slice(0, 2);
      segs.push({
        jp: x.moi.jp, kana: x.moi.kana, trou: "membre",
        pieges: [x.vous.jp, ...autres],
        regle: `${maj(x.fr[0])} : ${x.moi.jp}. Pour sa propre famille, on emploie la forme modeste (pas ${x.vous.jp}).`
      });
      segs.push(t("と"));
    });
    segs.push(t("私です。", "わたしです。"));
    const pluriel = id => {
      const n = f.fratrie.filter(y => y.id === id).length;
      const fr = m(id).fr[0];
      return n > 1 ? fr.replace(/^(mon|ma) (\S+) (\S+)$/, "mes $2s $3s") : fr;
    };
    phrases.push({ segments: segs, fr: maj(ids.map(pluriel).join(", ") + " et moi.") });

    // 3. 私は兄が一人と妹が二人います。 / 私は一人っ子です。
    const groupes = groupesFratrie(f);
    if (!groupes.length) {
      phrases.push({
        segments: [t("私は", "わたしは"), { jp: "一人っ子", kana: "ひとりっこ", trou: "enfant-unique",
          pieges: ["一人", "兄弟", "子供"], regle: "Ni frère ni sœur : 一人っ子 (enfant unique)." }, t("です。")],
        fr: "Je suis enfant unique."
      });
    } else {
      const segs3 = [t("私は", "わたしは")];
      const fr3 = [];
      groupes.forEach((g, i) => {
        const x = m(g.id);
        const membresDuGroupe = f.fratrie.filter(y => y.id === g.id);
        const aine = g.id.startsWith("grand");
        const ages = membresDuGroupe.map(y => y.age + " ans").join(", ");
        if (i > 0) segs3.push({ jp: "と", kana: "と", trou: "to", pieges: ["が", "は", "も"],
          regle: "と relie deux noms : « et »." });
        segs3.push({ jp: x.moi.jp, kana: x.moi.kana, trou: "frere-soeur",
          pieges: FRATRIE.filter(o => o !== g.id).map(o => m(o).moi.jp),
          regle: `${ages} : ${aine ? "plus âgé" + (FEMININ_FAMILLE.has(g.id) ? "e" : "") : "plus jeune"}${g.n > 1 ? "s" : ""} que toi (${f.ageMoi} ans) → ${x.moi.jp}.` });
        segs3.push(t("が"));
        const q = quantite(cpt("人"), g.n, chiffres);
        const autresN = [g.n + 1, g.n > 1 ? g.n - 1 : g.n + 2];
        segs3.push({ ...q, trou: "compteur-personnes",
          pieges: [quantite(cpt("匹"), g.n, chiffres).jp, ...autresN.map(n => quantite(cpt("人"), n, chiffres).jp)],
          regle: `人 pour compter les personnes : ${g.n} → ${q.jp} (${q.kana}).` });
        const genre = FEMININ_FAMILLE.has(g.id) ? "f" : "m";
        const nomFr = x.fr[0].replace(/^(mon|ma) /, "");
        fr3.push(`${NOMBRES_FR[genre][g.n - 1]} ${g.n > 1 ? nomFr.replace(/(\S+) (\S+)$/, "$1s $2s") : nomFr}`);
      });
      segs3.push(t("います。"));
      const frListe = fr3.length > 1 ? fr3.slice(0, -1).join(", ") + " et " + fr3[fr3.length - 1] : fr3[0];
      phrases.push({ segments: segs3, fr: `J'ai ${frListe}.` });
    }

    // 4. 私は猫が二匹います。
    if (f.animal) {
      const a = f.animal;
      const q = quantite(cpt("匹"), a.n, chiffres);
      phrases.push({
        segments: [t("私は", "わたしは"),
          { jp: a.jp, kana: a.kana, trou: "animal", pieges: ["猫", "犬", "鼠", "亀"].filter(x => x !== a.jp).slice(0, 3),
            regle: `${a.emoji} : ${a.jp} (${a.kana}).` },
          t("が"),
          { ...q, trou: "compteur-animaux",
            pieges: [quantite(cpt("人"), a.n, chiffres).jp, quantite(cpt("頭"), a.n, chiffres).jp, quantite(cpt("羽"), a.n, chiffres).jp],
            regle: `Un ${a.fr[0]} est un petit animal : 匹 → ${q.jp} (${q.kana}).` },
          t("います。")],
        fr: `J'ai ${a.n === 1 ? "un " + a.fr[0] : NOMBRES_FR.m[a.n - 1] + " " + a.fr[1]}.`
      });
    }

    return phrases;
  }

  // Le texte d'une phrase (ou d'un trou remplacé par `remplacement`).
  function textePhrase(phrase, champ = "jp") {
    return phrase.segments.map(s => s[champ]).join("");
  }


  // --- Dialogue どう / どんな (cours 12) ---
  // Les questions en français, comme dans le cours.
  function francaisQuestion(type, theme, nom) {
    const sujet = theme.fr.charAt(0).toUpperCase() + theme.fr.slice(1);
    return type === "dou" ? `Comment trouvez-vous ${theme.fr} ?` : `${sujet}, c'est quel genre de ${nom.fr} ?`;
  }

  // « Kyôto est belle et calme. » / « Paris est célèbre, mais elle est sale. »
  function francaisLiee(theme, a, b) {
    const sens = adj => adj.fr.split(",")[0].trim();
    const accord = adj => theme.genre === "f" ? sens(adj).split(" ").map((m, i, t) => i === t.length - 1 ? feminin(m) : m).join(" ") : sens(adj);
    const sujet = theme.fr.charAt(0).toUpperCase() + theme.fr.slice(1);
    return liaisonAttendue(a, b) === "te"
      ? `${sujet} est ${accord(a)} et ${accord(b)}.`
      : `${sujet} est ${accord(a)}, mais ${theme.genre === "f" ? "elle" : "il"} est ${accord(b)}.`;
  }

  // Une conversation de 4 répliques : A pose une question, B répond avec deux adjectifs,
  // B pose à son tour une question sur un autre lieu, A répond.
  // themes : lieux (data/interrogatifs.js), noms : INTERROGATIFS.noms, paires : pairesAdjectifs(…).
  // Chaque réplique : { qui (0 = A, 1 = B), role ("question" | "reponse"), type ("dou" | "donna"),
  //   theme, nom, a, b, structure, jp, kana, fr, pieges, cle }.
  function creerDialogue(themes, noms, paires, rand = Math.random) {
    const auHasard = t => t[Math.floor(rand() * t.length)];
    const [t1, t2] = melanger(themes, rand);
    const type1 = rand() < 0.5 ? "dou" : "donna";
    const type2 = rand() < 0.7 ? (type1 === "dou" ? "donna" : "dou") : type1;
    const repliques = [];
    [[t1, type1, 0], [t2, type2, 1]].forEach(([theme, type, qui]) => {
      const nom = noms[theme.nom];
      const autre = type === "dou" ? questionDonna(theme, nom) : questionDou(theme);
      const q = type === "dou" ? questionDou : (t, champ) => questionDonna(t, nom, champ);
      repliques.push({
        qui, role: "question", type, theme, nom, cle: `question:${type}`,
        jp: q(theme), kana: q(theme, "kana"), fr: francaisQuestion(type, theme, nom),
        pieges: [autre, ...melanger(questionsFausses(theme, nom), rand).slice(0, 2)]
      });
      const [a, b] = auHasard(paires);
      const r = { qui: 1 - qui, role: "reponse", type, theme, nom, a, b, cle: `reponse:${type}` };
      if (type === "dou") {
        Object.assign(r, { jp: phraseLiee(theme, a, b), kana: phraseLiee(theme, a, b, "kana"), fr: francaisLiee(theme, a, b) });
        r.pieges = choisirDistracteurs(r.jp, melanger(piegesPhraseLiee(theme, a, b), rand), x => x, 3);
      } else {
        r.structure = a.conno === b.conno ? "te-nom" : "ga-nom";
        Object.assign(r, {
          jp: descriptionVille(theme, nom, a, b, r.structure), kana: descriptionVille(theme, nom, a, b, r.structure, "kana"),
          fr: francaisDescription(theme, nom, a, b, r.structure)
        });
        r.pieges = choisirDistracteurs(r.jp, melanger(piegesDescription(theme, nom, a, b, r.structure), rand), x => x, 3);
      }
      repliques.push(r);
    });
    return repliques;
  }


  // --- Les nombres (leçon 1, cours 5) ---
  const CHIFFRES_KANA = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"];
  const CHIFFRES_KANJI = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  // Lectures irrégulières des centaines et des milliers (cours 5).
  const CENTAINES = { 1: "ひゃく", 3: "さんびゃく", 6: "ろっぴゃく", 8: "はっぴゃく" };
  const MILLIERS = { 1: "せん", 3: "さんぜん", 8: "はっせん" };

  // Un nombre de 1 à 9 999 découpé en parties : [{ valeur, kanji, kana, irreguliere }].
  // naif : lecture « régulière » fautive (さんひゃく, はちせん, いちせん…) pour fabriquer les pièges.
  function partiesBloc(n, naif = false) {
    const parties = [];
    const m = Math.floor(n / 1000), c = Math.floor(n / 100) % 10, d = Math.floor(n / 10) % 10, u = n % 10;
    if (m) parties.push({ valeur: m * 1000, kanji: (m === 1 ? "" : CHIFFRES_KANJI[m]) + "千",
      kana: naif ? CHIFFRES_KANA[m] + "せん" : (MILLIERS[m] || CHIFFRES_KANA[m] + "せん"), irreguliere: m in MILLIERS && m !== 1 });
    if (c) parties.push({ valeur: c * 100, kanji: (c === 1 ? "" : CHIFFRES_KANJI[c]) + "百",
      kana: naif ? CHIFFRES_KANA[c] + "ひゃく" : (CENTAINES[c] || CHIFFRES_KANA[c] + "ひゃく"), irreguliere: c in CENTAINES && c !== 1 });
    if (d) parties.push({ valeur: d * 10, kanji: (d === 1 ? "" : CHIFFRES_KANJI[d]) + "十",
      kana: (d === 1 && !naif ? "" : CHIFFRES_KANA[d]) + "じゅう", irreguliere: false });
    if (u) parties.push({ valeur: u, kanji: CHIFFRES_KANJI[u], kana: CHIFFRES_KANA[u], irreguliere: false });
    return parties;
  }

  // Les parties d'un nombre de 1 à 99 999 999 : le bloc des 万 forme une seule partie (十七万 じゅうななまん).
  function partiesNombre(n, naif = false) {
    const man = Math.floor(n / 10000), reste = n % 10000;
    const parties = [];
    if (man) {
      const bloc = partiesBloc(man, naif);
      parties.push({ valeur: man * 10000, kanji: bloc.map(p => p.kanji).join("") + "万",
        kana: bloc.map(p => p.kana).join("") + "まん", irreguliere: bloc.some(p => p.irreguliere) });
    }
    return parties.concat(partiesBloc(reste, naif));
  }

  const lectureNombre = (n, naif = false) => partiesNombre(n, naif).map(p => p.kana).join("");
  const kanjiNombre = n => partiesNombre(n).map(p => p.kanji).join("");
  // 178000 → « 178 000 » (espace insécable entre les milliers).
  const ecrireNombre = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

  // Taille d'un nombre, pour les statistiques : "dizaines" (< 100), "milliers" (< 10 000), "man".
  const tailleNombre = n => n < 100 ? "dizaines" : n < 10000 ? "milliers" : "man";

  // Nombre tiré au hasard, avec des zéros et les chiffres irréguliers (3, 6, 8) souvent placés
  // aux centaines et aux milliers, comme dans les exercices du cours (7800, 178 000, 553 010).
  function tirerNombre(taille, rand = Math.random) {
    const entier = (a, b) => a + Math.floor(rand() * (b - a + 1));
    const chiffre = (zero = 0.3) => rand() < zero ? 0 : rand() < 0.4 ? [3, 6, 8][entier(0, 2)] : entier(1, 9);
    if (taille === "dizaines") return rand() < 0.2 ? entier(1, 9) * 10 : entier(11, 99);
    if (taille === "milliers") {
      const n = (rand() < 0.5 ? entier(1, 9) * 1000 : 0) + chiffre(0.2) * 100 + chiffre(0.4) * 10 + chiffre(0.5);
      return n >= 100 ? n : n + chiffre(0) * 100;
    }
    const man = rand() < 0.5 ? entier(1, 9) : rand() < 0.5 ? entier(10, 99) : entier(100, 999);
    const reste = rand() < 0.4 ? 0 : chiffre(0.2) * 1000 + chiffre(0.4) * 100 + chiffre(0.6) * 10 + chiffre(0.7);
    return man * 10000 + reste;
  }

  // Nombres voisins pour les pièges : une unité de trop ou de moins (800 / 8000), un chiffre changé.
  function nombresVoisins(n) {
    const voisins = [n * 10, n % 10 === 0 ? n / 10 : null];
    const chiffres = String(n).split("");
    chiffres.forEach((c, i) => {
      if (c === "0") return;
      const autre = [...chiffres]; autre[i] = String((Number(c) % 9) + 1);
      voisins.push(Number(autre.join("")));
      // Le chiffre glissé d'un rang (360 ↔ 306).
      if (i + 1 < chiffres.length && chiffres[i + 1] === "0" && i > 0) {
        const glisse = [...chiffres]; glisse[i] = "0"; glisse[i + 1] = c;
        voisins.push(Number(glisse.join("")));
      }
    });
    return voisins.filter(x => x && x !== n && x < 100000000);
  }

  // 3 pièges sans doublon, pris dans l'ordre de priorité.
  function premiersDifferents(bonne, candidats) {
    const vus = new Set([bonne]);
    const resultat = [];
    for (const c of candidats) {
      if (c === undefined || c === null || vus.has(c)) continue;
      vus.add(c); resultat.push(c);
      if (resultat.length === 3) break;
    }
    return resultat;
  }

  // Pièges pour la lecture : la lecture « régulière » (はちせん, いちせん), puis des nombres voisins.
  // (Pas de し / しち / く : しじゅう ou しちせん se disent aussi, ce ne seraient pas de vraies erreurs.)
  function piegesLectureNombre(n) {
    const bonne = lectureNombre(n);
    const candidats = [lectureNombre(n, true)];
    candidats.push(...nombresVoisins(n).map(x => lectureNombre(x)));
    return premiersDifferents(bonne, candidats);
  }

  // Pièges pour l'écriture en kanji : 一 devant 百 / 千 / 十, une unité de travers (八百 / 八千), un chiffre changé.
  function piegesKanjiNombre(n) {
    const bonne = kanjiNombre(n);
    const candidats = [];
    const avecUn = partiesNombre(n).map(p => /^[千百十]/.test(p.kanji) ? "一" + p.kanji : p.kanji).join("");
    candidats.push(avecUn);
    // Le 十 oublié (二千三百四五) quand il y a des dizaines.
    if (Math.floor(n / 10) % 10 > 1) candidats.push(bonne.replace(/([二三四五六七八九])十([一二三四五六七八九])$/, "$1$2"));
    candidats.push(...nombresVoisins(n).map(kanjiNombre));
    return premiersDifferents(bonne, candidats);
  }

  // Pièges pour retrouver le nombre (en chiffres) : des nombres voisins.
  function piegesValeurNombre(n) {
    return premiersDifferents(n, nombresVoisins(n));
  }


  // --- Particules à trous (leçons 1 à 3) ---
  // « 私[は]兄(が)… » → [{ jp: "私", kana: "わたし" }, { jp: "は", kana: "は", particule: "は", trou: true }, …]
  // [x] : particule qui peut devenir un trou ; (x) : particule affichée, jamais en trou.
  function segmentsParticules(phrase) {
    const couper = t => t.split(/(\[[^\]]+\]|\([^)]+\))/).filter(x => x !== "");
    const jp = couper(phrase.jp), kana = couper(phrase.kana);
    if (jp.length !== kana.length) throw new Error(`marques différentes : ${phrase.jp} / ${phrase.kana}`);
    return jp.map((x, i) => {
      const m = x.match(/^[[(](.+)[\])]$/);
      return m ? { jp: m[1], kana: m[1], particule: m[1], trou: x[0] === "[" } : { jp: x, kana: kana[i] };
    });
  }

  // Le texte de la phrase, sans les marques.
  const texteParticules = (phrase, champ = "jp") => segmentsParticules(phrase).map(s => s[champ]).join("");

  // Les questions possibles : une par trou → { phrase, index (dans les segments), particule }.
  function trousParticules(phrases) {
    return phrases.flatMap(phrase => segmentsParticules(phrase)
      .map((s, index) => s.trou ? { phrase, index, particule: s.particule } : null)
      .filter(Boolean));
  }


  // --- Décrire le physique (leçon 3, cours 15) : Personne は Partie du corps が Adjectif です。 ---
  // Les personnes, avec leur nom (forme modeste pour la famille) et la forme polie pour les pièges.
  function personnesPhysique(personnes, famille) {
    return personnes.map(p => {
      if (!p.id) return { ...p, poli: null };
      const m = famille.find(x => x.id === p.id);
      return { id: p.id, jp: m.moi.jp, kana: m.moi.kana, fr: m.fr[0], genre: p.genre, poli: m.vous.jp };
    });
  }

  // Les morceaux de la phrase : 母・は・髪・が・長い・です。
  function morceauxPhysiqueReponse(personne, trait, adjectifs, champ = "jp") {
    const partie = champ === "jp" ? trait.partie : trait.kana;
    const adj = champ === "jp" ? trait.adj : adjectifs[trait.adj];
    return [personne[champ], "は", partie, "が", adj, "です。"];
  }
  const phrasePhysique = (personne, trait, adjectifs, champ = "jp") => morceauxPhysiqueReponse(personne, trait, adjectifs, champ).join("");

  // Étiquettes : la réponse, plus des leurres (l'adjectif contraire, une autre partie du corps, も, la forme polie).
  function morceauxPhysique(personne, trait, autrePartie, adjectifs) {
    const reponse = morceauxPhysiqueReponse(personne, trait, adjectifs);
    const leurres = [trait.contraire, autrePartie, "も", personne.poli].filter(x => x && !reponse.includes(x));
    return { reponse, tuiles: [...reponse, ...leurres] };
  }

  // Phrases fausses : は et が inversés, l'adjectif contraire, une autre partie, la forme polie (お母さん) pour sa famille.
  function piegesPhysique(personne, trait, autrePartie) {
    const P = personne.jp, X = trait.partie, A = trait.adj;
    return [
      `${P}が${X}は${A}です。`,
      `${P}は${X}が${trait.contraire}です。`,
      personne.poli ? `${personne.poli}は${X}が${A}です。` : `${P}は${autrePartie}が${A}です。`
    ];
  }

  // « Ma mère a les cheveux longs. » / « M. Tanaka est grand. »
  function francaisPhysique(personne, trait) {
    const fr = Array.isArray(trait.fr) ? trait.fr[personne.genre === "f" ? 1 : 0] : trait.fr;
    const sujet = personne.fr.charAt(0).toUpperCase() + personne.fr.slice(1);
    return `${sujet} ${fr}.`;
  }

  const Logique = {
    melanger, difficulte, enregistrer, trierParDifficulte, completer, choisirDistracteurs,
    normaliserRomaji, romajiAccepte, lecturesKanji, lectureAPrononcer, premiereLecture,
    motsPourMemory, selectionnerPaires, positionCarteRatee, formatTemps, estNouveauRecord,
    lectureCompteur, lectureNaive, estIrreguliere, piegesCompteur,
    dateDuJour, joursEntre, majSerie, serieEnCours, repartir, estARevoir,
    autreRegistre, choixFamille, tutoyer,
    negatifAdjectif, affirmatifAdjectif, negationsCorrectes, piegesNegatif, morceauxNegatif,
    formeTe, liaisonAttendue, phraseLiee, piegesPhraseLiee, morceauxPhraseLiee, pairesAdjectifs,
    phraseAmari, piegesAmari, besoinDeNa, adjectifDevantNom, francaisDevantNom,
    questionDou, questionDonna, questionsFausses, reponseDonna, piegesReponseDonna,
    structureValide, descriptionVille, morceauxDescription, piegesDescription, feminin, francaisDescription,
    serieDemonstrative, serieReponse, pronomDemonstratif, adjectifDemonstratif, phraseDemonstrative,
    questionDemonstrative, groupeDemonstratif, phraseGroupeDemonstratif, piegesGroupeDemonstratif,
    genererFamille, personnesFamille, groupesFratrie, typesTrousFamille, phrasesFamille, textePhrase,
    francaisQuestion, francaisLiee, creerDialogue,
    partiesNombre, lectureNombre, kanjiNombre, ecrireNombre, tailleNombre, tirerNombre, nombresVoisins,
    piegesLectureNombre, piegesKanjiNombre, piegesValeurNombre,
    segmentsParticules, texteParticules, trousParticules,
    personnesPhysique, morceauxPhysiqueReponse, phrasePhysique, morceauxPhysique, piegesPhysique, francaisPhysique
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Logique;
  else racine.Logique = Logique;
})(typeof window !== "undefined" ? window : globalThis);
