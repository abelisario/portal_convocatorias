import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryCache } from '../utils/cache';

describe('MemoryCache', () => {
  let cache: MemoryCache;

  beforeEach(() => {
    cache = new MemoryCache(1); // TTL de 1 segundo
  });

  it('almacena y recupera un valor', () => {
    cache.set('key1', { name: 'test' });
    expect(cache.get('key1')).toEqual({ name: 'test' });
  });

  it('retorna null para clave inexistente', () => {
    expect(cache.get('noexiste')).toBeNull();
  });

  it('retorna null si el TTL expiro', async () => {
    cache.set('key2', 'value', 50); // 50ms TTL
    await new Promise((r) => setTimeout(r, 100));
    expect(cache.get('key2')).toBeNull();
  });

  it('clear elimina todas las entradas', () => {
    cache.set('a', 1);
    cache.set('b', 2);
    cache.clear();
    expect(cache.get('a')).toBeNull();
    expect(cache.get('b')).toBeNull();
  });
});
