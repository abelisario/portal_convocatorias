import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import * as usuarioModel from '../models/usuario';
import { generateToken } from '../utils/jwt';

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

export async function login(req: Request, res: Response): Promise<void> {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }

  const { email, password } = req.body;

  // Buscar usuario
  const user = await usuarioModel.findByEmail(email);
  if (!user) {
    res.status(401).json({ message: 'Credenciales invalidas' });
    return;
  }

  // Comparar password
  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    res.status(401).json({ message: 'Credenciales invalidas' });
    return;
  }

  // Generar JWT
  const token = generateToken({ userId: user.id, email: user.email });

  res.status(200).json({
    token,
    user: { id: user.id, email: user.email, nombre: user.nombre },
  });
}

export async function getProfile(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const user = await usuarioModel.findById(userId);

  if (!user) {
    res.status(404).json({ message: 'Usuario no encontrado' });
    return;
  }

  res.status(200).json({
    id: user.id,
    email: user.email,
    nombre: user.nombre,
    created_at: user.created_at,
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }

  const userId = req.user!.userId;
  const { nombre } = req.body;

  const user = await usuarioModel.updateProfile(userId, nombre);

  res.status(200).json({
    message: 'Perfil actualizado',
    user: { id: user.id, email: user.email, nombre: user.nombre },
  });
}
