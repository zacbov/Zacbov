# Récupère les modèles 3D d'origine (CC BY 4.0, voir SOURCES.md) dans modeles-source/. Usage : python3 outils/telecharger_modeles.py
import os, urllib.request
D = os.path.dirname(os.path.abspath(__file__)) + "/../modeles-source/"; os.makedirs(D, exist_ok=True)
M = {
 "dcbe89cd": "glbs/000-039/dcbe89cd5de243af8e4677b769a831c6.glb",
 "cfaa6e4b": "glbs/000-103/cfaa6e4bae134662988ac7190b8b3e5d.glb",
 "1be4bb0f": "glbs/000-067/1be4bb0f8c05423abdccb50b779de6e6.glb",
 "d2e0c387": "glbs/000-025/d2e0c38707c742d88ed4bd85df4ec8bf.glb",
 "c206d286": "glbs/000-085/c206d286719e49fb8a0c1e90bb45e435.glb",
 "527929da": "glbs/000-036/527929dafda34929a1e87031c8ddf689.glb",
 "76f4c7ae": "glbs/000-111/76f4c7ae0b3e4cf9a57613ab991fad06.glb",
 "e80b2307": "glbs/000-159/e80b230722904f9a9b44d50c647a7a9f.glb",
 "d2306e21": "glbs/000-057/d2306e219d214473b5cdc189a58c3ad7.glb",
 "027745f8": "glbs/000-000/027745f8b9fd44d0aedcfe814c8f6bd1.glb",
 "325abbe1": "glbs/000-089/325abbe1c6614dd58480db5557c4c7a2.glb",
 "381b1653": "glbs/000-073/381b165320b84debbb12488ef08f5724.glb",
 "99e0c531": "glbs/000-016/99e0c531259d43ada21e4a721ac8a0a7.glb",
 "a5b4ea23": "glbs/000-142/a5b4ea23042345149e9cd83f500125d9.glb",
 "37874b9b": "glbs/000-028/37874b9b907f444e84a0451523192ed2.glb",
 "80a0b8a6": "glbs/000-093/80a0b8a6c4314da4a7b3a7cfe6cec1d4.glb",
 "365c3bfd": "glbs/000-083/365c3bfd19494dfea145fb4e5d15d0bc.glb",
 "14c74d14": "glbs/000-137/14c74d148326448c8edb5fee81be3894.glb"
}
for n, p in M.items():
    f = D + n + ".glb"
    if not os.path.exists(f): print(n); urllib.request.urlretrieve("https://huggingface.co/datasets/allenai/objaverse/resolve/main/" + p, f)
