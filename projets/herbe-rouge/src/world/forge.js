/* La forge : assemble des pièces en un seul maillage. Chaque sommet porte sa couleur et sa matière,
   si bien que maisons, canons, cuirassé et machines partagent un unique programme graphique. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { BRUIT, BOSSE, MONDE_V, greffer } from '../render/glsl.js';

/* matières : [numéro, rugosité, métal] */
export const MAT = { uni: [0, .8, 0], brique: [1, .9, 0], tuile: [2, .82, 0], ardoise: [3, .6, 0], enduit: [4, .92, 0], bois: [5, .85, 0], vitre: [6, .12, 0], martien: [7, .36, .92], acier: [8, .5, .85], pierre: [9, .9, 0], chair: [10, .35, 0], beton: [11, .92, 0], lueur: [12, .4, 0], chaume: [13, 1, 0] };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function forge() {
  const L = [], pile = [new THREE.Matrix4()];
  const aj = (g, mat, col, x = 0, y = 0, z = 0, o = {}) => {
    if (g.index) g = g.toNonIndexed(); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const r = o.rot || [0, 0, 0], s = o.ech || [1, 1, 1]; _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2])); g.applyMatrix4(_m); g.applyMatrix4(pile[pile.length - 1]);
    const n = g.attributes.position.count, M = MAT[mat], c = new Float32Array(n * 3), m = new Float32Array(n * 4), k = new THREE.Color(col); for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; m[i * 4] = M[0]; m[i * 4 + 1] = o.rugo ?? M[1]; m[i * 4 + 2] = o.metal ?? M[2]; m[i * 4 + 3] = o.lueur || 0; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(m, 4)); L.push(g); return f;
  };
  const f = {
    aj,
    boite: (mat, col, w, h, d, x, y, z, o) => aj(new THREE.BoxGeometry(w, h, d), mat, col, x, y, z, o),
    cyl: (mat, col, r0, r1, h, x, y, z, o = {}) => aj(new THREE.CylinderGeometry(r1, r0, h, o.seg || 12, 1, !!o.ouvert), mat, col, x, y, z, o),
    sphere: (mat, col, r, x, y, z, o = {}) => aj(new THREE.SphereGeometry(r, o.seg || 14, o.seg2 || 9, 0, 6.2832, 0, o.arc || Math.PI), mat, col, x, y, z, o),
    tore: (mat, col, R, r, x, y, z, o = {}) => aj(new THREE.TorusGeometry(R, r, o.seg2 || 6, o.seg || 24, o.arc || 6.2832), mat, col, x, y, z, o),
    tour: (mat, col, pts, x, y, z, o = {}) => aj(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 24), mat, col, x, y, z, o),
    prisme: (mat, col, pts, ep, x, y, z, o = {}) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: !!o.biseau, bevelSize: o.biseau || 0, bevelThickness: o.biseau || 0, bevelSegments: 1 }); g.translate(0, 0, -ep / 2); return aj(g, mat, col, x, y, z, o); },
    tuyau: (mat, col, pts, r0, r1, o = {}) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', o.tension ?? .5), n = o.pas || pts.length * 5, g = new THREE.TubeGeometry(c, n, 1, o.seg || 7), P = g.attributes.position, k = (o.seg || 7) + 1; for (let i = 0; i <= n; i++) { const a = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j < k; j++) { const q = i * k + j; P.setXYZ(q, a.x + (P.getX(q) - a.x) * r, a.y + (P.getY(q) - a.y) * r, a.z + (P.getZ(q) - a.z) * r); } } return aj(g, mat, col, 0, 0, 0, o); },
    dans: (pos, rot, fn, ech = [1, 1, 1]) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...ech)); pile.push(pile[pile.length - 1].clone().multiply(m)); fn(f); pile.pop(); return f; },
    geo: () => { const g = mergeVertices(mergeGeometries(L), 1e-4); g.computeBoundingSphere(); return g; }
  };
  return f;
}

/* le matériau commun des objets construits */
export function matiereObjet(C, temps, ext, inst) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  return greffer(m, 'objet' + (inst ? '-i' : ''), Object.assign({ temps, tHerbe: C.tHerbe }, ext.uniforms(['mur', 'tuile', 'metal', 'beton'])), {
    vDecl: 'attribute vec4 aMat; varying vec4 vMat; varying vec3 vObj,vNo,vMonde; varying vec3 vEt;' + (inst ? 'attribute vec3 aEtat;' : 'uniform vec3 uEtat;'),
    vPos: `vMat=aMat; vNo=objectNormal; vEt=${inst ? 'aEtat' : 'vec3(0.)'}; vObj=position;
#ifdef USE_INSTANCING
 vObj*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
#endif
` + MONDE_V,
    fDecl: `varying vec4 vMat; varying vec3 vObj,vNo,vMonde,vEt; uniform sampler2D tHerbe; uniform float temps; float oR,oM,oH,oE; vec3 oD;
` + BRUIT + BOSSE + ext.glsl(['mur', 'tuile', 'metal', 'beton']) + `
      vec4 brq(vec2 u,vec2 t,float j){ u/=t; float l=floor(u.y); u.x+=mod(l,2.)*.5; vec2 c=floor(u),f=fract(u); vec2 b=min(f,1.-f)*t; return vec4(smoothstep(0.,j,min(b.x,b.y)),hs1(c+.7),f); }`,
    fCouleur: `int id=int(vMat.x+.5); vec3 nO=normalize(vNo), aN=abs(nO); vec2 u=aN.y>.75?vObj.xz:(aN.x>aN.z?vObj.zy:vObj.xy); float fin=1.-smoothstep(.06,.24,max(length(dFdx(vObj)),length(dFdy(vObj))));
      vec3 c=diffuseColor.rgb; oR=vMat.y; oM=vMat.z; oE=vMat.w; oH=0.; oD=vec3(0.,0.,1.); float g=fbm(u*.7+vEt.y*37.), gg=br(u*3.1+vEt.y*11.), pied=smoothstep(1.6,0.,vObj.y);
      if(id==1){ vec4 b=brq(u,vec2(.52,.17),.022); c*=mix(.72,1.28,mix(.5,b.y,fin)); c=mix(mix(c,vec3(.30,.27,.22),.18),mix(vec3(.30,.27,.22),c,b.x),fin); oH=b.x*.05*fin; c*=.75+.45*g; if(ext_mur>.5){ c*=mix(vec3(1.),ext_mur_c(u*.28)*2.2,.8); oD=ext_mur_d(u*.28).xyz; } }
      else if(id==2||id==3){ float pe=length(vec2(aN.y,0.)); vec2 w=vec2(aN.x>aN.z?vObj.z:vObj.x,vObj.y*1.45); vec4 b=brq(w,id==2?vec2(.40,.34):vec2(.55,.30),.03); c*=mix(.70,1.30,mix(.5,b.y,fin)); oH=(1.-b.w)*.10*fin; c*=mix(1.,.55+.45*smoothstep(0.,.25,b.w),fin); c*=.72+.5*g; c=mix(c,vec3(.085,.105,.035),smoothstep(.62,.80,g)*.55); if(ext_tuile>.5){ c*=mix(vec3(1.),ext_tuile_c(w*.3)*2.2,.8); oD=ext_tuile_d(w*.3).xyz; } }
      else if(id==4){ c*=.80+.32*g+.08*gg; float col=smoothstep(.55,.85,br(vec2(u.x*2.3,u.y*.18))); c*=1.-.20*col; oH=gg*.02; }
      else if(id==5){ float v=br(vec2(u.x*7.,u.y*.8)); c*=.65+.6*v; vec2 pl=fract(u/vec2(.34,9.)); c*=mix(1.,smoothstep(0.,.07,min(pl.x,1.-pl.x)),fin*.7); oH=v*.03*fin; }
      else if(id==6){ float allume=step(.72,vEt.y+vEt.z*.0)*0.; oE=0.; c=mix(c,vec3(.03,.04,.05),.6); oR=.08; }
      else if(id==7){ vec2 pa=vec2(atan(vObj.x,vObj.z)*3.2,vObj.y*.62); vec4 b=brq(pa,vec2(1.7,1.05),.045); float us=smoothstep(.45,.85,fbm(u*1.3+5.)), ray=br(vec2(u.x*1.2,u.y*22.))*br(u*2.); c*=mix(.82,1.16,b.y); c=mix(c,c*vec3(1.35,.85,.55),us*.6); c*=mix(.42,1.,mix(1.,b.x,fin)); oR=clamp(mix(.24,.62,us)+ray*.22+(1.-b.x)*.25*fin,.15,.9); oM=mix(.95,.55,us); oH=b.x*.035*fin+us*.012;
        vec2 rv=vec2(b.z,b.w)-vec2(.07,.12); float riv=smoothstep(.035,.02,length(rv*vec2(1.7,1.05)))*fin; oH+=riv*.05; c*=1.+riv*.5; if(ext_metal>.5){ c*=mix(vec3(1.),ext_metal_c(u*.16)*2.,.7); oD=ext_metal_d(u*.16).xyz; } }
      else if(id==8){ float ro=smoothstep(.55,.8,g*.6+gg*.4); c=mix(c,vec3(.16,.075,.035),ro*.55); oR=mix(oR,.9,ro); oM*=1.-ro*.7; oH=gg*.01; if(ext_metal>.5) oD=ext_metal_d(u*.2).xyz; }
      else if(id==9){ vec4 b=brq(u,vec2(.95,.46),.035); c*=mix(.80,1.18,mix(.5,b.y,fin)); c*=mix(1.,.55+.45*b.x,fin); oH=b.x*.06*fin; c*=.72+.5*g; c=mix(c,vec3(.10,.115,.055),smoothstep(.6,.85,g)*.4); if(ext_mur>.5) oD=ext_mur_d(u*.2).xyz; }
      else if(id==10){ float v=abs(br(u*2.2)-.5)*2.; c*=.6+.7*g; c=mix(c*1.6,c,smoothstep(0.,.3,v)); oH=g*.12; oR=.28+.2*v; }
      else if(id==11){ c*=.70+.5*g; vec2 pl=fract(u/vec2(9.,.9)); c*=mix(1.,.75,fin*(1.-smoothstep(0.,.04,min(pl.y,1.-pl.y)))); oH=gg*.02; if(ext_beton>.5){ c*=mix(vec3(1.),ext_beton_c(u*.15)*2.,.8); oD=ext_beton_d(u*.15).xyz; } }
      else if(id==12){ oE*=.82+.18*sin(temps*3.1+vMonde.x*.2)+.10*br(vec2(temps*9.,1.)); }
      else if(id==13){ float v=br(vec2(u.x*16.,u.y*1.3)); c*=.55+.75*v; c*=.8+.35*g; oH=v*.06*fin; }
      else c*=.82+.3*g;
      if(id<7||id==9||id==13) c=mix(c,c*vec3(.55,.47,.38),pied*.6);
      float br0=smoothstep(.0,1.,vEt.x*1.5-1.+fbm(u*1.4+3.)*.8+vEt.x*.5); c=mix(c,vec3(.014,.012,.011)*(1.+gg),br0*.94); oR=mix(oR,.95,br0); oE+=0.; float brs=br0*(1.-br0)*4.*step(.02,vEt.z); 
      float lr=texture2D(tHerbe,vMonde.xz/1040.+.5).r; float gr=smoothstep(.35,.9,lr)*step(fbm(vMonde.xz*.5+vMonde.y*.35),.60-smoothstep(1.,7.,vObj.y)*.35)*float(id!=7&&id!=12&&id!=10); c=mix(c,vec3(.26,.014,.012)*(.5+.8*gg),gr); oR=mix(oR,.4,gr); oM*=1.-gr; oH+=gr*.12;
      diffuseColor.rgb=c;`,
    fRugo: 'roughnessFactor=clamp(oR*oD.z,.05,1.);', fMetal: 'metalnessFactor=clamp(oM,0.,1.);',
    fNormale: 'normal=bosse(normal,-vViewPosition,oH); if(dot(oD.xy,oD.xy)>0.){ vec3 T=normalize(cross(vec3(0.,1.,.01),normal)); normal=normalize(normal+(T*oD.x+cross(normal,T)*oD.y)*.7); }',
    fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*oE+vec3(2.2,.42,.05)*brs*smoothstep(.52,.74,fbm(u*1.9+vec2(0.,-temps*.7)));'
  });
}
