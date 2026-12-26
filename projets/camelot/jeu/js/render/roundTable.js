import * as THREE from 'three';
export const SEATS = [
    'Arthur',
    'Gauvain',
    'Lancelot',
    'Galaad',
    'Tristan',
    'Perceval',
    'Bohort',
    'Keu',
    'Yvain',
    'Bédivier',
    'Gareth',
    'Pellinore'
];
function paintTop(size = 1024) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const g = canvas.getContext('2d'), c = size / 2, wedge = Math.PI / SEATS.length;
    g.fillStyle = '#5d3d22';
    g.fillRect(0, 0, size, size);
    for(let i = 0; i < SEATS.length * 2; i += 1){
        g.fillStyle = i % 2 ? '#d9caa0' : '#2f4b34';
        g.beginPath();
        g.moveTo(c, c);
        g.arc(c, c, c * 0.8, (i - 0.5) * wedge, (i + 0.5) * wedge);
        g.fill();
    }
    g.strokeStyle = '#caa04c';
    for (const [r, w] of [
        [
            0.8,
            9
        ],
        [
            0.965,
            12
        ],
        [
            0.3,
            7
        ]
    ]){
        g.lineWidth = w;
        g.beginPath();
        g.arc(c, c, c * r, 0, Math.PI * 2);
        g.stroke();
    }
    g.fillStyle = '#f0dfae';
    g.font = `600 ${Math.round(size * 0.052)}px ManusCC0, Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    SEATS.forEach((name, i)=>{
        g.save();
        g.translate(c, c);
        g.rotate(i * wedge * 2 + Math.PI / 2);
        g.translate(0, -c * 0.882);
        g.fillText(name, 0, 0);
        g.restore();
    });
    g.fillStyle = '#2b3f2e';
    g.beginPath();
    g.arc(c, c, c * 0.3, 0, Math.PI * 2);
    g.fill();
    for (const [r, s, color, shift] of [
        [
            0.15,
            0.115,
            '#a62e2a',
            0
        ],
        [
            0.082,
            0.07,
            '#efe6cf',
            Math.PI / 5
        ]
    ])for(let i = 0; i < 5; i += 1){
        const a = i * Math.PI * 0.4 - Math.PI / 2 + shift;
        g.fillStyle = color;
        g.beginPath();
        g.arc(c + Math.cos(a) * c * r, c + Math.sin(a) * c * r, c * s, 0, Math.PI * 2);
        g.fill();
    }
    g.fillStyle = '#d9ad4c';
    g.beginPath();
    g.arc(c, c, c * 0.045, 0, Math.PI * 2);
    g.fill();
    let seed = 7;
    const random = ()=>{
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
    };
    for(let i = 0; i < 520; i += 1){
        const y = random() * size, x = random() * size, l = 40 + random() * 240;
        g.strokeStyle = `rgba(${random() < 0.6 ? '30,16,6' : '255,235,200'},${0.03 + random() * 0.08})`;
        g.lineWidth = 1 + random() * 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + l, y + (random() - 0.5) * 5);
        g.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}
export function buildRoundTable(radius) {
    const group = new THREE.Group(), stone = new THREE.MeshStandardMaterial({
        color: '#a59a86',
        roughness: 0.95
    }), pale = new THREE.MeshStandardMaterial({
        color: '#beb39c',
        roughness: 0.9
    }), wood = new THREE.MeshStandardMaterial({
        color: '#4d3019',
        roughness: 0.6
    }), gold = new THREE.MeshStandardMaterial({
        color: '#c99a3f',
        roughness: 0.35,
        metalness: 0.7
    });
    const add = (geometry, material, y)=>{
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = y;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        return mesh;
    };
    add(new THREE.CylinderGeometry(radius * 1.56, radius * 1.6, 0.04, 48), stone, 0.02);
    add(new THREE.CylinderGeometry(radius * 1.47, radius * 1.49, 0.04, 48), pale, 0.058);
    add(new THREE.CylinderGeometry(radius * 0.22, radius * 0.36, 0.13, 16), wood, 0.14);
    const legs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.03, 0.14, 8), wood, 12), matrix = new THREE.Matrix4();
    for(let i = 0; i < 12; i += 1){
        const a = (i + 0.5) / 12 * Math.PI * 2;
        legs.setMatrixAt(i, matrix.makeTranslation(Math.cos(a) * radius * 0.84, 0.145, Math.sin(a) * radius * 0.84));
    }
    legs.castShadow = true;
    group.add(legs);
    const top = new THREE.MeshStandardMaterial({
        map: paintTop(),
        roughness: 0.52
    });
    const board = add(new THREE.CylinderGeometry(radius, radius, 0.035, 72), [
        wood,
        top,
        wood
    ], 0.225);
    board.rotation.y = Math.PI / 2;
    const rim = add(new THREE.TorusGeometry(radius, 0.014, 8, 96), gold, 0.234);
    rim.rotation.x = Math.PI / 2;
    return group;
}
