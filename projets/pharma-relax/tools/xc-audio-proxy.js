// Proxy audio Xeno-canto pour PharmaRelax — Worker Cloudflare (offre gratuite : 100 000 requêtes/jour).
//
// Pourquoi : Xeno-canto n'envoie pas l'en-tête « Access-Control-Allow-Origin » sur ses fichiers audio.
// Sans lui, le navigateur peut JOUER le son (élément <audio>) mais pas le décoder en Web Audio :
// pas de son 3D venant de la branche, pas de bec synchronisé sur le vrai chant.
// Ce Worker relaie le fichier en ajoutant cet en-tête. Il ne relaie QUE xeno-canto.org.
//
// Mise en place (5 minutes) :
//  1. dash.cloudflare.com > Workers & Pages > Créer > Worker « xc-audio » > Déployer
//  2. « Modifier le code », coller ce fichier, Déployer
//  3. Dans index.html, renseigner :
//       const XC_AUDIO_PROXY = 'https://xc-audio.VOTRE-COMPTE.workers.dev/?url=';
//
// Les fichiers sont mis en cache 7 jours chez Cloudflare : un même chant n'est téléchargé qu'une fois.

const ALLOWED_ORIGINS = [
  'https://zacbov.github.io',
  'http://localhost:8080', // tests locaux
];

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
    const cors = {
      'Access-Control-Allow-Origin': allow,
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range',
      'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Méthode non autorisée', { status: 405, headers: cors });

    const target = new URL(request.url).searchParams.get('url');
    let url;
    try { url = new URL(target); } catch { return new Response('Paramètre url manquant ou invalide', { status: 400, headers: cors }); }
    if (url.protocol !== 'https:' || !/(^|\.)xeno-canto\.org$/.test(url.hostname)) {
      return new Response('Seul xeno-canto.org est relayé', { status: 403, headers: cors });
    }

    const headers = new Headers();
    const range = request.headers.get('Range');
    if (range) headers.set('Range', range);
    const upstream = await fetch(url, {
      headers,
      redirect: 'follow',
      cf: { cacheEverything: true, cacheTtl: 7 * 24 * 3600 },
    });
    const response = new Response(upstream.body, upstream);
    for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
    return response;
  },
};
