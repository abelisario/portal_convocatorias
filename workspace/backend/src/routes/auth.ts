import { Router } from 'express';
import { body } from 'express-validator';
import * as authController from '../controllers/authController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post(
  '/register',
  [
    body('email').isEmail().withMessage('Email invalido').normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password debe tener al menos 8 caracteres'),
    body('nombre').optional().isLength({ max: 100 }).withMessage('Nombre maximo 100 caracteres'),
  ],
  authController.register,
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Email invalido').normalizeEmail(),
    body('password').notEmpty().withMessage('Password es requerido'),
  ],
  authController.login,
);

router.get('/perfil', authMiddleware, authController.getProfile);

router.put(
  '/perfil',
  authMiddleware,
  [body('nombre').notEmpty().withMessage('Nombre es requerido').isLength({ max: 100 })],
  authController.updateProfile,
);

export default router;
