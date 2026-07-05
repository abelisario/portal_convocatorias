import { Router } from 'express';
import { body } from 'express-validator';
import * as authController from '../controllers/authController';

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

export default router;
