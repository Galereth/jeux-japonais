# Jeux de japonais

Petits jeux pour réviser le vocabulaire et les kanji de mes cours de japonais, leçon par leçon.

## Utiliser le site

Ouvrir `index.html` dans un navigateur (double-clic) : aucun serveur ni installation nécessaire.
Une fois le dépôt sur GitHub, on peut l'activer avec **GitHub Pages** (Settings → Pages → branche `main`) pour l'avoir en ligne.

## Jeux

- **Flashcards** (`jeux/flashcards/`) : vocabulaire des leçons 1 à 3, dans les deux sens, avec prononciation audio.
  Les mots ratés reviennent dans la série et sont proposés en priorité les fois suivantes (progression gardée dans le navigateur).

- **Quiz de kana** (`jeux/quiz-kana/`) : hiragana et/ou katakana — kana de base, avec ゛/゜, combinés.
  Trois modes : kana → rōmaji en QCM, kana → rōmaji à taper (shi/si, tsu/tu… acceptés), rōmaji → kana en QCM.

- **Quiz de kanji** (`jeux/quiz-kanji/`) : les 44 kanji des fiches kanji des leçons 1 à 3, fiche par fiche.
  Modes : kanji → sens, kanji → lecture, sens → kanji, ou un mélange. Après chaque réponse, la fiche du kanji
  (lectures kun/on, sens, mots d'exemple) s'affiche.

- **Memory** (`jeux/memory/`) : retrouver les paires — mot japonais ↔ français, mot en kanji ↔ lecture en kana,
  ou kanji ↔ sens. 6, 8 ou 10 paires, avec coups, chrono et record gardé dans le navigateur.

## Organisation

```
index.html            page d'accueil
css/style.css         style commun
js/commun.js          audio japonais, mélange, sauvegarde
data/vocabulaire.js   vocabulaire des fiches de cours, rangé par leçon
data/kana.js          hiragana et katakana, rangés par groupe
data/kanji.js         kanji des fiches de cours (lectures, sens, exemples)
jeux/<nom-du-jeu>/    un dossier par jeu
```

## Ajouter une leçon

Dans `data/vocabulaire.js`, ajouter un bloc :

```js
{
  lecon: 4,
  titre: "Leçon 4 — …",
  mots: [
    { jp: "猫", kana: "ねこ", fr: "Chat" },
  ]
}
```

Tous les jeux le prennent en compte automatiquement.
