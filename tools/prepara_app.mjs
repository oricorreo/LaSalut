// Copia la web a l'app Android (app/www) i hi afegeix el pont amb la veu del sistema.
// Ús (des de app/): npm run sync
import fs from 'node:fs';
import path from 'node:path';

const arrel = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const web = path.join(arrel, 'web');
const www = path.join(arrel, 'app', 'www');

fs.rmSync(www, {recursive: true, force: true});
fs.cpSync(web, www, {recursive: true, filter: f => !/LEEME\.md$|sw\.js$/.test(f)});

const p = path.join(www, 'index.html');
const h = fs.readFileSync(p, 'utf8');
const nou = h.replace('<script>\n{\nconst S=', '<script src="app.js"></script>\n<script>\n{\nconst S=');
if (nou === h) throw new Error("No he trobat on posar app.js a index.html");
fs.writeFileSync(p, nou);
console.log('app/www preparat');
