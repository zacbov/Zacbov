/* Ciel procédural en shader, capté une fois par PMREMGenerator pour éclairer
   toute la scène. C'est ce qui donne des reflets et une ambiance cohérents
   sans la moindre image (méthode §5.2). */

import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(-0.42, 0.55, 0.72).normalize();

const VERT = /* glsl */`
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;            // toujours au fond
}`;

const FRAG = /* glsl */`
precision highp float;
varying vec3 vDir;
uniform vec3 uSun;
uniform float uTime;
uniform float uExposure;

float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y);
}
float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.07+vec2(1.3,7.1); a*=0.5; } return s; }

void main(){
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -1.0, 1.0);

  // dégradé zénith → horizon, crépuscule de match en nocturne
  vec3 zenith = vec3(0.016, 0.035, 0.075);
  vec3 mid    = vec3(0.055, 0.105, 0.170);
  vec3 horiz  = vec3(0.145, 0.185, 0.225);
  float t = pow(clamp(h, 0.0, 1.0), 0.55);
  vec3 col = mix(mix(horiz, mid, smoothstep(0.0, 0.28, h)), zenith, t);

  // halo chaud côté soleil / projecteurs
  float sd = max(dot(d, normalize(uSun)), 0.0);
  col += vec3(0.38, 0.26, 0.14) * pow(sd, 6.0) * 0.55;
  col += vec3(0.22, 0.17, 0.11) * pow(sd, 1.6) * 0.14;

  // disque solaire (valeurs HDR : c'est lui qui alimente les reflets)
  float disc = smoothstep(0.9992, 0.9997, sd);
  col += vec3(1.0, 0.92, 0.78) * disc * 22.0;

  // nuages hauts, lents
  if (h > 0.0) {
    vec2 uv = d.xz / max(h + 0.14, 0.05);
    float c = fbm(uv * 0.55 + vec2(uTime * 0.004, uTime * 0.002));
    c = smoothstep(0.52, 0.95, c) * smoothstep(0.0, 0.25, h);
    vec3 cc = mix(vec3(0.10, 0.12, 0.16), vec3(0.42, 0.40, 0.44), pow(sd, 2.0));
    col = mix(col, cc, c * 0.65);
  } else {
    col = mix(col, vec3(0.025, 0.045, 0.035), smoothstep(0.0, -0.25, h));
  }

  // lueur du stade sous l'horizon
  col += vec3(0.10, 0.11, 0.09) * smoothstep(0.12, -0.08, h) * 0.6;

  gl_FragColor = vec4(col * uExposure, 1.0);
}`;

export function createSky(ctx) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: SUN_DIR.clone() },
      uTime: { value: 0 },
      uExposure: { value: 1 }
    },
    vertexShader: VERT, fragmentShader: FRAG,
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    toneMapped: false
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.scale.setScalar(900);
  return {
    mesh, mat,
    update(dt) { mat.uniforms.uTime.value += dt; },
    /* Capture : le ciel devient la lumière d'ambiance de toute la scène. */
    capture(renderer, scene) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const tmp = new THREE.Scene();
      const m2 = mesh.clone();
      m2.material = mat;
      tmp.add(m2);
      const rt = pmrem.fromScene(tmp, 0, 1, 1200);
      scene.environment = rt.texture;
      scene.environmentIntensity = 1.0;
      pmrem.dispose();
      return rt.texture;
    }
  };
}
