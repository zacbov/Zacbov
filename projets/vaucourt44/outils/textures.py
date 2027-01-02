# Compte les textures de chaque matière : plus de 16 et la matière disparaît sur beaucoup de cartes graphiques
import asyncio,sys,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for q in sys.argv[1:] or ['haut']:
      pg=await b.new_page(viewport={'width':320,'height':180})
      pg.on('console',lambda m:print('C',m.text[:300])); pg.on('pageerror',lambda e:print('E',str(e)[:300]))
      await pg.goto('file:///home/pilote/jeu/index.html?photo=1&q='+q); await pg.wait_for_function('window.__pret',timeout=400000)
      r=await pg.evaluate('''()=>{const V=__V,g=V.renderer.getContext(),o=[];for(const p of V.renderer.info.programs){const n=g.getProgramParameter(p.program,g.ACTIVE_UNIFORMS);let c=0,l=[];for(let i=0;i<n;i++){const u=g.getActiveUniform(p.program,i);if([g.SAMPLER_2D,g.SAMPLER_3D,g.SAMPLER_CUBE,g.SAMPLER_2D_SHADOW,g.SAMPLER_2D_ARRAY,g.SAMPLER_2D_ARRAY_SHADOW].includes(u.type)){c+=u.size;l.push(u.name+(u.size>1?'x'+u.size:''))}}o.push([c,p.name+' '+p.cacheKey.slice(0,60),l.join(' ')])}return [g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS),o.sort((a,b)=>b[0]-a[0])]}''')
      print(q,'max ici',r[0]); [print(x[0],x[1][:70].replace('\n',' '),x[2] if x[0]>12 else '') for x in r[1][:8]]
      print('DEPASSEMENT' if r[1][0][0]>16 else 'OK <=16')
    await b.close()
asyncio.run(main())
