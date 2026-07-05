import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as convocatoriasController from '../controllers/convocatoriasController';

const router = Router();

router.get('/', authMiddleware, convocatoriasController.listConvocatorias);
router.get('/:id', authMiddleware, convocatoriasController.getConvocatoriaById);

export default router;
