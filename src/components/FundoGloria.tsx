// Fundo do tema Shekinah: brilho dourado, círculos concêntricos e raios de luz
// saindo do canto superior direito.
const RAIOS = Array.from({ length: 36 }, (_, i) => (i * Math.PI * 2) / 36);
const CIRCULOS = Array.from({ length: 26 }, (_, i) => ({
  r: 40 + i * 44,
  opacidade: Math.max(0.06, 0.44 - i * 0.063),
}));

export function FundoGloria() {
  return (
    <svg className="fundo-gloria" aria-hidden="true" viewBox="-1200 -1200 2400 2400">
      <defs>
        <radialGradient id="gloria" cx="0" cy="0" r="260" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F6D98A" stopOpacity=".34" />
          <stop offset=".5" stopColor="#3B4FB0" stopOpacity=".16" />
          <stop offset="1" stopColor="#3B4FB0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="0" cy="0" r="260" fill="url(#gloria)" />
      {RAIOS.map((a) => (
        <path
          key={a}
          d={`M${(40 * Math.cos(a)).toFixed(1)} ${(40 * Math.sin(a)).toFixed(1)}L${(1700 * Math.cos(a)).toFixed(1)} ${(1700 * Math.sin(a)).toFixed(1)}`}
          stroke="#E8C26A"
          strokeOpacity=".07"
        />
      ))}
      {CIRCULOS.map((c) => (
        <circle key={c.r} cx="0" cy="0" r={c.r} fill="none" stroke="#E8C26A" strokeOpacity={c.opacidade * 0.85} />
      ))}
      <path d="M0 -22V26M-11 -8H11" stroke="#F6E3A8" strokeWidth="1.6" />
    </svg>
  );
}
