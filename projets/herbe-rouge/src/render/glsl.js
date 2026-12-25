/* Bruit, reliefs et couleur du sol partagés par le terrain, l'herbe et les décalcomanies. */
export const BRUIT = /* glsl */`
float hs1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hs2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hs1(i),hs1(i+vec2(1,0)),f.x),mix(hs1(i+vec2(0,1)),hs1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*br(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s/.9375; }
float br3(vec3 p){ return mix(br(p.xy+floor(p.z)*17.),br(p.xy+floor(p.z)*17.+17.),smoothstep(0.,1.,fract(p.z))); }
`;
export const BOSSE = /* glsl */`
vec3 bosse(vec3 N, vec3 p, float h){ vec3 dx=dFdx(p),dy=dFdy(p); vec3 r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*N-g); }
`;
export const SOL = /* glsl */`
uniform sampler2D tBiome, tSol, tChamp, tHerbe;   // biomes ; routes, lisières, bourgs, rive ; parcelles ; herbe rouge et cendre
const float COTE=1040.;
vec2 uvM(vec2 p){ return p/COTE+.5; }
/* couleur (linéaire) du sol nu ; r = rugosité, h = relief fin */
vec3 couleurSol(vec2 p, float detail, out float r, out float h){
  vec2 uv=uvM(p); float n1=fbm(p*.021), n2=fbm(p*.17+3.), n3=detail>0.?br(p*2.3):.5;
  vec2 tors=(vec2(br(p*.12),br(p*.12+40.))-.5)*3.;
  vec4 B=texture2D(tBiome,uv), S=texture2D(tSol,uvM(p+tors*.6)), C=texture2D(tChamp,uvM(p+tors));
  float route=S.r*20., rive=S.a*60., bourg=S.b, a=C.g*6.2832; float rang=dot(p,vec2(cos(a),sin(a)));
  float k=C.r; vec3 pre=mix(vec3(.060,.092,.022),vec3(.125,.150,.040),n2), c=pre; h=n2*.25+n3*.12; r=.95;
  float sillon=sin(rang*3.4)*.5+.5;
  if(k>.80){ c=mix(vec3(.100,.062,.034),vec3(.175,.115,.066),sillon*.7+n2*.3); h=sillon*.27*detail+n3*.15; }        // labour
  else if(k>.56){ c=mix(vec3(.245,.165,.050),vec3(.400,.290,.100),n2*.7+.3*sin(rang*1.7+n1*4.)*.5+.15); h=n3*.30; }    // blé
  else if(k>.42){ float an=smoothstep(.35,.65,sin(rang*.9)*.5+.5); c=mix(vec3(.170,.175,.060),vec3(.330,.285,.120),an*.8+n2*.2); h=an*.25; } // foin fauché
  c=mix(c,c*vec3(1.12,1.0,.82),n1*.8);
  float foret=B.r,lande=B.g,marais=B.b,craie=B.a;
  c=mix(c,mix(vec3(.040,.042,.018),vec3(.090,.066,.030),n2),foret);
  float bruy=smoothstep(.42,.62,n2+n1*.25-.12); c=mix(c,mix(vec3(.105,.098,.040),vec3(.190,.085,.120),bruy),lande);
  float mare=smoothstep(.56,.66,n1*.55+n2*.45); c=mix(c,mix(vec3(.052,.078,.026),vec3(.030,.030,.020),mare),marais); r=mix(r,mix(.9,.18,mare),marais); h=mix(h,n2*.3*(1.-mare),marais);
  float roc=smoothstep(.50,.66,n2*.6+n1*.4); c=mix(c,mix(vec3(.150,.165,.075),vec3(.560,.530,.450),roc),craie); h+=roc*craie*.35;
  c=mix(c,mix(vec3(.150,.122,.085),vec3(.235,.200,.150),n2),bourg*.88);
  float bord=route+ (n2-.5)*3.; float ch=1.-smoothstep(2.6,4.2,bord); float orn=smoothstep(.55,.1,abs(route-1.35));
  c=mix(c,mix(vec3(.225,.172,.112),vec3(.145,.108,.070),orn*.7+n3*.2),ch); h=mix(h,n3*.12-orn*.22,ch); r=mix(r,.92-orn*.12,ch);
  float vase=1.-smoothstep(11.,17.,rive+(n2-.5)*5.); c=mix(c,vec3(.070,.056,.036),vase); r=mix(r,.42,vase);
  c*=.80+.40*n3*detail+.20*(1.-detail);
  return c;
}
/* recouvrement de l'herbe rouge (0 à 1) avec un front déchiqueté */
float recouvre(vec2 p){ float d=texture2D(tHerbe,uvM(p)).r; return smoothstep(.24,.46,d+(fbm(p*.22)-.5)*.42*step(.004,d)); }
`;
/* position monde transmise au fragment, instanciation comprise */
export const MONDE_V = /* glsl */`{ vec4 m4=vec4(transformed,1.);
#ifdef USE_INSTANCING
 m4=instanceMatrix*m4;
#endif
 vMonde=(modelMatrix*m4).xyz; }`;

/* Greffe du code dans un matériau standard de Three, sans copier le matériau. */
export function greffer(mat, cle, u, g) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    const R = (src, ch, code, avant) => { const t = '#include <' + ch + '>'; if (!src.includes(t)) throw new Error('greffe impossible : ' + ch); return src.replace(t, avant ? code + '\n' + t : t + '\n' + code); };
    let v = sh.vertexShader, f = sh.fragmentShader;
    if (g.vDecl) v = R(v, 'common', g.vDecl);
    if (g.vNormale) v = R(v, 'beginnormal_vertex', g.vNormale);
    if (g.vPos) v = R(v, 'begin_vertex', g.vPos);
    if (g.fDecl) f = R(f, 'common', g.fDecl);
    if (g.fCouleur) f = R(f, 'color_fragment', g.fCouleur);
    if (g.fRugo) f = R(f, 'roughnessmap_fragment', g.fRugo);
    if (g.fMetal) f = R(f, 'metalnessmap_fragment', g.fMetal);
    if (g.fNormale) f = R(f, 'normal_fragment_maps', g.fNormale);
    if (g.fEmis) f = R(f, 'emissivemap_fragment', g.fEmis);
    if (g.fAo) f = R(f, 'aomap_fragment', g.fAo);
    if (g.fFin) f = R(f, 'opaque_fragment', g.fFin);
    if (g.fAvantCoupe) f = R(f, 'alphatest_fragment', g.fAvantCoupe, true);
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => cle;
  return mat;
}
