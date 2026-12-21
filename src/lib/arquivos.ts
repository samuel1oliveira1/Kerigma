// PDFs das lições guardados no próprio aparelho (IndexedDB): arquivos grandes demais para o localStorage.

const BANCO = "kerigma";
const LOJA = "pdfs";

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, falha) => {
    const req = indexedDB.open(BANCO, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(LOJA);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => falha(req.error);
  });
}

async function transacao<T>(modo: IDBTransactionMode, f: (loja: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  return new Promise((ok, falha) => {
    const tx = db.transaction(LOJA, modo);
    const req = f(tx.objectStore(LOJA));
    tx.oncomplete = () => {
      db.close();
      ok(req.result);
    };
    tx.onerror = () => {
      db.close();
      falha(tx.error);
    };
  });
}

export function guardarPdf(id: string, dados: ArrayBuffer): Promise<IDBValidKey> {
  return transacao("readwrite", (l) => l.put(new Blob([dados], { type: "application/pdf" }), id));
}

export async function lerPdf(id: string): Promise<ArrayBuffer | null> {
  const b = await transacao<Blob | undefined>("readonly", (l) => l.get(id) as IDBRequest<Blob | undefined>);
  return b ? b.arrayBuffer() : null;
}

export function apagarPdf(id: string): Promise<undefined> {
  return transacao("readwrite", (l) => l.delete(id) as IDBRequest<undefined>);
}
