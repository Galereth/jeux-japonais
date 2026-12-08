(() => {
  const $ = id => document.getElementById(id);
  const melanger = Commun.melanger;

  // Les statistiques sont celles des jeux : réviser ici compte aussi pour eux, et inversement.
  const STOCKS = {
    vocab: "flashcards-stats",
    kana: "kana-stats",
    kanji: "kanji-stats",
    compteurs: "compteurs-stats",
    famille: "famille-stats",
    adjectifs: "adjectifs-stats",
    liaisons: "liaisons-stats",
    interrogatifs: "interrogatifs-stats",
    description: "description-stats",
    personne: "personne-stats",
    demonstratifs: "demonstratifs-stats",
    corps: "corps-stats",
    "ma-famille": "ma-famille-stats",
    dialogue: "dialogue-stats",
    nombres: "nombres-stats",
    particules: "particules-stats",
    physique: "physique-stats"
  };
  const stats = Object.fromEntries(Object.entries(STOCKS).map(([s, cle]) => [s, Commun.lire(cle, {})]));

  const SUJETS = [
    { id: "vocab", nom: "Vocabulaire", emoji: "単語" },
    { id: "kana", nom: "Kana", emoji: "かな" },
    { id: "kanji", nom: "Kanji", emoji: "漢字" },
    { id: "nombres", nom: "Les nombres", emoji: "数" },
    { id: "compteurs", nom: "Compteurs", emoji: "何匹" },
    { id: "famille", nom: "Famille", emoji: "家族" },
    { id: "corps", nom: "Le corps humain", emoji: "体" },
    { id: "physique", nom: "Décrire le physique", emoji: "背" },
    { id: "adjectifs", nom: "Adjectifs", emoji: "形容詞" },
    { id: "liaisons", nom: "Relier deux adjectifs", emoji: "くて・で" },
    { id: "particules", nom: "Particules", emoji: "助詞" },
    { id: "demonstratifs", nom: "これ・それ・あれ", emoji: "これ" },
    { id: "interrogatifs", nom: "どう ou どんな", emoji: "どう" },
    { id: "dialogue", nom: "Dialogue どう・どんな", emoji: "会話" },
    { id: "description", nom: "Décrire une ville", emoji: "町" },
    { id: "personne", nom: "Décrire une personne", emoji: "人" },
    { id: "ma-famille", nom: "Décrire ma famille", emoji: "家族" }
  ];

  const reglages = Commun.lire("revision-reglages", { sujets: SUJETS.map(s => s.id) });
  let etatSerie = Commun.lire("revision-serie", null);

  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let enAttente = false;
  let opts = {};

  // --- Éléments révisables de chaque sujet : { sujet, cle, fabriquer() } ---
  function elementsVocab() {
    const mots = window.VOCABULAIRE.flatMap(l => l.mots
      .filter(m => m.jp.length <= 10 && !/[。？]/.test(m.jp))
      .map(m => ({ ...m, lecon: l.lecon, cle: l.lecon + "|" + m.jp + "|" + m.kana })));
    return mots.map(m => ({
      sujet: "vocab", cle: m.cle,
      fabriquer: () => {
        const memeLecon = melanger(mots.filter(x => x.lecon === m.lecon));
        const pieges = Logique.choisirDistracteurs(m, memeLecon, x => x.fr, 3);
        return {
          consigne: "Que veut dire ce mot ?",
          texte: m.jp, jp: true,
          choix: melanger([m, ...pieges]).map(x => ({ texte: x.fr, juste: x === m })),
          info: `<div class="jp">${m.jp}</div><div class="jp lect">${m.kana}</div><div>${m.fr}</div>`,
          son: m.kana, resume: [m.jp + (m.kana !== m.jp ? `  ${m.kana}` : ""), m.fr]
        };
      }
    }));
  }

  function elementsKana() {
    const tous = window.KANA.flatMap(g => g.kana.flatMap(k => ["hira", "kata"].map(e => ({
      car: k[e], r: k.r, lecture: k.hira, ecriture: e, groupe: g.id, cle: e + ":" + k[e]
    }))));
    // Les hiragana de base, plus tout kana déjà travaillé dans le quiz.
    const retenus = tous.filter(k => (k.ecriture === "hira" && k.groupe === "base") || stats.kana[k.cle]);
    return retenus.map(k => ({
      sujet: "kana", cle: k.cle,
      fabriquer: () => {
        const memeEcriture = tous.filter(x => x.ecriture === k.ecriture);
        const candidats = [...melanger(memeEcriture.filter(x => x.groupe === k.groupe)), ...melanger(memeEcriture)];
        const pieges = Logique.choisirDistracteurs(k, candidats, x => x.r, 3);
        return {
          consigne: k.ecriture === "hira" ? "Comment se lit ce hiragana ?" : "Comment se lit ce katakana ?",
          texte: k.car, jp: true, grand: true,
          choix: melanger([k, ...pieges]).map(x => ({ texte: x.r, juste: x === k })),
          info: `<div class="jp">${k.car}</div><div>se lit « ${k.r} »</div>`,
          son: k.lecture, resume: [k.car, k.r]
        };
      }
    }));
  }

  function elementsKanji() {
    const tous = window.KANJI.flatMap(f => f.kanji.map(k => ({ ...k, fiche: f.id })));
    const MODES = {
      sens: { consigne: "Que signifie ce kanji ?", valeur: k => k.sens },
      lecture: { consigne: "Comment se lit ce kanji ?", valeur: k => Logique.lecturesKanji(k) }
    };
    return tous.flatMap(k => Object.entries(MODES).map(([mode, m]) => ({
      sujet: "kanji", cle: mode + ":" + k.k,
      fabriquer: () => {
        const candidats = [...melanger(tous.filter(x => x.fiche === k.fiche)), ...melanger(tous)];
        const pieges = Logique.choisirDistracteurs(k, candidats, m.valeur, 3);
        const ex = k.ex.filter(([mot]) => mot !== k.k).map(([mot, l, fr]) => `${mot}（${l}）${fr}`).join(" · ");
        return {
          consigne: m.consigne,
          texte: k.k, jp: true, grand: true,
          choix: melanger([k, ...pieges]).map(x => ({ texte: m.valeur(x), juste: x === k, jp: mode === "lecture" })),
          info: `<div class="jp">${k.k}　${Logique.lecturesKanji(k)}</div><div>${k.sens}</div>${ex ? `<div class="lect jp">${ex}</div>` : ""}`,
          son: Logique.lectureAPrononcer(k), resume: [`${k.k}  ${Logique.lecturesKanji(k)}`, k.sens]
        };
      }
    })));
  }

  function elementsCompteurs() {
    const { COMPTEURS, CHIFFRES } = window;
    return COMPTEURS.flatMap(c => c.lectures.map((bonne, i) => {
      const n = i + 1;
      const expr = CHIFFRES[i][0] + c.k;
      return {
        sujet: "compteurs", cle: `lecture:${c.id}:${n}`,
        fabriquer: () => {
          const autres = melanger(c.lectures.filter((_, k) => k !== i));
          const pieges = Logique.choisirDistracteurs(bonne, [...melanger(Logique.piegesCompteur(c, n, CHIFFRES)), ...autres], x => x, 3);
          const irr = Logique.estIrreguliere(c, n, CHIFFRES)
            ? `<div class="note-irr">⚠️ Lecture irrégulière : pas « ${Logique.lectureNaive(c, n, CHIFFRES)} » mais « ${bonne} ».</div>` : "";
          return {
            consigne: `Comment se lit ce nombre de ${c.nom.toLowerCase()} ?`,
            texte: expr, jp: true, grand: true, sansFurigana: true,
            choix: melanger([bonne, ...pieges]).map(l => ({ texte: l, juste: l === bonne, jp: true })),
            info: `<div class="jp">${expr}</div><div class="jp lect">${bonne}</div>${irr}`,
            son: bonne, resume: [`${expr}  ${bonne}`, `${n} — ${c.nom.toLowerCase()}`]
          };
        }
      };
    }));
  }

  function elementsFamille() {
    const membres = window.FAMILLE;
    const maj = t => t.charAt(0).toUpperCase() + t.slice(1);
    return membres.flatMap(m => ["moi", "vous"].map(r => ({
      sujet: "famille", cle: `situation:${m.id}:${r}`,
      fabriquer: () => {
        const choix = Logique.choixFamille(m, r, membres);
        const f = m[r];
        return {
          consigne: r === "moi" ? "Tu parles de ta famille. Comment dis-tu…" : "Tu parles de la famille de quelqu'un. Comment dis-tu…",
          texte: `« ${maj(m.fr[r === "moi" ? 0 : 1])} »`, jp: false,
          choix: choix.map(c => ({ texte: c.membre[c.registre].jp, juste: c.juste, jp: true })),
          info: `<div class="jp">${m.moi.jp}（${m.moi.kana}）　/　${m.vous.jp}（${m.vous.kana}）</div><div>${m.fr[0]} / ${m.fr[1]}</div>`,
          son: f.kana, resume: [`${f.jp}${f.jp !== f.kana ? "  " + f.kana : ""}`, m.fr[r === "moi" ? 0 : 1]]
        };
      }
    })));
  }

  function elementsAdjectifs() {
    return window.ADJECTIFS.flatMap(l => l.adjectifs).map(a => ({
      sujet: "adjectifs", cle: `negatif:${a.jp}`,
      fabriquer: () => {
        const bonne = Logique.negatifAdjectif(a);
        const pieges = Logique.choisirDistracteurs(bonne, melanger(Logique.piegesNegatif(a)), x => x, 3);
        const famille = a.type === "i" ? "adjectif en い" : "adjectif en な";
        return {
          consigne: `Mets à la forme négative (${a.fr.split(",")[0]}) :`,
          texte: Logique.affirmatifAdjectif(a), jp: true,
          choix: melanger([bonne, ...pieges]).map(t => ({ texte: t, juste: t === bonne, jp: true })),
          info: `<div class="jp">${bonne}</div><div class="jp lect">${Logique.negatifAdjectif(a, "kana")}</div><div>${famille}${a.piege ? " ⚠ (finit par い, mais c'est un adjectif en な)" : ""}</div>`,
          son: Logique.negatifAdjectif(a, "kana"), resume: [`${a.jp} → ${bonne}`, famille]
        };
      }
    }));
  }

  // Adjectif devant un nom (cours 9) : な ou pas ?
  function elementsNom() {
    return window.ADJECTIFS.flatMap(l => l.adjectifs.filter(a => !a.sansNom).map(a => ({
      sujet: "adjectifs", cle: `nom:${a.jp}`,
      fabriquer: () => {
        const nom = l.noms[Math.floor(Math.random() * l.noms.length)];
        const groupe = Logique.adjectifDevantNom(a, nom);
        const famille = a.type === "i" ? "adjectif en い : rien à ajouter" : "adjectif en な : + な devant le nom";
        return {
          consigne: `Devant un nom, faut-il ajouter な ? (${Logique.francaisDevantNom(a, nom)})`,
          texte: `${a.jp}？${nom.jp}`, jp: true,
          choix: [
            { texte: "Ajouter な", juste: Logique.besoinDeNa(a) },
            { texte: "Rien à ajouter", juste: !Logique.besoinDeNa(a) }
          ],
          info: `<div class="jp">${groupe}です。</div><div class="jp lect">${Logique.adjectifDevantNom(a, nom, "kana")}です。</div><div>${famille}${a.piege ? " ⚠ (finit par い, mais c'est un adjectif en な)" : ""}</div>`,
          son: Logique.adjectifDevantNom(a, nom, "kana") + "です", resume: [groupe, famille]
        };
      }
    })));
  }

  // あまり + négatif (cours 10) : même sujet « Adjectifs » et mêmes statistiques que le jeu.
  function elementsAmari() {
    const sens = a => a.fr.split(",")[0].trim();
    return window.ADJECTIFS.flatMap(l => l.adjectifs.map(a => ({
      sujet: "adjectifs", cle: `amari:${a.jp}`,
      fabriquer: () => {
        const s = l.sujets[Math.floor(Math.random() * l.sujets.length)];
        const bonne = Logique.phraseAmari(s, a);
        const [affirmatif, sansAmari, ...autres] = Logique.piegesAmari(s, a);
        return {
          consigne: `Comment dit-on en japonais ? (${a.jp} : ${sens(a)})`,
          texte: `« ${s.fr} n'est pas tellement ${sens(a)}. »`, jp: false, petit: true,
          choix: melanger([bonne, affirmatif, sansAmari, melanger(autres)[0]]).map(t => ({ texte: t, juste: t === bonne, jp: true })),
          info: `<div class="jp">${bonne}</div><div class="jp lect">${Logique.phraseAmari(s, a, "kana")}</div><div>あまり s'emploie toujours avec le négatif.</div>`,
          son: Logique.phraseAmari(s, a, "kana"), resume: [bonne, `${s.fr} n'est pas tellement ${sens(a)}.`]
        };
      }
    })));
  }

  // Décrire le physique (cours 15) : le dessin, et la bonne phrase parmi 4. Mêmes statistiques que le jeu.
  function elementsPhysique() {
    const { traits, adjectifs } = window.PHYSIQUE;
    const personnes = Logique.personnesPhysique(window.PHYSIQUE.personnes, window.FAMILLE);
    const parties = [...new Set(traits.map(t => t.partie))];
    const auHasard = t => t[Math.floor(Math.random() * t.length)];
    return parties.map(partie => ({
      sujet: "physique", cle: `phrase:${partie}`,
      fabriquer: () => {
        const trait = auHasard(traits.filter(t => t.partie === partie));
        const p = auHasard(personnes);
        const autre = auHasard(parties.filter(x => x !== partie && x !== "背"));
        const bonne = Logique.phrasePhysique(p, trait, adjectifs), kana = Logique.phrasePhysique(p, trait, adjectifs, "kana");
        const nom = p.id ? p.fr.replace(/^mon /, "Ton ").replace(/^ma /, "Ta ") : p.fr;
        return {
          consigne: "Qu'est-ce qui distingue cette personne de la silhouette « moyenne » ?",
          texte: "", jp: true,
          illustration: DessinPhysique.svg(trait, nom),
          choix: melanger([bonne, ...Logique.piegesPhysique(p, trait, autre)]).map(x => ({ texte: x, juste: x === bonne, jp: true })),
          info: `<div class="jp">${bonne}</div><div class="jp lect">${kana}</div><div>${Logique.francaisPhysique(p, trait)}</div>`,
          son: kana, resume: [bonne, Logique.francaisPhysique(p, trait)]
        };
      }
    }));
  }

  // Particules à trous (leçons 1 à 3) : une phrase par particule, avec sa traduction.
  function elementsParticules() {
    const { liste, regles, phrases } = window.PARTICULES;
    const trous = Logique.trousParticules(phrases);
    return liste.map(particule => ({
      sujet: "particules", cle: particule,
      fabriquer: () => {
        const t = melanger(trous.filter(x => x.particule === particule))[0];
        const texte = Logique.segmentsParticules(t.phrase).map((s, i) => i === t.index ? "＿" : s.jp).join("");
        const complet = Logique.texteParticules(t.phrase), kana = Logique.texteParticules(t.phrase, "kana");
        return {
          consigne: `Quelle particule manque ? « ${t.phrase.fr} »`,
          texte, jp: true, petit: true,
          choix: liste.map(p => ({ texte: p, juste: p === particule, jp: true })),
          info: `<div class="jp">${complet}</div><div class="jp lect">${kana}</div><div>${regles[particule]}</div>`,
          son: kana, resume: [complet, t.phrase.fr]
        };
      }
    }));
  }

  // Les nombres (cours 5) : lecture, kanji, ou retrouver le nombre. Mêmes catégories que le jeu.
  function elementsNombres() {
    return ["lecture", "kanji", "nombre"].flatMap(mode => ["dizaines", "milliers", "man"].map(taille => ({
      sujet: "nombres", cle: `${mode}:${taille}`,
      fabriquer: () => {
        const n = Logique.tirerNombre(taille), ecrit = Logique.ecrireNombre(n);
        const kanji = Logique.kanjiNombre(n), kana = Logique.lectureNombre(n);
        let consigne, texte, bonne, pieges, jp = true;
        if (mode === "lecture") { consigne = "Comment se lit ce nombre ?"; texte = ecrit; bonne = kana; pieges = Logique.piegesLectureNombre(n); }
        else if (mode === "kanji") { consigne = "Comment s'écrit ce nombre en kanji ?"; texte = ecrit; bonne = kanji; pieges = Logique.piegesKanjiNombre(n); }
        else { consigne = "Quel est ce nombre ?"; texte = Math.random() < 0.5 ? kanji : kana; bonne = ecrit; pieges = Logique.piegesValeurNombre(n).map(Logique.ecrireNombre); jp = false; }
        return {
          consigne, texte, jp: true, petit: texte.length > 6,
          choix: melanger([bonne, ...pieges]).map(x => ({ texte: x, juste: x === bonne, jp })),
          info: `<div>${ecrit} = <span class="jp">${kanji}</span></div><div class="jp lect">${kana}</div>`,
          son: kana, resume: [ecrit, `${kanji} · ${kana}`]
        };
      }
    })));
  }

  // Dialogue どう / どんな (cours 12) : une réplique, avec celle qui la précède, et l'intention en français.
  // Un élément par catégorie du jeu (question ou réponse, どう ou どんな), mêmes statistiques.
  function elementsDialogue() {
    const { themes, noms } = window.INTERROGATIFS;
    const L2 = window.ADJECTIFS.find(l => l.lecon === 2);
    const paires = Logique.pairesAdjectifs(L2.adjectifs.filter(a => a.conno && !a.sansNom && !["いい", "興味深い"].includes(a.jp)), window.ADJECTIFS_CONTRAIRES || []);
    const sens = a => a.fr.split(",")[0].trim();
    return ["question:dou", "question:donna", "reponse:dou", "reponse:donna"].map(cle => ({
      sujet: "dialogue", cle,
      fabriquer: () => {
        let repliques, k;
        do {
          repliques = Logique.creerDialogue(themes.filter(t => t.lecon === 2), noms, paires);
          k = repliques.findIndex(r => r.cle === cle);
        } while (k < 0);
        const r = repliques[k];
        const consigne = r.role === "question"
          ? (r.type === "dou" ? `On veut l'avis de l'autre sur ${r.theme.fr}. Quelle question ?` : `On veut savoir quel genre de ${r.nom.fr} est ${r.theme.fr}. Quelle question ?`)
          : `Réponds avec ces deux adjectifs : ${r.a.jp} (${sens(r.a)}, ${r.a.conno}) et ${r.b.jp} (${sens(r.b)}, ${r.b.conno}).`;
        return {
          consigne, texte: r.role === "reponse" ? repliques[k - 1].jp : "", jp: true, petit: true,
          choix: melanger([r.jp, ...r.pieges]).map(x => ({ texte: x, juste: x === r.jp, jp: true })),
          info: `<div class="jp">${r.jp}</div><div class="jp lect">${r.kana}</div><div>${r.fr}</div>`,
          son: r.kana, resume: [r.jp, r.fr]
        };
      }
    }));
  }

  // Décrire ma famille (cours 13 et 14) : une famille dessinée, une phrase à trou.
  // Un élément par type de trou, mêmes statistiques que le jeu.
  function elementsMaFamille() {
    const types = ["nombre", "membre", "enfant-unique", "frere-soeur", "compteur-personnes", "to", "animal", "compteur-animaux"];
    return types.map(type => ({
      sujet: "ma-famille", cle: type,
      fabriquer: () => {
        const f = Logique.genererFamille(Math.random, type);
        const phrases = Logique.phrasesFamille(f, window.FAMILLE, window.COMPTEURS, window.CHIFFRES);
        const phrase = phrases.find(p => p.segments.some(s => s.trou === type));
        const trou = melanger(phrase.segments.filter(s => s.trou === type))[0];
        const texte = phrase.segments.map(s => s === trou ? "＿＿" : s.jp).join("");
        const complet = Logique.textePhrase(phrase), kana = Logique.textePhrase(phrase, "kana");
        return {
          consigne: "« 私 » présente sa famille (dessin ci-dessous). Que faut-il à la place de ＿＿ ?",
          texte, jp: true, petit: true,
          illustration: DessinFamille.html(f),
          choix: melanger([trou.jp, ...trou.pieges]).map(x => ({ texte: x, juste: x === trou.jp, jp: true })),
          info: `<div class="jp">${complet}</div><div class="jp lect">${kana}</div><div>${phrase.fr}</div><div>${trou.regle}</div>`,
          son: kana, resume: [complet, trou.regle]
        };
      }
    }));
  }

  // Le corps humain (cours 15) : la partie est montrée sur le personnage, on choisit son nom.
  // Mêmes statistiques que le jeu (mode « nommer »).
  function elementsCorps() {
    const parties = window.CORPS;
    return parties.map(p => ({
      sujet: "corps", cle: `nommer:${p.jp}`,
      fabriquer: () => {
        const pieges = Logique.choisirDistracteurs(p, melanger(parties), x => x.jp, 3);
        return {
          consigne: "Comment s'appelle la partie montrée par le « ? » ?",
          texte: "", jp: true,
          illustration: DessinCorps.svg({ parties, pastilles: [p.jp], marque: p.jp }),
          choix: melanger([p, ...pieges]).map(x => ({ texte: x.jp, juste: x === p, jp: true })),
          info: `<div class="jp">${p.jp}</div><div class="jp lect">${p.kana}</div><div>${p.fr}</div><div class="jp">${p.ex[0]}</div><div>${p.ex[2]}</div>`,
          son: p.kana, resume: [p.jp, `${p.kana} — ${p.fr}`]
        };
      }
    }));
  }

  // これ / それ / あれ (cours 6) : la scène est décrite en mots. Mêmes catégories et statistiques que le jeu.
  function elementsDemonstratifs() {
    const { objets, personnages, proprietaires, series } = window.DEMONSTRATIFS;
    const auHasard = t => t[Math.floor(Math.random() * t.length)];
    const le = o => o.genre === "f" ? "la" : "le";
    return ["pronom", "adjectif", "reponse"].flatMap(mode => ["ko", "so", "a"].map(attendue => ({
      sujet: "demonstratifs", cle: `${mode}:${attendue}`,
      fabriquer: () => {
        const [p, autre] = melanger(personnages);
        const o = auHasard(objets), prop = auHasard(proprietaires);
        const ou = attendue === "ko" ? `près de ${p.fr}` : attendue === "so" ? `près de ${autre.fr}` : "loin des deux";
        const scene = `${le(o).charAt(0).toUpperCase() + le(o).slice(1)} ${o.fr} ${o.emoji} est ${ou}.`;
        let consigne, texte, bonne, pieges, phrase, kana;
        if (mode === "reponse") {
          const question = Logique.questionDemonstrative(Logique.serieReponse(attendue));
          consigne = `${scene} ${autre.fr} pose cette question. Que répond ${p.fr} ?`;
          texte = question;
          bonne = phrase = Logique.phraseDemonstrative(attendue, o);
          kana = Logique.phraseDemonstrative(attendue, o, "kana");
          pieges = ["ko", "so", "a"].filter(s => s !== attendue).map(s => Logique.phraseDemonstrative(s, o));
        } else if (mode === "adjectif") {
          consigne = `${p.fr} parle à ${autre.fr}. ${scene}`;
          texte = `＿＿は${prop.jp}の${o.jp}です。`;
          bonne = Logique.groupeDemonstratif(attendue, o);
          pieges = Logique.piegesGroupeDemonstratif(attendue, o);
          phrase = Logique.phraseGroupeDemonstratif(attendue, o, prop);
          kana = Logique.phraseGroupeDemonstratif(attendue, o, prop, "kana");
        } else {
          consigne = `${p.fr} parle à ${autre.fr}. ${scene}`;
          texte = `＿＿は${o.jp}です。`;
          bonne = Logique.pronomDemonstratif(attendue);
          pieges = ["ko", "so", "a"].filter(s => s !== attendue).map(Logique.pronomDemonstratif);
          phrase = Logique.phraseDemonstrative(attendue, o);
          kana = Logique.phraseDemonstrative(attendue, o, "kana");
        }
        return {
          consigne, texte, jp: true, petit: true,
          choix: melanger([bonne, ...pieges]).map(x => ({ texte: x, juste: x === bonne, jp: true })),
          info: `<div class="jp">${phrase}</div><div class="jp lect">${kana}</div><div>${series[attendue].pronom} / ${series[attendue].adjectif} : ${series[attendue].lieu}${mode === "reponse" && attendue !== "a" ? " (le point de vue change entre les deux)" : ""}.</div>`,
          son: kana, resume: [phrase, series[attendue].lieu]
        };
      }
    })));
  }

  // どう / どんな (cours 12) : mêmes catégories et mêmes statistiques que le jeu.
  function elementsInterrogatifs() {
    const { themes, noms } = window.INTERROGATIFS;
    const auHasard = t => t[Math.floor(Math.random() * t.length)];
    const sens = a => a.fr.split(",")[0].trim();
    const maj = t => t.charAt(0).toUpperCase() + t.slice(1);
    const frDou = t => `Comment trouvez-vous ${t.fr} ?`;
    const frDonna = t => `${maj(t.fr)}, c'est quel genre de ${noms[t.nom].fr} ?`;
    return ["question", "reponse"].flatMap(mode => ["dou", "donna"].map(type => ({
      sujet: "interrogatifs", cle: `${mode}:${type}`,
      fabriquer: () => {
        const t = auHasard(themes);
        const nom = noms[t.nom];
        const adjs = window.ADJECTIFS.find(l => l.lecon === t.lecon).adjectifs.filter(a => a.conno && !a.sansNom);
        const question = type === "dou" ? Logique.questionDou(t) : Logique.questionDonna(t, nom);
        const fr = type === "dou" ? frDou(t) : frDonna(t);
        let bonne, pieges, reponse, kana;
        if (type === "dou") {
          const [a, b] = auHasard(Logique.pairesAdjectifs(adjs, window.ADJECTIFS_CONTRAIRES || []));
          reponse = Logique.phraseLiee(t, a, b); kana = Logique.phraseLiee(t, a, b, "kana");
          if (mode === "reponse") pieges = Logique.choisirDistracteurs(reponse, melanger(Logique.piegesPhraseLiee(t, a, b)), x => x, 3);
        } else {
          const a = auHasard(adjs);
          reponse = Logique.reponseDonna(a, nom); kana = Logique.reponseDonna(a, nom, "kana");
          if (mode === "reponse") pieges = Logique.piegesReponseDonna(a, nom, noms[auHasard(Object.keys(noms).filter(k => k !== t.nom))]);
        }
        if (mode === "question") {
          bonne = question;
          const autre = type === "dou" ? Logique.questionDonna(t, nom) : Logique.questionDou(t);
          pieges = [autre, ...melanger(Logique.questionsFausses(t, nom)).slice(0, 2)];
        } else {
          bonne = reponse;
        }
        return {
          consigne: mode === "question" ? "Comment pose-t-on cette question en japonais ?" : `Quelle réponse va avec cette question ? (${fr})`,
          texte: mode === "question" ? `« ${fr} »` : question, jp: mode !== "question", petit: true,
          choix: melanger([bonne, ...pieges]).map(x => ({ texte: x, juste: x === bonne, jp: true })),
          info: `<div class="jp">Q : ${question}</div><div class="jp">R : ${reponse}</div><div class="jp lect">${kana}</div><div>${type === "dou" ? "どう : demander une opinion" : "どんな + nom : quel genre de…"}</div>`,
          son: mode === "question" ? (type === "dou" ? Logique.questionDou(t, "kana") : Logique.questionDonna(t, nom, "kana")) : kana,
          resume: [mode === "question" ? question : `${question} → ${reponse}`, type === "dou" ? "どう : opinion" : "どんな + nom"]
        };
      }
    })));
  }

  // Décrire une ville (cours 9 à 12) : une question par structure, mêmes statistiques que le jeu (mode « phrase »).
  function elementsDescription(sujet = "description") {
    const { themes, noms } = window.INTERROGATIFS;
    const L2 = window.ADJECTIFS.find(l => l.lecon === 2), L3 = window.ADJECTIFS.find(l => l.lecon === 3);
    const ok = a => a.conno && !a.sansNom && !["いい", "興味深い"].includes(a.jp);
    const contraires = window.ADJECTIFS_CONTRAIRES || [];
    const domaines = [
      { sujets: themes.filter(t => t.lecon === 2), nom: t => noms[t.nom], paires: Logique.pairesAdjectifs(L2.adjectifs.filter(ok), contraires) },
      { sujets: L3.personnes, nom: () => noms.hito,
        paires: Logique.pairesAdjectifs([...L3.adjectifs.filter(a => ok(a) && a.jp !== "ハンサム"), ...L2.adjectifs.filter(a => ok(a) && a.personne)], contraires) }
    ];
    const auHasard = t => t[Math.floor(Math.random() * t.length)];
    // « description » : villes et pays ; « personne » : personnes (deux jeux, deux progressions).
    const d = sujet === "personne" ? domaines[1] : domaines[0];
    return ["te-nom", "ga-nom", "ga-amari"].map(structure => ({
      sujet, cle: `phrase:${structure}`,
      fabriquer: () => {
        const [a, b] = auHasard(d.paires.filter(([x, y]) => Logique.structureValide(structure, x, y)));
        const t = auHasard(d.sujets), nom = d.nom(t);
        const bonne = Logique.descriptionVille(t, nom, a, b, structure);
        const fr = Logique.francaisDescription(t, nom, a, b, structure);
        const pieges = Logique.choisirDistracteurs(bonne, melanger(Logique.piegesDescription(t, nom, a, b, structure)), x => x, 3);
        return {
          consigne: "Quelle phrase dit cela en japonais ?",
          texte: `« ${fr} »`, jp: false, petit: true,
          choix: melanger([bonne, ...pieges]).map(x => ({ texte: x, juste: x === bonne, jp: true })),
          info: `<div class="jp">${bonne}</div><div class="jp lect">${Logique.descriptionVille(t, nom, a, b, structure, "kana")}</div><div>${fr}</div>`,
          son: Logique.descriptionVille(t, nom, a, b, structure, "kana"), resume: [bonne, fr]
        };
      }
    }));
  }

  // Liaisons d'adjectifs (cours 12) : les statistiques sont par catégorie (くて, で, ですが), comme dans le jeu.
  function elementsLiaisons() {
    const parCategorie = { "te-i": [], "te-na": [], "ga": [] };
    for (const l of window.ADJECTIFS) {
      for (const [a, b] of Logique.pairesAdjectifs(l.adjectifs, window.ADJECTIFS_CONTRAIRES || [])) {
        const cat = Logique.liaisonAttendue(a, b) === "ga" ? "ga" : "te-" + a.type;
        parCategorie[cat].push({ a, b, sujets: l.sujets });
      }
    }
    const sens = a => a.fr.split(",")[0].trim();
    const LIAISONS = [["te-i", "〜くて、"], ["te-na", "〜で、"], ["ga", "〜ですが、"]];
    return Object.keys(parCategorie).flatMap(cat => ["liaison", "phrase"].map(mode => ({
      sujet: "liaisons", cle: `${mode}:${cat}`,
      fabriquer: () => {
        const p = parCategorie[cat][Math.floor(Math.random() * parCategorie[cat].length)];
        const sujet = p.sujets[Math.floor(Math.random() * p.sujets.length)];
        const { a, b } = p;
        const bonne = Logique.phraseLiee(sujet, a, b);
        const fr = cat === "ga" ? `${sujet.fr} est ${sens(a)}, mais ${sens(b)}.` : `${sujet.fr} est ${sens(a)} et ${sens(b)}.`;
        const choix = mode === "liaison"
          ? LIAISONS.map(([c, t]) => ({ texte: t, juste: c === cat, jp: true }))
          : melanger([bonne, ...Logique.choisirDistracteurs(bonne, melanger(Logique.piegesPhraseLiee(sujet, a, b)), x => x, 3)])
              .map(t => ({ texte: t, juste: t === bonne, jp: true }));
        const raison = cat === "ga" ? "connotations opposées → ですが" : `même connotation → ${a.type === "i" ? "くて" : "で"}`;
        return {
          consigne: mode === "liaison"
            ? `Pour relier ${a.jp}（${sens(a)}）et ${b.jp}（${sens(b)}）en une phrase :`
            : `Relie ${a.jp}（${sens(a)}）et ${b.jp}（${sens(b)}）:`,
          texte: `${sujet.jp}は ${a.jp} ＋ ${b.jp}`, jp: true, petit: true,
          choix,
          info: `<div class="jp">${bonne}</div><div class="jp lect">${Logique.phraseLiee(sujet, a, b, "kana")}</div><div>${fr}</div><div>${raison}</div>`,
          son: Logique.phraseLiee(sujet, a, b, "kana"), resume: [bonne, raison]
        };
      }
    })));
  }

  const FABRIQUES = { vocab: elementsVocab, kana: elementsKana, kanji: elementsKanji, compteurs: elementsCompteurs, famille: elementsFamille, corps: elementsCorps, adjectifs: () => [...elementsAdjectifs(), ...elementsAmari(), ...elementsNom()], liaisons: elementsLiaisons, interrogatifs: elementsInterrogatifs, demonstratifs: elementsDemonstratifs, description: () => elementsDescription("description"), personne: () => elementsDescription("personne"), "ma-famille": elementsMaFamille, dialogue: elementsDialogue, nombres: elementsNombres, particules: elementsParticules, physique: elementsPhysique };
  const elements = Object.fromEntries(SUJETS.map(s => [s.id, FABRIQUES[s.id]()]));

  // --- Bilan ---
  function aRevoir(sujet) {
    return elements[sujet].filter(e => Logique.estARevoir(stats[sujet][e.cle])).length;
  }

  function afficherBilan() {
    const aujourdhui = Logique.dateDuJour();
    const faite = etatSerie && etatSerie.dernier === aujourdhui;
    $("b-serie").textContent = Logique.serieEnCours(etatSerie, aujourdhui);
    $("b-jour").textContent = faite ? "✓" : "…";
    $("b-jour-txt").textContent = faite ? "révision faite aujourd'hui" : "pas encore faite aujourd'hui";
    $("b-arevoir").textContent = SUJETS.reduce((t, s) => t + aRevoir(s.id), 0);

    const zone = $("choix-sujets");
    zone.innerHTML = "";
    SUJETS.forEach(s => {
      const n = aRevoir(s.id);
      const label = document.createElement("label");
      const coche = reglages.sujets.includes(s.id) ? "checked" : "";
      label.innerHTML = `<input type="checkbox" value="${s.id}" ${coche}> <span class="jp">${s.emoji}</span> ${s.nom} <span class="compte">${n ? `${n} à revoir` : "rien en retard"}</span>`;
      zone.appendChild(label);
    });
    majBouton();
  }

  const sujetsChoisis = () => [...document.querySelectorAll("#choix-sujets input:checked")].map(i => i.value);
  function majBouton() { $("btn-commencer").disabled = sujetsChoisis().length === 0; }

  // --- Révision ---
  function commencer(imposees) {
    const sujets = sujetsChoisis();
    opts = { audio: $("opt-audio").checked };
    Commun.ecrire("revision-reglages", { sujets });

    if (imposees) {
      questions = melanger(imposees).map(q => ({ ...q, ...q.element.fabriquer() }));
    } else {
      const total = Number(document.querySelector("input[name=nombre]:checked").value);
      // Dans chaque sujet : d'abord tout ce qui est « à revoir », puis le reste, chacun trié par difficulté.
      const listes = melanger(sujets).map(s => {
        const statDe = e => stats[s][e.cle];
        const enRetard = elements[s].filter(e => Logique.estARevoir(statDe(e)));
        const reste = elements[s].filter(e => !Logique.estARevoir(statDe(e)));
        return [
          ...Logique.trierParDifficulte(melanger(enRetard), statDe, Math.random, 0.2),
          ...Logique.trierParDifficulte(melanger(reste), statDe, Math.random, 0.2)
        ];
      });
      questions = melanger(Logique.repartir(listes, total)).map(e => ({ element: e, ...e.fabriquer() }));
    }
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

    const sujet = SUJETS.find(s => s.id === q.element.sujet);
    $("sujet").textContent = sujet.nom;
    $("consigne").textContent = q.consigne;
    $("question").toggleAttribute("data-sans-furigana", !!q.sansFurigana);
    $("question").textContent = q.texte;
    $("illustration").innerHTML = q.illustration || "";
    $("illustration").classList.toggle("cache", !q.illustration);
    $("question").className = "kana-question" + (q.jp ? " jp" : "") + (q.grand ? "" : q.petit ? " petit" : " moyen");

    const zone = $("reponses");
    zone.innerHTML = "";
    // Phrases complètes : une seule colonne, pour qu'elles tiennent sur une ligne.
    zone.classList.toggle("une-colonne", q.choix.some(c => c.texte.length > 12));
    q.choix.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse" + (c.jp ? " jp lecture-seule" : " texte") + (c.texte.length > 9 && c.texte.length <= 12 ? " long" : "") + (c.texte.length > 12 ? " phrase-choix" : "");
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = c.texte;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
  }

  function repondre(i) {
    if (enAttente) return;
    const q = questions[index];
    const juste = q.choix[i].juste;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (q.choix[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });
    enAttente = true;

    const { sujet, cle } = q.element;
    stats[sujet][cle] = Logique.enregistrer(stats[sujet][cle], juste);
    Commun.ecrire(STOCKS[sujet], stats[sujet]);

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
    $("info").innerHTML = q.info;
    $("info").classList.remove("cache");
    $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
    $("btn-audio").onclick = () => Commun.prononcer(q.son);
    if (opts.audio) Commun.prononcer(q.son);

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
    const aujourdhui = Logique.dateDuJour();
    const avant = Logique.serieEnCours(etatSerie, aujourdhui);
    etatSerie = Logique.majSerie(etatSerie, aujourdhui);
    Commun.ecrire("revision-serie", etatSerie);

    afficher("resultat");
    $("score").textContent = `${bonnes} / ${questions.length}`;
    const pct = questions.length ? Math.round(100 * bonnes / questions.length) : 0;
    $("txt-resultat").textContent =
      pct === 100 ? "Sans faute ! 完璧！" :
      pct >= 80 ? `${pct} % de bonnes réponses. よくできました！` :
      pct >= 50 ? `${pct} % de bonnes réponses. がんばって！` :
      `${pct} % de bonnes réponses. Ces questions reviendront dans les prochaines révisions.`;
    const n = etatSerie.serie;
    $("txt-serie-jours").textContent = n > avant
      ? (n === 1 ? "🔥 Premier jour de révision. À demain !" : `🔥 ${n} jours de révision d'affilée !`)
      : `🔥 ${n} jour${n > 1 ? "s" : ""} d'affilée (déjà compté aujourd'hui).`;

    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(q => {
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = q.resume[0];
      li.children[1].textContent = q.resume[1];
      liste.appendChild(li);
    });
    $("btn-revoir").classList.toggle("cache", erreurs.length === 0);
  }

  function afficher(ecran) {
    ["reglages", "jeu", "resultat"].forEach(e => $("ecran-" + e).classList.toggle("cache", e !== ecran));
    $("lien-reglages").classList.toggle("cache", ecran === "reglages");
    if (ecran === "reglages") afficherBilan();
  }

  // --- Événements ---
  $("choix-sujets").addEventListener("change", majBouton);
  $("btn-commencer").addEventListener("click", () => commencer());
  $("btn-revoir").addEventListener("click", () => commencer(erreurs.slice()));
  $("btn-suivant").addEventListener("click", suivant);
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    if (!enAttente && ["1", "2", "3", "4", "5", "6"].includes(e.key)) {
      const i = Number(e.key) - 1;
      if (i < questions[index].choix.length) repondre(i);
    } else if (e.key === "Enter" && enAttente) {
      e.preventDefault();
      suivant();
    }
  });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
  afficherBilan();
})();
