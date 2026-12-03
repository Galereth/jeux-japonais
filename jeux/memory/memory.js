(() => {
  const $ = id => document.getElementById(id);

  const reglages = Commun.lire("memory-reglages", { type: "vocab", vocab: [1, 2, 3], kanji: window.KANJI.map(f => f.id) });
  const records = Commun.lire("memory-records", {});

  let paires = [];       // { id, a, b, aJp, bJp, son, fr }
  let retournees = [];   // cartes face visible, pas encore appariées (2 max)
  let trouvees = 0, coups = 0;
  let debut = 0, chrono = null;
  let bloque = false;
  let type = "vocab";
  let opts = {};

  // --- Réglages : la liste dépend du type de paires ---
  function construireSource() {
    type = document.querySelector("input[name=type]:checked").value;
    const zone = $("choix-source");
    zone.innerHTML = "";
    const parKanji = type === "kanji";
    $("titre-source").textContent = parKanji ? "Fiches kanji" : "Leçons";
    const elements = parKanji
      ? window.KANJI.map(f => ({ val: f.id, nom: f.nom, n: f.kanji.length, coche: reglages.kanji.includes(f.id) }))
      : window.VOCABULAIRE.map(l => ({ val: String(l.lecon), nom: l.titre, n: motsUtilisables(l.mots, type).length, coche: reglages.vocab.includes(l.lecon) }));
    elements.forEach(e => {
      const label = document.createElement("label");
      label.innerHTML = `<input type="checkbox" value="${e.val}" ${e.coche ? "checked" : ""}> ${e.nom} <span class="compte">(${e.n})</span>`;
      zone.appendChild(label);
    });
    majBouton();
  }

  const sourceChoisie = () => [...document.querySelectorAll("#choix-source input:checked")].map(i => i.value);
  function majBouton() { $("btn-commencer").disabled = sourceChoisie().length === 0; }

  // Les phrases entières ne tiennent pas sur une carte : on garde les mots courts.
  function motsUtilisables(mots, t) {
    return mots.filter(m => {
      if (m.jp.length > 6 || m.fr.length > 26 || /[。？]/.test(m.jp)) return false;
      if (t === "lecture") return m.jp !== m.kana && /[一-龯]/.test(m.jp);
      return true;
    });
  }

  function construirePaires(source, nombre) {
    let candidats;
    if (type === "kanji") {
      candidats = window.KANJI.filter(f => source.includes(f.id)).flatMap(f => f.kanji)
        .map(k => ({ a: k.k, aJp: true, b: k.sens, bJp: false, son: (k.kun[0] || k.on[0] || "").replace(/[()]/g, ""), fr: k.sens }));
    } else {
      const mots = window.VOCABULAIRE.filter(l => source.includes(String(l.lecon))).flatMap(l => motsUtilisables(l.mots, type));
      candidats = type === "lecture"
        ? mots.map(m => ({ a: m.jp, aJp: true, b: m.kana, bJp: true, son: m.kana, fr: m.fr }))
        : mots.map(m => ({ a: m.jp, aJp: true, b: m.fr, bJp: false, son: m.kana, fr: m.fr }));
    }
    // Pas deux cartes identiques sur le plateau (ex. deux mots qui se traduisent pareil).
    const vus = new Set();
    const choisies = [];
    for (const c of Commun.melanger(candidats)) {
      if (choisies.length >= nombre) break;
      if (vus.has(c.a) || vus.has(c.b)) continue;
      vus.add(c.a); vus.add(c.b);
      choisies.push(c);
    }
    return choisies.map((c, i) => ({ ...c, id: i }));
  }

  // --- Partie ---
  function commencer() {
    const source = sourceChoisie();
    opts = { audio: $("opt-audio").checked };
    if (type === "kanji") reglages.kanji = source; else reglages.vocab = source.map(Number);
    reglages.type = type;
    Commun.ecrire("memory-reglages", reglages);

    paires = construirePaires(source, Number(document.querySelector("input[name=paires]:checked").value));
    trouvees = 0; coups = 0; retournees = []; bloque = false;

    const cartes = Commun.melanger(paires.flatMap(p => [
      { paire: p.id, texte: p.a, jp: p.aJp },
      { paire: p.id, texte: p.b, jp: p.bJp }
    ]));

    const plateau = $("plateau");
    plateau.innerHTML = "";
    plateau.className = "plateau n" + cartes.length;
    cartes.forEach(c => {
      const el = document.createElement("button");
      el.className = "memo";
      el.dataset.paire = c.paire;
      el.innerHTML = `<div class="memo-int"><div class="memo-dos"><span class="jp">遊</span></div><div class="memo-face"><span></span></div></div>`;
      const span = el.querySelector(".memo-face span");
      span.textContent = c.texte;
      const n = c.texte.length;
      const taille = c.jp ? (n > 6 ? " long" : n > 3 ? " moyen" : "") : (n > 12 ? " long" : "");
      span.className = (c.jp ? "jp" : "fr") + taille;
      el.addEventListener("click", () => retourner(el));
      plateau.appendChild(el);
    });

    majTableau();
    clearInterval(chrono);
    debut = Date.now();
    chrono = setInterval(majTemps, 500);
    majTemps();
    afficher("jeu");
  }

  function retourner(el) {
    if (bloque || el.classList.contains("visible") || el.classList.contains("trouvee")) return;
    el.classList.add("visible");
    retournees.push(el);
    if (retournees.length < 2) return;

    coups += 1;
    const [x, y] = retournees;
    if (x.dataset.paire === y.dataset.paire) {
      retournees = [];
      trouvees += 1;
      setTimeout(() => { x.classList.add("trouvee"); y.classList.add("trouvee"); }, 250);
      const p = paires[Number(x.dataset.paire)];
      if (opts.audio) Commun.prononcer(p.son);
      majTableau();
      if (trouvees === paires.length) setTimeout(terminer, 900);
    } else {
      bloque = true;
      setTimeout(() => {
        x.classList.add("rate"); y.classList.add("rate");
      }, 300);
      setTimeout(() => {
        x.classList.remove("visible", "rate"); y.classList.remove("visible", "rate");
        retournees = [];
        bloque = false;
      }, 1100);
      majTableau();
    }
  }

  function majTableau() {
    $("txt-paires").textContent = `${trouvees} / ${paires.length}`;
    $("txt-coups").textContent = coups;
  }

  const formatTemps = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  function majTemps() { $("txt-temps").textContent = formatTemps(Math.floor((Date.now() - debut) / 1000)); }

  function terminer() {
    clearInterval(chrono);
    const secondes = Math.floor((Date.now() - debut) / 1000);
    const cle = `${type}-${paires.length}`;
    const ancien = records[cle];
    const nouveau = !ancien || coups < ancien.coups || (coups === ancien.coups && secondes < ancien.secondes);
    if (nouveau) { records[cle] = { coups, secondes }; Commun.ecrire("memory-records", records); }

    afficher("resultat");
    $("score").textContent = `${coups} coups`;
    const parfait = coups === paires.length;
    $("txt-resultat").textContent =
      `${paires.length} paires en ${formatTemps(secondes)}. ` +
      (parfait ? "Sans une seule erreur, incroyable ! 完璧！" :
       nouveau && ancien ? "Nouveau record ! 🎉" :
       ancien ? `Ton record pour ce jeu : ${ancien.coups} coups.` :
       "よくできました！");

    const liste = $("liste-paires");
    liste.innerHTML = "";
    paires.forEach(p => {
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = type === "lecture" ? `${p.a}  ${p.b}` : p.a;
      li.children[1].textContent = p.fr;
      liste.appendChild(li);
    });
  }

  function afficher(ecran) {
    ["reglages", "jeu", "resultat"].forEach(e => $("ecran-" + e).classList.toggle("cache", e !== ecran));
    $("lien-reglages").classList.toggle("cache", ecran === "reglages");
    if (ecran === "reglages") clearInterval(chrono);
  }

  // --- Événements ---
  document.querySelectorAll("input[name=type]").forEach(i => i.addEventListener("change", construireSource));
  $("choix-source").addEventListener("change", majBouton);
  $("btn-commencer").addEventListener("click", commencer);
  $("btn-rejouer").addEventListener("click", commencer);
  $("lien-reglages").addEventListener("click", e => { e.preventDefault(); afficher("reglages"); });

  if (!Commun.audioDisponible()) $("opt-audio").closest("label").classList.add("cache");
  const radio = document.querySelector(`input[name=type][value=${reglages.type}]`);
  if (radio) radio.checked = true;
  construireSource();
})();
