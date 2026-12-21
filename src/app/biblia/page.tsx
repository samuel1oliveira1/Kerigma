import { Suspense } from "react";
import { Estudo } from "./Estudo";

export const metadata = { title: "Bíblia · Estudo do texto" };

export default function Pagina() {
  return (
    <Suspense fallback={<div className="carregando">Abrindo a Bíblia…</div>}>
      <Estudo />
    </Suspense>
  );
}
