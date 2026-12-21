"""Teste de animação grátis a partir de um quadro parado (cena 3: Jacó sozinho).
Push-in de câmera baixa, luz dourada pulsando, brasas subindo, névoa,
texto grande e legenda palavra por palavra (68%–72%). Gera vídeo 1080x1920 30fps.
Uso: python3 animar_still.py <imagem> <saida.mp4>
"""
import sys, math, random, subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS, DUR = 1080, 1920, 30, 6.0
N = int(FPS * DUR)
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
FONT2 = '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
FONT3 = '/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf'

base = Image.open(SRC).convert('RGB')
base = base.resize((W * 2, H * 2), Image.LANCZOS)          # base em 2x para zoom suave
ease = lambda x: x * x * (3 - 2 * x)

# ponto da figura de luz (proporção da imagem) e foco do push-in (rosto do Jacó)
LIGHT = (0.79, 0.58)
FOCUS = (0.40, 0.50)

def radial(size, color, power=2.0):
    g = Image.new('L', (size, size))
    d = ImageDraw.Draw(g)
    for r in range(size // 2, 0, -2):
        a = int(255 * (1 - r / (size / 2)) ** power)
        d.ellipse([size / 2 - r, size / 2 - r, size / 2 + r, size / 2 + r], fill=a)
    layer = Image.new('RGB', (size, size), color)
    return layer, g
glow_rgb, glow_a = radial(700, (255, 200, 110), 1.6)

random.seed(4)
embers = [dict(x=random.uniform(-90, 90), y0=random.uniform(0, 1), sp=random.uniform(.12, .32),
               r=random.uniform(2, 5.5), sw=random.uniform(0, 6.28)) for _ in range(70)]

def outline_text(d, xy, txt, font, fill, stroke=12, anchor='mm'):
    d.text(xy, txt, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=(11, 7, 24))

big = ImageFont.truetype(FONT, 96)
ref = ImageFont.truetype(FONT3, 36)
cap = ImageFont.truetype(FONT2, 64)
WORDS = ['Jacó,', 'porém,', 'ficou', 'só...']
WORD_T = [2.2, 2.7, 3.2, 3.6]

ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                       '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '18',
                       '-preset', 'medium', '-pix_fmt', 'yuv420p', OUT + '.video.mp4'], stdin=subprocess.PIPE)

for i in range(N):
    t = i / FPS
    k = ease(min(1, t / DUR))
    z = 1.0 + 0.10 * k                                       # push-in 10%
    cx = (0.5 + (FOCUS[0] - 0.5) * k * 0.6) * W * 2
    cy = (0.5 + (FOCUS[1] - 0.5) * k * 0.6) * H * 2
    sw, sh = W * 2 / z, H * 2 / z
    cx = min(max(cx, sw / 2), W * 2 - sw / 2); cy = min(max(cy, sh / 2), H * 2 - sh / 2)
    box = (cx - sw / 2, cy - sh / 2, cx + sw / 2, cy + sh / 2)
    frame = base.resize((W, H), Image.BICUBIC, box=box)

    def to_screen(px, py):  # coordenada da imagem (0..1) -> tela
        X, Y = px * W * 2, py * H * 2
        return ((X - box[0]) / sw * W, (Y - box[1]) / sh * H)

    # luz dourada pulsando (respira com a cena)
    lx, ly = to_screen(*LIGHT)
    pulse = 0.35 + 0.18 * math.sin(t * 2.4) + 0.25 * ease(min(1, t / 4))
    g = Image.new('RGB', (W, H), 0)
    a = glow_a.point(lambda v: int(v * pulse))
    g.paste(glow_rgb, (int(lx - 350), int(ly - 380)), a)
    frame = ImageChops.screen(frame, g)

    # brasas subindo da figura de luz
    em = Image.new('RGB', (W, H), 0)
    d = ImageDraw.Draw(em)
    for e in embers:
        p = (e['y0'] + t * e['sp']) % 1
        x = lx + e['x'] + math.sin(t * 2 + e['sw']) * 18 * p
        y = ly + 260 - p * 900
        c = int(255 * (1 - p))
        d.ellipse([x - e['r'], y - e['r'], x + e['r'], y + e['r']], fill=(c, int(c * .8), int(c * .35)))
    em = ImageChops.add(em.filter(ImageFilter.GaussianBlur(4)), em)
    frame = ImageChops.screen(frame, em)

    # escurece o topo para o texto respirar
    d = ImageDraw.Draw(frame, 'RGBA')
    for y in range(0, 420, 4):
        d.rectangle([0, y, W, y + 4], fill=(8, 6, 20, int(150 * (1 - y / 420))))

    # texto grande (abaixo da interface do topo)
    ta = ease(min(1, max(0, (t - 0.4) / 0.6)))
    if ta > 0:
        txt = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        td = ImageDraw.Draw(txt)
        outline_text(td, (540, 268), 'FICOU SOZINHO', big, (255, 255, 255), stroke=10)
        td.text((540, 342), 'GÊNESIS 32:24', font=ref, fill=(205, 214, 255), anchor='mm', stroke_width=4, stroke_fill=(11, 7, 24))
        txt.putalpha(txt.getchannel('A').point(lambda v: int(v * ta)))
        frame.paste(txt, (0, 0), txt)

    # legenda palavra por palavra, centro em 70% da altura (1344)
    shown = [w for w, wt in zip(WORDS, WORD_T) if t >= wt]
    if shown:
        d = ImageDraw.Draw(frame)
        full = ' '.join(WORDS)
        x0 = 540 - d.textlength(full, font=cap) / 2
        x = x0
        for j, w in enumerate(WORDS):
            if j < len(shown):
                col = (255, 216, 107) if j == len(shown) - 1 else (255, 255, 255)
                d.text((x, 1344), w, font=cap, fill=col, anchor='lm', stroke_width=10, stroke_fill=(11, 7, 24))
            x += d.textlength(w + ' ', font=cap)

    # fade de entrada
    if t < 0.4:
        frame = Image.blend(Image.new('RGB', (W, H), 0), frame, t / 0.4)
    ff.stdin.write(frame.tobytes())

ff.stdin.close(); ff.wait()

# ---------- SOM: vento + água + tambor grave entrando ----------
drum = '+'.join(f'{amp}*sin(2*PI*(46+30*exp(-(t-{s})*18))*(t-{s}))*exp(-(t-{s})*4.5)*gte(t,{s})'
                for s, amp in [(1.6, .55), (2.6, .65), (3.5, .8), (4.3, .9), (5.0, 1.0)])
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error',
    '-f', 'lavfi', '-i', f'anoisesrc=c=brown:d={DUR}:a=0.6,lowpass=f=500,tremolo=f=0.35:d=0.6',
    '-f', 'lavfi', '-i', f'anoisesrc=c=pink:d={DUR}:a=0.35,bandpass=f=1400:w=900,tremolo=f=5:d=0.35',
    '-f', 'lavfi', '-i', f"aevalsrc='{drum}':d={DUR}:s=48000",
    '-filter_complex', '[0]volume=0.9[w];[1]volume=0.5[a];[2]lowpass=f=180,volume=1.6[d];'
                       '[w][a][d]amix=inputs=3:normalize=0,afade=t=in:d=0.5,alimiter=limit=0.9[o]',
    '-map', '[o]', '-ar', '48000', OUT + '.audio.wav'], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', OUT + '.video.mp4', '-i', OUT + '.audio.wav',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', OUT], check=True)
print('ok', OUT)
