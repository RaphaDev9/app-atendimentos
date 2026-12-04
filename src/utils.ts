export function uid(): string {
  return crypto.randomUUID();
}

/** Data de hoje no formato YYYY-MM-DD (fuso local). */
export function hoje(): string {
  return isoLocal(new Date());
}

export function isoLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dia}`;
}

export function addDias(data: string, dias: number): string {
  const d = new Date(data + 'T12:00:00');
  d.setDate(d.getDate() + dias);
  return isoLocal(d);
}

export function diasEntre(a: string, b: string): number {
  return Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000);
}

/** YYYY-MM-DD -> DD/MM/AAAA */
export function fmtData(data?: string): string {
  if (!data) return '-';
  const [y, m, d] = data.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** YYYY-MM -> "mar/26" */
export function fmtMes(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MESES[Number(m) - 1]}/${y.slice(2)}`;
}

export function idade(dataNascimento: string): string {
  if (!dataNascimento) return '-';
  const n = new Date(dataNascimento + 'T12:00:00');
  const h = new Date();
  let anos = h.getFullYear() - n.getFullYear();
  let meses = h.getMonth() - n.getMonth();
  if (h.getDate() < n.getDate()) meses--;
  if (meses < 0) {
    anos--;
    meses += 12;
  }
  if (anos < 3) return `${anos * 12 + meses} meses`;
  return meses ? `${anos} anos e ${meses} ${meses === 1 ? 'mês' : 'meses'}` : `${anos} anos`;
}

export function iniciais(nome: string): string {
  // só palavras que começam com letra (ignora "(demo)", números, e-mails com símbolos etc.)
  const partes = nome.trim().split(/[\s@.]+/).filter((p) => /^\p{L}/u.test(p));
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

export function media(nums: number[]): number | null {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
}
