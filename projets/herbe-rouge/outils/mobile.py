from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for n,w,h in [('portrait',390,844),('paysage',844,390)]:
        pg=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True).new_page(); pg.goto('file:///home/claude/herbe/dist/herbe-rouge.html?test=1&dyn=0&graine=4242&q=low'); pg.wait_for_function("window.HERBE",timeout=90000)
        pg.evaluate("()=>{const H=HERBE;H.commencer();H.finIntro();const T=H.M.tripode;T.x=-20;T.z=-180;for(let i=0;i<75;i++)H.image(1/30,i>72);document.querySelector('#charge').hidden=true}"); pg.wait_for_timeout(2500); pg.evaluate("HERBE.image(1/60)"); pg.screenshot(path=f'captures/t-{n}.png'); print(n,pg.evaluate("JSON.stringify(HERBE.pipe.info)"))
        # niveau changé en direct
        if n=='paysage': pg.evaluate("HERBE.regler('medium');HERBE.image(1/60);HERBE.regler('low');HERBE.image(1/60)"); print('bascule',pg.evaluate("[HERBE.niveau,[...HERBE.vus].length,document.querySelector('#erreur').hidden]"))
