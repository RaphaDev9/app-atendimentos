import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { repo } from './data';
import type { CollectionName, Db, ItemOf, Upsert } from './types';

interface Store {
  db: Db;
  carregando: boolean;
  salvar<K extends CollectionName>(col: K, item: Upsert<ItemOf<K>>): Promise<ItemOf<K>>;
  remover(col: CollectionName, id: string): Promise<void>;
  recarregar(): Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db>({ pacientes: [], profissionais: [], metas: [], sessoes: [] });
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    setDb(await repo.loadAll());
    setCarregando(false);
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  const salvar = useCallback(
    async <K extends CollectionName>(col: K, item: Upsert<ItemOf<K>>) => {
      const salvo = await repo.save(col, item);
      await recarregar();
      return salvo;
    },
    [recarregar],
  );

  const remover = useCallback(
    async (col: CollectionName, id: string) => {
      await repo.remove(col, id);
      await recarregar();
    },
    [recarregar],
  );

  return <Ctx.Provider value={{ db, carregando, salvar, remover, recarregar }}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fora do DataProvider');
  return s;
}
