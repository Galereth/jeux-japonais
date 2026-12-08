// Dessin pour « Décrire le physique » : une silhouette grise « moyenne » à gauche, la personne à droite,
// avec un seul trait exagéré (cheveux longs, grands yeux, long cou, petite taille…), entouré de rouge.
(function (racine) {
  const NORMAL = { cheveux: "moyens", yeux: 1, oreilles: 1, bouche: 1, nez: 1, mains: 1, visage: 1, cou: 36, jambes: 142, taille: 1 };
  const COULEURS = { peau: "#f3d6bc", cheveux: "#4a3426", haut: "#d98b6f", bas: "#5b6b8c", chaussures: "#3a3430", traits: "#2a2622", bouche: "#9c3b35" };
  const GRIS = { peau: "#d9d4cc", cheveux: "#a8a097", haut: "#c4bdb3", bas: "#b3aca2", chaussures: "#9b948a", traits: "#8b847a", bouche: "#a39c92" };

  // Agrandir / réduire un élément autour de son centre.
  const echelle = (k, cx, cy, contenu) => k === 1 ? contenu : `<g transform="translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})">${contenu}</g>`;

  // Un personnage. p : paramètres (NORMAL modifié), c : couleurs, trait : partie à entourer (ou null).
  function personnage(p, c, trait) {
    // Les grandes parties (cheveux, cou, jambes, visage) ont leur contour en rouge ;
    // les petites (yeux, oreilles, nez, bouche, mains) un cercle rouge de taille fixe autour.
    const t = partie => trait === partie && ["髪", "首", "足", "顔"].includes(partie) ? ' class="trait"' : "";
    const anneau = (partie, cx, cy, r, k = 1) => trait === partie ? `<circle class="anneau" cx="${cx}" cy="${cy}" r="${r * Math.max(1, k)}"/>` : "";
    const dy = NORMAL.jambes - p.jambes;          // le haut du corps monte quand les jambes s'allongent
    const dyTete = dy - (p.cou - NORMAL.cou);      // la tête monte encore si le cou s'allonge
    const meches = p.cheveux === "courts" ? "" : (() => {
      const h = p.cheveux === "longs" ? 190 : 86;
      return `<rect${t("髪")} x="114" y="92" width="24" height="${h}" rx="11" fill="${c.cheveux}"/>
        <rect${t("髪")} x="222" y="92" width="24" height="${h}" rx="11" fill="${c.cheveux}"/>`;
    })();
    const tete = echelle(p.visage, 180, 112, `
      ${meches}
      ${echelle(p.oreilles, 121, 118, `<ellipse${t("耳")} cx="121" cy="118" rx="9" ry="13" fill="${c.peau}"/>`)}
      ${echelle(p.oreilles, 239, 118, `<ellipse${t("耳")} cx="239" cy="118" rx="9" ry="13" fill="${c.peau}"/>`)}
      <circle${t("顔")} cx="180" cy="112" r="56" fill="${c.peau}"/>
      <path${t("髪")} d="M122 108 Q120 46 180 44 Q240 46 238 108 Q222 76 180 78 Q138 76 122 108 Z" fill="${c.cheveux}"/>
      <path d="M151 96 Q160 91 169 96 M191 96 Q200 91 209 96" fill="none" stroke="${c.cheveux}" stroke-width="2.5" stroke-linecap="round"/>
      ${echelle(p.yeux, 160, 110, `<ellipse${t("目")} cx="160" cy="110" rx="5.5" ry="7.5" fill="${c.traits}"/>`)}
      ${echelle(p.yeux, 200, 110, `<ellipse${t("目")} cx="200" cy="110" rx="5.5" ry="7.5" fill="${c.traits}"/>`)}
      ${echelle(p.nez, 181, 124, `<path${t("鼻")} d="M180 116 Q175 128 180 130 Q184 131 186 128" fill="none" stroke="#c99a7e" stroke-width="2.5" stroke-linecap="round"/>`)}
      ${echelle(p.bouche, 180, 148, `<path${t("口")} d="M164 142 Q180 162 196 142 Z" fill="${c.bouche}"/>`)}
      ${anneau("目", 160, 110, 13, p.yeux)}${anneau("目", 200, 110, 13, p.yeux)}
      ${anneau("耳", 121, 118, 19, p.oreilles)}${anneau("耳", 239, 118, 19, p.oreilles)}
      ${anneau("鼻", 181, 125, 14, p.nez)}${anneau("口", 180, 150, 20, p.bouche)}`);
    const corps = `
      <rect${t("首")} x="168" y="${158 + dyTete - dy}" width="24" height="${p.cou + 4}" rx="6" fill="${c.peau}"/>
      <rect x="114" y="196" width="18" height="118" rx="9" fill="${c.peau}"/>
      <rect x="228" y="196" width="18" height="118" rx="9" fill="${c.peau}"/>
      ${echelle(p.mains, 123, 322, `<circle${t("手")} cx="123" cy="322" r="13" fill="${c.peau}"/>`)}
      ${echelle(p.mains, 237, 322, `<circle${t("手")} cx="237" cy="322" r="13" fill="${c.peau}"/>`)}
      <rect x="111" y="190" width="24" height="56" rx="11" fill="${c.haut}"/>
      <rect x="225" y="190" width="24" height="56" rx="11" fill="${c.haut}"/>
      <rect x="134" y="186" width="92" height="140" rx="18" fill="${c.haut}"/>
      <g transform="translate(0 ${dyTete - dy})">${tete}</g>
      ${anneau("手", 123, 322, 24, p.mains)}${anneau("手", 237, 322, 24, p.mains)}`;
    const jambes = `
      <rect${t("足")} x="150" y="${318 + dy}" width="22" height="${p.jambes}" rx="9" fill="${c.bas}"/>
      <rect${t("足")} x="188" y="${318 + dy}" width="22" height="${p.jambes}" rx="9" fill="${c.bas}"/>
      <ellipse cx="156" cy="468" rx="21" ry="10" fill="${c.chaussures}"/>
      <ellipse cx="204" cy="468" rx="21" ry="10" fill="${c.chaussures}"/>`;
    return echelle(p.taille, 180, 478, `${jambes}<g transform="translate(0 ${dy})">${corps}</g>`);
  }

  // trait : un élément de window.PHYSIQUE.traits ; nom : le nom affiché sous la personne (« Ta mère »).
  function svg(trait, nom) {
    const p = { ...NORMAL, ...trait.dessin };
    const entoure = trait.partie === "背" ? null : trait.partie;
    const echapper = s => String(s).replace(/[&<>"]/g, x => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[x]));
    return `<svg class="physique" viewBox="70 -70 560 590" role="img" aria-label="Personnage" data-trait="${trait.partie}:${trait.adj}" data-sans-furigana>
      <line x1="70" y1="480" x2="630" y2="480" stroke="#d8cfc0" stroke-width="2"/>
      <g opacity=".75">${personnage(NORMAL, GRIS, null)}</g>
      <g transform="translate(330 0)">${personnage(p, COULEURS, entoure)}</g>
      <text x="180" y="508" class="legende">En moyenne</text>
      <text x="510" y="508" class="legende nom">${echapper(nom)}</text>
    </svg>`;
  }

  racine.DessinPhysique = { svg };
})(window);
