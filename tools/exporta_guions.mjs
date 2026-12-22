// Extreu el text de cada parada de web/index.html i el prepara per a la veu.
// Ús: node tools/exporta_guions.mjs   → escriu guions/<codi>.txt
import fs from 'node:fs';
import path from 'node:path';

const arrel = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(arrel, 'web/index.html'), 'utf8');
const m = html.match(/const S=(\[[\s\S]*?\n\]);\nconst by=/);
if (!m) throw new Error("No trobo la llista S a web/index.html");
const S = Function('return ' + m[1])();

const ORD = ['', 'primer', 'segon', 'tercer', 'quart', 'cinquè', 'sisè', 'setè', 'vuitè', 'novè', 'desè', 'onzè', 'dotzè', 'tretzè', 'catorzè', 'quinzè', 'setzè', 'dissetè', 'divuitè', 'dinovè', 'vintè'];
const CARD = ['', 'u', 'dos', 'tres', 'quatre', 'cinc', 'sis', 'set', 'vuit', 'nou', 'deu', 'onze', 'dotze', 'tretze', 'catorze', 'quinze', 'setze', 'disset', 'divuit', 'dinou', 'vint', 'vint-i-u'];
const romà = r => { const v = {I: 1, V: 5, X: 10, L: 50}; let n = 0; for (let i = 0; i < r.length; i++) { const a = v[r[i]], b = v[r[i + 1]] || 0; n += a < b ? -a : a; } return n; };
const segle = r => { const n = romà(r); return n <= 10 ? ORD[n] : CARD[n]; };

function perVeu(t) {
  return t
    .replace(/<[^>]+>/g, '')
    .replace(/ΜΡ ΘΥ|MP θY/g, 'mi, ro, theta, ípsilon')
    .replace(/\b(segles?) ([IVXL]+)(?:\s*[-–]\s*|\s+i\s+)([IVXL]+)\b/g, (_, s, a, b) => `${s} ${segle(a)} i ${segle(b)}`)
    .replace(/\b(segles?) ([IVXL]+)\b/g, (_, s, r) => `${s} ${segle(r)}`)
    .replace(/\bIsabel II\b/g, 'Isabel segona')
    .replace(/\b(Pius|Climent|Borrell|Gregori|Lleó|Joan|Pau) ([IVXL]+)\b/g, (_, n, r) => `${n} ${ORD[romà(r)]}`)
    .replace(/(\d{3,4})\s*[–-]\s*(\d{3,4})/g, '$1 a $2')
    .replace(/(\d)\.(\d{3})\b/g, '$1$2')
    .replace(/\bDr\.\s*/g, 'doctor ')
    .replace(/\bmn\.\s*/g, 'mossèn ')
    .replace(/\bst\.\s*/g, 'sant ')
    .replace(/\bINRI\b/g, 'I, N, R, I')
    .replace(/93 725 13 82/g, '93, 725, 13, 82')
    .replace(/[«»"]/g, '')
    .replace(/\s+·\s+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}
const frase = t => /[.!?:;]$/.test(t) ? t : t + '.';

fs.mkdirSync(path.join(arrel, 'guions'), {recursive: true});
for (const s of S) {
  const parts = [`${s.t}.`];
  for (const p of s.p || []) parts.push(p);
  for (const li of s.ul || []) parts.push(frase(li));
  if (s.q) parts.push(frase(s.q));
  for (const p of s.p2 || []) parts.push(p);
  const text = parts.map(perVeu).join('\n\n') + '\n';
  fs.writeFileSync(path.join(arrel, 'guions', s.c.replace('.', '-') + '.txt'), text);
}
console.log(`${S.length} guions escrits a guions/`);
