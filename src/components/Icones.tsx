// Ícones em traço (mesmo desenho do protótipo). Decorativos: aria-hidden.
type P = { tamanho?: number };

function Base({ tamanho = 22, children, largura = 1.8 }: P & { children: React.ReactNode; largura?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={largura}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const IconeMensagens = (p: P) => (
  <Base {...p}>
    <path d="M4 4h16v16H4z" />
    <path d="M8 9h8M8 13h8M8 17h5" />
  </Base>
);
export const IconeBiblia = (p: P) => (
  <Base {...p}>
    <path d="M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2" />
    <path d="M12 7v6M9 10h6" />
  </Base>
);
export const IconeEbd = (p: P) => (
  <Base {...p}>
    <path d="M2 7l10-4 10 4-10 4z" />
    <path d="M6 9v6c3 2 9 2 12 0V9" />
  </Base>
);
export const IconeAgenda = (p: P) => (
  <Base {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Base>
);
export const IconePregar = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2 2M10 2h4" />
  </Base>
);
export const IconeSino = (p: P) => (
  <Base {...p}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10 21a2 2 0 0 0 4 0" />
  </Base>
);
export const IconeMais = (p: P) => (
  <Base {...p} largura={2.4}>
    <path d="M12 5v14M5 12h14" />
  </Base>
);
export const IconeVoltar = (p: P) => (
  <Base {...p} largura={2}>
    <path d="M15 18l-6-6 6-6" />
  </Base>
);
export const IconeLixeira = (p: P) => (
  <Base {...p}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Base>
);
export const IconeSubir = (p: P) => (
  <Base {...p} largura={2}>
    <path d="M6 15l6-6 6 6" />
  </Base>
);
export const IconeDescer = (p: P) => (
  <Base {...p} largura={2}>
    <path d="M6 9l6 6 6-6" />
  </Base>
);
export const IconePasta = (p: P) => (
  <Base {...p}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </Base>
);
export const IconeSair = (p: P) => (
  <Base {...p}>
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
  </Base>
);
export const IconeCruz = (p: P) => (
  <Base {...p} largura={1.6}>
    <path d="M12 3v18M7 8h10" />
  </Base>
);
