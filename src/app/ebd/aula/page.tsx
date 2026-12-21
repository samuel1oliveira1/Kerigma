import { Suspense } from "react";
import { Aula } from "./Aula";

export const metadata = { title: "Preparo da aula" };

// Endereço fixo (/ebd/aula?id=...) para abrir mesmo sem internet no app instalado.
export default function Pagina() {
  return (
    <Suspense fallback={<div className="carregando">Abrindo a lição…</div>}>
      <Aula />
    </Suspense>
  );
}
