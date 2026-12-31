export const Q=new URLSearchParams(location.search);
export const flag=(k,d)=>Q.has(k)?Q.get(k)!=='0':d;
export const YAW=Math.PI/4;                     // caméra en diagonale : chaque mur montre deux faces
export const PITCH=0.93;                        // ≈ 53° au-dessus de l'horizon
export const ECH=0.72;                          // taille des corps : une case vaut une unité
/* Niveaux de qualité. Le nombre de lumières et les passes sont fixés par niveau. */
export const TIERS={
 low:   {scale:.75, dpr:1.25, msaa:0, shadow:512,  lights:4, ao:0, scatter:1, bloom:4, tex:512,  parts:500, foule:55},
 medium:{scale:.90, dpr:1.5,  msaa:2, shadow:512,  lights:5, ao:1, scatter:1, bloom:5, tex:512,  parts:900, foule:90},
 high:  {scale:1,   dpr:1.75, msaa:4, shadow:1024, lights:6, ao:1, scatter:1, bloom:6, tex:1024, parts:1400, foule:130},
 ultra: {scale:1,   dpr:2,    msaa:4, shadow:2048, lights:8, ao:1, scatter:1, bloom:6, tex:1024, parts:1400, foule:150},
};
/* mode simplifié : matériaux légers, ni ombres ni lumière dans l'air. Dernier recours si la carte refuse le reste. */
export const MODE={simple:false};
export const SIMPLE={scale:.8, dpr:1.25, msaa:0, shadow:0, lights:4, ao:0, scatter:0, bloom:3, tex:512, parts:400, foule:50};
export const tierDe=t=>MODE.simple?SIMPLE:TIERS[t];
export const ORDER=['low','medium','high','ultra'];
const KEY='catacombes.reglages.v1';
export const SET={q:'auto',vol:.8,mus:.6,shake:1,num:true};
try{ const s=JSON.parse(localStorage.getItem(KEY)||'{}');
  if(['auto',...ORDER].includes(s.q)) SET.q=s.q;
  for(const k of ['vol','mus','shake']) if(typeof s[k]==='number'&&s[k]>=0&&s[k]<=1) SET[k]=s[k];
  if(typeof s.num==='boolean') SET.num=s.num; }catch(e){}
export function saveSet(){ try{ localStorage.setItem(KEY,JSON.stringify(SET)); }catch(e){} }
export function autoTier(gl){
  if(Q.has('q')&&TIERS[Q.get('q')]) return Q.get('q');
  if(SET.q!=='auto') return SET.q;
  const touch=matchMedia('(pointer:coarse)').matches;
  if(touch) return 'low';
  let r=''; try{ const x=gl.getExtension('WEBGL_debug_renderer_info'); r=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):''; }catch(e){}
  if(/mali|adreno|powervr|swiftshader|llvmpipe|software/i.test(r)||(/intel/i.test(r)&&!/arc/i.test(r))) return 'medium';
  return 'high';
}
/* Résolution dynamique : baisse vite, remonte lentement, délai doublé à chaque baisse. */
export class Governor{
  constructor(apply,demote){ this.s=1; this.apply=apply; this.demote=demote; this.n=0; this.sum=0; this.wait=3.5; this.back=4; this.cool=0; this.floor=0; this.avg=16; this.on=flag('dyn',true); }
  tick(raw){ if(raw>.25) return;
    if(this.wait>0){ this.wait-=raw; return; } this.cool-=raw; this.n++; this.sum+=raw*1000; if(this.n<45) return;
    const a=this.avg=this.sum/this.n; this.n=0; this.sum=0; if(!this.on) return;
    if(a>21.5){ if(this.s<=.6){ if(a>26&&++this.floor>=2){ this.floor=0; this.s=1; this.wait=2; this.demote(); } return; }
      this.s=Math.max(.6,this.s-(a>30?.2:.1)); this.back=Math.min(60,this.back*2); this.cool=this.back; this.apply(this.s); }
    else if(a<17.4&&this.s<1&&this.cool<=0){ this.s=Math.min(1,this.s+.1); this.cool=this.back; this.apply(this.s); } }
}
