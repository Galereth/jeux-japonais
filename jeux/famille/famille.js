(() => {
  const $ = id => document.getElementById(id);
  const FAMILLE = window.FAMILLE;
  const RANGEES = window.FAMILLE_RANGEES;
  const PROCHES = ["parents", "mere", "pere", "grand-mere", "grand-pere", "fratrie", "grand-frere", "grande-soeur",
    "petit-frere", "petite-soeur", "couple", "epouse", "mari", "enfant", "fils", "fille"];

  const stats = Commun.lire("famille-stats", {});
  let questions = [];
  let index = 0, bonnes = 0, serie = 0;
  let erreurs = [];
  let choixActuels = [];
  let enAttente = false;
  let opts = {};

  const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);
  const forme = (m, r) => m[r];
  const PERSONNE = "田中さん";

  // --- Tableau de rappel ---
  function construireTableau() {
    $("tableau-famille").innerHTML =
      `<tr><th></th><th>私の家族<br><small>ma famille</small></th><th>ご家族<br><small>votre famille</small></th></tr>` +
      FAMILLE.map(m => `<tr>
        <td>${m.fr[0].replace(/^(mon|ma|mes) /, "")}</td>
        <td><span class="jp">${m.moi.jp}</span><br><small class="jp">${m.moi.jp !== m.moi.kana ? m.moi.kana : ""}</small></td>
        <td><span class="jp">${m.vous.jp}</span><br><small class="jp">${m.vous.jp !== m.vous.kana ? m.vous.kana : ""}</small></td>
      </tr>`).join("");
  }

  // --- Questions ---
  function membresChoisis() {
    const etendue = document.querySelector("input[name=etendue]:checked").value;
    return etendue === "tout" ? FAMILLE : FAMILLE.filter(m => PROCHES.includes(m.id));
  }

  function creerQuestions(mode, nombre, membres) {
    const modes = mode === "melange" ? ["situation", "sens", "arbre"] : [mode];
    const candidats = [];
    for (const md of modes) {
      for (const m of membres) {
        if (md === "arbre" && !m.arbre) continue;
        for (const r of ["moi", "vous"]) candidats.push({ mode: md, membre: m, registre: r, cle: `${md}:${m.id}:${r}` });
      }
    }
    const tries = Logique.trierParDifficulte(Commun.melanger(candidats), q => stats[q.cle], Math.random, 0.3);
    return Commun.melanger(Logique.completer(tries, nombre, Commun.melanger(candidats)));
  }

  function commencer(imposees) {
    const mode = document.querySelector("input[name=mode]:checked").value;
    const nombre = Number(document.querySelector("input[name=nombre]:checked").value);
    opts = { audio: $("opt-audio").checked, membres: membresChoisis() };
    questions = imposees ? Commun.melanger(imposees) : creerQuestions(mode, nombre, opts.membres);
    index = 0; bonnes = 0; serie = 0; erreurs = [];
    afficher("jeu");
    poserQuestion();
  }

  // Arbre généalogique : la personne demandée porte un « ? », les autres leur nom dans le bon registre.
  function dessinerArbre(q) {
    const centre = q.registre === "moi" ? "私" : PERSONNE;
    // Le conjoint dépend de qui est au centre : on le tire au hasard une fois par question.
    if (!q.conjoint) q.conjoint = q.membre.conjoint || (Math.random() < 0.5 ? "homme" : "femme");
    const centreEstUn = q.conjoint;
    const presents = FAMILLE.filter(m => m.arbre && (!m.conjoint || m.conjoint === centreEstUn));
    const cases = [];
    RANGEES.forEach((nom, i) => cases.push(`<div class="arbre-rangee" style="grid-row:${i + 1}">${nom}</div>`));
    for (const m of presents) {
      const [rang, col] = m.arbre;
      const cible = m.id === q.membre.id;
      const nomJp = cible ? "？" : m[q.registre].jp;
      cases.push(`<div class="arbre-case${cible ? " cible" : ""}" style="grid-row:${rang};--col:${col}">
        <span class="arbre-emoji">${m.emoji}</span><span class="jp">${nomJp}</span></div>`);
    }
    const qui = centreEstUn === "homme" ? "un homme" : "une femme";
    cases.push(`<div class="arbre-case centre" style="grid-row:3;--col:3">
      <span class="arbre-emoji">${centreEstUn === "homme" ? "🙋‍♂️" : "🙋‍♀️"}</span><span class="jp">${centre}</span><small>${qui}</small></div>`);
    $("arbre").innerHTML = cases.join("");
  }

  function poserQuestion() {
    if (index >= questions.length) return terminer();
    const q = questions[index];
    const { membre: m, registre: r } = q;
    enAttente = false;

    $("retour").textContent = "";
    $("retour").className = "retour";
    $("info").classList.add("cache");
    $("btn-suivant").classList.add("cache");
    $("btn-audio").classList.add("cache");
    $("arbre").classList.toggle("cache", q.mode !== "arbre");
    $("txt-progression").textContent = `${index + 1} / ${questions.length}`;
    $("barre").style.width = (100 * index / questions.length) + "%";
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";

    const question = $("question");
    if (q.mode === "situation") {
      $("consigne").textContent = r === "moi"
        ? `Tu parles de ta famille à ${PERSONNE}. Comment dis-tu…`
        : `Tu parles avec ${PERSONNE} de sa famille. Comment dis-tu…`;
      question.innerHTML = `<span class="emoji-membre">${m.emoji}</span> « ${majuscule(m.fr[r === "moi" ? 0 : 1])} »`;
      question.className = "kana-question sens";
    } else if (q.mode === "sens") {
      $("consigne").textContent = "Qui est-ce ?";
      question.innerHTML = `<span class="jp"${m[r].jp !== m[r].kana ? " data-sans-furigana" : ""}>${m[r].jp}</span>${m[r].jp !== m[r].kana ? ` <span class="mot-lecture jp">${m[r].kana}</span>` : ""}`;
      question.className = "kana-question jp moyen";
    } else {
      $("consigne").textContent = r === "moi"
        ? "C'est ta famille. Comment appelles-tu la personne « ？ » ?"
        : `C'est la famille de ${PERSONNE}. Comment appelles-tu la personne « ？ » en lui parlant ?`;
      dessinerArbre(q);
      question.innerHTML = "";
      question.className = "kana-question";
    }

    choixActuels = Logique.choixFamille(m, r, opts.membres || FAMILLE);
    const zone = $("reponses");
    zone.innerHTML = "";
    choixActuels.forEach((c, i) => {
      const b = document.createElement("button");
      const f = forme(c.membre, c.registre);
      if (q.mode === "sens") {
        b.className = "reponse texte";
        b.innerHTML = `<span class="touche">${i + 1}</span><span></span>`;
        b.lastChild.textContent = majuscule(c.membre.fr[c.registre === "moi" ? 0 : 1]);
      } else {
        b.className = "reponse jp double";
        b.innerHTML = `<span class="touche">${i + 1}</span><span><span class="r-texte"></span><span class="r-lecture"></span></span>`;
        b.querySelector(".r-texte").textContent = f.jp;
        // Lecture déjà écrite dessous : pas de furigana en plus.
        if (f.jp !== f.kana) b.querySelector(".r-texte").setAttribute("data-sans-furigana", "");
        b.querySelector(".r-lecture").textContent = f.jp !== f.kana ? f.kana : "";
      }
      b.addEventListener("click", () => repondre(i));
      zone.appendChild(b);
    });
  }

  function explication(q) {
    const { membre: m, registre: r } = q;
    const ex = r === "moi"
      ? { jp: `私は${m.moi.jp}がいます。`, kana: `わたしは${m.moi.kana}がいます。` }
      : { jp: `${PERSONNE}は${m.vous.jp}がいますか。`, kana: `たなかさんは${m.vous.kana}がいますか。` };
    const montrerEx = !["parents", "couple"].includes(m.id);
    return {
      html: `<div class="duo">
          <div class="${r === "moi" ? "actif" : ""}"><small>私の家族</small><span class="jp">${m.moi.jp}</span><small class="jp">${m.moi.kana}</small><small>${m.fr[0]}</small></div>
          <div class="${r === "vous" ? "actif" : ""}"><small>ご家族</small><span class="jp">${m.vous.jp}</span><small class="jp">${m.vous.kana}</small><small>${m.fr[1]}</small></div>
        </div>
        ${montrerEx ? `<div class="jp">${ex.jp}</div><div class="jp lect">${ex.kana}</div>` : ""}`,
      son: montrerEx ? ex.kana : m[r].kana
    };
  }

  function repondre(i) {
    if (enAttente) return;
    const q = questions[index];
    const juste = choixActuels[i].juste;
    [...$("reponses").children].forEach((b, k) => {
      b.disabled = true;
      if (choixActuels[k].juste) b.classList.add("bon");
      else if (k === i) b.classList.add("mauvais");
    });
    enAttente = true;
    stats[q.cle] = Logique.enregistrer(stats[q.cle], juste);
    Commun.ecrire("famille-stats", stats);

    const choisi = choixActuels[i];
    if (juste) {
      bonnes += 1; serie += 1;
      $("retour").textContent = "✓ Bravo !";
      $("retour").className = "retour bon";
    } else {
      serie = 0;
      if (!erreurs.includes(q)) erreurs.push(q);
      // Le piège le plus courant : la bonne personne, mais dans le mauvais registre.
      const memePersonne = choisi.membre.id === q.membre.id;
      $("retour").textContent = memePersonne
        ? (q.registre === "moi" ? "✗ C'est la bonne personne, mais ce mot poli est pour la famille des autres." : "✗ C'est la bonne personne, mais ce mot est pour sa propre famille.")
        : "✗ Pas tout à fait…";
      $("retour").className = "retour mauvais";
    }
    $("txt-serie").textContent = serie >= 3 ? `🔥 ${serie}` : "";
    if (q.mode === "arbre") dessinerArbreRevele(q);

    const ex = explication(q);
    $("info").innerHTML = ex.html;
    $("info").classList.remove("cache");
    $("btn-audio").classList.toggle("cache", !Commun.audioDisponible());
    $("btn-audio").onclick = () => Commun.prononcer(ex.son);
    if (opts.audio) Commun.prononcer(ex.son);
    $("btn-suivant").classList.remove("cache");
    $("btn-suivant").focus({ preventScroll: true });
  }

  function dessinerArbreRevele(q) {
    const cible = $("arbre").querySelector(".cible .jp");
    if (cible) cible.textContent = q.membre[q.registre].jp;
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
      li.innerHTML = "<span></span><span></span>";
      const f = q.membre[q.registre];
      li.children[0].textContent = `${f.jp}${f.jp !== f.kana ? "  " + f.kana : ""}`;
      li.children[1].textContent = q.membre.fr[q.registre === "moi" ? 0 : 1];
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
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });

  document.addEventListener("keydown", e => {
    if ($("ecran-jeu").classList.contains("cache")) return;
    if (!enAttente && ["1", "2", "3", "4"].includes(e.key)) {
      const i = Number(e.key) - 1;
      if (i < choixActuels.length) repondre(i);
    } else if (e.key === "Enter" && enAttente) {
      e.preventDefault();
      suivant();
    }
  });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
  construireTableau();
})();
