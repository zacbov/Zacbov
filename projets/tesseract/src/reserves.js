// RÉSERVES — aucun objet créé pendant la partie. Les n premiers éléments sont vivants, les autres attendent.
class Reserve {
  constructor(max, cree) {
    this.o = Array.from({ length: max }, (_, i) => cree(i));
    this.n = 0;
  }
  prendre() {
    return this.n < this.o.length ? this.o[this.n++] : null;
  } // null = plein : on renonce, on n'agrandit pas
  rendre(i) {
    const d = --this.n,
      a = this.o[i];
    this.o[i] = this.o[d];
    this.o[d] = a;
  } // parcourir de la fin vers le début
  vider() {
    this.n = 0;
  }
}
// nuée : jusqu'à max points lumineux ou fumées en UN SEUL appel de dessin
class Nuee {
  constructor(max, additif) {
    this.max = max;
    this.n = 0;
    this.P = new Float32Array(max * 4);
    this.C = new Float32Array(max * 4);
    this.D = new Float32Array(max * 8); // D : vx,vy,vz,vie,vie0,taille,gravité,frein
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.p = new THREE.InstancedBufferAttribute(this.P, 4).setUsage(THREE.DynamicDrawUsage);
    this.c = new THREE.InstancedBufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iP", this.p);
    g.setAttribute("iC", this.c);
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader:
        "attribute vec4 iP,iC;varying vec2 u;varying vec4 c;void main(){u=position.xy;c=iC;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*iP.w;gl_Position=projectionMatrix*v;}",
      fragmentShader:
        "varying vec2 u;varying vec4 c;void main(){float d=dot(u,u);if(d>1.)discard;gl_FragColor=vec4(c.rgb,c.a*(1.-d)*(1.-d));}",
    });
    this.o = new THREE.Mesh(g, m);
    this.o.frustumCulled = false;
    this.o.renderOrder = additif ? 20 : 19;
    scene.add(this.o);
  }
  ajoute(x, y, z, vx, vy, vz, vie, taille, r, v, b, a = 1, grav = 0, frein = 0) {
    if (this.n >= this.max) return;
    const i = this.n++,
      p = i * 4,
      d = i * 8,
      P = this.P,
      C = this.C,
      D = this.D;
    P[p] = x;
    P[p + 1] = y;
    P[p + 2] = z;
    P[p + 3] = taille;
    C[p] = r;
    C[p + 1] = v;
    C[p + 2] = b;
    C[p + 3] = a;
    D[d] = vx;
    D[d + 1] = vy;
    D[d + 2] = vz;
    D[d + 3] = D[d + 4] = vie;
    D[d + 5] = a;
    D[d + 6] = grav;
    D[d + 7] = frein;
  }
  tick(dt) {
    const { P, C, D } = this;
    for (let i = this.n - 1; i >= 0; i--) {
      const p = i * 4,
        d = i * 8;
      D[d + 3] -= dt;
      if (D[d + 3] <= 0) {
        const q = --this.n;
        P.copyWithin(p, q * 4, q * 4 + 4);
        C.copyWithin(p, q * 4, q * 4 + 4);
        D.copyWithin(d, q * 8, q * 8 + 8);
        continue;
      }
      const f = Math.exp(-D[d + 7] * dt);
      D[d] *= f;
      D[d + 1] = D[d + 1] * f - D[d + 6] * dt;
      D[d + 2] *= f;
      P[p] += D[d] * dt;
      P[p + 1] += D[d + 1] * dt;
      P[p + 2] += D[d + 2] * dt;
      C[p + 3] = (D[d + 5] * D[d + 3]) / D[d + 4];
    }
    this.g.instanceCount = this.n;
    this.p.needsUpdate = this.c.needsUpdate = true;
  }
}
