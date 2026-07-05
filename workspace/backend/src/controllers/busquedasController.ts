import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import * as busquedaModel from '../models/busqueda';

export async function listBusquedas(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const busquedas = await busquedaModel.findByUser(userId);

  res.json({ total: busquedas.length, data: busquedas });
}

export async function saveBusqueda(req: Request, res: Response): Promise<void> {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }

  const userId = req.user!.userId;
  const { nombre, filtros } = req.body;

  const count = await busquedaModel.countByUser(userId);
  if (count >= busquedaModel.MAX_BUSQUEDAS) {
    res
      .status(422)
      .json({ message: `Limite de ${busquedaModel.MAX_BUSQUEDAS} busquedas alcanzado` });
    return;
  }

  const busqueda = await busquedaModel.create(userId, nombre, filtros);

  res.status(201).json({
    message: 'Busqueda guardada',
    busqueda: { id: busqueda.id, nombre, created_at: busqueda.created_at },
  });
}

export async function removeBusqueda(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const busquedaId = parseInt(req.params.id, 10);

  const busqueda = await busquedaModel.findById(busquedaId);
  if (!busqueda) {
    res.status(404).json({ message: 'Busqueda no encontrada' });
    return;
  }

  if (busqueda.user_id !== userId) {
    res.status(403).json({ message: 'No tienes permiso para eliminar esta busqueda' });
    return;
  }

  await busquedaModel.deleteById(busquedaId);

  res.json({ message: 'Busqueda guardada eliminada' });
}
