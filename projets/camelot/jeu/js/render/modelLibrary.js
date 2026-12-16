import * as THREE from 'three';
import { readData } from '../engine/data.js';
import { base64ToBytes, parseManifest } from '../game/camelot-models.js';
export class ModelLibrary {
    loaded;
    constructor(loaded){
        this.loaded = loaded;
    }
    get size() {
        return this.loaded.length;
    }
    has(kind) {
        return this.loaded.some((model)=>model.entry.kind === kind);
    }
    entries(kind) {
        return this.loaded.filter((model)=>model.entry.kind === kind).map((model)=>model.entry);
    }
    static empty() {
        return new ModelLibrary([]);
    }
    static async load() {
        try {
            const raw = await readData('models', 'assets/models/manifest.json');
            const entries = parseManifest(raw);
            if (!entries.length) return ModelLibrary.empty();
            const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
            const loader = new GLTFLoader();
            const loaded = [];
            for (const entry of entries){
                try {
                    const embedded = raw?.files?.[entry.file];
                    const buffer = embedded ? base64ToBytes(embedded).buffer : await (await fetch(`assets/models/${entry.file}`)).arrayBuffer();
                    const gltf = await loader.parseAsync(buffer, '');
                    loaded.push(ModelLibrary.prepare(entry, gltf.scene));
                } catch (error) {
                    console.warn(`Modèle ${entry.file} ignoré`, error);
                }
            }
            return new ModelLibrary(loaded);
        } catch  {
            return ModelLibrary.empty();
        }
    }
    static prepare(entry, root) {
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
        const scale = size.y > 1e-6 ? entry.height / size.y : 1;
        const normalize = new THREE.Matrix4().makeScale(scale, scale, scale).multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));
        const parts = [];
        root.traverse((node)=>{
            const mesh = node;
            if (!mesh.isMesh || !mesh.geometry || Array.isArray(mesh.material)) return;
            const material = mesh.material.clone();
            if (material.alphaMap || material.transparent || material.alphaTest > 0) {
                material.transparent = false;
                material.alphaTest = material.alphaTest || 0.5;
                material.side = THREE.DoubleSide;
                material.depthWrite = true;
            }
            parts.push({
                geometry: mesh.geometry,
                material,
                matrix: new THREE.Matrix4().multiplyMatrices(normalize, mesh.matrixWorld)
            });
        });
        return {
            entry,
            parts
        };
    }
    scatter(kind, placements, variant) {
        const group = new THREE.Group();
        const models = this.loaded.filter((model)=>model.entry.kind === kind);
        models.forEach((model, modelIndex)=>{
            const mine = placements.filter((_, i)=>variant[i] === modelIndex);
            if (!mine.length) return;
            for (const part of model.parts){
                const instanced = new THREE.InstancedMesh(part.geometry, part.material, mine.length);
                const place = new THREE.Matrix4(), rotate = new THREE.Matrix4(), full = new THREE.Matrix4();
                mine.forEach((spot, i)=>{
                    place.makeTranslation(spot.x, spot.y - 0.02, spot.z).multiply(rotate.makeRotationY(spot.rotation)).multiply(new THREE.Matrix4().makeScale(spot.scale, spot.scale, spot.scale));
                    instanced.setMatrixAt(i, full.multiplyMatrices(place, part.matrix));
                });
                instanced.instanceMatrix.needsUpdate = true;
                instanced.castShadow = kind === 'tree' || kind === 'rock';
                instanced.receiveShadow = true;
                instanced.frustumCulled = false;
                group.add(instanced);
            }
        });
        return group;
    }
}
