"""Converte o clipe 16:9 do Gemini em vertical 1080x1920 com o gancho na frente.
- faixa central 3:4 nítida (1080x1440), fundo desfocado do próprio vídeo em cima/embaixo
- câmera acompanha a ação (centro do recorte por keyframes)
- gancho: começa no impacto, em câmera lenta, com 'ELE LUTOU COM DEUS'
- flash + tremor no impacto, impacto grave no som
Uso: python3 vertical_luta.py <entrada.mp4> <saida.mp4>
"""
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

SRC, OUT = sys.argv[1], sys.argv[2]
SW, SH, FPS = 1280, 720, 24
W, H = 1080, 1920
BAND_Y, BAND_H = 380, 1440
CROP_W = int(SH * 3 / 4)          # 540
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'

raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                     capture_output=True, check=True).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, SH, SW, 3)
n = len(frames)

# centro do recorte (fração da largura) ao longo do clipe original
KT = [0.0, 1.3, 2.3, 3.3, 4.5, 5.7, 6.4, 10.1]
KX = [0.57, 0.57, 0.63, 0.50, 0.43, 0.43, 0.50, 0.50]
center = lambda t: float(np.interp(t, KT, KX))

IMPACT = 2.3          # segundo do impacto no clipe original
HOOK_A, HOOK_B = 1.8, 2.8   # trecho do gancho (vai em câmera lenta 1.5x)
SLOW = 1.5
# sequência de quadros: gancho lento + resto em velocidade normal
seq = []
for i in range(int(HOOK_A * FPS), int(HOOK_B * FPS)):
    seq += [i] * 2 if (i % 2 == 0) else [i]       # ~1.5x mais lento
hook_len = len(seq)
seq += list(range(int(HOOK_B * FPS), n))
impact_out = int((IMPACT - HOOK_A) * FPS * SLOW)   # quadro do impacto na saída

big = ImageFont.truetype(FONT, 92)
mid = ImageFont.truetype(FONT, 96)
def txt(d, y, s, f):
    d.text((540, y), s, font=f, fill='white', anchor='mm', stroke_width=12, stroke_fill=(11, 7, 24))

ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                       '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium',
                       '-pix_fmt', 'yuv420p', OUT + '.v.mp4'], stdin=subprocess.PIPE)
for k, i in enumerate(seq):
    t_src = i / FPS
    im = Image.fromarray(frames[i])
    # fundo: o próprio quadro ampliado, desfocado e escurecido
    bg = im.resize((int(SW * H / SH / 4), H // 4)).crop((0, 0, W // 4, H // 4))
    cxs = int(center(t_src) * SW)
    bx = int(center(t_src) * bg.width * 0 + (im.width * H / SH / 4 - W / 4) * center(t_src))
    bg = im.resize((int(SW * H / SH / 4), H // 4))
    bg = bg.crop((bx, 0, bx + W // 4, H // 4)).filter(ImageFilter.GaussianBlur(6)).resize((W, H))
    bg = ImageEnhance.Brightness(bg).enhance(0.45)
    # recorte nítido acompanhando a ação (+ tremor no impacto)
    shake = 0
    if 0 <= k - impact_out < 8:
        shake = int(14 * (1 - (k - impact_out) / 8) * (1 if k % 2 else -1))
    x0 = min(max(cxs - CROP_W // 2 + shake, 0), SW - CROP_W)
    band = im.crop((x0, 0, x0 + CROP_W, SH)).resize((W, BAND_H), Image.LANCZOS)
    bg.paste(band, (0, BAND_Y))
    # flash branco no impacto
    if 0 <= k - impact_out < 3:
        bg = Image.blend(bg, Image.new('RGB', (W, H), (255, 245, 220)), [0.75, 0.4, 0.15][k - impact_out])
    d = ImageDraw.Draw(bg)
    if k < hook_len + 12:                      # gancho legível desde o 1º quadro
        txt(d, 305, 'ELE LUTOU COM DEUS', big)
    elif t_src >= 6.4:
        txt(d, 305, 'E NÃO SOLTOU', mid)
    ff.stdin.write(bg.tobytes())
ff.stdin.close(); ff.wait()

# som: gancho desacelerado + resto, impacto grave no golpe
hook_d = (HOOK_B - HOOK_A) * SLOW
imp = impact_out / FPS
boom = f"0.9*sin(2*PI*(40+70*exp(-(t-{imp})*20))*(t-{imp}))*exp(-(t-{imp})*3.2)*gte(t,{imp})"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', SRC,
    '-f', 'lavfi', '-i', f"aevalsrc='{boom}':d=12:s=48000",
    '-filter_complex',
    f'[0:a]atrim={HOOK_A}:{HOOK_B},asetpts=PTS-STARTPTS,atempo={1/SLOW:.4f}[h];'
    f'[0:a]atrim={HOOK_B},asetpts=PTS-STARTPTS[r];[h][r]concat=n=2:v=0:a=1,aresample=48000[c];'
    f'[1]lowpass=f=160,volume=1.8[b];[c][b]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[o]',
    '-map', '[o]', OUT + '.a.wav'], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', OUT + '.v.mp4', '-i', OUT + '.a.wav',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', OUT], check=True)
print('ok', len(seq) / FPS, 's')
