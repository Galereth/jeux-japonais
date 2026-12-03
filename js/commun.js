// Outils partagés par tous les jeux.
const Commun = (() => {
  // --- Prononciation japonaise (synthèse vocale du navigateur) ---
  let voixJaponaise = null;
  function chargerVoix() {
    if (!("speechSynthesis" in window)) return;
    const voix = speechSynthesis.getVoices();
    voixJaponaise = voix.find(v => v.lang === "ja-JP") || voix.find(v => v.lang.startsWith("ja")) || null;
  }
  if ("speechSynthesis" in window) {
    chargerVoix();
    speechSynthesis.onvoiceschanged = chargerVoix;
  }

  function prononcer(texte) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    // On lit la version kana, en ne gardant que la première lecture (« なな・しち » → « なな »).
    const u = new SpeechSynthesisUtterance(texte.split("・")[0]);
    u.lang = "ja-JP";
    u.rate = 0.85;
    if (voixJaponaise) u.voice = voixJaponaise;
    speechSynthesis.speak(u);
  }

  function audioDisponible() {
    return "speechSynthesis" in window;
  }

  // --- Hasard ---
  function melanger(tableau) {
    const t = tableau.slice();
    for (let i = t.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [t[i], t[j]] = [t[j], t[i]];
    }
    return t;
  }

  // --- Sauvegarde locale (progression, réglages) ---
  const PREFIXE = "jeux-japonais:";
  function lire(cle, defaut) {
    try {
      const v = localStorage.getItem(PREFIXE + cle);
      return v === null ? defaut : JSON.parse(v);
    } catch (e) {
      return defaut;
    }
  }
  function ecrire(cle, valeur) {
    try {
      localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur));
    } catch (e) { /* stockage indisponible : on continue sans sauvegarder */ }
  }

  // --- Vocabulaire ---
  function motsDesLecons(numeros) {
    return (window.VOCABULAIRE || [])
      .filter(l => numeros.includes(l.lecon))
      .flatMap(l => l.mots.map(m => ({ ...m, lecon: l.lecon, id: l.lecon + "|" + m.jp + "|" + m.kana })));
  }

  return { prononcer, audioDisponible, melanger, lire, ecrire, motsDesLecons };
})();
