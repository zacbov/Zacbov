import re
s=open('batir3.py').read().replace("for r0,r1 in runs: facade(","RUNS.append((l,a,b,L,nb,vis));\n                for r0,r1 in runs: facade(").replace("nf=0\n","nf=0;RUNS=[]\n",1)
exec(s)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
def tr(l,x0,y0,x1,y1,fic):
    fig,ax=plt.subplots(figsize=(14,14*(y1-y0)/(x1-x0)))
    for p in P:
        if p['l']==l:
            for q in polys(p['g']): ax.fill(*q.exterior.xy,color='#cfe8cf' if p['t']=='outdoor' else '#eee' ,ec='#aaa')
    for l_,a,b,L,nb,vis in RUNS:
        if l_!=l: continue
        for k,v in enumerate(vis):
            t0,t1=k/nb,(k+1)/nb; ax.plot([a[0]+(b[0]-a[0])*t0,a[0]+(b[0]-a[0])*t1],[a[1]+(b[1]-a[1])*t0,a[1]+(b[1]-a[1])*t1],color='b' if v else 'r',lw=2)
    ax.set_xlim(x0,x1);ax.set_ylim(y1,y0);ax.set_aspect('equal');fig.tight_layout();fig.savefig(fic,dpi=60);plt.close(fig)
tr('ssol1',500,200,4900,2700,'/tmp/f1.png'); tr('rdc',500,200,4900,2700,'/tmp/f2.png')
