import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const USER = 'zacbov';
const PROJETS_DIR = 'projets';
const OUT_FILE = 'projects.json';

// 1. Charger projects.json, ou migrer la liste depuis index.html au 1er lancement
let existing = [];
if (fs.existsSync(OUT_FILE)) {
  existing = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
} else if (fs.existsSync('index.html')) {
  const html = fs.readFileSync('index.html', 'utf8');
  const match = html.match(/const (?:FALLBACK_P|P)\s*=\s*(\[[\s\S]*?\]);/);
  if (match) {
    const raw = new Function(`return ${match[1]}`)();
    existing = raw.map(([name, cat, link, desc, score]) => ({
      name, cat, link, desc, score, updatedAt: null
    }));
  }
}
const bySlug = new Map(existing.map(p => [p.link, p]));

// 2. Récupérer les dépôts publics GitHub de zacbov
let ghRepos = [];
try {
  const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`, {
    headers: { 'User-Agent': 'Zacbov-Portfolio-Bot' }
  });
  if (res.ok) ghRepos = await res.json();
} catch (e) {
  console.warn('API GitHub indisponible, conservation des dates actuelles.');
}

// 3. Inférer la catégorie d'un nouveau dossier depuis les topics de son dépôt GitHub
const normName = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const reposByName = new Map(ghRepos.map(r => [normName(r.name), r]));

function inferCat(slug) {
  const topics = reposByName.get(normName(slug))?.topics || [];
  if (topics.includes('3d')) return '3D';
  if (topics.includes('game')) return 'Jeux';
  return 'À classer';
}

// 4. Scanner tous les sous-dossiers de /projets
if (fs.existsSync(PROJETS_DIR)) {
  const folders = fs.readdirSync(PROJETS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  for (const slug of folders) {
    const dirPath = path.join(PROJETS_DIR, slug);
    const indexPath = path.join(dirPath, 'index.html');
    const metaPath = path.join(dirPath, 'meta.json');
    const hasIndex = fs.existsSync(indexPath);
    const hasMeta = fs.existsSync(metaPath);
    if (!hasIndex && !hasMeta) continue;

    // Date du dernier commit sur ce sous-dossier précis
    let updatedAt = new Date().toISOString();
    try {
      const gitDate = execSync(`git log -1 --format=%cI -- "${dirPath}"`, { encoding: 'utf8' }).trim();
      if (gitDate) updatedAt = gitDate;
    } catch {}

    // Lecture optionnelle d'un meta.json local au projet (suffisant sans index.html)
    let localMeta = {};
    if (hasMeta) {
      try { localMeta = JSON.parse(fs.readFileSync(metaPath, 'utf8')); } catch {}
    }

    const link = localMeta.link || slug;
    const prev = bySlug.get(link) || bySlug.get(slug);
    let title = localMeta.name || prev?.name || slug;
    if (!localMeta.name && !prev?.name && hasIndex) {
      const html = fs.readFileSync(indexPath, 'utf8');
      const m = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (m) title = m[1].trim();
    }

    bySlug.set(link, {
      name: title,
      cat: localMeta.cat || prev?.cat || inferCat(slug),
      link,
      desc: localMeta.desc || prev?.desc || 'Nouveau projet',
      score: localMeta.score ?? prev?.score ?? 3,
      updatedAt
    });
    if (slug !== link) bySlug.delete(slug);
  }
}

// 5. Synchroniser les dépôts GitHub externes (dates + auto-import si topic "portfolio")
for (const repo of ghRepos) {
  if (repo.name.toLowerCase() === 'zacbov' || repo.fork) continue;

  const repoUrl = repo.html_url;
  const homeUrl = repo.homepage?.trim();
  const matchedKey = [...bySlug.keys()].find(k =>
    k === repoUrl || (homeUrl && k.replace(/\/$/, '') === homeUrl.replace(/\/$/, ''))
  );

  if (matchedKey) {
    const item = bySlug.get(matchedKey);
    item.updatedAt = repo.pushed_at;
    bySlug.set(matchedKey, item);
  } else if (Array.isArray(repo.topics) && repo.topics.includes('portfolio')) {
    // Auto-import d'un nouveau dépôt tagué "portfolio" sur GitHub
    const targetUrl = homeUrl || repoUrl;
    bySlug.set(targetUrl, {
      name: repo.name,
      cat: repo.topics.includes('3d') ? '3D' : repo.topics.includes('game') ? 'Jeux' : 'À classer',
      link: targetUrl,
      desc: repo.description || 'Dépôt GitHub',
      score: 4,
      updatedAt: repo.pushed_at
    });
  }
}

fs.writeFileSync(OUT_FILE, JSON.stringify([...bySlug.values()], null, 2), 'utf8');
console.log(`Catalogue généré : ${bySlug.size} projets.`);