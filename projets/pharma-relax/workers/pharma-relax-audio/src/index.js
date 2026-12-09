// pharma-relax-audio — relais Xeno-canto pour PharmaRelax (Worker Cloudflare, offre gratuite).
//
// Xeno-canto n'envoie pas l'en-tête « Access-Control-Allow-Origin » sur ses fichiers. Sans lui, la page
// peut JOUER un chant (élément <audio>) mais pas le décoder en Web Audio : pas de son 3D venant de la
// branche, pas de bec synchronisé sur le vrai chant, et pas de sonogramme sans passer par un proxy tiers.
// Ce Worker relaie le fichier en ajoutant cet en-tête. Il ne relaie QUE xeno-canto.org, et ne répond
// qu'aux pages autorisées ci-dessous.
//
// Utilisation : https://pharma-relax-audio.zacharybov.workers.dev/?url=<adresse Xeno-canto encodée>

const ALLOWED_ORIGINS = [
  'https://zacbov.github.io',
  'http://localhost:8080', // tests locaux
  'http://localhost:8090',
];

const CACHE_SECONDS = 7 * 24 * 3600; // un même chant n'est téléchargé chez Xeno-canto qu'une fois par semaine

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin');
    // Requêtes sans Origin (ouverture directe dans le navigateur, test) : acceptées, sans en-tête CORS
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return new Response('Origine non autorisée', { status: 403 });
    const cors = origin ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range',
      'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
      'Vary': 'Origin',
    } : {};

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Max-Age': '86400' } });
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Méthode non autorisée', { status: 405, headers: cors });

    const target = new URL(request.url).searchParams.get('url');
    if (!target) return new Response('pharma-relax-audio : relais Xeno-canto. Paramètre ?url= attendu.', { status: 200, headers: cors });
    let url;
    try { url = new URL(target); } catch { return new Response('Paramètre url invalide', { status: 400, headers: cors }); }
    if (url.protocol === 'http:') url.protocol = 'https:';
    if (!/(^|\.)xeno-canto\.org$/.test(url.hostname)) return new Response('Seul xeno-canto.org est relayé', { status: 403, headers: cors });

    const range = request.headers.get('Range');
    const headers = new Headers({ 'User-Agent': 'PharmaRelax (zacbov.github.io)' });
    if (range) headers.set('Range', range);

    let upstream;
    try {
      upstream = await fetch(url.toString(), {
        method: request.method,
        headers,
        redirect: 'follow',
        cf: { cacheEverything: true, cacheTtl: CACHE_SECONDS },
      });
    } catch (e) {
      return new Response('Xeno-canto injoignable', { status: 502, headers: cors });
    }

    // La redirection éventuelle doit rester chez Xeno-canto
    if (!/(^|\.)xeno-canto\.org$/.test(new URL(upstream.url || url).hostname)) {
      return new Response('Redirection hors de xeno-canto.org refusée', { status: 502, headers: cors });
    }

    const response = new Response(upstream.body, upstream);
    for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
    if (upstream.ok) response.headers.set('Cache-Control', `public, max-age=${CACHE_SECONDS}`);
    response.headers.delete('Set-Cookie');
    return response;
  },
};
