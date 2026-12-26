import * as THREE from 'three';
import { CAMELOT_ROCKS, rockProportions } from '../game/camelot-rocks.js';
import { mulberry, noise3, rockColor, rockPlanes, rockRadius, strataTerrace } from '../game/camelot-rock.js';
let sharedMaterial = null;
export const rockMaterial = ()=>sharedMaterial ??= new THREE.MeshStandardMaterial({
        color: '#a8a39a',
        vertexColors: true,
        roughness: 0.96,
        metalness: 0,
        flatShading: true
    });
export function buildRockGeometry(rock, seed) {
    const geometry = new THREE.IcosahedronGeometry(1, 3);
    const position = geometry.getAttribute('position');
    const planes = rockPlanes(seed, rock.fractures), [px, py, pz] = rockProportions(rock);
    const rough = 0.02 + rock.roughness * 0.07 + rock.pores * 0.03;
    const normals = [];
    let minY = Infinity;
    for(let i = 0; i < position.count; i += 1){
        const length = Math.hypot(position.getX(i), position.getY(i), position.getZ(i)) || 1;
        const dx = position.getX(i) / length, dy = position.getY(i) / length, dz = position.getZ(i) / length;
        let radius = rockRadius(dx, dy, dz, planes, rock.roundness);
        radius *= strataTerrace(dy * 0.5 + 0.5, rock.layers);
        radius *= 1 + (noise3(dx * 3.1 + seed, dy * 3.1, dz * 3.1, seed) - 0.5) * rough * 2 + (noise3(dx * 9, dy * 9, dz * 9, seed + 1) - 0.5) * rough * 0.7;
        normals.push([
            dx,
            dy,
            dz
        ]);
        const x = dx * radius * px * rock.size * 0.5, y = dy * radius * py * rock.size * 0.5, z = dz * radius * pz * rock.size * 0.5;
        position.setXYZ(i, x, y, z);
        minY = Math.min(minY, y);
    }
    const colors = new Float32Array(position.count * 3);
    for(let i = 0; i < position.count; i += 1){
        position.setY(i, position.getY(i) - minY - 0.015);
        const [dx, dy, dz] = normals[i];
        colors.set(rockColor(rock, dx * 0.5 + 0.5, dy * 0.5 + 0.5, dz * 0.5 + 0.5, dy, seed), i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
}
const cache = new Map();
export function rockGeometry(rock, variant) {
    const key = `${rock.id}:${variant}`;
    let geometry = cache.get(key);
    if (!geometry) {
        geometry = buildRockGeometry(rock, 4100 + variant * 977 + rock.id.length * 31);
        cache.set(key, geometry);
    }
    return geometry;
}
export function depositRock(random) {
    const big = CAMELOT_ROCKS.filter((rock)=>rock.size >= 0.5);
    const total = big.reduce((sum, rock)=>sum + rock.weight, 0);
    let roll = random() * total, chosen = big[0];
    for (const rock of big){
        roll -= rock.weight;
        if (roll < 0) {
            chosen = rock;
            break;
        }
    }
    const mesh = new THREE.Mesh(rockGeometry(chosen, Math.floor(random() * 2)), rockMaterial());
    mesh.scale.setScalar(0.9 + random() * 0.5);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}
export function scatterRocks(spots, seed) {
    const group = new THREE.Group(), random = mulberry(seed + 41);
    const total = CAMELOT_ROCKS.reduce((sum, rock)=>sum + rock.weight, 0);
    const buckets = new Map();
    for (const spot of spots){
        let roll = random() * total, rock = CAMELOT_ROCKS[0];
        for (const candidate of CAMELOT_ROCKS){
            roll -= candidate.weight;
            if (roll < 0) {
                rock = candidate;
                break;
            }
        }
        const variant = random() < 0.5 ? 0 : 1, key = `${rock.id}:${variant}`;
        if (!buckets.has(key)) buckets.set(key, {
            rock,
            variant,
            spots: []
        });
        buckets.get(key).spots.push(spot);
    }
    const matrix = new THREE.Matrix4(), rotate = new THREE.Matrix4();
    for (const { rock, variant, spots: mine } of buckets.values()){
        const instanced = new THREE.InstancedMesh(rockGeometry(rock, variant), rockMaterial(), mine.length);
        mine.forEach((spot, i)=>{
            matrix.makeTranslation(spot.x, spot.y, spot.z).multiply(rotate.makeRotationY(spot.rotation)).multiply(new THREE.Matrix4().makeScale(spot.scale * 1.5, spot.scale * 1.5, spot.scale * 1.5));
            instanced.setMatrixAt(i, matrix);
        });
        instanced.instanceMatrix.needsUpdate = true;
        instanced.castShadow = true;
        instanced.receiveShadow = true;
        instanced.frustumCulled = false;
        group.add(instanced);
    }
    return group;
}
export function warmRocks() {
    let count = 0;
    for (const rock of CAMELOT_ROCKS)for (const variant of [
        0,
        1
    ]){
        rockGeometry(rock, variant);
        count += 1;
    }
    rockMaterial();
    return count;
}
