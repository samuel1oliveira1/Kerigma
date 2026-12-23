"""Episódio Jacó — v2 (padrão novo do quadro, sem referência bíblica na tela).
Gancho (agarrão na água em câmera lenta) → take padrão "Isso aconteceu. E tá na Bíblia." →
Jacó sozinho → luta → amanhecer → freeze com take padrão final em voz por cima.
Uso: python3 src/montar_v2.py [--so-frames]   (rodar de dentro de video/jaco-gn32)
"""
import sys, os, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

SO_FRAMES = '--so-frames' in sys.argv
OUT = 'testes/episodio-jaco-v2.mp4'
W, H, FPS, SR = 1080, 1920, 24, 48000
BAND_Y, BAND_H = 380, 1440
FB = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
FX = '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
font = lambda f, s: ImageFont.truetype(f, s)
INK, GOLD = (11, 7, 24), (255, 216, 107)
C3, C4, C5 = 'clipes/cena3-gemini-16x9.mp4', 'clipes/cena4-luta-gemini-16x9.mp4', 'clipes/cena5-amanhecer-gemini-16x9.mp4'
TAKE_ABRE = '../padrao/abertura-isso-aconteceu.mp4'
TAKE_FIM = '../padrao/final-onde-ta-isso.m4a'

# ---------- vídeo ----------
def read_frames(path, start, dur, size=(1280, 720)):
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-t', str(dur), '-i', path, '-vf',
                          f'fps={FPS},scale={size[0]}:{size[1]}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    n = size[0] * size[1] * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield Image.frombytes('RGB', size, b)
    p.wait()

def vertical(im, cx):
    sw, sh = im.size; cw = int(sh * 3 / 4); bw = int(sw * H / sh / 4)
    small = im.resize((bw, H // 4)); bx = int((bw - W // 4) * cx)
    bg = small.crop((bx, 0, bx + W // 4, H // 4)).filter(ImageFilter.GaussianBlur(6)).resize((W, H))
    bg = ImageEnhance.Brightness(bg).enhance(0.42)
    x0 = min(max(int(cx * sw) - cw // 2, 0), sw - cw)
    bg.paste(im.crop((x0, 0, x0 + cw, sh)).resize((W, BAND_H), Image.LANCZOS), (0, BAND_Y))
    return bg

# ---------- textos ----------
def title(d, s, y=305, size=92):
    d.text((540, y), s, font=font(FB, size), fill='white', anchor='mm', stroke_width=12, stroke_fill=INK)

def caption(d, words, k):
    """palavra por palavra, centro em 70% da altura (1344)."""
    if k <= 0: return
    f = font(FX, 58); lines, cur = [], []
    for i, w in enumerate(words):
        if cur and d.textlength(' '.join(words[j] for j in cur + [i]), font=f) > 960: lines.append(cur); cur = []
        cur.append(i)
    lines.append(cur)
    y0 = 1344 - (len(lines) - 1) * 36
    for li, line in enumerate(lines):
        x = 540 - d.textlength(' '.join(words[j] for j in line), font=f) / 2
        for j in line:
            if j < k:
                d.text((x, y0 + li * 72), words[j], font=f, fill=GOLD if j == k - 1 else 'white', anchor='lm',
                       stroke_width=9, stroke_fill=INK)
            x += d.textlength(words[j] + ' ', font=f)

def timed_words(phrases, t):
    """phrases: [(t0, t1, 'texto')]. Mostra a frase atual palavra por palavra."""
    for t0, t1, txt in phrases:
        if t0 - .05 <= t < t1 + .35:
            ws = txt.split(); k = min(len(ws), 1 + int(max(0, t - t0) / max(.01, t1 - t0) * len(ws)))
            return ws, k
    return [], 0

def badge(d, y=300, scale=1.0):
    """selo NÍVEL: FÁCIL"""
    f = font(FB, int(54 * scale)); txt = 'NÍVEL: FÁCIL'
    w = d.textlength(txt, font=f) + 110 * scale; h = 96 * scale
    x0 = 540 - w / 2
    d.rounded_rectangle([x0, y - h / 2, x0 + w, y + h / 2], int(h / 2), fill=(34, 197, 94), outline='white', width=int(5 * scale))
    d.ellipse([x0 + 26 * scale, y - 14 * scale, x0 + 54 * scale, y + 14 * scale], fill='white')
    d.text((540 + 18 * scale, y + 2), txt, font=f, fill='white', anchor='mm')

def word_count(t, t0, t1, n):
    return 0 if t < t0 else min(n, 1 + int((t - t0) / max(1e-6, t1 - t0) * n))

# ---------- linha do tempo ----------
TL, cur = [], 0.0
def seg(kind, dur_out, **kw):
    global cur
    TL.append(dict(kind=kind, t0=cur, out=dur_out, **kw)); cur += dur_out

LUTA_X = lambda r: float(np.interp(r, [0, 1.3, 2.3, 3.3, 3.9, 4.5, 5.7, 6.4, 10], [.57, .57, .63, .50, .55, .50, .43, .50, .50]))

# 1) GANCHO: agarrão na água em câmera lenta (0,55x), texto no meio da tela
def ov_hook(d, t, r):
    d.text((540, 905), 'ELE LUTOU', font=font(FB, 136), fill='white', anchor='mm', stroke_width=14, stroke_fill=INK)
    d.text((540, 1045), 'COM DEUS', font=font(FB, 136), fill='white', anchor='mm', stroke_width=14, stroke_fill=INK)
seg('clip', 1.0 / .55, src=C4, start=3.9, dur=1.0, speed=.55, cx=lambda r: LUTA_X(3.9 + r), ov=ov_hook)
HOOK_IMPACT = TL[0]['t0'] + (4.55 - 3.9) / .55
# 2) Take padrão de abertura (vídeo do Samuel)
ABRE = [(0.10, 1.25, 'Isso aconteceu.'), (1.40, 2.45, 'E tá na Bíblia.')]
seg('take', 2.7, src=TAKE_ABRE, ov=lambda d, t, r: caption(d, *timed_words(ABRE, r)))
# 3) Jacó sozinho
V3 = 'Jacó, porém, ficou só;'.split()
seg('clip', 5.0, src=C3, start=2.0, dur=5.0, speed=1, cx=lambda r: .38 + .32 * min(1, r / 5.0) ** 1.2,
    ov=lambda d, t, r: (title(d, 'FICOU SOZINHO'), caption(d, V3, word_count(r, .3, 2.6, len(V3)))))
# 4) A luta (como estava)
V4 = 'e lutou com ele um homem, até que a alva subia.'.split()
def ov4(d, t, r):
    title(d, 'A NOITE INTEIRA'); caption(d, V4, word_count(t - TL[3]['t0'], .2, 6.5, len(V4)))
seg('clip', 2.3, src=C4, start=0.0, dur=2.3, speed=1, cx=lambda r: LUTA_X(r), ov=ov4)
seg('clip', 1.0, src=C4, start=2.3, dur=0.5, speed=.5, cx=lambda r: LUTA_X(2.3 + r), ov=ov4)
seg('clip', 4.7, src=C4, start=2.8, dur=4.7, speed=1, cx=lambda r: LUTA_X(2.8 + r), ov=ov4)
LUTA_IMPACT = TL[4]['t0']
# 5) Amanhecer (como estava)
V5 = '“Não te deixarei ir, se me não abençoares.”'.split()
seg('clip', 7.5, src=C5, start=0.0, dur=7.5, speed=1, cx=lambda r: .53,
    ov=lambda d, t, r: (title(d, 'E NÃO SOLTOU'), caption(d, V5, word_count(r, 3.2, 6.2, len(V5)))))
TOQUE_T = TL[6]['t0'] + 1.5
# 6) Freeze + take padrão final (voz)
FIM = [(0.10, 1.40, 'Onde tá isso?'), (1.70, 2.60, 'Comenta a referência.'), (2.90, 3.60, 'Se não sabe,'),
       (3.80, 4.90, 'comenta: quero saber.'), (5.25, 6.70, 'Segue pra próxima batalha.')]
SEGUE = 5.25
FIM_LEAD = 0.4                     # respiro antes da voz entrar
seg('freeze', 7.0 + FIM_LEAD + .3)
TOTAL = cur
print('duração', round(TOTAL, 2))

def freeze_ui(base, r):
    """r = tempo desde o início do freeze"""
    im = ImageEnhance.Brightness(base).enhance(0.8)
    d = ImageDraw.Draw(im)
    badge(d, 300)
    d.text((540, 470), 'ONDE TÁ ISSO?', font=font(FB, 122), fill='white', anchor='mm', stroke_width=14, stroke_fill=INK)
    tv = r - FIM_LEAD
    if tv >= SEGUE - .05:                        # SEGUE O PERFIL entra quando ele fala "segue"
        k = min(1, (tv - SEGUE + .05) / .18); s = .7 + .3 * k + .06 * np.sin(min(1, k) * np.pi)
        f = font(FB, int(108 * s)); txt = 'SEGUE O PERFIL'
        w = d.textlength(txt, font=f) + 90 * s; h = 170 * s
        d.rounded_rectangle([540 - w / 2, 1120 - h / 2, 540 + w / 2, 1120 + h / 2], int(36 * s), fill=GOLD,
                            outline=INK, width=6)
        d.text((540, 1124), txt, font=f, fill=INK, anchor='mm')
    caption(d, *timed_words(FIM, tv))
    return im

# ---------- render ----------
IMPACTS = [HOOK_IMPACT, LUTA_IMPACT, TOQUE_T]
def fx(im, t):
    for ti in IMPACTS:
        k = int(round((t - ti) * FPS))
        if 0 <= k < 8:
            dx = int(14 * (1 - k / 8) * (1 if k % 2 else -1)); im = im.transform(im.size, Image.AFFINE, (1, 0, dx, 0, 1, 0))
        if 0 <= k < 3:
            im = Image.blend(im, Image.new('RGB', im.size, (255, 245, 220)), [.6, .3, .1][k])
    return im

if SO_FRAMES:
    # freeze final (com SEGUE O PERFIL) para aprovação
    base = vertical(next(read_frames(C5, 7.45, .1)), .53)
    freeze_ui(base, FIM_LEAD + 5.6).save('testes/aprovar-freeze-final.png')
    freeze_ui(base, FIM_LEAD + .6).save('testes/aprovar-freeze-inicio.png')
    # gancho
    g = vertical(next(read_frames(C4, 4.2, .1)), LUTA_X(4.2)); ov_hook(ImageDraw.Draw(g), 0, 0); g.save('testes/aprovar-gancho.png')
    sys.exit()

ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                       '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', OUT + '.v.mp4'],
                      stdin=subprocess.PIPE)
fn = 0; last = None; last_clean = None
def emit(im):
    global fn, last
    ff.stdin.write(im.tobytes()); fn += 1; last = im

for s in TL:
    target = int(round((s['t0'] + s['out']) * FPS))
    if s['kind'] == 'freeze':
        while fn < target:
            emit(freeze_ui(last_clean, fn / FPS - s['t0']))
        continue
    if s['kind'] == 'take':
        for fr in read_frames(s['src'], 0, s['out'], (W, H)):
            if fn >= target: break
            s['ov'](ImageDraw.Draw(fr), fn / FPS, fn / FPS - s['t0']); emit(fr)
        while fn < target: emit(last)
        continue
    rep = 1.0 / s['speed']; acc = 0.0; i = 0
    for fr in read_frames(s['src'], s['start'], s['dur']):
        acc += rep
        while acc >= 1 - 1e-9 and fn < target:
            t = fn / FPS; r = i / FPS
            im = vertical(fr, s['cx'](r)); last_clean = im.copy()
            im = fx(im, t); s['ov'](ImageDraw.Draw(im), t, r); emit(im); acc -= 1
        i += 1
    while fn < target: emit(last)
ff.stdin.close(); ff.wait()

# ---------- som ----------
N = int(TOTAL * SR); mix = np.zeros(N); voice = np.zeros(N)
def place(buf, sig, t):
    i = int(t * SR); j = min(N, i + len(sig))
    if j > i: buf[i:j] += sig[:j - i]
def load_audio(path, start, dur, speed=1.0):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-t', str(dur), '-i', path, '-af',
                          f'atempo={speed}' if speed != 1 else 'anull', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)
rng = np.random.default_rng(7)
def band_noise(dur, lo, hi):
    n = int(dur * SR); X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)
def env(n, a, d):
    t = np.arange(n) / SR; return (1 - np.exp(-t / max(a, 1e-4))) * np.exp(-t / d)
def boom(g=1.0, f0=42, d=1.2):
    n = int(d * 2 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * (f0 * t + 60 / 25 * (1 - np.exp(-25 * t)))) * np.exp(-t * 3.0)
    return g * (s + .5 * band_noise(n / SR, 60, 900) * np.exp(-t * 18))
def drum(g=.7):
    n = int(.9 * SR); t = np.arange(n) / SR
    return g * (np.sin(2 * np.pi * (58 * t + 40 / 30 * (1 - np.exp(-30 * t)))) * np.exp(-t * 6) + .35 * band_noise(.9, 100, 1800) * np.exp(-t * 30))
def whoosh(dur=.6, g=.5):
    n = int(dur * SR); return g * band_noise(dur, 300, 5000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
def splash(g=.6, dur=1.2):
    return g * band_noise(dur, 400, 9000) * env(int(dur * SR), .01, .35)
def shimmer(dur=2.5, g=.18):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in [880, 1320, 1760, 2640]: s += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * (.5 + .5 * np.sin(2 * np.pi * rng.uniform(3, 6) * t))
    return g * s / 4 * env(n, .6, 1.2)
def shofar(dur=1.6, g=.22):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 196 + 70 * np.clip((t - .25) / .25, 0, 1) + 3 * np.sin(2 * np.pi * 5.5 * t); ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.tanh(1.6 * sum(np.sin(k * ph) / k ** 1.1 for k in range(1, 9))) * env(n, .06, 1.3)
    X = np.fft.rfft(s); fr = np.fft.rfftfreq(n, 1 / SR); X *= np.exp(-((fr - 900) / 1400) ** 2) + .2
    s = np.fft.irfft(X, n); return g * s / np.abs(s).max()

for s in TL:
    if s['kind'] == 'clip':
        place(mix, load_audio(s['src'], s['start'], s['dur'], s['speed']) * (1.3 if s['src'] == C5 else .55), s['t0'])
# gancho: agarrão + queda na água em câmera lenta
place(mix, whoosh(.7, .45), max(0, HOOK_IMPACT - .65)); place(mix, boom(1.0, 36, 1.5), HOOK_IMPACT)
place(mix, splash(.8, 1.8), HOOK_IMPACT + .03)
# take de abertura: voz
place(voice, load_audio(TAKE_ABRE, 0, TL[1]['out']), TL[1]['t0'])
# Jacó sozinho: tambor entrando
for k, g in enumerate([.35, .45, .55, .65]): place(mix, drum(g), TL[2]['t0'] + 1.0 + k)
# luta: tambor acelerando até o soco, queda, respiração do ritmo
tt, gap = TL[3]['t0'], .5
while tt < LUTA_IMPACT: place(mix, drum(.6), tt); tt += gap; gap = max(.22, gap * .9)
place(mix, whoosh(.6, .55), LUTA_IMPACT - .55); place(mix, boom(1.0, 38, 1.4), LUTA_IMPACT); place(mix, splash(.55), LUTA_IMPACT + .1)
fall = TL[5]['t0'] + (4.5 - 2.8)
place(mix, boom(.7, 50, .8), fall); place(mix, splash(.8, 1.6), fall)
tt = TL[5]['t0'] + .3
while tt < fall - .2: place(mix, drum(.55), tt); tt += .32
for k in range(5): place(mix, drum(.35 - k * .05), fall + .6 + k * .45)
# amanhecer: shofar, toque, SILÊNCIO 1 s, brilho
place(mix, shofar(), TL[6]['t0'] - .2); place(mix, boom(.9, 36, 1.0), TOQUE_T)
SIL_A, SIL_B = TOQUE_T + .9, TOQUE_T + 1.9
place(mix, shimmer(4.0, .45), SIL_B); place(mix, boom(.45, 55, 1.6), SIL_B)
# freeze: batida de decisão + vento baixo + voz final
tf = TL[-1]['t0']; place(mix, drum(.7), tf)
wz = band_noise(TOTAL - tf, 80, 700) * .07; place(mix, wz * np.minimum(1, np.arange(len(wz)) / (.4 * SR)), tf)
place(voice, load_audio(TAKE_FIM, 0, 7.0), tf + FIM_LEAD)
# silêncio de 1 s
i0, i1, fd = int(SIL_A * SR), int(SIL_B * SR), int(.03 * SR)
mix[i0:i0 + fd] *= np.linspace(1, 0, fd); mix[i0 + fd:i1] = 0; mix[i1:i1 + fd] *= np.linspace(0, 1, fd)
# normaliza efeitos, depois voz SEMPRE acima: efeitos abaixam ~12 dB quando a voz entra
mix = np.tanh(mix / max(1e-9, np.percentile(np.abs(mix), 99.95)) * 1.1) * .80
act = np.convolve((np.abs(voice) > .01).astype(float), np.ones(int(.25 * SR)) / int(.25 * SR), 'same')
act = np.convolve(np.clip(act * 4, 0, 1), np.ones(int(.12 * SR)) / int(.12 * SR), 'same')
mix = mix * (1 - .75 * act) + voice / (np.abs(voice).max() + 1e-9) * .95
mix = np.clip(mix, -.98, .98); mix[-int(.08 * SR):] *= np.linspace(1, 0, int(.08 * SR))
with wave.open(OUT + '.a.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', OUT + '.v.mp4', '-i', OUT + '.a.wav', '-c:v', 'copy', '-c:a', 'aac',
                '-b:a', '192k', '-shortest', OUT], check=True)
os.remove(OUT + '.v.mp4'); os.remove(OUT + '.a.wav')
print('ok', OUT)
