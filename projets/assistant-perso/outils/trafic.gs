// Apps Script : Propriétés du script -> PRIM_KEY ; Déployer > Application Web > accès « Tout le monde ».
// Réglages : [ligne, trajet, identifiant IDFM, stations du trajet]
const LIGNES = [
  ['M3', 'Gallieni → Réaumur', 'C01373', /gallieni|r[ée]publique|r[ée]aumur/i],
  ['M4', 'Réaumur → Les Halles', 'C01374', /r[ée]aumur|marcel|halles/i],
  ['RER B', 'Les Halles → Luxembourg', 'C01743', /halles|saint-michel|luxembourg/i]];

function doGet() {
  const cache = CacheService.getScriptCache(), c = cache.get('t');
  if (c) return sortie(c);
  const cle = PropertiesService.getScriptProperties().getProperty('PRIM_KEY');
  const l = LIGNES.map(function (x) {
    const url = 'https://prim.iledefrance-mobilites.fr/marketplace/v2/navitia/line_reports/lines/line%3AIDFM%3A' + x[2] + '/line_reports?count=100';
    const d = JSON.parse(UrlFetchApp.fetch(url, {headers: {apikey: cle}}).getContentText());
    const m = (d.disruptions || []).filter(function (p) { return p.status === 'active'
        && !/ACCESSIBILITY/i.test(((p.severity || {}).effect || '') + ' ' + (p.tags || []).join(' '))
        && !/ascenseur|escalator|escalier|[ée]l[ée]vateur|toilettes/i.test(JSON.stringify(p.messages || [])); }).map(function (p) {
      return (p.messages || []).map(function (s) { return s.text; }).join(' ').replace(/<[^>]*>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    });
    m.sort(function (a, b) { return x[3].test(b) - x[3].test(a); });   // mes stations en premier
    return [x[0], x[1], m.length ? 0 : 1, (m[0] || '').slice(0, 160)];
  });
  const j = JSON.stringify({l: l});
  cache.put('t', j, 60);
  return sortie(j);
}
function sortie(j) { return ContentService.createTextOutput(j).setMimeType(ContentService.MimeType.JSON); }
