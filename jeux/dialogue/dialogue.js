(() => {
  const $ = id => document.getElementById(id);
  const { themes: THEMES, noms: NOMS } = window.INTERROGATIFS;
  const L2 = window.ADJECTIFS.find(l => l.lecon === 2);
  // Mêmes adjectifs que « Décrire une ville » : ceux du cours 9 à 12 qui ont une connotation et vont devant 町 / 国.
  const EXCLUS = ["いい", "興味深い"];
  const PAIRES = Logique.pairesAdjectifs(L2.adjectifs.filter(a => a.conno && !a.sansNom && !EXCLUS.includes(a.jp)), window.ADJECTIFS_CONTRAIRES || []);
  const LIEUX = THEMES.filter(t => t.lecon === 2);
  const PERSONNES = [
    { jp: "マリア", fr: "Maria", emoji: "👩" },
    { jp: "ヤニック", fr: "Yannick", emoji: "👨" }
  ];

  const CLE_STATS = "dialogue-stats";
  const stats = Commun.lire(CLE_STATS, {});

  let dialogues = [];     // [{ repliques, remplies: Map }]
  let iDialogue = 0, iReplique = 0;
  let bonnes = 0, total = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let etat = "question";  // "question" | "reponse" | "fin"
  let opts = {};

  const sens = a => a.fr.split(",")[0].trim();
  const badge = a => `<span class="conno ${a.conno === "+" ? "plus" : "moins"}">${a.conno === "+" ? "+" : "−"}</span>`;

  function commencer(imposes) {
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked };
    dialogues = (imposes || Array.from({ length: nombre }, () => Logique.creerDialogue(LIEUX, NOMS, PAIRES)))
      .map(repliques => ({ repliques, remplies: new Map() }));
    iDialogue = 0; iReplique = 0; bonnes = 0; total = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserDialogue();
  }

  const dialogue = () => dialogues[iDialogue];

  function poserDialogue() {
    if (iDialogue >= dialogues.length) return terminer();
    iReplique = 0;
    $("consigne").textContent = `Dialogue ${iDialogue + 1} / ${dialogues.length} — complète chaque réplique.`;
    poserReplique();
  }

  // Ce que la personne veut dire, en français (ce qui permet de choisir la bonne réplique).
  function intention(r) {
    const qui = PERSONNES[r.qui], autre = PERSONNES[1 - r.qui];
    if (r.role === "question") {
      return r.type === "dou"
        ? `${qui.fr} veut savoir ce que ${autre.fr} pense de ${r.theme.fr}.`
        : `${qui.fr} veut savoir quel genre de ${r.nom.fr} est ${r.theme.fr}.`;
    }
    return `Pour ${qui.fr}, ${r.theme.fr} : <span class="jp">${r.a.jp}</span> (${sens(r.a)}) ${badge(r.a)} · <span class="jp">${r.b.jp}</span> (${sens(r.b)}) ${badge(r.b)}`;
  }

  // La conversation jusqu'à la réplique en cours.
  function dessinerConversation() {
    const d = dialogue();
    $("conversation").innerHTML = d.repliques.slice(0, iReplique + 1).map((r, k) => {
      const p = PERSONNES[r.qui];
      const remplie = d.remplies.get(r);
      let bulle;
      if (remplie) {
        bulle = `<div class="bulle-dialogue ${remplie.juste ? "bon" : "mauvais"}">${remplie.juste ? "" : `<s class="jp">${remplie.donne}</s>`}<span class="jp">${r.jp}</span></div>`;
      } else {
        bulle = `<div class="bulle-dialogue actif"><div class="intention">${intention(r)}</div><span class="jp vide">＿＿＿＿</span></div>`;
      }
      return `<div class="replique ${r.qui === 0 ? "gauche" : "droite"}"><div class="locuteur"><span class="emoji">${p.emoji}</span><span class="jp">${p.jp}</span></div>${bulle}</div>`;
    }).join("");
  }

  function poserReplique() {
    etat = "question";
    const d = dialogue(), r = d.repliques[iReplique];
    $("retour").textContent = "";
    $("retour").className = "retour";
    $("info").classList.add("cache");
    $("btn-suivant").classList.add("cache");
    $("btn-audio").classList.add("cache");
    const fait = iDialogue * 4 + iReplique, tout = dialogues.length * 4;
    $("txt-progression").textContent = `${fait + 1} / ${tout}`;
    $("barre").style.width = (100 * fait / tout) + "%";
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    dessinerConversation();

    choixActuels = Commun.melanger([r.jp, ...r.pieges]).map(t => ({ texte: t, juste: t === r.jp }));
    const zone = $("reponses");
    zone.innerHTML = "";
    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "reponse jp phrase-choix";
      b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
      b.lastChild.textContent = c.texte;
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
  }

  function regle(r) {
    if (r.role === "question") {
      return r.type === "dou"
        ? "Pour demander une opinion : 〜はどうですか。"
        : `Pour « quel genre de… » : どんな + nom → どんな${r.nom.jp}ですか。`;
    }
    const liaison = Logique.liaisonAttendue(r.a, r.b) === "te"
      ? "même connotation → くて / で"
      : "connotations opposées → ですが";
    return r.type === "dou"
      ? `どう → on répond avec les adjectifs ; ${liaison}.`
      : `どんな${r.nom.jp} → on reprend ${r.nom.jp} dans la réponse ; ${liaison}.`;
  }

  function retourErreur(r, donne) {
    if (r.role === "question") {
      if (donne.includes("どう") && !donne.includes("どうですか")) return "✗ どう ne se place jamais devant un nom.";
      if (donne.includes("どんなです")) return "✗ どんな se place toujours devant un nom : どんな町, どんな国.";
      return r.type === "dou"
        ? "✗ Cette question demande « quel genre de… ». Pour demander une opinion, on utilise どう."
        : "✗ Cette question demande une opinion. Pour « quel genre de… », on utilise どんな + nom.";
    }
    if (donne.includes("そして")) return "✗ そして relie deux phrases de même connotation. Ici, en une seule phrase : ですが.";
    if (Logique.liaisonAttendue(r.a, r.b) === "te" && donne.includes("ですが")) return "✗ Les deux adjectifs ont la même connotation : くて / で, pas ですが.";
    if (Logique.liaisonAttendue(r.a, r.b) === "ga" && /くて|で、/.test(donne)) return "✗ Les connotations sont opposées : on relie avec ですが.";
    return r.type === "donna"
      ? "✗ Attention à la forme : な devant le nom pour un adjectif en な, くて pour un adjectif en い."
      : "✗ Attention à la forme : くて remplace le い final, で suit un adjectif en な.";
  }

  function repondre(i) {
    if (etat !== "question") return;
    const d = dialogue(), r = d.repliques[iReplique];
    const juste = choixActuels[i].juste;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (choixActuels[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });
    etat = "reponse";
    total += 1;
    stats[r.cle] = Logique.enregistrer(stats[r.cle], juste);
    Commun.ecrire(CLE_STATS, stats);
    d.remplies.set(r, { juste, donne: choixActuels[i].texte });

    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ " + regle(r);
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      erreurs.push({ dialogue: d.repliques, replique: r });
      $("retour").textContent = retourErreur(r, choixActuels[i].texte) + " " + regle(r);
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    dessinerConversation();

    if (iReplique === d.repliques.length - 1) {
      etat = "fin";
      const kana = d.repliques.map(x => x.kana).join(" ");
      $("info").innerHTML = `<div class="dialogue">${d.repliques.map(x => `
          <div><span class="qui nom">${PERSONNES[x.qui].jp}</span><span class="jp">${x.jp}</span></div>
          <div class="lect jp">${x.kana !== x.jp ? x.kana : ""}</div>
          <div class="fr-replique">${x.fr}</div>`).join("")}
        </div>`;
      $("info").classList.remove("cache");
      $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
      $("btn-audio").onclick = () => Commun.prononcer(kana);
      if (opts.audio) Commun.prononcer(kana);
      $("btn-suivant").textContent = iDialogue === dialogues.length - 1 ? "Voir le résultat →" : "Dialogue suivant →";
    } else {
      $("btn-suivant").textContent = "Suivant →";
    }
    $("btn-suivant").classList.remove("cache");
    $("btn-suivant").focus({ preventScroll: true });
  }

  function suivant() {
    if (etat === "question") return;
    if (etat === "fin") {
      iDialogue += 1;
      poserDialogue();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      iReplique += 1;
      poserReplique();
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
      `${pct} % de bonnes réponses. Les répliques ratées reviendront plus souvent.`;
    const liste = $("liste-erreurs");
    liste.innerHTML = "";
    erreurs.forEach(e => {
      const li = document.createElement("li");
      li.innerHTML = "<span class='jp'></span><span></span>";
      li.children[0].textContent = e.replique.jp;
      li.children[1].textContent = e.replique.fr;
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
  // Revoir : les mêmes dialogues que ceux où il y a eu une erreur.
  $("btn-revoir").addEventListener("click", () => commencer([...new Set(erreurs.map(e => e.dialogue))]));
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
