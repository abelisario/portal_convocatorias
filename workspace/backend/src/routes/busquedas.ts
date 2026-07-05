import { Router } from 'express';
import { body } from 'express-validator';
import { authMiddleware } from '../middleware/auth';
import * as busquedasController from '../controllers/busquedasController';

const router = Router();

router.get('/', authMiddleware, busquedasController.listBusquedas);

router.post(
  '/',
  authMiddleware,
  [
    body('nombre').notEmpty().isLength({ max: 150 }).withMessage('Nombre requerido (max 150)'),
    body('filtros').isObject().withMessage('filtros debe ser un objeto'),
  ],
  busquedasController.saveBusqueda,
);

router.delete('/:id', authMiddleware, busquedasController.removeBusqueda);

export default router;
