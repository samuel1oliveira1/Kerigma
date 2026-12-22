"use client";

import { useCallback, useEffect, useState } from "react";
import { PASTAS, type PastaInfo } from "./sermao";
import type { Repositorio } from "./dados";

/** Lista de pastas da pessoa, com função para salvar mudanças. */
export function usePastas(repo: Repositorio, ativo = true) {
  const [pastas, setPastas] = useState<PastaInfo[]>(PASTAS);
  useEffect(() => {
    if (!ativo) return;
    repo.listarPastas().then(setPastas).catch(() => {});
  }, [repo, ativo]);
  const salvar = useCallback(
    async (lista: PastaInfo[]) => {
      setPastas(lista);
      await repo.salvarPastas(lista);
    },
    [repo],
  );
  return [pastas, salvar] as const;
}
