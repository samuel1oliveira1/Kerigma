# Jacó — Gênesis 32 · Pacote de direção e prompts

Estilo de referência: prints do Reels enviados pelo Samuel. O que vem do Reels é **a linguagem visual**, não as cenas copiadas.
Formato final: **vertical 9:16 (1080x1920)**. Gere sempre em 9:16; nunca recorte de 16:9.

---

## 1. O estilo, decifrado

| Elemento | Como é no Reels | Como fica no nosso |
|---|---|---|
| Traço | Anime seinen dramático, nanquim com hachuras finas (rugas, mechas de cabelo, dobras do manto), cel shading em 2 tons | Igual |
| Paleta da noite | Azul-petróleo / teal frio, cânion de pedra, água turquesa, lua crescente fina | Igual + sombras azul e roxo |
| O ser de luz | Manequim liso de luz dourada, **sem rosto**, contorno brilhante, brasas subindo | Igual (encaixa na regra "sem rosto detalhado") |
| Jacó | Idoso, cabelo longo escuro grisalho e molhado, barba grisalha, rugas fundas, manto marrom listrado e encharcado | Igual, travado na ficha (seção 2) |
| Amanhecer | Céu roxo → laranja, a luz dourada escorre sobre a cabeça dele | Cena 5 |
| Câmera | Plano aéreo de cima, POV com a mão em primeiro plano, silhueta sobre fundo creme, smear/motion blur no impacto | Usamos aéreo, POV da mão e close das mãos |

**Liberdade artística (decisão do Samuel):** como é arte, a luta pode ter **socos, saltos gigantes, impactos e explosões de água**, como no Reels.
Continua valendo: **sem sangue nem ferida aberta**, sem inventar fala de Deus, e o **desfecho é o do texto** (o toque no quadril, Jacó agarrado, a bênção ao amanhecer).

---

## 2. Ficha do personagem (gerar PRIMEIRO, aprovar, e usar como referência em tudo)

**Prompt da ficha (character sheet):**
```
character reference sheet, seinen anime style, semi-realistic proportions, clean ink lineart with fine hatching, soft cel shading, cool blue and purple shadows.
JACOB, ancient Hebrew shepherd, about 90 years old but strong and wiry, long dark brown hair with grey streaks falling past the shoulders, thick grey-brown beard, deep forehead wrinkles, intense tired eyes, weathered tanned skin,
wearing a heavy brown wool mantle with darker vertical stripes over a simple beige tunic, rope belt, barefoot.
front view, side view, three-quarter view, back view, plus close-ups of both hands (five fingers, correct anatomy) and of the face (neutral, effort, kneeling looking up).
plain light grey background, consistent design in every view, no text
```
**Prompt da figura de luz (ficha separada):**
```
reference sheet, seinen anime style: a tall slender humanoid figure made entirely of radiant golden light, smooth featureless head with NO face, no eyes, no mouth, glowing white-gold outline, small golden embers rising from the shoulders, calm still posture, front, side and back views, dark teal background, no wings, no halo, no text
```

**Negativo (usar em todas as imagens):**
```
deformed hands, extra fingers, missing fingers, fused fingers, distorted face, asymmetric eyes, extra limbs, blood, gore, open wounds, glowing eyes on Jacob, face on the light figure, wings, halo, text, watermark, logo, 3D render, photorealistic, chibi
```

Regra: **toda** imagem do Jacó é gerada com a ficha aprovada como referência de personagem (Midjourney `--cref` / Leonardo *Character Reference* / equivalente).

---

## 3. Cenas (30 s)

Cada cena tem: **IMAGEM** (o quadro-chave) e **MOVIMENTO** (o prompt de imagem→vídeo). Todas em 9:16.

### Cena 1 · 0:00–0:04 · Abertura real (você)
Gravado por você. Luz roxa, Bíblia aberta. Fala: "Jacó lutou a noite toda. Você soltaria?"
Texto grande: **VOCÊ SOLTARIA?**
Som: página, respiração leve.

### Cena 2 · 0:04–0:07 · A página vira rio
**IMAGEM**
```
vertical 9:16, seinen anime style, extreme close-up of an open old Bible page, the printed lines dissolving into flowing teal river water at night, thin crescent moon reflected, mist, fine ink hatching, cool teal and purple palette
```
**MOVIMENTO:** `slow push-in into the page, the paper surface turns into rippling water, mist drifts, gentle camera dive into the river`
Som: página virando → vento → água corrente.

### Cena 3 · 0:07–0:13 · Jacó sozinho e o ser de luz
**IMAGEM A (plano aéreo, inspirado no Reels)**
```
vertical 9:16, seinen anime style, top-down aerial shot of a dark teal shallow river between rocks at night, a tiny old man in a brown striped mantle wading and leaving a V-shaped wake, far ahead a small golden glowing point on the water, scattered rocks, fine hatching
```
**IMAGEM B (câmera baixa)**
```
vertical 9:16, seinen anime style, low angle shot, JACOB (reference) standing alone knee-deep in a rocky canyon river at night, soaked brown mantle clinging to his body, heavy breath vapor, thin crescent moon above, behind him in the distance a tall faceless figure of golden light appears in the water, embers rising, teal and purple shadows, gold only on the figure
```
**MOVIMENTO:** `slow low-angle push-in toward Jacob, he turns his head slowly toward the golden light, breath vapor, water ripples, embers float upward`
Som: respiração pesada, **tambor grave entrando**, vento.

### Cena 4 · 0:13–0:21 · A luta na água (o pico)
**IMAGEM A (agarrão)**
```
vertical 9:16, seinen anime style, dynamic medium shot, JACOB (reference) grappling the faceless golden light figure waist-deep in a churning teal river, his arms locked around its torso, water exploding in spiral splashes, motion smear lines, embers and droplets in the air, teeth clenched with effort, no blood
```
**IMAGEM B (close das mãos — o centro da cena)**
```
vertical 9:16, seinen anime style, extreme close-up of two weathered old hands (five fingers each, correct anatomy) gripping a forearm made of golden light, knuckles white, veins and wrinkles in fine hatching, water droplets, golden glow spilling between the fingers, dark teal background
```
**IMAGEM C (salto gigante)**
```
vertical 9:16, seinen anime style, JACOB (reference) leaping high above the river toward the golden faceless figure, mantle flaring behind him like a torn cape, water spraying from his feet, golden streak of light, crescent moon, dramatic low angle, motion smear lines
```
**IMAGEM D (soco / impacto)**
```
vertical 9:16, seinen anime style, impact frame, JACOB (reference) throwing a punch that meets the golden figure's raised forearm block, shockwave ring of golden sparks and water droplets, smear frames, teal background, no blood
```
**MOVIMENTO:** `Jacob sprints through the water and leaps, mid-air punch blocked by the light figure, shockwave, both crash into the river, handheld tracking shot, they wrestle and fall into the water, big splash, camera shakes on impact, then slow cut to the hands tightening their grip`
Som: agarrão, queda na água, respingos, **impactos e respiração subindo até o pico**.

### Cena 5 · 0:21–0:27 · Amanhecer, o toque, o silêncio
**IMAGEM**
```
vertical 9:16, seinen anime style, dawn sky shifting from purple to orange behind rocky canyon, JACOB (reference) fallen on his knees in shallow water, still clinging to the golden faceless figure with both arms, his head bowed, the figure's glowing hand resting on top of his head, liquid golden light pouring down over his hair and shoulders, embers rising, tears and water on his face, no blood
```
**MOVIMENTO:** `the figure touches Jacob's hip, he collapses to his knees but keeps holding on, golden light slowly flows down over his head, slow motion, light embers rise`
Som: toque grave → **1 segundo de silêncio total** → brilho suave da luz.

### Cena 6 · 0:27–0:30 · Freeze A/B
Congelar o último quadro da Cena 5.
Texto grande: **A SOLTA / B SEGURA** + **COMENTA A OU B** (montado na edição, não gerado pela IA).

---

## 4. Capa
```
vertical 9:16, seinen anime style, JACOB (reference) on his knees in shallow water at dawn, gripping the faceless golden light figure, golden light flowing over his head, purple-orange sky, centered composition with empty space at the top third for a title
```
Na edição: caixa branca arredondada no topo com **VOCÊ SOLTARIA?** e "Gênesis 32" pequeno.

---

## 5. Checklist de aprovação dos 3 frames
- [ ] Rosto do Jacó igual à ficha (rugas, barba, cabelo)
- [ ] Mãos com 5 dedos, sem deformação
- [ ] Manto marrom listrado igual em todas
- [ ] Figura de luz sem rosto
- [ ] Sem sangue nem ferida
