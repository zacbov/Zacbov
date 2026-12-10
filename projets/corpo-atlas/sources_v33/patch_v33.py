import sys,re
S=sys.argv[1]
h=open(S+'/src/repo/projets/corpo-atlas/index.html',encoding='utf-8').read()
data=open(S+'/v33/nt_data.js',encoding='utf-8').read()
eng=open(S+'/v33/nt_engine.js',encoding='utf-8').read()
mark="/* ══════════════════════════════════════════════════════\n   🚶 MODE « MARCHE »"
assert h.count(mark)==1
h=h.replace(mark, data+"\n"+eng+"\n\n"+mark)
# toolbar button after btbrain
i=h.index('id="btbrain"'); j=h.index('</button>',i)+len('</button>')
btn='\n        <button class="tbtn" id="btnt" onclick="toggleNT();closeDropdowns()" title="Neurotransmetteurs : dopamine, sérotonine, noradrénaline, acétylcholine, douleur — voies, noyaux et cibles des médicaments">💊 <span>Neurotransmetteurs<span class="tb-sub">Voies, noyaux et cibles des médicaments</span></span></button>'
h=h[:j]+btn+h[j:]
old='<button class="tbtn" id="btdouleur" onclick="toggleDouleur();closeDropdowns()">⚡ Douleur</button>'
assert h.count(old)==1
h=h.replace(old,'<button class="tbtn" id="btdouleur" onclick="ntOpenPain();closeDropdowns()" title="Voies de la douleur et antalgiques (mode Neurotransmetteurs)">⚡ Douleur</button>')
h=h.replace("/* ── Moteur du mode « Neurotransmetteurs » ── */","/* ── Moteur du mode « Neurotransmetteurs » ── */\nfunction ntOpenPain(){ if(ntMode&&NT.sys==='pain'){ toggleNT(); return; } if(ntMode) ntSetSys('pain'); else toggleNT('pain'); }",1)
open(S+'/v33/corpoatlas.html','w',encoding='utf-8').write(h)
print(len(h))
