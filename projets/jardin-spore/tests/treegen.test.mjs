import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { growPlant, detailFor } from '../treegen-bridge.js';
import { TG, TG_LOTS } from '../treegen-map.js';
import { TG_ACTIVE_LOTS } from '../treegen-bridge.js';
import { PJM } from '../plantes-json.js';
import { DETAIL } from '../detail.js';

test('chaque entrée de la table TreeGen désigne une plante connue, sans modèle détaillé, avec une hauteur', () => {
  for (const [id, r] of Object.entries(TG)) {
    assert.ok(PJM[id], `${id}: absent de plantes-json.js`);
    assert.ok(!DETAIL[id], `${id}: a déjà un modèle détaillé écrit à la main`);
    assert.ok(r.s && r.k && r.lot >= 1 && r.lot <= 4 && r.h > .05, `${id}: entrée invalide ${JSON.stringify(r)}`);
  }
  const listed = Object.values(TG_LOTS).flat();
  assert.equal(new Set(listed).size, Object.keys(TG).length);
});

test('les plantes des lots actifs sont générées à pleine qualité : géométrie finie, textures, hauteur plausible', { timeout: 600000 }, () => {
  const ids = TG_ACTIVE_LOTS.flatMap((l) => TG_LOTS[l] || []), species = new Map();
  for (const id of ids) species.set(TG[id].s, id);
  for (const [sp, id] of species) {
    const g = growPlant(sp, { seed: 11, detail: detailFor(Object.values(TG).find((r) => r.s === sp).k) });
    assert.ok(g.triangles > 1000, `${sp}: trop peu de triangles (${g.triangles}) : une simple carte, pas un modèle 3D`);
    assert.ok(g.triangles < 400000, `${sp}: trop lourd (${g.triangles} triangles)`);
    for (const geo of [g.wood, g.foliage]) {
      for (const k of ['position', 'normal', 'uv']) if (geo.attributes[k]) assert.ok(geo.attributes[k].array.every(Number.isFinite), `${sp}: ${k} non fini`);
    }
    assert.ok(g.height > .05 && g.height < 60, `${sp}: hauteur ${g.height} m`);
    for (const kind of g.hasWood ? ['bark', 'leaf'] : ['leaf']) { const m = g.maps[kind]; assert.ok(m.albedo?.image?.width >= 128, `${sp}: texture ${kind} manquante`) }
  }
});
