import express from 'express';
import cors from 'cors';
import { config, validateConfig } from './config';
import { testConnection } from './db';
import authRoutes from './routes/auth';
import convocatoriasRoutes from './routes/convocatorias';
import bookmarksRoutes from './routes/bookmarks';
import busquedasRoutes from './routes/busquedas';

const app = express();

// Middleware global
app.use(cors());
app.use(express.json());

// Rutas
app.use('/auth', authRoutes);
app.use('/convocatorias', convocatoriasRoutes);
app.use('/bookmarks', bookmarksRoutes);
app.use('/busquedas', busquedasRoutes);

// Health check
app.get('/health', async (_req, res) => {
  const dbOk = await testConnection();
  res.json({
    status: dbOk ? 'ok' : 'degraded',
    database: dbOk ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Iniciar servidor (solo si no estamos en test)
/* eslint-disable no-console */
if (process.env.NODE_ENV !== 'test') {
  try {
    validateConfig();
    app.listen(config.port, () => {
      console.log(`Backend corriendo en puerto ${config.port}`);
      console.log(`Entorno: ${config.nodeEnv}`);
    });
  } catch (err) {
    console.error('Error al iniciar:', (err as Error).message);
    process.exit(1);
  }
}
/* eslint-enable no-console */

export default app;
