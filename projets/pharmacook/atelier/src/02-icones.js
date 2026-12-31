/* =======================================================================
   ICÔNES — un seul dessin SVG par sujet, utilisé dans les tickets,
   au-dessus des ballons et sur les bacs. Boîte de 64 × 64.
   ======================================================================= */
const T0 = 'stroke="#16224A" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';
const petales = (n, r, d, c, rot) => Array.from({ length: n }, (_, i) =>
  '<ellipse cx="32" cy="' + (32 - d) + '" rx="' + r + '" ry="' + (r * 1.55) + '" fill="' + c + '" ' + T0 + ' transform="rotate(' + (i * 360 / n + (rot || 0)) + ' 32 32)"/>').join('');

const ICONES = {
  camomille: petales(9, 5.2, 17, '#FFFFFF') + '<circle cx="32" cy="32" r="10" fill="#FFC42E" ' + T0 + '/>',
  souci: petales(12, 5, 18, '#FF7426') + petales(9, 4.4, 11, '#FFA23C', 14) + '<circle cx="32" cy="32" r="6.5" fill="#B8461A" ' + T0 + '/>',
  eucalyptus: '<path d="M32 60V10" ' + T0 + ' fill="none"/>' +
    [[20, 46], [44, 38], [20, 28], [43, 20]].map((p) => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="12.5" ry="8.5" fill="#27B58B" ' + T0 + ' transform="rotate(' + (p[0] < 32 ? 24 : -24) + ' ' + p[0] + ' ' + p[1] + ')"/>').join('') +
    '<ellipse cx="32" cy="10" rx="6.5" ry="8" fill="#5FD6AE" ' + T0 + '/>',
  lavande: '<path d="M32 62V36M32 56c-9 0-12-6-13-10 8 0 12 4 13 10zM32 52c8 0 11-5 12-9-7 0-11 3-12 9z" fill="#4FA36B" ' + T0 + '/>' +
    [[32, 8, 6], [25, 16, 6.4], [39, 16, 6.4], [24, 26, 7], [40, 26, 7], [32, 21, 7], [32, 34, 7]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + (p[1] % 4 ? '#8A63E6' : '#A98BF2') + '" ' + T0 + '/>').join(''),
  reglisse: '<path d="M9 45L45 9l10 10-36 36z" fill="#A35A2C" ' + T0 + '/><path d="M45 9l10 10" ' + T0 + '/><ellipse cx="50" cy="14" rx="7.2" ry="6" fill="#F0C36A" ' + T0 + ' transform="rotate(45 50 14)"/><path d="M20 36l8 8M30 26l8 8" ' + T0 + ' fill="none"/><path d="M28 56l26-26 6 6-26 26z" fill="#8A4722" ' + T0 + '/>',
  cire: '<path d="M32 5l23 13.500v27L32 59 9 45.500v-27z" fill="#FFD65C" ' + T0 + '/><path d="M32 19l11 6.500v13L32 45l-11-6.500v-13z" fill="#F2A91E" ' + T0 + '/>',

  menthe: '<path d="M32 61V20" ' + T0 + ' fill="none"/>' +
    [[17, 45, 38], [47, 45, -38], [18, 27, 30], [46, 27, -30]].map(p => '<g transform="translate(' + p[0] + ' ' + p[1] + ') rotate(' + p[2] + ')"><path d="M0-15l4 4 4 1 1 5 3 4-3 4-1 5-4 2-4 5-4-5-4-2-1-5-3-4 3-4 1-5 4-1z" fill="#5CC44A" ' + T0 + '/><path d="M0-9V9" stroke="#2C7A2A" stroke-width="2.6" stroke-linecap="round"/></g>').join('') +
    '<path d="M32 3l5 6 3 6-3 6-5 5-5-5-3-6 3-6z" fill="#86DE6C" ' + T0 + '/>',
  tilleul: '<path d="M46 4C28 6 12 18 9 38c14-1 28-9 34-20 3-5 4-10 3-14z" fill="#D3DB5A" ' + T0 + '/><path d="M42 9C32 18 24 26 14 34" fill="none" stroke="#8A9430" stroke-width="2.6" stroke-linecap="round"/><path d="M29 22c4 9 6 14 6 20M35 42l-9 6M35 42l10 5M35 42v9" fill="none" ' + T0 + '/>' +
    [[24, 51], [35, 55], [47, 50]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6.2" fill="#FFE27A" ' + T0 + '/>').join(''),
  marron: '<path d="M32 9c16 0 25 11 25 24S46 57 32 57 7 46 7 33 16 9 32 9z" fill="#8A3F22" ' + T0 + '/><path d="M16 42c5-8 27-8 32 0 1 7-7 13-16 13s-17-6-16-13z" fill="#EBD0A4" ' + T0 + '/><path d="M17 25c3-6 8-8 13-8" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="4.5" stroke-linecap="round"/>',
  cacao: '<path d="M8 22l30-13 18 9v24L26 55 8 45z" fill="#F6E7C4" ' + T0 + '/><path d="M8 22l18 9 30-13M26 31v24M17 26.500v23.500M41 25v23" fill="none" ' + T0 + '/>',

  tisane: '<path d="M9 25h38v13c0 11-8 18-19 18S9 49 9 38z" fill="#FFFFFF" ' + T0 + '/><path d="M12 31h32v7c0 9-6 15-16 15s-16-6-16-15z" fill="var(--c,#9FBF45)"/><path d="M47 29c10-2 12 14-3 16" fill="none" ' + T0 + '/><path d="M20 17c-4-5 4-7 0-12M33 17c-4-5 4-7 0-12" fill="none" ' + T0 + '/>',
  suppos: '<g transform="translate(5 3) scale(.87) rotate(-32 32 32)">' + [19, 41].map(y => '<path d="M8 ' + (y - 8) + 'h28c12 0 20 5 20 8s-8 8-20 8H8c-3 0-4-3-4-8s1-8 4-8z" fill="var(--c,#F6E7C4)" ' + T0 + '/><path d="M12 ' + (y - 3) + 'h20" stroke="#fff" stroke-opacity=".8" stroke-width="3.500" stroke-linecap="round"/>').join('') + '</g>',

  sirop: '<path d="M25 5h14v13c9 4 13 11 13 20 0 13-9 21-20 21s-20-8-20-21c0-9 4-16 13-20z" fill="#EAF4FF" ' + T0 + '/><path d="M14 36c6-4 12 3 18 0s12-3 18 0c1 14-8 20-18 20S13 50 14 36z" fill="var(--c,#F0442E)"/><rect x="22" y="3" width="20" height="9" rx="3" fill="#D9A15B" ' + T0 + '/>',
  gelules: '<g transform="rotate(-38 32 32)"><rect x="6" y="20" width="52" height="24" rx="12" fill="#FFFFFF" ' + T0 + '/><path d="M32 20h14a12 12 0 010 24H32z" fill="var(--c,#1F5BD8)" ' + T0 + '/><path d="M15 27h10" stroke="#C9D8EC" stroke-width="4" stroke-linecap="round"/></g>',
  pommade: '<path d="M10 30h44l-3 24a5 5 0 01-5 4H18a5 5 0 01-5-4z" fill="#FFFFFF" ' + T0 + '/><path d="M12 40h40l-1 10H13z" fill="var(--c,#12A150)"/><rect x="6" y="16" width="52" height="15" rx="5" fill="var(--c,#12A150)" ' + T0 + '/>',

  mortier: '<path d="M38 26L52 5l7 5-13 19" fill="#D9A15B" ' + T0 + '/><path d="M7 26h50c0 14-7 22-15 25v7H22v-7C14 48 7 40 7 26z" fill="#FFFFFF" ' + T0 + '/><path d="M10 35h44" stroke="#1F5BD8" stroke-width="5"/>',
  sansmortier: '<path d="M38 26L52 5l7 5-13 19" fill="#D9A15B" ' + T0 + '/><path d="M7 26h50c0 14-7 22-15 25v7H22v-7C14 48 7 40 7 26z" fill="#FFFFFF" ' + T0 + '/><path d="M10 35h44" stroke="#1F5BD8" stroke-width="5"/><path d="M7 7l50 50" stroke="#16224A" stroke-width="12" stroke-linecap="round"/><path d="M7 7l50 50" stroke="#F0442E" stroke-width="7" stroke-linecap="round"/>',
  froid: '<circle cx="32" cy="32" r="27" fill="#BFE6FF" ' + T0 + '/><path d="M32 13v38M15.500 22.500l33 19M48.500 22.500l-33 19M26 16l6 6 6-6M26 48l6-6 6 6M15 31l8-2-2-8M49 33l-8 2 2 8M49 31l-8-2 2-8M15 33l8 2-2 8" fill="none" stroke="#1F5BD8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  feu: '<path d="M33 4c4 12 18 17 18 35 0 13-9 21-19 21S13 52 13 40c0-9 5-13 8-20 3 4 4 6 5 9 6-6 8-14 7-25z" fill="#FF7426" ' + T0 + '/><path d="M32 34c3 6 9 8 9 15 0 6-4 9-9 9s-9-4-9-9c0-6 5-8 9-15z" fill="#FFD23F"/>',
  ok: '<circle cx="32" cy="32" r="27" fill="#12A150" ' + T0 + '/><path d="M18 33l10 10 18-21" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>',
  alerte: '<path d="M32 5l28 50H4z" fill="#FFD23F" ' + T0 + '/><path d="M32 22v16" stroke="#16224A" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="47" r="4" fill="#16224A"/>',
  cle: '<path d="M44 6a15 15 0 00-14 21L7 50l8 8 23-23A15 15 0 0057 20l-9 7-8-3-2-8z" fill="#C9D8EC" ' + T0 + '/>',
  point: '<circle cx="32" cy="32" r="21" fill="#FFFFFF" fill-opacity=".25" stroke="#16224A" stroke-opacity=".55" stroke-width="4" stroke-dasharray="7 8"/>',
  question: '<path d="M14 5h26l12 12v42H14z" fill="#FFFFFF" ' + T0 + '/><path d="M25 26c0-10 16-10 16 0 0 7-8 7-8 14" fill="none" stroke="#F0442E" stroke-width="6" stroke-linecap="round"/><circle cx="33" cy="49" r="3.6" fill="#F0442E"/>',
  souris: '<circle cx="15" cy="19" r="12" fill="#FFFFFF" ' + T0 + '/><circle cx="49" cy="19" r="12" fill="#FFFFFF" ' + T0 + '/><circle cx="15" cy="19" r="6" fill="#FFB3C4"/><circle cx="49" cy="19" r="6" fill="#FFB3C4"/><path d="M32 17c14 0 20 9 20 19 0 11-10 21-20 24-10-3-20-13-20-24 0-10 6-19 20-19z" fill="#FFFFFF" ' + T0 + '/><circle cx="24" cy="36" r="3.8" fill="#C2183A"/><circle cx="40" cy="36" r="3.8" fill="#C2183A"/><path d="M27 47h10l-5 6z" fill="#FF8FA8" ' + T0 + '/><path d="M20 47L6 44M20 51L8 55M44 47l14-3M44 51l12 4" fill="none" stroke="#16224A" stroke-width="2.4" stroke-linecap="round"/>',
  coeur: '<path d="M32 57C10 42 5 30 8 20c4-12 19-13 24-2 5-11 20-10 24 2 3 10-2 22-24 37z" fill="#F0442E" ' + T0 + '/>',
  colere: '<circle cx="32" cy="32" r="27" fill="#F0442E" ' + T0 + '/><path d="M16 20l12 7M48 20l-12 7M20 47c6-8 18-8 24 0" fill="none" ' + T0 + '/>',

  // Émotes envoyées depuis le téléphone
  salut: '<path d="M20 34V15a4.500 4.500 0 019 0v12-17a4.500 4.500 0 019 0v17-13a4.500 4.500 0 019 0v22c0 15-7 23-17 23-9 0-13-5-19-15l-5-9c-2-5 5-8 8-4z" fill="#FFD9B8" ' + T0 + '/>',
  vite: '<circle cx="34" cy="36" r="22" fill="#FFFFFF" ' + T0 + '/><path d="M28 5h12M34 5v9M34 24v13l9 5" fill="none" stroke="#F0442E" stroke-width="5" stroke-linecap="round"/><path d="M3 28h7M1 38h7M4 48h6" ' + T0 + '/>',
  merci: '<path d="M32 57C10 42 5 30 8 20c4-12 19-13 24-2 5-11 20-10 24 2 3 10-2 22-24 37z" fill="#FF6FA5" ' + T0 + '/><path d="M17 23c1-5 5-6 8-5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  aufeu: '<path d="M33 4c4 12 18 17 18 35 0 13-9 21-19 21S13 52 13 40c0-9 5-13 8-20 3 4 4 6 5 9 6-6 8-14 7-25z" fill="#F0442E" ' + T0 + '/><path d="M32 26v14" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="50" r="4" fill="#fff"/>'
};
/* Le dernier geste d'une recette, rappelé en bas du ticket */
const ETAPE = { sirop: 'feu', pommade: 'feu', gelules: 'mortier', tisane: 'sansmortier', suppos: 'froid' };

/* Couleur d'une préparation : moyenne de ses ingrédients */
function couleurMelange(ing) {
  let r = 0, v = 0, b = 0;
  ing.forEach(p => { const n = parseInt(PLANTES[p].c.slice(1), 16); r += n >> 16; v += (n >> 8) & 255; b += n & 255; });
  const k = ing.length || 1;
  return '#' + [r, v, b].map(x => Math.round(x / k).toString(16).padStart(2, '0')).join('');
}

const svg = (nom, couleur) => '<svg viewBox="0 0 64 64"' + (couleur ? ' style="--c:' + couleur + '"' : '') + ' aria-hidden="true">' + ICONES[nom] + '</svg>';

/* Version image, pour les textures 3D. Prévient quand le dessin est prêt. */
const imagesIcones = {};
function imageIcone(nom, couleur, pret) {
  const k = nom + (couleur || '');
  let e = imagesIcones[k];
  if (!e) {
    e = imagesIcones[k] = { img: new Image(), ok: false, att: [] };
    const s = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64">' + ICONES[nom].replace(/var\(--c,([^)]*)\)/g, couleur || '$1') + '</svg>';
    e.img.onload = () => { e.ok = true; e.att.forEach(f => f(e.img)); e.att = []; };
    e.img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  }
  if (e.ok) pret(e.img); else e.att.push(pret);
}
