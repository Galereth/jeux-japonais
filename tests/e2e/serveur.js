// Petit serveur de fichiers statiques pour les tests de bout en bout (aucune dépendance).
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const RACINE = path.join(__dirname, "..", "..");
const PORT = Number(process.env.PORT || 4173);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".md": "text/plain; charset=utf-8" };

http.createServer((req, res) => {
  let chemin = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (chemin.endsWith("/")) chemin += "index.html";
  const fichier = path.join(RACINE, path.normalize(chemin));
  if (!fichier.startsWith(RACINE)) { res.writeHead(403); return res.end(); }
  fs.readFile(fichier, (err, contenu) => {
    if (err) { res.writeHead(404); return res.end("Introuvable"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(fichier)] || "application/octet-stream" });
    res.end(contenu);
  });
}).listen(PORT, () => console.log(`Serveur de test sur http://localhost:${PORT}`));
