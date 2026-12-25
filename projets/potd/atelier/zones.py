from lib import *
b,h,o=lire(S+'res/faculte.bin'); I=h['info']; U,OX,OZ=I['U'],I['OX'],I['OZ']
print(len(I['zones']),I['zones'])
for m in h['m']:
    z=I['zones'][m['zone']]
    if '@' in z:
        p,i=maille(b,h,o,m); a,c=p.min(0),p.max(0)
        print(z,m['nom'],m['mat'],m['t'],'px x %.0f-%.0f y %.0f-%.0f h %.2f-%.2f'%(a[0]/U+OX,c[0]/U+OX,a[2]/U+OZ,c[2]/U+OZ,a[1],c[1]))
print(sum(m['t'] for m in h['m']),'triangles')
for s in I['sols']: print(s[:8])
for c in I['circuits']: print(c['id'],[(n['o'],n['w'],n['h'],n.get('d'),n['H']) for n in c['nappes']])
