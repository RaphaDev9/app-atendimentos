import { LocalRepository } from './localRepository';
import type { Repository } from './repository';

/**
 * Ponto único de troca do armazenamento.
 * Na migração: `export const repo: Repository = new ApiRepository('https://api.suaclinica.com.br');`
 */
export const repo: Repository = new LocalRepository();
