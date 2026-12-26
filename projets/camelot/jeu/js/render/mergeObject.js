import * as THREE from 'three';
export function mergeByMaterial(parts) {
    const pools = new Map();
    const normalMatrix = new THREE.Matrix3();
    for (const part of parts){
        part.object.updateMatrixWorld(true);
        part.object.traverse((node)=>{
            const mesh = node;
            if (!mesh.isMesh || !mesh.geometry || Array.isArray(mesh.material)) return;
            const position = mesh.geometry.getAttribute('position');
            if (!position) return;
            const normal = mesh.geometry.getAttribute('normal');
            const uv = mesh.geometry.getAttribute('uv');
            const color = mesh.geometry.getAttribute('color');
            const index = mesh.geometry.getIndex();
            const material = mesh.material;
            const fab = mesh.geometry.getAttribute('aFab');
            let pool = pools.get(material.uuid);
            if (!pool) {
                pool = {
                    fab: [],
                    hasFab: !!fab,
                    material,
                    positions: [],
                    normals: [],
                    uvs: [],
                    colors: [],
                    indices: [],
                    hasColor: !!color
                };
                pools.set(material.uuid, pool);
            }
            const matrix = new THREE.Matrix4().multiplyMatrices(part.matrix, mesh.matrixWorld);
            normalMatrix.getNormalMatrix(matrix);
            const base = pool.positions.length / 3;
            const vector = new THREE.Vector3();
            for(let i = 0; i < position.count; i += 1){
                vector.fromBufferAttribute(position, i).applyMatrix4(matrix);
                pool.positions.push(vector.x, vector.y, vector.z);
                if (normal) vector.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize();
                else vector.set(0, 1, 0);
                pool.normals.push(vector.x, vector.y, vector.z);
                pool.uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
                if (pool.hasFab) pool.fab.push(fab ? fab.getX(i) : 0, fab ? fab.getY(i) : 0, fab ? fab.getZ(i) : 0);
                if (pool.hasColor) pool.colors.push(color ? color.getX(i) : 1, color ? color.getY(i) : 1, color ? color.getZ(i) : 1);
            }
            if (index) for(let i = 0; i < index.count; i += 1)pool.indices.push(base + index.getX(i));
            else for(let i = 0; i < position.count; i += 1)pool.indices.push(base + i);
        });
    }
    const meshes = [];
    for (const pool of pools.values()){
        if (!pool.indices.length) continue;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(pool.positions, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(pool.normals, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(pool.uvs, 2));
        if (pool.hasFab) geometry.setAttribute('aFab', new THREE.Float32BufferAttribute(pool.fab, 3));
        if (pool.hasColor) geometry.setAttribute('color', new THREE.Float32BufferAttribute(pool.colors, 3));
        geometry.setIndex(pool.positions.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(pool.indices, 1) : new THREE.Uint16BufferAttribute(pool.indices, 1));
        const mesh = new THREE.Mesh(geometry, pool.material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        meshes.push(mesh);
    }
    return meshes;
}
