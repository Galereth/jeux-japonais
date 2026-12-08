# Jeux de japonais

Petits jeux pour réviser le vocabulaire et les kanji de mes cours de japonais, leçon par leçon.

## Utiliser le site

Ouvrir `index.html` dans un navigateur (double-clic) : aucun serveur ni installation nécessaire.
Une fois le dépôt sur GitHub, on peut l'activer avec **GitHub Pages** (Settings → Pages → branche `main`) pour l'avoir en ligne.

## Jeux

L'accueil range les jeux en trois dossiers : **Écriture** (kana, kanji), **Vocabulaire** (flashcards, memory,
compteurs, famille) et **Grammaire** (adjectifs, liaisons, どう / どんな, décrire une ville, décrire une personne).
Pour ranger un nouveau jeu, il suffit de mettre `data-dossier="…"` sur sa carte dans `index.html`.

- **Révision du jour** (`jeux/revision/`) : 10, 15 ou 25 questions tirées de tous les jeux (vocabulaire, kana, kanji,
  compteurs, famille, adjectifs, liaisons d'adjectifs, どう / どんな, décrire une ville), en commençant par ce qui est « à revoir ». Les résultats comptent aussi pour les jeux, et inversement.
  Série de jours d'affilée affichée sur l'accueil.

- **Flashcards** (`jeux/flashcards/`) : vocabulaire des leçons 1 à 3, dans les deux sens, avec prononciation audio.
  Les mots ratés reviennent dans la série et sont proposés en priorité les fois suivantes (progression gardée dans le navigateur).

- **Quiz de kana** (`jeux/quiz-kana/`) : hiragana et/ou katakana — kana de base, avec ゛/゜, combinés.
  Trois modes : kana → rōmaji en QCM, kana → rōmaji à taper (shi/si, tsu/tu… acceptés), rōmaji → kana en QCM.

- **Quiz de kanji** (`jeux/quiz-kanji/`) : les 44 kanji des fiches kanji des leçons 1 à 3, fiche par fiche.
  Modes : kanji → sens, kanji → lecture, sens → kanji, ou un mélange. Après chaque réponse, la fiche du kanji
  (lectures kun/on, sens, mots d'exemple) s'affiche.

- **Les nombres** (`jeux/nombres/`) : cours 5. Un nombre (8 000) → sa lecture (はっせん) ou ses kanji (八千),
  et l'inverse, ou à l'oreille ; jusqu'à 100, 10 000, ou avec 万. Uniquement des choix, rien à taper.
  Pièges : la lecture « régulière » fautive (はちせん, いちせん), 一百, le 十 oublié, une unité de travers.
- **Compteurs** (`jeux/compteurs/`) : 人, 匹, 頭, 羽 de 1 à 10, d'après les cours 13 et 14.
  Modes : « Combien y en a-t-il ? » (des emojis à compter), « Comment ça se lit ? » (avec des pièges
  comme さんひき ou いちひき), « Quel compteur ? ». Tableau de rappel intégré, lectures irrégulières mises en avant.
- **Le corps humain** (`jeux/corps/`) : cours 15. Un personnage dessiné (`js/corps-dessin.js`) avec une pastille
  par partie : montrer 目, 耳, 口, 手, 足… (pastille ou dessin), ou nommer la partie montrée. Chaque réponse donne une
  phrase du cours 15 (母は髪が長いです。). Aussi dans la révision du jour, avec le dessin.
- **La famille** (`jeux/famille/`) : 私の家族 / ご家族 — choisir entre la forme modeste (母, 兄…) et la forme polie
  (お母さん, お兄さん…) selon de qui on parle. Modes : « Ma famille ou la vôtre ? », « Qui est-ce ? », arbre généalogique.
- **Les adjectifs** (`jeux/adjectifs/`) : adjectifs des cours 9 et 10 (et leçon 3). い ou な ?, devant un nom
  (大きい町 / 静かな町 : な ou pas ?), forme négative
  en QCM (小さくないです, 静かじゃありません, いい → よくないです), ou à construire avec des étiquettes.
  Mode あまり : « Ce n'est pas tellement grand » → あまり大きくないです (あまり toujours avec le négatif).
  Les pièges du cours (きれい, 有名) reviennent plus souvent.
- **Relier deux adjectifs** (`jeux/liaisons/`) : cours 12. Même connotation → 〜くて / 〜で (ou そして en deux phrases),
  connotations opposées → 〜ですが. Modes : « Quelle liaison ? », la bonne phrase (4 choix), construire la phrase.
  Les connotations (+ / −) sont dans `data/adjectifs.js`.
- **Particules à trous** (`jeux/particules/`) : leçons 1 à 3. 47 phrases des cours (`data/particules.js`) avec
  un trou et leur traduction ; on choisit parmi les 6 particules (は, の, も, が, と, か), qui tournent à tour de rôle.
  [x] marque un trou possible, (x) une particule affichée mais jamais en trou (là où deux seraient correctes).
- **これ・それ・あれ** (`jeux/demonstratifs/`) : cours 6. Une scène avec deux personnages et un objet près de l'un,
  de l'autre ou au fond : choisir これ / それ / あれ, puis この / その / あの + nom (piège これ本), et répondre à
  « それは何ですか。 » (le point de vue change : それ ↔ これ).
- **どう ou どんな ?** (`jeux/interrogatifs/`) : cours 12. どう pour une opinion (日本はどうですか。), どんな + nom pour
  « quel genre de… » (京都はどんな町ですか。). Choisir la bonne question, puis la bonne réponse
  (deux adjectifs reliés pour どう, adjectif devant le nom pour どんな).
- **Dialogue どう・どんな** (`jeux/dialogue/`) : cours 12, suite de どう ou どんな. Une conversation de 4 répliques
  entre マリア et ヤニック (question → réponse avec deux adjectifs → question en retour → réponse), chaque réplique
  à choisir d'après l'intention affichée. Aussi dans la révision du jour.
- **Décrire le physique** (`jeux/physique/`) : cours 15. Une silhouette grise « moyenne » et la personne
  (« Ta mère », « M. Tanaka ») avec un trait exagéré et entouré (`js/physique-dessin.js`) : construire
  母は髪が長いです。 avec des étiquettes, ou choisir la phrase. Pièges : は / が inversés, l'adjectif
  contraire, お母さん pour sa propre famille, も.
- **Décrire ma famille** (`jeux/ma-famille/`) : cours 13 et 14. Une famille tirée au hasard et dessinée
  (`js/famille-dessin.js` : âges des enfants, 私 encadré, animaux) ; compléter son texte, un trou par phrase :
  私の家族は五人です。/ 父と母と兄と私です。/ 私は兄が一人と妹が二人います。/ 私は猫が二匹います。
  Les types de trous les plus ratés reviennent d'abord. Aussi dans la révision du jour, avec le dessin.
- **Décrire une ville** (`jeux/description/`) et **Décrire une personne** (`jeux/personne/`, leçon 3 :
  田中さんは優しくて、明るい人です。) : le même code (`jeux/description/description.js`, choisi par `data-domaine`),
  deux progressions séparées. Tout combiné en une phrase. Trois structures :
  奈良は静かで、小さい町です。 / パリは有名な町ですが、汚いです。 / パリは有名な町ですが、あまりきれいじゃありません。
  À construire avec des étiquettes ou à choisir parmi 4, avec les étapes du raisonnement après la réponse.
- **Memory** (`jeux/memory/`) : retrouver les paires — mot japonais ↔ français, mot en kanji ↔ lecture en kana,
  ou kanji ↔ sens. 6, 8 ou 10 paires, avec coups, chrono et record gardé dans le navigateur.

## Furigana

Les kanji qui ne font pas encore partie des fiches kanji (東京, 祖母, 煩い…) ont leur lecture affichée
**sous** le kanji, dans tous les jeux. Les lectures viennent des données des cours (`data/`).
Exception : là où la lecture est la réponse (三匹 → さんびき, memory « kanji ↔ lecture »), pas de furigana.
Le bouton « ふりがな » en haut de chaque jeu les masque ou les remet (choix gardé dans le navigateur).
Le code est dans `js/furigana.js` ; quand un kanji est ajouté aux fiches, il perd ses furigana automatiquement.

## Tests

Les tests tournent automatiquement sur GitHub à chaque envoi (onglet **Actions**).
En local, avec [Node.js](https://nodejs.org) installé :

```bash
npm test              # données + logique des jeux (aucune installation nécessaire)
npm install           # une seule fois, pour les tests de bout en bout
npx playwright install chromium
npm run test:e2e      # joue une partie de chaque jeu, sur ordinateur et téléphone
```

- `tests/unit/donnees.test.js` : vérifie les fichiers de `data/` (champs remplis, lectures en kana, pas de doublons…).
  **À lancer après avoir ajouté une leçon.**
- `tests/unit/logique.test.js` : la logique des jeux (`js/logique.js`).
- `tests/e2e/jeux.spec.js` : des parties complètes dans un vrai navigateur.

## Organisation

```
index.html            page d'accueil
css/style.css         style commun
js/logique.js         logique des jeux, sans affichage (testée)
js/commun.js          audio japonais, sauvegarde
js/furigana.js        furigana des kanji pas encore étudiés
data/vocabulaire.js   vocabulaire des fiches de cours, rangé par leçon
data/kana.js          hiragana et katakana, rangés par groupe
data/kanji.js         kanji des fiches de cours (lectures, sens, exemples)
data/compteurs.js     compteurs de la leçon 3 et ce qu'on compte avec
data/corps.js         parties du corps : place sur le dessin, phrase d'exemple
data/famille.js       membres de la famille (ma famille / votre famille), place dans l'arbre
data/adjectifs.js     adjectifs en い et en な
data/interrogatifs.js thèmes et noms pour どう / どんな
data/demonstratifs.js objets, personnages et propriétaires pour これ / それ / あれ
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

Tous les jeux le prennent en compte automatiquement. Lancer ensuite `npm test` pour vérifier qu'il n'y a pas de faute.
