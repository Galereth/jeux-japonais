// Charge un fichier de données du site (qui remplit window.XXX) dans Node.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const RACINE = path.join(__dirname, "..", "..");

function chargerDonnees(fichier) {
  const contexte = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(RACINE, fichier), "utf8"), contexte, { filename: fichier });
  return contexte.window;
}

// Hasard prévisible pour les tests.
function hasardFixe(graine = 42) {
  let x = graine;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

module.exports = { chargerDonnees, hasardFixe, RACINE };
