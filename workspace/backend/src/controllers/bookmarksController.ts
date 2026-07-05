import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import * as bookmarkModel from '../models/bookmark';

export async function listBookmarks(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const bookmarks = await bookmarkModel.findByUser(userId);

  res.json({ total: bookmarks.length, data: bookmarks });
}

export async function addBookmark(req: Request, res: Response): Promise<void> {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }

  const userId = req.user!.userId;
  const { convocatoria_id, convocatoria_snapshot } = req.body;

  // Verificar que no exista ya
  const existing = await bookmarkModel.findExisting(userId, convocatoria_id);
  if (existing) {
    res.status(409).json({ message: 'Ya tienes esta convocatoria guardada como favorita' });
    return;
  }

  // Verificar limite
  const count = await bookmarkModel.countByUser(userId);
  if (count >= bookmarkModel.MAX_BOOKMARKS) {
    res
      .status(422)
      .json({ message: `Limite de ${bookmarkModel.MAX_BOOKMARKS} favoritas alcanzado` });
    return;
  }

  const bookmark = await bookmarkModel.create(userId, convocatoria_id, convocatoria_snapshot);

  res.status(201).json({
    message: 'Convocatoria guardada como favorita',
    bookmark: { id: bookmark.id, convocatoria_id, saved_at: bookmark.saved_at },
  });
}

export async function removeBookmark(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const bookmarkId = parseInt(req.params.id, 10);

  const bookmark = await bookmarkModel.findById(bookmarkId);
  if (!bookmark) {
    res.status(404).json({ message: 'Favorita no encontrada' });
    return;
  }

  if (bookmark.user_id !== userId) {
    res.status(403).json({ message: 'No tienes permiso para eliminar esta favorita' });
    return;
  }

  await bookmarkModel.deleteById(bookmarkId);

  res.json({ message: 'Favorita eliminada' });
}
