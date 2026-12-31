import json,sys; from PIL import Image,ImageDraw,ImageFont
G=json.load(open('geom2.json')); C=dict(corridor=(235,235,225),outdoor=(205,225,200),ru=(250,215,190),library=(245,200,225),amphi=(190,225,235),stair=(255,240,170),tp=(245,190,190))
def carte(lv,x0,y0,x1,y1,k,out):
    g=G[lv]; I=Image.new('RGB',(int((x1-x0)*k),int((y1-y0)*k)),(120,120,130)); d=ImageDraw.Draw(I); T=lambda x,y:((x-x0)*k,(y-y0)*k); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
    for w in g['walk']: a=T(w['x'],w['y']); b=T(w['x']+w['w'],w['y']+w['h']); d.rectangle([*a,*b],fill=C.get(w.get('cat') or w.get('type'),(240,240,240)))
    for k_,c in(('obstacles',(170,140,100)),('walls',(30,30,40))):
        for w in g[k_]:
            if 'x' in w: a=T(w['x'],w['y']); b=T(w['x']+w['w'],w['y']+w['h']); d.rectangle([*a,*b],fill=c)
    for w in g['doors']:
        if 'x' in w: a=T(w['x'],w['y']); b=T(w['x']+w['w'],w['y']+w['h']); d.rectangle([*a,*b],outline=(220,60,30))
    for n,c in G['cages'].items():
        if lv in c['levels']: a=T(c['x'],c['y']); b=T(c['x']+c['w'],c['y']+c['h']); d.rectangle([*a,*b],outline=(200,150,0),width=3); d.text((a[0]+4,a[1]+4),n+' '+str(c.get('o')),fill=(160,90,0),font=f)
    for p in G['places']:
        if p['l']==lv and x0<p['x']+p['w']/2<x1 and y0<p['y']+p['h']/2<y1: d.text(T(p['x']+p['w']/2-30,p['y']+p['h']/2),p['n'],fill=(20,40,160),font=f)
    for q in range(int(x0//50+1)*50,int(x1),50): d.line([T(q,y0),T(q,y0+6)],fill=(255,0,0)); d.text((T(q,y0)[0]+2,6),str(q),fill=(255,255,0) if q%100==0 else (200,200,120),font=f)
    for q in range(int(y0//50+1)*50,int(y1),50): d.line([T(x0,q),T(x0+6,q)],fill=(255,0,0)); d.text((8,T(x0,q)[1]-7),str(q),fill=(255,255,0),font=f)
    I.save(out)
carte('rdc',2520,880,2960,1700,1.5,'c_ru.png'); carte('ssol1',4150,860,4870,1720,1.2,'c_ca.png'); carte('rdc',3960,560,4870,960,1.7,'c_en.png'); carte('e4',3840,560,4870,1060,1.6,'c_e4.png')
print(json.dumps({k:v for k,v in G['cages'].items() if k in('stV','stNE') or (3950<v['x']<4100 and 500<v['y']<700) or v['x']>4650},ensure_ascii=False)[:2500])
