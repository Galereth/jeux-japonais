// Dessin d'une famille tirée par Logique.genererFamille (jeu « Décrire ma famille » et révision du jour).
// Pas de nom sous les personnages (ce serait la réponse) : seulement l'âge des enfants et « 私 ».
(function (racine) {
  const EMOJI = {
    "grand-pere": "👴", "grand-mere": "👵", pere: "👨", mere: "👩",
    "grand-frere": "👦", "petit-frere": "👦", "grande-soeur": "👧", "petite-soeur": "👧"
  };
  // Les plus âgés sont dessinés un peu plus grands.
  const taille = age => Math.min(3.1, 1.7 + age * 0.07).toFixed(2) + "rem";

  function personne(emoji, legende, classe = "", age = null) {
    const style = age === null ? "" : ` style="font-size:${taille(age)}"`;
    return `<div class="membre ${classe}"><span class="emoji"${style}>${emoji}</span><span class="legende">${legende}</span></div>`;
  }

  function html(f) {
    const rangees = [];
    if (f.grandsParents.length) rangees.push(f.grandsParents.map(id => personne(EMOJI[id], "")).join(""));
    rangees.push(personne(EMOJI.pere, "") + personne(EMOJI.mere, ""));
    const enfants = [...f.fratrie.map(x => ({ ...x, moi: false })), { id: "moi", age: f.ageMoi, moi: true }]
      .sort((a, b) => b.age - a.age)
      .map(x => x.moi
        ? personne("🧒", `<b class="jp">私</b> ${x.age} ans`, "moi", x.age)
        : personne(EMOJI[x.id], `${x.age} ans`, "", x.age));
    rangees.push(enfants.join(""));
    const animaux = f.animal ? `<div class="rangee-famille animaux">${Array(f.animal.n).fill(`<span class="emoji">${f.animal.emoji}</span>`).join("")}</div>` : "";
    return `<div class="dessin-famille" data-sans-furigana>
        ${rangees.map(r => `<div class="rangee-famille">${r}</div>`).join("")}
        ${animaux}
      </div>`;
  }

  racine.DessinFamille = { html };
})(window);
