import * as THREE from 'three';
import { applySurface } from './surface.js';
const standard = (color, kind = 'wall')=>applySurface(new THREE.MeshStandardMaterial({
        color,
        roughness: 0.9
    }), kind);
const animate = (object, spec)=>{
    object.userData.anim = spec;
    return object;
};
const mesh = (geometry, material, x = 0, y = 0, z = 0)=>{
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    return part;
};
function windmill(scale) {
    const group = new THREE.Group();
    group.add(mesh(new THREE.CylinderGeometry(0.9, 1.5, 4.2, 12), standard('#cfc6b4'), 0, 2.1, 0));
    group.add(mesh(new THREE.ConeGeometry(1.25, 1.3, 12), standard('#7a4a2c'), 0, 4.85, 0));
    group.add(mesh(new THREE.BoxGeometry(0.6, 1.1, 0.25), standard('#6b4a2b'), 0, 0.55, 1.3));
    const rotor = new THREE.Group();
    rotor.position.set(0, 4.0, 1.15);
    rotor.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 10), standard('#5a3d24'), 0, 0, 0.05));
    for(let i = 0; i < 4; i += 1){
        const arm = new THREE.Group();
        arm.rotation.z = i * Math.PI / 2;
        arm.add(mesh(new THREE.BoxGeometry(0.14, 2.7, 0.12), standard('#5a3d24'), 0, 1.35, 0));
        arm.add(mesh(new THREE.BoxGeometry(0.8, 2.0, 0.04), standard('#efe6cf'), 0.5, 1.5, 0.07));
        rotor.add(arm);
    }
    animate(rotor, {
        kind: 'spin',
        axis: 'z',
        speed: 0.9
    });
    group.add(rotor);
    group.scale.setScalar(scale);
    return group;
}
function pennant(top, color) {
    const group = new THREE.Group();
    group.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), standard('#4a3a2a'), 0, top + 0.9, 0));
    const flag = new THREE.Group();
    flag.position.set(0, top + 1.45, 0);
    flag.add(mesh(new THREE.BoxGeometry(1.0, 0.55, 0.03), standard(color), 0.5, 0, 0));
    animate(flag, {
        kind: 'sway',
        axis: 'y',
        amplitude: 0.5,
        speed: 1.6
    });
    group.add(flag);
    return group;
}
function tavernSign() {
    const group = new THREE.Group();
    group.position.y = 3.2;
    group.add(mesh(new THREE.BoxGeometry(1.0, 0.08, 0.08), standard('#3f2f20'), 0.5, 0, 0));
    const board = new THREE.Group();
    board.position.set(1.0, 0, 0);
    board.add(mesh(new THREE.BoxGeometry(0.8, 0.55, 0.06), standard('#7d5a34'), 0, -0.35, 0));
    board.add(mesh(new THREE.BoxGeometry(0.3, 0.2, 0.07), standard('#a8372b'), 0, -0.35, 0));
    animate(board, {
        kind: 'sway',
        axis: 'z',
        amplitude: 0.22,
        speed: 1.3
    });
    group.add(board);
    return group;
}
export function customPart(name, options, top) {
    switch(name){
        case '@moulin':
            return windmill(Number(options.echelle ?? 1));
        case '@fanion':
            return pennant(top, String(options.couleur ?? '#b0332a'));
        case '@enseigne':
            return tavernSign();
        default:
            return null;
    }
}
