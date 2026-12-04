import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Perfil } from './auth/permissoes';
import { criarRepositorio, filtrarPorPerfil } from './data';
import type { Repository } from './data/repository';
import type { CollectionName, Db, ItemOf, Upsert } from './types';

interface Store {
  db: Db;
  carregando: boolean;
  erro: string;
  repo: Repository;
  salvar<K extends CollectionName>(col: K, item: Upsert<ItemOf<K>>): Promise<ItemOf<K>>;
  remover(col: CollectionName, id: string): Promise<void>;
  recarregar(): Promise<void>;
}

const Ctx = createContext<Store | null>(null);
const vazio: Db = { pacientes: [], profissionais: [], metas: [], sessoes: [] };

export function DataProvider({ perfil, children }: { perfil: Perfil; children: ReactNode }) {
  const repo = useMemo(() => criarRepositorio(perfil), [perfil]);
  const [db, setDb] = useState<Db>(vazio);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const recarregar = useCallback(async () => {
    try {
      setDb(filtrarPorPerfil(await repo.loadAll(), perfil));
      setErro('');
    } catch (e) {
      setErro((e as Error).message);
    }
    setCarregando(false);
  }, [repo, perfil]);

  useEffect(() => {
    setCarregando(true);
    recarregar();
  }, [recarregar]);

  const salvar = useCallback(
    async <K extends CollectionName>(col: K, item: Upsert<ItemOf<K>>) => {
      try {
        const salvo = await repo.save(col, item);
        await recarregar();
        return salvo;
      } catch (e) {
        alert('Não foi possível salvar: ' + (e as Error).message);
        throw e;
      }
    },
    [repo, recarregar],
  );

  const remover = useCallback(
    async (col: CollectionName, id: string) => {
      try {
        await repo.remove(col, id);
        await recarregar();
      } catch (e) {
        alert('Não foi possível excluir: ' + (e as Error).message);
        throw e;
      }
    },
    [repo, recarregar],
  );

  return <Ctx.Provider value={{ db, carregando, erro, repo, salvar, remover, recarregar }}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fora do DataProvider');
  return s;
}
