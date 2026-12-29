// SONS — tout est fabriqué par le navigateur, aucun fichier audio. Volume général : 0 (muet) à 1, 0.6 conseillé
const VOLUME=0.6;
let C=null,M=null,B=null; export const SON={ouvert:()=>!!C&&C.state==="running",
  demarre(){ if(C){ C.resume(); return; } const A=window.AudioContext||window.webkitAudioContext; if(!A) return; C=new A(); M=C.createGain(); M.gain.value=VOLUME; const k=C.createDynamicsCompressor(); M.connect(k); k.connect(C.destination); B=C.createBuffer(1,C.sampleRate,C.sampleRate); const a=B.getChannelData(0); for(let i=0;i<a.length;i++) a[i]=Math.random()*2-1; }};
const der={}, ok=(n,e)=>{ if(!C||C.state!=="running") return false; const t=C.currentTime; if(t-(der[n]??-9)<e) return false; der[n]=t; return true; }, env=(g,t,v,d)=>{ g.setValueAtTime(.0001,t); g.exponentialRampToValueAtTime(Math.max(.0002,v),t+.004); g.exponentialRampToValueAtTime(.0001,t+d); };
const note=(f0,f1,d,v,type="sine",r=0)=>{ const t=C.currentTime+r,o=C.createOscillator(),g=C.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+d); env(g.gain,t,v,d); o.connect(g); g.connect(M); o.start(t); o.stop(t+d+.05); };
const souffle=(f0,f1,d,v,r=0,q=1)=>{ const t=C.currentTime+r,n=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain(); n.buffer=B; f.type="bandpass"; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+d); env(g.gain,t,v,d); n.connect(f); f.connect(g); g.connect(M); n.start(t,Math.random()*.4,d+.1); };
Object.assign(SON,{
  frappe(c,f){ if(!ok("f",.1)) return; if(c){ souffle(2600,700,.16,.3+.5*f); note(420,130,.14,.4+.4*f,"triangle"); } else note(1500,800,.07,.35+.3*f,"triangle"); },
  elan(f){ if(ok("e",.2)) souffle(500,1600+f*1500,.22,.12+.2*f,0,.7); },
  mur(v){ if(ok("m",.05)) { const k=Math.min(1,v/5); note(520+Math.random()*80,240,.08,.15+.5*k,"triangle"); souffle(1800,600,.05,.2*k); } },
  sol(v){ if(ok("s",.05)) { const k=Math.min(1,v/5); note(260,110,.09,.1+.5*k); } },
  matelas(){ if(ok("t",.1)){ note(90,260,.32,.7); } }, obstacle(){ if(ok("o",.1)){ note(300,190,.18,.4,"square"); note(700,500,.1,.2,"square",.06); } },
  trou(){ if(!ok("tr",.5)) return; for(let i=0;i<4;i++) note(900-i*90,500,.05,.35-.06*i,"triangle",i*.07); [523,659,784,1046].forEach((f,i)=>note(f,f*1.002,.5,.24,"triangle",.32+i*.09)); },
  bravo(k=1){ if(!ok("b",1)) return; for(let i=0;i<46*k;i++) souffle(1400+Math.random()*1200,900,.035,.10+.1*Math.random(),.2+Math.random()*1.7*k,1.4); },
  rate(){ if(ok("r",.5)) [330,277,220].forEach((f,i)=>note(f,f*.98,.26,.2,"triangle",i*.17)); }, tour(){ if(ok("to",.3)) [587,880].forEach((f,i)=>note(f,f,.16,.2,"triangle",i*.1)); }
});
