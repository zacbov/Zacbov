import {anim100,avatar,OS} from './acteurs.mjs'; const S='/tmp/claude-0/s/242061180331/scratchpad/';
const a=avatar(S+'dl/rb/Assets/Avatars/Professions/Medical_Male_03/Export/Medical_Male_03.fbx');
for(const f of ['Zombie_FW','Zombie_FR','Zombie_ID']){ const z=anim100(S+'dl/'+f+'.glb',a.repos); console.log(f,z.length); let l=''; for(let i=0;i+15<z.length;i+=15){ const d=z[i+15].p.clone().sub(z[i].p); l+=`${i}:${(Math.hypot(d.x,d.z)*2).toFixed(2)}@${(Math.atan2(d.x,d.z)*57.3).toFixed(0)} `; } console.log(l.slice(0,5200)); }
