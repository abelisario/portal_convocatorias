import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import * as usuarioModel from '../models/usuario';

const SALT_ROUNDS = 10;

export async function register(req: Request, res: Response): Promise<void> {
  // Validar campos
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }

  const { email, password, nombre } = req.body;

  // Verificar email unico
  const existing = await usuarioModel.findByEmail(email);
  if (existing) {
    res.status(409).json({ message: 'El email ya esta registrado' });
    return;
  }

  // Hashear password
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Crear usuario
  const user = await usuarioModel.createUser(email, passwordHash, nombre || undefined);

  res.status(201).json({
    message: 'Usuario registrado exitosamente',
    user: { id: user.id, email: user.email, nombre: user.nombre },
  });
}
