import { Suspense } from "react";
import { Editor } from "./Editor";

export const metadata = { title: "Editar mensagem" };

// Endereço fixo (/mensagem?id=...) para o app instalado abrir o editor mesmo sem internet.
export default function Pagina() {
  return (
    <Suspense fallback={<div className="carregando">Abrindo mensagem…</div>}>
      <Editor />
    </Suspense>
  );
}
