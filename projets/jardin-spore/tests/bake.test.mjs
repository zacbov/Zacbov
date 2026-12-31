import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { bakeGeometryAO, bakeGroundMap, bakeEnvironment, BAKE } from '../bake.js';

const GROUND = { x0: -10, x1: 10, z0: -10, z1: 10, w: 20, d: 20 }, groundHeight = () => 0;
const plane = (size, y) => { const g = new THREE.PlaneGeometry(size, size, 12, 12); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g };

test('le sol est assombri sous un feuillage, pas au loin, et le sol lui-même est ignoré', () => {
  const group = new THREE.Group(), mat = new THREE.MeshStandardNodeMaterial(), ground = new THREE.MeshStandardNodeMaterial();
  group.add(new THREE.Mesh(plane(3, .5), mat), new THREE.Mesh(plane(20, 0), ground));
  const { data, width, height } = bakeGroundMap(group, { GROUND, groundHeight, opts: { ...BAKE, ignoreMaterial: ground } });
  const at = (x, z) => data[Math.floor((z - GROUND.z0) / GROUND.d * height) * width + Math.floor((x - GROUND.x0) / GROUND.w * width)];
  assert.ok(at(0, 0) < 180, `centre trop clair : ${at(0, 0)}`);
  assert.ok(at(7, 7) > 250, `loin trop sombre : ${at(7, 7)}`);
});

test('AO des plantes : le bas couvert est plus sombre que le dessus ; une géométrie partagée n’est cuite qu’une fois', () => {
  const low = plane(1, 0), high = plane(1, 1), g = new THREE.BufferGeometry();
  const merge = (k) => [...low.attributes[k].array, ...high.attributes[k].array], n = low.attributes.position.count;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(merge('position')), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(merge('color')), 3));
  g.setIndex([...low.index.array, ...[...high.index.array].map((i) => i + n)]);
  assert.equal(bakeGeometryAO(g), true);
  const c = g.attributes.color, mid = Math.floor(n / 2);
  assert.ok(c.getX(mid) < .85 && c.getX(n + mid) > .98, `bas ${c.getX(mid)} haut ${c.getX(n + mid)}`);
  const before = c.getX(mid); assert.equal(bakeGeometryAO(g), false); assert.equal(c.getX(mid), before);
});

test('bakeEnvironment branche la texture sur le matériau du sol', async () => {
  const { color } = await import('three/tsl');
  const group = new THREE.Group(); group.add(new THREE.Mesh(plane(2, .4), new THREE.MeshStandardNodeMaterial()));
  const ground = new THREE.MeshStandardNodeMaterial(); ground.colorNode = color('#405030');
  const r = bakeEnvironment(group, ground, { GROUND, groundHeight });
  assert.ok(ground.aoNode && r.texture.image.width === r.width && r.geometries === 1);
});
