import sys
s='<!doctype html><meta charset=utf8><style>body{margin:0;background:#000}canvas{width:100vw;height:100vh;display:block}</style><canvas id=c></canvas><script src=three.iife.js></script><script type=module>\n'+''.join(open(f).read() for f in sys.argv[1:])+'</script>'
open('essai.html','w').write(s)
