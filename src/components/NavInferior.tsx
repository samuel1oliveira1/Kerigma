"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconeAgenda, IconeBiblia, IconeEbd, IconeMensagens, IconePregar } from "./Icones";

const ITENS = [
  { href: "/", nome: "Mensagens", Icone: IconeMensagens, ativo: (p: string) => p === "/" || p.startsWith("/mensagem") },
  { href: "/biblia", nome: "Bíblia", Icone: IconeBiblia, ativo: (p: string) => p.startsWith("/biblia") },
  { href: "/ebd", nome: "EBD", Icone: IconeEbd, ativo: (p: string) => p.startsWith("/ebd") },
  { href: "/agenda", nome: "Agenda", Icone: IconeAgenda, ativo: (p: string) => p.startsWith("/agenda") },
  { href: "/pregar", nome: "Pregar", Icone: IconePregar, ativo: (p: string) => p.startsWith("/pregar") },
];

export function NavInferior() {
  const caminho = usePathname() ?? "/";
  // O editor e o púlpito têm a própria barra de ações; entrada e telão não têm menu.
  if (["/entrar", "/mensagem", "/telao", "/ebd/aula", "/assinar", "/conectar"].some((p) => caminho.startsWith(p))) return null;
  return (
    <nav className="nav-inferior" aria-label="Menu principal">
      <ul>
        {ITENS.map(({ href, nome, Icone, ativo }) => (
          <li key={href}>
            <Link href={href} aria-current={ativo(caminho) ? "page" : undefined}>
              <Icone />
              {nome}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
