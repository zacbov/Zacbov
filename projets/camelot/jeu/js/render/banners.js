import * as THREE from 'three';
import { ARMS, armsOf, shieldSvg } from '../game/camelot-heraldry.js';
import { bannerSpots } from '../game/camelot-banners.js';
export class Banners {
    pieces = [];
    constructor(scene, reach){
        for (const [index, spot] of bannerSpots(reach).entries()){
            const arms = armsOf(spot.armsId) ?? ARMS[0];
            const canvas = document.createElement('canvas');
            canvas.width = 128;
            canvas.height = 192;
            const context = canvas.getContext('2d');
            if (!context) continue;
            const paint = (image)=>{
                context.fillStyle = arms.field;
                context.fillRect(0, 0, 128, 192);
                context.fillStyle = 'rgba(0,0,0,0.12)';
                for(let y = 0; y < 192; y += 6)context.fillRect(0, y, 128, 1);
                context.strokeStyle = '#d7b873';
                context.lineWidth = 6;
                context.strokeRect(3, 3, 122, 186);
                if (image) context.drawImage(image, 14, 34, 100, 120);
                texture.needsUpdate = true;
            };
            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            paint();
            try {
                const image = new Image();
                image.onload = ()=>paint(image);
                image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(shieldSvg(arms, 100))}`;
            } catch  {}
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.66), new THREE.MeshStandardMaterial({
                map: texture,
                side: THREE.DoubleSide,
                roughness: 1
            }));
            mesh.position.set(spot.x, spot.y, spot.z);
            mesh.rotation.y = Math.PI / 2 - spot.yaw;
            mesh.castShadow = true;
            scene.add(mesh);
            this.pieces.push({
                mesh,
                phase: index * 1.3,
                yaw: mesh.rotation.y
            });
        }
    }
    update(seconds, amount) {
        for (const piece of this.pieces){
            piece.mesh.rotation.y = piece.yaw + Math.sin(seconds * 1.6 + piece.phase) * (0.06 + amount * 0.1);
            piece.mesh.rotation.x = Math.sin(seconds * 2.1 + piece.phase) * 0.03;
        }
    }
    dispose(scene) {
        for (const piece of this.pieces){
            scene.remove(piece.mesh);
            piece.mesh.geometry.dispose();
            piece.mesh.material.dispose();
        }
        this.pieces.length = 0;
    }
}
