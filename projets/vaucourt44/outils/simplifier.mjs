// Réduit un maillage en gardant coutures de texture et relief. Appelé par modeles.py : entrée/sortie binaires.
import { MeshoptSimplifier as S } from 'meshoptimizer'; import fs from 'fs';
await S.ready; S.useExperimentalFeatures = true; const [f, nv, ni, cible, err] = process.argv.slice(2); const b = fs.readFileSync(f), N = +nv, I = +ni;
const P = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + N * 12)), A = new Float32Array(b.buffer.slice(b.byteOffset + N * 12, b.byteOffset + N * 32)), X = new Uint32Array(b.buffer.slice(b.byteOffset + N * 32, b.byteOffset + N * 32 + I * 4));
let [r, e] = S.simplifyWithAttributes(X, P, 3, A, 5, [.35, .35, .35, .6, .6], null, Math.floor(+cible) * 3, +err, []);
fs.writeFileSync(f + '.o', Buffer.from(r.buffer, r.byteOffset, r.byteLength)); console.log(f.split('/').pop(), I / 3, '→', r.length / 3, 'écart', e.toFixed(4));
