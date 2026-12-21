import { Suspense } from "react";
import { Pregar } from "./Pregar";

export const metadata = { title: "Modo pregação" };

// Endereço fixo (/pregar?m=...) para funcionar no app instalado, mesmo sem internet.
export default function Pagina() {
  return (
    <Suspense fallback={<div className="carregando">Preparando o púlpito…</div>}>
      <Pregar />
    </Suspense>
  );
}
