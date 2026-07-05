import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'portal_convocatorias',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  },

  soda: {
    baseUrl: process.env.SODA_BASE_URL || 'https://www.datos.gov.co/resource/p6dx-8zbt.json',
    timeoutMs: parseInt(process.env.SODA_TIMEOUT_MS || '10000', 10),
    cacheTtlSeconds: parseInt(process.env.SODA_CACHE_TTL_SECONDS || '300', 10),
  },
};

export function validateConfig(): void {
  const errors: string[] = [];

  if (!config.jwt.secret) {
    errors.push('JWT_SECRET no esta configurado');
  }
  if (config.jwt.secret === 'un_secreto_largo_y_aleatorio') {
    errors.push('JWT_SECRET tiene el valor de ejemplo, cambialo en produccion');
  }

  if (errors.length > 0) {
    throw new Error(`Errores de configuracion:\n${errors.join('\n')}`);
  }
}
