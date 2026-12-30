"""photo/photo.jpg -> contenu/photo.bin (800x480, 1 bit)."""
from PIL import Image, ImageOps
im = ImageOps.exif_transpose(Image.open("photo/photo.jpg")).convert("L")
im = ImageOps.autocontrast(ImageOps.fit(im, (800, 480)), 1)
open("contenu/photo.bin", "wb").write(im.convert("1").tobytes())
