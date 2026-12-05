// Dessin du personnage pour le jeu « Le corps humain » (et la révision du jour).
// Chaque partie cliquable porte data-partie (plusieurs parties séparées par des espaces :
// le haut des cheveux est à la fois 頭 et 髪). Chaque partie a aussi une pastille reliée par un trait.
(function (racine) {
  const PEAU = "#f3d6bc", CHEVEUX = "#4a3426", HAUT = "#d98b6f", BAS = "#5b6b8c", CHAUSSURES = "#3a3430";
  const X_PASTILLE = { g: 36, d: 324 };
  const echapper = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Le corps, dessiné du fond vers l'avant (le dernier élément touché l'emporte au clic).
  const CORPS = `
    <g class="dessin">
      <rect data-partie="髪" x="114" y="92" width="24" height="86" rx="11" fill="${CHEVEUX}"/>
      <rect data-partie="髪" x="222" y="92" width="24" height="86" rx="11" fill="${CHEVEUX}"/>
      <rect data-partie="足" x="150" y="318" width="22" height="142" rx="9" fill="${BAS}"/>
      <rect data-partie="足" x="188" y="318" width="22" height="142" rx="9" fill="${BAS}"/>
      <ellipse data-partie="足" cx="156" cy="468" rx="21" ry="10" fill="${CHAUSSURES}"/>
      <ellipse data-partie="足" cx="204" cy="468" rx="21" ry="10" fill="${CHAUSSURES}"/>
      <rect data-partie="手" x="114" y="196" width="18" height="118" rx="9" fill="${PEAU}"/>
      <rect data-partie="手" x="228" y="196" width="18" height="118" rx="9" fill="${PEAU}"/>
      <circle data-partie="手" cx="123" cy="322" r="13" fill="${PEAU}"/>
      <circle data-partie="手" cx="237" cy="322" r="13" fill="${PEAU}"/>
      <rect data-partie="首" x="168" y="158" width="24" height="36" rx="6" fill="${PEAU}"/>
      <rect data-partie="手" x="111" y="190" width="24" height="56" rx="11" fill="${HAUT}"/>
      <rect data-partie="手" x="225" y="190" width="24" height="56" rx="11" fill="${HAUT}"/>
      <rect data-partie="お腹" x="134" y="186" width="92" height="140" rx="18" fill="${HAUT}"/>
      <path d="M168 186 L180 200 L192 186" fill="none" stroke="#b86d55" stroke-width="2"/>
      <circle cx="180" cy="292" r="2.5" fill="#b86d55"/>
      <ellipse data-partie="耳" cx="121" cy="118" rx="9" ry="13" fill="${PEAU}"/>
      <ellipse data-partie="耳" cx="239" cy="118" rx="9" ry="13" fill="${PEAU}"/>
      <circle data-partie="顔" cx="180" cy="112" r="56" fill="${PEAU}"/>
      <path data-partie="頭 髪" d="M122 108 Q120 46 180 44 Q240 46 238 108 Q222 76 180 78 Q138 76 122 108 Z" fill="${CHEVEUX}"/>
      <circle cx="146" cy="134" r="8" fill="#f2b8a8" opacity=".6"/>
      <circle cx="214" cy="134" r="8" fill="#f2b8a8" opacity=".6"/>
      <path d="M151 96 Q160 91 169 96 M191 96 Q200 91 209 96" fill="none" stroke="${CHEVEUX}" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="160" cy="110" rx="5.5" ry="7.5" fill="#2a2622"/>
      <ellipse cx="200" cy="110" rx="5.5" ry="7.5" fill="#2a2622"/>
      <circle data-partie="目" cx="160" cy="110" r="11" fill="transparent"/>
      <circle data-partie="目" cx="200" cy="110" r="11" fill="transparent"/>
      <path d="M180 116 Q175 128 180 130 Q184 131 186 128" fill="none" stroke="#c99a7e" stroke-width="2.5" stroke-linecap="round"/>
      <circle data-partie="鼻" cx="181" cy="124" r="8" fill="transparent"/>
      <path data-partie="口" d="M164 142 Q180 168 196 142 Z" fill="#9c3b35"/>
      <path data-partie="歯" d="M166 142.5 L194 142.5 L192 148 L168 148 Z" fill="#fff"/>
    </g>`;

  // options : pastilles ("toutes" ou liste de mots), marque (mot à mettre en avant avec « ? »),
  // etats ({ mot: "bon" | "mauvais" } : ces pastilles affichent leur mot), parties (window.CORPS).
  function svg(options) {
    const { parties, pastilles = "toutes", marque = null, etats = {} } = options;
    const visibles = pastilles === "toutes" ? parties : parties.filter(p => pastilles.includes(p.jp));
    const reperes = visibles.map(p => {
      const [cx, cy] = p.cible;
      const px = X_PASTILLE[p.pastille[0]], py = p.pastille[1];
      const etat = etats[p.jp] || (p.jp === marque ? "marque" : "");
      const texte = etats[p.jp] ? p.jp : p.jp === marque ? "?" : "";
      const taille = texte.length > 1 ? 11 : 15;
      return `<g class="repere ${etat}" data-partie="${echapper(p.jp)}">
          <line x1="${px}" y1="${py}" x2="${cx}" y2="${cy}"/>
          <circle class="point" cx="${cx}" cy="${cy}" r="3.5"/>
          <circle class="zone" cx="${px}" cy="${py}" r="21"/>
          <circle class="pastille" cx="${px}" cy="${py}" r="15"/>
          <text x="${px}" y="${py}" font-size="${taille}">${echapper(texte)}</text>
        </g>`;
    }).join("");
    return `<svg class="corps" viewBox="0 0 360 500" role="img" aria-label="Personnage" data-sans-furigana>${CORPS}${reperes}</svg>`;
  }

  // Parties désignées par l'élément cliqué (liste vide si rien).
  function partiesDe(element) {
    const el = element && element.closest && element.closest("[data-partie]");
    return el ? el.dataset.partie.split(" ") : [];
  }

  racine.DessinCorps = { svg, partiesDe };
})(window);
