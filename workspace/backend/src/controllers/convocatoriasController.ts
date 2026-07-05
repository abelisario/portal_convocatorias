import { Request, Response } from 'express';
import { sodaService } from '../services/sodaService';

export async function listConvocatorias(req: Request, res: Response): Promise<void> {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));

    const result = await sodaService.fetchConvocatorias({
      page,
      limit,
      entidad: req.query.entidad as string | undefined,
      estado: req.query.estado as string | undefined,
      fechaDesde: req.query.fechaDesde as string | undefined,
      fechaHasta: req.query.fechaHasta as string | undefined,
      q: req.query.q as string | undefined,
    });

    res.json(result);
  } catch (err) {
    const message = (err as Error).message;

    if (message === 'SODA_TIMEOUT') {
      res.status(503).json({ message: 'Fuente de datos no disponible temporalmente' });
      return;
    }

    // eslint-disable-next-line no-console
    console.error('Error consultando SODA:', message);
    res.status(502).json({ message: 'Error al consultar la fuente de datos externa' });
  }
}

export async function getConvocatoriaById(req: Request, res: Response): Promise<void> {
  try {
    const convocatoria = await sodaService.fetchConvocatoriaById(req.params.id);

    if (!convocatoria) {
      res.status(404).json({ message: 'Convocatoria no encontrada' });
      return;
    }

    res.json(convocatoria);
  } catch (err) {
    const message = (err as Error).message;

    if (message === 'SODA_TIMEOUT') {
      res.status(503).json({ message: 'Fuente de datos no disponible temporalmente' });
      return;
    }

    res.status(502).json({ message: 'Error al consultar la fuente de datos externa' });
  }
}
