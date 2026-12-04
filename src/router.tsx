import { useEffect, useState, type AnchorHTMLAttributes } from 'react';

/** Roteamento simples por hash (#/pacientes/123?aba=metas), sem dependências. */
export function useRota() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const ouvir = () => {
      setHash(window.location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', ouvir);
    return () => window.removeEventListener('hashchange', ouvir);
  }, []);
  const [caminho, busca = ''] = hash.replace(/^#/, '').split('?');
  return {
    partes: caminho.split('/').filter(Boolean),
    query: new URLSearchParams(busca),
  };
}

export function navegar(para: string) {
  window.location.hash = para;
}

export function Link({ to, ...resto }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={'#' + to} {...resto} />;
}
