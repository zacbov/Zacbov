import sys
D='/tmp/claude-0/s/754770548526/scratchpad/srcs/'; h=open(D+'controller.html',encoding='utf8').read()
for a,f in(('/*VIGNETTES*/','vignettes.js'),('/*VOLANT*/','manette.js')): assert h.count(a)==1; h=h.replace(a,open(D+f,encoding='utf8').read())
open(sys.argv[1],'w',encoding='utf8').write(h); print('manette :',len(h))
