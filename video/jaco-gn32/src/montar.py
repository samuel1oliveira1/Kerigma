"""Monta o episódio completo (30 s, 1080x1920) — Jacó, Gênesis 32.
Uso: python3 src/montar.py [--fala1 arq.mp4] [--fala2 arq.mp4]
Sem as falas gravadas, entra um cartão provisório no lugar.
"""
import sys, os, subprocess, wave, argparse, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ap = argparse.ArgumentParser()
ap.add_argument('--fala1'); ap.add_argument('--fala2')
ap.add_argument('--out', default='testes/episodio-jaco-v1.mp4')
A = ap.parse_args()

W, H, FPS, SR = 1080, 1920, 24, 48000
BAND_Y, BAND_H = 380, 1440
F_BLACK = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
F_XB = '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
F_SB = '/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf'
fBig, fMid, fCap, fRef = (ImageFont.truetype(F_BLACK, 92), ImageFont.truetype(F_BLACK, 84),
                          ImageFont.truetype(F_XB, 58), ImageFont.truetype(F_SB, 34))
INK = (11, 7, 24); GOLD = (255, 216, 107)
C3, C4, C5 = 'clipes/cena3-gemini-16x9.mp4', 'clipes/cena4-luta-gemini-16x9.mp4', 'clipes/cena5-amanhecer-gemini-16x9.mp4'

# ---------------- leitura de vídeo em fluxo ----------------
def read_frames(path, start, dur, size=(1280, 720)):
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-t', str(dur), '-i', path,
                          '-vf', f'fps={FPS},scale={size[0]}:{size[1]}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         stdout=subprocess.PIPE)
    n = size[0] * size[1] * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield Image.frombytes('RGB', size, b)
    p.wait()

def vertical(im, cx):
    """16:9 -> 9:16: faixa 3:4 nítida acompanhando a ação + fundo desfocado do próprio quadro."""
    sw, sh = im.size; cw = int(sh * 3 / 4)
    bw = int(sw * H / sh / 4)
    small = im.resize((bw, H // 4))
    bx = int((bw - W // 4) * cx)
    bg = small.crop((bx, 0, bx + W // 4, H // 4)).filter(ImageFilter.GaussianBlur(6)).resize((W, H))
    bg = ImageEnhance.Brightness(bg).enhance(0.42)
    x0 = min(max(int(cx * sw) - cw // 2, 0), sw - cw)
    bg.paste(im.crop((x0, 0, x0 + cw, sh)).resize((W, BAND_H), Image.LANCZOS), (0, BAND_Y))
    return bg

# ---------------- textos ----------------
def title(d, s, y=305, f=None, fill='white'):
    d.text((540, y), s, font=f or fBig, fill=fill, anchor='mm', stroke_width=12, stroke_fill=INK)

def caption(d, words, k):
    """legenda palavra por palavra, centrada em 70% da altura (1344); quebra em 2 linhas se precisar."""
    shown = words[:k]
    if not shown: return
    lines, cur = [], []
    for w in words:
        if d.textlength(' '.join(cur + [w]), font=fCap) > 960: lines.append(cur); cur = []
        cur.append(w)
    lines.append(cur)
    lines = lines[-2:] if len(lines) > 2 else lines
    idx = 0; y0 = 1344 - (len(lines) - 1) * 36
    for li, line in enumerate(lines):
        x = 540 - d.textlength(' '.join(line), font=fCap) / 2
        for w in line:
            if words.index(w, idx) < k:
                col = GOLD if words.index(w, idx) == k - 1 else (255, 255, 255)
                d.text((x, y0 + li * 72), w, font=fCap, fill=col, anchor='lm', stroke_width=9, stroke_fill=INK)
            idx = words.index(w, idx) + 1
            x += d.textlength(w + ' ', font=fCap)

def word_count(t, t0, t1, n):
    return 0 if t < t0 else min(n, 1 + int((t - t0) / max(1e-6, (t1 - t0)) * n))

# ---------------- linha do tempo ----------------
# cada segmento: (fonte, início, duração, velocidade, centro_x(t_rel), overlay(d, t_ep, t_rel))
TL = []; t_cursor = 0.0
def seg(src, start, dur, speed=1.0, cx=lambda r: .5, ov=None, kind='clip'):
    global t_cursor
    out_dur = dur / speed
    TL.append(dict(src=src, start=start, dur=dur, speed=speed, cx=cx, ov=ov, t0=t_cursor, out=out_dur, kind=kind))
    t_cursor += out_dur

LUTA_X = lambda r: float(np.interp(r, [0, 1.3, 2.3, 3.3, 4.5, 5.7, 6.4, 10], [.57, .57, .63, .50, .43, .43, .50, .50]))

# 1) GANCHO: impacto em câmera lenta
seg(C4, 1.8, 1.0, 0.6667, cx=lambda r: LUTA_X(1.8 + r), ov=lambda d, t, r: title(d, 'ELE LUTOU COM DEUS'))
# 2) Fala 1 (Samuel) — "Isso tá na Bíblia. Gênesis 32."
FALA1_D = 1.8
seg(A.fala1 or 'CARD1', 0, FALA1_D, kind='fala', ov=lambda d, t, r: title(d, 'GÊNESIS 32', f=fMid))
# 3) Jacó sozinho — câmera desliza até a luz
V3 = 'Jacó, porém, ficou só;'.split()
seg(C3, 2.0, 5.0, cx=lambda r: .38 + .32 * min(1, r / 5.0) ** 1.2,
    ov=lambda d, t, r: (title(d, 'FICOU SOZINHO'), caption(d, V3, word_count(r, .3, 2.6, len(V3)))))
# 4) A luta: corrida + salto, impacto lento, agarrão, queda, mãos
V4 = 'e lutou com ele um homem, até que a alva subia.'.split()
def ov4(base):
    return lambda d, t, r: (title(d, 'A NOITE INTEIRA'), caption(d, V4, word_count(t - TL_START['luta'], .2, 6.5, len(V4))))
seg(C4, 0.0, 2.3, cx=lambda r: LUTA_X(r), ov=ov4(0))
seg(C4, 2.3, 0.5, 0.5, cx=lambda r: LUTA_X(2.3 + r), ov=ov4(0))
seg(C4, 2.8, 4.7, cx=lambda r: LUTA_X(2.8 + r), ov=ov4(0))
# 5) Amanhecer: toque no quadril, de joelhos agarrado, silêncio, luz na cabeça
V5 = '“Não te deixarei ir, se me não abençoares.”'.split()
seg(C5, 0.0, 7.0, cx=lambda r: .53,
    ov=lambda d, t, r: (title(d, 'E NÃO SOLTOU'), caption(d, V5, word_count(r, 3.2, 6.2, len(V5)))))
# 6) Fala 2 (Samuel, voz sobre a imagem) — "E você? Soltaria?"
seg(C5, 7.0, 3.0, cx=lambda r: .53, ov=lambda d, t, r: title(d, 'VOCÊ SOLTARIA?'))
# 7) Freeze A/B
FREEZE_D = 30.0 - t_cursor
TL.append(dict(kind='freeze', t0=t_cursor, out=FREEZE_D)); t_cursor += FREEZE_D
TL_START = {'luta': TL[3]['t0']}
TOTAL = t_cursor
print('duração total', round(TOTAL, 2))

# ---------------- elementos fixos ----------------
def card_fala(text_lines):
    im = Image.new('RGB', (W, H), (28, 14, 48))
    d = ImageDraw.Draw(im)
    for y in range(H):
        k = abs(y - H / 2) / (H / 2)
        d.line([(0, y), (W, y)], fill=(int(60 - 40 * k), int(24 - 14 * k), int(96 - 60 * k)))
    d.rounded_rectangle([140, 760, 940, 1160], 40, outline=(200, 180, 255), width=4)
    d.text((540, 860), 'SUA GRAVAÇÃO AQUI', font=fRef, fill=(220, 210, 255), anchor='mm')
    for i, s in enumerate(text_lines):
        d.text((540, 960 + i * 70), s, font=fCap, fill='white', anchor='mm')
    return im

def ab_ui(im):
    im = ImageEnhance.Brightness(im).enhance(0.78)
    d = ImageDraw.Draw(im)
    d.rectangle([20, 20, W - 20, H - 20], outline=(255, 255, 255), width=5)
    d.rounded_rectangle([80, 230, 1000, 390], 36, fill='white')
    d.text((540, 312), 'E VOCÊ?', font=fBig, fill=INK, anchor='mm')
    for side, (L, word, bg) in enumerate([('A', 'SOLTA', (255, 255, 255)), ('B', 'SEGURA', GOLD)]):
        x0 = 90 + side * 460
        d.rounded_rectangle([x0, 430, x0 + 440, 610], 30, fill=bg)
        d.ellipse([x0 + 24, 460, x0 + 144, 580], fill=INK)
        d.text((x0 + 84, 522), L, font=fBig, fill=bg, anchor='mm')
        d.text((x0 + 292, 522), word, font=fMid if len(word) < 6 else ImageFont.truetype(F_BLACK, 70), fill=INK, anchor='mm')
    d.text((540, 1344), 'COMENTA A OU B', font=ImageFont.truetype(F_BLACK, 76), fill='white', anchor='mm',
           stroke_width=12, stroke_fill=INK)
    d.text((540 - 0, 1344), '', font=fCap)
    return im

# ---------------- render de vídeo ----------------
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                       '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
                       '-pix_fmt', 'yuv420p', A.out + '.v.mp4'], stdin=subprocess.PIPE)
frame_no = 0; last = None
IMPACTS_V = []   # (tempo no episódio) para flash/tremor
IMPACTS_V.append(TL[0]['t0'] + (2.3 - 1.8) / TL[0]['speed'])
IMPACTS_V.append(TL[4]['t0'] + 0.0)
TOQUE_T = TL[6]['t0'] + 1.5
IMPACTS_V.append(TOQUE_T)

def post(im, t):
    for ti in IMPACTS_V:
        k = int(round((t - ti) * FPS))
        if 0 <= k < 3:
            im = Image.blend(im, Image.new('RGB', (W, H), (255, 245, 220)), [.7, .38, .14][k])
    return im

def emit(im):
    global frame_no, last
    ff.stdin.write(im.tobytes()); frame_no += 1; last = im

for s in TL:
    target = int(round((s['t0'] + s['out']) * FPS))
    if s['kind'] == 'freeze':
        base = last_clean
        im = ab_ui(base.copy())
        while frame_no < target: emit(im)
        continue
    if s['kind'] == 'fala' and not os.path.exists(s['src']):
        card = card_fala(['“Isso tá na Bíblia.', 'Gênesis 32.”'])
        while frame_no < target:
            im = card.copy(); s['ov'](ImageDraw.Draw(im), frame_no / FPS, 0); emit(im)
        continue
    if s['kind'] == 'fala':   # gravação vertical do Samuel
        for fr in read_frames(s['src'], 0, s['dur'], (W, H)):
            if frame_no >= target: break
            s['ov'](ImageDraw.Draw(fr), frame_no / FPS, 0); emit(fr)
        while frame_no < target: emit(last)
        continue
    rep = 1.0 / s['speed']; acc = 0.0; i = 0
    for fr in read_frames(s['src'], s['start'], s['dur']):
        acc += rep
        while acc >= 1.0 - 1e-9 and frame_no < target:
            t_ep = frame_no / FPS; r = i / FPS
            im = vertical(fr, s['cx'](r))
            # tremor no impacto
            for ti in IMPACTS_V:
                k = int(round((t_ep - ti) * FPS))
                if 0 <= k < 8:
                    dx = int(14 * (1 - k / 8) * (1 if k % 2 else -1))
                    im = im.transform(im.size, Image.AFFINE, (1, 0, dx, 0, 1, 0))
            last_clean = im.copy()
            im = post(im, t_ep)
            s['ov'](ImageDraw.Draw(im), t_ep, r)
            emit(im); acc -= 1.0
        i += 1
    while frame_no < target: emit(last)
ff.stdin.close(); ff.wait()

# ---------------- SOM ----------------
N = int(TOTAL * SR); mix = np.zeros(N); voice = np.zeros(N)
def place(buf, sig, t):
    i = int(t * SR); j = min(N, i + len(sig))
    if j > i: buf[i:j] += sig[:j - i]

def load_audio(path, start, dur, speed=1.0):
    af = f'atempo={speed}' if speed != 1.0 else 'anull'
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-t', str(dur), '-i', path, '-af', af,
                          '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)

rng = np.random.default_rng(7)
def band_noise(dur, lo, hi):
    n = int(dur * SR); x = rng.standard_normal(n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)
def env(n, a, d):
    t = np.arange(n) / SR; return (1 - np.exp(-t / max(a, 1e-4))) * np.exp(-t / d)

def boom(gain=1.0, f0=42, d=1.2):           # impacto grave
    n = int(d * 2 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * (f0 * t + 60 / 25 * (1 - np.exp(-25 * t)))) * np.exp(-t * 3.0)
    s += 0.5 * band_noise(n / SR, 60, 900) * np.exp(-t * 18)
    return gain * s
def drum(gain=.7):                          # tambor de guerra
    n = int(.9 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * (58 * t + 40 / 30 * (1 - np.exp(-30 * t)))) * np.exp(-t * 6)
    s += .35 * band_noise(.9, 100, 1800) * np.exp(-t * 30)
    return gain * s
def whoosh(dur=.6, gain=.5):
    n = int(dur * SR); x = band_noise(dur, 300, 5000); t = np.linspace(0, 1, n)
    return gain * x * np.sin(np.pi * t) ** 2
def splash(gain=.6, dur=1.2):
    n = int(dur * SR); return gain * band_noise(dur, 400, 9000) * env(n, .01, .35)
def shimmer(dur=2.5, gain=.18):             # brilho da luz (sagrado)
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in [880, 1320, 1760, 2640]: s += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * (0.5 + 0.5 * np.sin(2 * np.pi * rng.uniform(3, 6) * t))
    return gain * s / 4 * env(n, .6, 1.2)
def shofar(dur=1.6, gain=.22):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 196 + 70 * np.clip((t - .25) / .25, 0, 1) + 3 * np.sin(2 * np.pi * 5.5 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(k * ph) / k ** 1.1 for k in range(1, 9))
    s = np.tanh(1.6 * s) * env(n, .06, 1.3) * (t < dur - .05)
    X = np.fft.rfft(s); fr = np.fft.rfftfreq(n, 1 / SR); X *= np.exp(-((fr - 900) / 1400) ** 2) + .2
    s = np.fft.irfft(X, n); return gain * s / np.abs(s).max()

# camada de ambiente: o próprio áudio do Gemini, baixo
for s in TL:
    if s['kind'] != 'clip': continue
    a = load_audio(s['src'], s['start'], s['dur'], s['speed'])
    place(mix, a * (1.3 if s['src'] == C5 else 0.55), s['t0'])

# gancho
place(mix, whoosh(.5, .5), max(0, IMPACTS_V[0] - .45))
place(mix, boom(1.0), IMPACTS_V[0])
place(mix, splash(.5), IMPACTS_V[0] + .05)
# Jacó sozinho: tambor grave entrando
t3 = TL[2]['t0']
for k, g in enumerate([.35, .45, .55, .65]): place(mix, drum(g), t3 + 1.0 + k * 1.0)
# luta: tambor acelerando até o pico
t4 = TL[3]['t0']; tt = t4; gap = .5
while tt < IMPACTS_V[1]:
    place(mix, drum(.6), tt); tt += gap; gap = max(.22, gap * .9)
place(mix, whoosh(.6, .55), IMPACTS_V[1] - .55)
place(mix, boom(1.0, 38, 1.4), IMPACTS_V[1])
place(mix, splash(.55), IMPACTS_V[1] + .1)
fall = TL[5]['t0'] + (4.5 - 2.8)              # queda no rio
place(mix, boom(.7, 50, .8), fall); place(mix, splash(.8, 1.6), fall)
tt = TL[5]['t0'] + .3
while tt < fall - .2: place(mix, drum(.55), tt); tt += .32
for k in range(5): place(mix, drum(.35 - k * .05), fall + .6 + k * .45)
# amanhecer: shofar, toque no quadril, SILÊNCIO de 1 s, brilho da luz
t5 = TL[6]['t0']
place(mix, shofar(), t5 - .2)
place(mix, boom(.9, 36, 1.0), TOQUE_T)
SIL_A, SIL_B = TOQUE_T + .9, TOQUE_T + 1.9
place(mix, shimmer(4.0, .45), SIL_B)
place(mix, boom(.45, 55, 1.6), SIL_B)
# freeze: uma batida
t7 = TL[-1]['t0']; place(mix, drum(.6), t7)
fz = band_noise(TOTAL - t7, 80, 700) * .06; place(mix, fz * np.minimum(1, np.arange(len(fz)) / (.5 * SR)), t7)

# silêncio de 1 s (corta tudo, com microfade)
i0, i1 = int(SIL_A * SR), int(SIL_B * SR); fd = int(.03 * SR)
mix[i0:i0 + fd] *= np.linspace(1, 0, fd); mix[i0 + fd:i1] = 0; mix[i1:i1 + fd] *= np.linspace(0, 1, fd)

# falas gravadas (voz sempre acima: efeitos abaixam enquanto você fala)
for path, seg_i, line_t in [(A.fala1, 1, None), (A.fala2, 7, None)]:
    if path and os.path.exists(path):
        v = load_audio(path, 0, TL[seg_i]['out'] + .5)
        place(voice, v * 1.0, TL[seg_i]['t0'])
duck = np.convolve(np.abs(voice) > 0.02, np.ones(int(.15 * SR)) / int(.15 * SR), 'same')
mix = mix * (1 - 0.65 * np.clip(duck * 3, 0, 1)) + voice

mix = np.tanh(mix / max(1e-9, np.percentile(np.abs(mix), 99.95)) * 1.1) * 0.92
mix[-int(.05 * SR):] *= np.linspace(1, 0, int(.05 * SR))
with wave.open(A.out + '.a.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())

subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', A.out + '.v.mp4', '-i', A.out + '.a.wav', '-c:v', 'copy',
                '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', A.out], check=True)
os.remove(A.out + '.v.mp4'); os.remove(A.out + '.a.wav')
print('ok', A.out, 'silêncio em', round(SIL_A, 2), '-', round(SIL_B, 2))
