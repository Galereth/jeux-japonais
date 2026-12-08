// Furigana automatiques : tout mot qui contient un kanji pas encore étudié (hors des fiches kanji)
// reçoit sa lecture sous le kanji (<ruby>). Les lectures viennent des données des cours.
//
// - Les kanji « connus » sont ceux de data/kanji.js.
// - Le lexique (mot → lecture) est construit à partir de toutes les données chargées dans la page.
// - Une zone marquée data-sans-furigana n'est pas annotée (exercices où la lecture est la réponse).
// - Le bouton « ふりがな » de l'en-tête permet de les masquer ; le choix est gardé dans le navigateur.
(function (racine) {
  const KANJI_RE = /[一-龯々]/;
  const KANA_RE = /^[ぁ-ヿ・ー]$/;

  function kanjiConnus(win) {
    return new Set((win.KANJI || []).flatMap(f => f.kanji.map(k => k.k)));
  }

  // Vrai si le mot contient au moins un kanji qui n'est pas dans les fiches.
  function aKanjiInconnu(mot, connus) {
    return [...mot].some(c => KANJI_RE.test(c) && !connus.has(c));
  }

  // Lexique mot → lecture, à partir de toutes les données des cours présentes.
  function construireLexique(win) {
    const entrees = [];
    const ajouter = (jp, kana) => { if (jp && kana && jp !== kana && KANJI_RE.test(jp)) entrees.push([jp, kana]); };
    // Adjectif en い : on ajoute aussi le radical (煩くて, 煩くない → 煩 = うるさ).
    const ajouterAdjectif = a => {
      ajouter(a.jp, a.kana);
      if (a.type === "i" && a.jp.endsWith("い") && a.kana.endsWith("い")) ajouter(a.jp.slice(0, -1), a.kana.slice(0, -1));
    };
    for (const l of win.VOCABULAIRE || []) for (const m of l.mots) {
      for (const [jp, kana] of [[m.jp, m.kana]]) {
        // « なな・しち » : on garde la première lecture.
        ajouter(jp, kana.split("・")[0]);
      }
    }
    for (const l of win.ADJECTIFS || []) {
      l.adjectifs.forEach(ajouterAdjectif);
      for (const s of l.sujets || []) ajouter(s.jp, s.kana);
      for (const n of l.noms || []) ajouter(n.jp, n.kana);
      for (const x of l.personnes || []) ajouter(x.jp, x.kana);
    }
    for (const m of win.FAMILLE || []) { ajouter(m.moi.jp, m.moi.kana); ajouter(m.vous.jp, m.vous.kana); }
    for (const c of win.COMPTEURS || []) {
      for (const x of c.choses) ajouter(x.jp, x.kana);
      c.lectures.forEach((l, i) => win.CHIFFRES && ajouter(win.CHIFFRES[i][0] + c.k, l));
      ajouter("何" + c.k, c.question);
    }
    if (win.INTERROGATIFS) {
      for (const t of win.INTERROGATIFS.themes) ajouter(t.jp, t.kana);
      for (const n of Object.values(win.INTERROGATIFS.noms)) ajouter(n.jp, n.kana);
    }
    for (const p of win.CORPS || []) ajouter(p.jp, p.kana);
    for (const [jp, kana] of (win.PARTICULES && win.PARTICULES.mots) || []) ajouter(jp, kana);
    if (win.PHYSIQUE) {
      for (const t of win.PHYSIQUE.traits) ajouter(t.partie, t.kana);
      for (const [jp, kana] of Object.entries(win.PHYSIQUE.adjectifs)) ajouterAdjectif({ jp, kana, type: "i" });
    }
    for (const o of (win.DEMONSTRATIFS && win.DEMONSTRATIFS.objets) || []) ajouter(o.jp, o.kana);
    for (const p of (win.DEMONSTRATIFS && win.DEMONSTRATIFS.proprietaires) || []) ajouter(p.jp, p.kana);
    for (const f of win.KANJI || []) for (const k of f.kanji) for (const [mot, lecture] of k.ex) ajouter(mot, lecture);
    // Mots qui reviennent dans les consignes et les phrases d'exemple de plusieurs jeux.
    for (const [jp, kana] of COMPLEMENTS) ajouter(jp, kana);

    const connus = kanjiConnus(win);
    const lexique = new Map();
    for (const [jp, kana] of entrees) if (aKanjiInconnu(jp, connus) && !lexique.has(jp)) lexique.set(jp, kana);
    return lexique;
  }

  const COMPLEMENTS = [
    ["田中さん", "たなかさん"], ["田中", "たなか"], ["日本", "にほん"], ["東京", "とうきょう"], ["大阪", "おおさか"],
    ["京都", "きょうと"], ["奈良", "なら"], ["何", "なに"], ["一人っ子", "ひとりっこ"], ["何です", "なんです"], ["何の", "なんの"], ["家族", "かぞく"], ["中国", "ちゅうごく"],
    // Titres des jeux
    ["単語", "たんご"], ["文字", "もじ"], ["文法", "ぶんぽう"], ["漢字", "かんじ"], ["記憶", "きおく"], ["形容詞", "けいようし"], ["復習", "ふくしゅう"], ["遊", "ゆう"]
  ];

  // Découpe un mot en parties : le kana commun au début et à la fin reste hors furigana
  // (珍しい / めずらしい → 珍 + しい, お寺 / おてら → お + 寺).
  function decouper(jp, kana) {
    let debut = 0;
    while (debut < jp.length && debut < kana.length && jp[debut] === kana[debut] && KANA_RE.test(jp[debut])) debut++;
    let fin = 0;
    while (fin < jp.length - debut && fin < kana.length - debut
      && jp[jp.length - 1 - fin] === kana[kana.length - 1 - fin] && KANA_RE.test(jp[jp.length - 1 - fin])) fin++;
    return {
      avant: jp.slice(0, debut),
      kanji: jp.slice(debut, jp.length - fin),
      lecture: kana.slice(debut, kana.length - fin),
      apres: jp.slice(jp.length - fin)
    };
  }

  function echapper(t) {
    return t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  // Le texte, en HTML, avec <ruby> autour des mots du lexique (le plus long d'abord).
  function enHtml(texte, lexique) {
    if (!lexique.size || !KANJI_RE.test(texte)) return null;
    const mots = [...lexique.keys()].sort((a, b) => b.length - a.length);
    const re = new RegExp(mots.map(m => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
    let trouve = false;
    const html = echapper(texte).replace(re, mot => {
      trouve = true;
      const d = decouper(mot, lexique.get(mot));
      return `${d.avant}<ruby class="furi">${d.kanji}<rt>${d.lecture}</rt></ruby>${d.apres}`;
    });
    return trouve ? html : null;
  }

  // --- Dans la page ---
  const CLE = "jeux-japonais:furigana";
  // L'état est gardé en mémoire dans la page : le bouton marche même si le navigateur
  // refuse d'enregistrer le choix (navigation privée…). L'enregistrement sert seulement à le retrouver.
  let etatActif = true;
  try { etatActif = localStorage.getItem(CLE) !== "non"; } catch (e) { /* on garde true */ }
  function actif() { return etatActif; }
  function changer() {
    etatActif = !etatActif;
    try { localStorage.setItem(CLE, etatActif ? "oui" : "non"); } catch (e) { /* choix non gardé, tant pis */ }
  }

  function annoter(racineDom, lexique) {
    const marcheur = document.createTreeWalker(racineDom, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentElement;
        if (!p || !KANJI_RE.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        if (p.closest("ruby, script, style, textarea, input, [data-sans-furigana]")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const noeuds = [];
    while (marcheur.nextNode()) noeuds.push(marcheur.currentNode);
    for (const n of noeuds) {
      const html = enHtml(n.nodeValue, lexique);
      if (!html) continue;
      const span = document.createElement("span");
      span.className = "avec-furigana";
      span.innerHTML = html;
      n.replaceWith(span);
    }
  }

  // Retire les furigana (bouton « ふりがな » désactivé) : on remet le texte d'origine.
  function retirer(racineDom) {
    for (const span of racineDom.querySelectorAll("span.avec-furigana")) {
      span.querySelectorAll("rt").forEach(rt => rt.remove());
      span.replaceWith(document.createTextNode(span.textContent));
    }
  }

  function demarrer() {
    const lexique = construireLexique(window);
    let enCours = false;
    const observateur = new MutationObserver(() => {
      if (enCours || !actif()) return;
      enCours = true;
      annoter(document.body, lexique);
      enCours = false;
    });
    const appliquer = () => {
      enCours = true;
      // Double sécurité : la classe masque aussi les lectures par le style, si jamais il en restait.
      document.body.classList.toggle("sans-furigana", !actif());
      if (actif()) annoter(document.body, lexique); else retirer(document.body);
      enCours = false;
    };

    // Bouton dans l'en-tête de chaque jeu.
    const entete = document.querySelector("header.entete");
    if (entete) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bouton-furigana";
      b.title = "Afficher ou masquer la lecture des kanji pas encore étudiés";
      const maj = () => { b.innerHTML = `<span class="jp">ふりがな</span> ${actif() ? "✓" : "✗"}`; b.setAttribute("aria-pressed", actif()); };
      maj();
      b.addEventListener("click", () => {
        changer();
        maj();
        appliquer();
      });
      entete.insertBefore(b, entete.children[1] || null);
    }

    appliquer();
    observateur.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // Pour les tests : kanji inconnus restés sans furigana dans une zone (hors zones exclues).
  function kanjiSansFurigana(racineDom) {
    const connus = kanjiConnus(window);
    const restes = [];
    const marcheur = document.createTreeWalker(racineDom, NodeFilter.SHOW_TEXT);
    while (marcheur.nextNode()) {
      const n = marcheur.currentNode, p = n.parentElement;
      if (!p || p.closest("ruby, script, style, [data-sans-furigana], .cache") || p.offsetParent === null) continue;
      for (const c of n.nodeValue) if (KANJI_RE.test(c) && !connus.has(c)) restes.push(c + " dans « " + n.nodeValue.trim().slice(0, 30) + " »");
    }
    return restes;
  }

  const Furigana = { kanjiConnus, aKanjiInconnu, construireLexique, decouper, enHtml, kanjiSansFurigana };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Furigana;
  } else {
    racine.Furigana = Furigana;
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
    else demarrer();
  }
})(typeof window !== "undefined" ? window : globalThis);
