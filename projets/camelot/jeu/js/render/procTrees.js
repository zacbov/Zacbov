import * as THREE from 'three';
import { PROC_TREE_BUDGET_MS, PROC_TREE_DETAIL, PROC_TREE_PROBE_MS, PROC_TREE_RESOLUTION, TREE_SPECIES, instanceScale } from '../game/camelot-proctrees.js';
export class ProcTrees {
    models;
    heights;
    static lastReport = {
        ms: 0,
        made: 0,
        aborted: false
    };
    constructor(models, heights){
        this.models = models;
        this.heights = heights;
    }
    static async create(onProgress) {
        try {
            const { createForestModel } = await import('../vendor/procthreetree/forest/model.js');
            const models = TREE_SPECIES.map(()=>null), heights = TREE_SPECIES.map(()=>0);
            const started = performance.now();
            const order = TREE_SPECIES.map((_, index)=>index).sort((a, b)=>a === b ? 0 : TREE_SPECIES[a].height - TREE_SPECIES[b].height);
            ProcTrees.lastReport = {
                ms: 0,
                made: 0,
                aborted: false
            };
            const smallest = TREE_SPECIES[order[0]];
            const probeStart = performance.now();
            const probe = createForestModel({
                species: smallest.species,
                seed: 1,
                height: smallest.height
            }, {
                detail: 0.02,
                resolution: 128,
                meshlets: false
            });
            try {
                probe.dispose?.();
            } catch  {}
            const probeMs = performance.now() - probeStart;
            if (probeMs > PROC_TREE_PROBE_MS) {
                console.warn(`Arbres détaillés abandonnés : la sonde a pris ${Math.round(probeMs)} ms (limite ${PROC_TREE_PROBE_MS} ms)`);
                ProcTrees.lastReport = {
                    ms: probeMs,
                    made: 0,
                    aborted: true
                };
                return null;
            }
            for (const [rank, index] of order.entries()){
                const spec = TREE_SPECIES[index];
                if (rank > 0 && performance.now() - started > PROC_TREE_BUDGET_MS) break;
                onProgress?.(rank, TREE_SPECIES.length, spec.species);
                await new Promise((resolve)=>setTimeout(resolve, 0));
                try {
                    const model = createForestModel({
                        species: spec.species,
                        seed: 3300 + index * 911,
                        height: spec.height
                    }, {
                        detail: PROC_TREE_DETAIL,
                        resolution: PROC_TREE_RESOLUTION,
                        meshlets: false
                    });
                    models[index] = model;
                    heights[index] = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y;
                    ProcTrees.lastReport.made += 1;
                } catch (error) {
                    console.warn(`Arbre ${spec.species} ignoré`, error);
                }
                if (rank === 0 && performance.now() - started > PROC_TREE_PROBE_MS * 4) {
                    console.warn(`Génération des arbres abandonnée : ${Math.round(performance.now() - started)} ms pour une seule espèce`);
                    for (const model of models){
                        try {
                            model?.dispose?.();
                        } catch  {}
                    }
                    ProcTrees.lastReport = {
                        ms: performance.now() - started,
                        made: 0,
                        aborted: true
                    };
                    return null;
                }
            }
            ProcTrees.lastReport.ms = performance.now() - started;
            onProgress?.(TREE_SPECIES.length, TREE_SPECIES.length, 'terminé');
            return models.some(Boolean) ? new ProcTrees(models, heights) : null;
        } catch (error) {
            console.warn('Générateur d’arbres indisponible', error);
            return null;
        }
    }
    scatter(instances) {
        const group = new THREE.Group();
        const matrix = new THREE.Matrix4(), rotation = new THREE.Matrix4(), tint = new THREE.Color();
        this.models.forEach((model, modelIndex)=>{
            if (!model) return;
            const mine = instances.filter((item)=>item.model === modelIndex);
            if (!mine.length) return;
            for (const part of model.children){
                if (!part.geometry?.index || !part.geometry.index.count) continue;
                const mesh = new THREE.InstancedMesh(part.geometry, part.material, mine.length);
                mesh.customDepthMaterial = part.customDepthMaterial;
                mesh.customDistanceMaterial = part.customDistanceMaterial;
                mesh.name = `${model.name} ${part.name}`;
                mesh.castShadow = mesh.receiveShadow = true;
                mine.forEach((item, i)=>{
                    const scale = instanceScale(TREE_SPECIES[modelIndex], this.heights[modelIndex], item.variation);
                    matrix.makeTranslation(item.x, item.y - 0.03, item.z).multiply(rotation.makeRotationY(item.yaw)).multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
                    mesh.setMatrixAt(i, matrix);
                    if (part.name === 'leaf') mesh.setColorAt(i, tint.setRGB(item.tint[0], item.tint[1], item.tint[2]));
                });
                mesh.instanceMatrix.needsUpdate = true;
                if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
                mesh.frustumCulled = false;
                group.add(mesh);
            }
        });
        return group;
    }
    update(seconds, amount) {
        for (const model of this.models){
            try {
                model?.updateWind?.(seconds, amount);
            } catch  {}
        }
    }
    dispose() {
        for (const model of this.models){
            try {
                model?.dispose?.();
            } catch  {}
        }
    }
}
