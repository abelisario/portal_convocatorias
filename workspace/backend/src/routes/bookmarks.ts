import { Router } from 'express';
import { body } from 'express-validator';
import { authMiddleware } from '../middleware/auth';
import * as bookmarksController from '../controllers/bookmarksController';

const router = Router();

router.get('/', authMiddleware, bookmarksController.listBookmarks);

router.post(
  '/',
  authMiddleware,
  [
    body('convocatoria_id').notEmpty().withMessage('convocatoria_id es requerido'),
    body('convocatoria_snapshot')
      .isObject()
      .withMessage('convocatoria_snapshot debe ser un objeto'),
  ],
  bookmarksController.addBookmark,
);

router.delete('/:id', authMiddleware, bookmarksController.removeBookmark);

export default router;
