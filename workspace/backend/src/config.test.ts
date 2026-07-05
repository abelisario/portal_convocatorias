import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('config', () => {
  beforeEach(() => {
    vi.resetModules();
    delete process.env.JWT_SECRET;
    delete process.env.PORT;
    process.env.NODE_ENV = 'test';
  });

  it('usa valores por defecto cuando no hay env vars', async () => {
    const { config } = await import('./config');
    expect(config.port).toBe(3000);
    expect(config.jwt.expiresIn).toBe('24h');
    expect(config.db.host).toBe('localhost');
    expect(config.db.port).toBe(5432);
    expect(config.soda.timeoutMs).toBe(10000);
    expect(config.soda.cacheTtlSeconds).toBe(300);
  });

  it('lee env vars cuando estan definidas', async () => {
    process.env.PORT = '4000';
    process.env.JWT_SECRET = 'super_secret_test';
    process.env.DB_HOST = 'db.example.com';
    const { config } = await import('./config');
    expect(config.port).toBe(4000);
    expect(config.jwt.secret).toBe('super_secret_test');
    expect(config.db.host).toBe('db.example.com');
  });

  it('validateConfig lanza error si JWT_SECRET esta vacio', async () => {
    const { validateConfig, config } = await import('./config');
    config.jwt.secret = '';
    expect(() => validateConfig()).toThrow('JWT_SECRET');
  });

  it('validateConfig lanza error si JWT_SECRET es valor de ejemplo', async () => {
    const { validateConfig, config } = await import('./config');
    config.jwt.secret = 'un_secreto_largo_y_aleatorio';
    expect(() => validateConfig()).toThrow('JWT_SECRET');
  });
});
