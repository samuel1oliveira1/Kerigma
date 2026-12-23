"""Capa padrão novo: Jacó de joelhos agarrado, rosto grande no centro, caixa branca no meio
(dentro da área 3:4 que a grade do perfil mostra: y 240–1680), selo NÍVEL: FÁCIL, sem referência."""
import sys
sys.path.insert(0, 'src')
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
FB = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
src = Image.open('ref/frame-amanhecer-v1.webp').convert('RGB')    # 756x1344
# recorte: rosto do Jacó (≈ x 340, y 790) grande e centralizado, com a mão e o ser de luz
cw = 360; ch = int(cw * 16 / 9)
cx, cy = 340, 857
box = (cx - cw // 2, cy - ch // 2 - 40, cx + cw // 2, cy + ch // 2 - 40)
im = src.crop(box).resize((1080, 1920), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 80, 2))
im = ImageEnhance.Contrast(im).enhance(1.05)
d = ImageDraw.Draw(im)
def badge(y):
    f = ImageFont.truetype(FB, 54); txt = 'NÍVEL: FÁCIL'
    w = d.textlength(txt, font=f) + 110; h = 96; x0 = 540 - w / 2
    d.rounded_rectangle([x0, y - h / 2, x0 + w, y + h / 2], 48, fill=(34, 197, 94), outline='white', width=5)
    d.ellipse([x0 + 26, y - 14, x0 + 54, y + 14], fill='white')
    d.text((558, y + 2), txt, font=f, fill='white', anchor='mm')
# caixa branca no meio da tela
sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([90, 1150, 990, 1440], 50, fill=(0, 0, 0, 110))
im.paste(sh, (0, 10), sh); d = ImageDraw.Draw(im)
d.rounded_rectangle([90, 1140, 990, 1430], 50, fill='white')
f = ImageFont.truetype(FB, 120)
d.text((540, 1222), 'ELE LUTOU', font=f, fill=(27, 16, 48), anchor='mm')
d.text((540, 1350), 'COM DEUS', font=f, fill=(27, 16, 48), anchor='mm')
badge(1530)
im.save('testes/capa-jaco-v2.jpg', quality=93)
# prévia de como a grade do perfil mostra (3:4 central)
g = im.crop((0, 240, 1080, 1680)).resize((300, 400)); g.save('testes/capa-jaco-v2-grade.png')
