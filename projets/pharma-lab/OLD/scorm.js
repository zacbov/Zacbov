/* Mode SCORM des TP du labo (notation dans Moodle ou toute plateforme SCORM 1.2 / 2004).
   La page est ouverte par le paquet SCORM du TP (outils/scorm), qui seul parle à la plateforme. Ici :
   - on lit l'adresse : ?scorm=1&origine=…&exo=<exercice imposé> ;
   - chaque TP appelle window.laboScorm({ id, titre, note }) à la fin d'un exercice (note /20), et
     window.laboScormDebut() quand un exercice commence (pour la durée) ;
   - le message est envoyé au paquet (postMessage, même format que l'outil des cas cliniques).
   Sans ?scorm=1, rien ne change. */
(function () {
  const P = new URLSearchParams(location.search);
  window.laboScorm = null; window.laboScormDebut = () => {}; window.laboScormExo = '';
  if (P.get('scorm') !== '1' || window.parent === window) return;
  const parent = window.parent, cible = P.get('origine') || '*';
  const envoyer = (m) => parent.postMessage(Object.assign({ rxtalkcase: 1 }, m), cible);
  const debut = Date.now(); let t = Date.now(), n = 0;
  window.laboScormExo = (P.get('exo') || '').trim();
  window.laboScormDebut = () => { t = Date.now(); };
  window.laboScorm = ({ id, titre, note }) => {
    n++; const v = Number(note);
    envoyer({ type: 'cas', id: String(id), titre: String(titre || id).slice(0, 120), note: Number.isFinite(v) ? Math.max(0, Math.min(20, v)) : null, sur: 20, duree: Math.round((Date.now() - t) / 1000), rang: n });
    t = Date.now();
  };
  const pret = () => envoyer({ type: 'pret' });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pret); else pret();
  window.addEventListener('message', (e) => {
    if (e.source !== parent || !e.data || e.data.rxtalkcase !== 1) return;
    if (e.data.type === 'etat') envoyer({ type: 'etat', faits: n, duree: Math.round((Date.now() - debut) / 1000) });
  });
  document.documentElement.classList.add('mode-scorm');
})();
