import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';

// Mock del modulo jwt
vi.mock('../utils/jwt', () => ({
  verifyToken: vi.fn(),
}));

import { verifyToken } from '../utils/jwt';

function mockReq(authHeader?: string): Partial<Request> {
  return {
    headers: authHeader ? { authorization: authHeader } : {},
  };
}

function mockRes(): Partial<Response> {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
}

describe('authMiddleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna 401 si no hay header Authorization', () => {
    const req = mockReq() as Request;
    const res = mockRes() as Response;
    const next = vi.fn() as NextFunction;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('retorna 401 si el header no empieza con Bearer', () => {
    const req = mockReq('Basic sometoken') as Request;
    const res = mockRes() as Response;
    const next = vi.fn() as NextFunction;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('retorna 401 si el token es invalido', () => {
    vi.mocked(verifyToken).mockImplementation(() => {
      throw new Error('invalid');
    });

    const req = mockReq('Bearer invalid.token.here') as Request;
    const res = mockRes() as Response;
    const next = vi.fn() as NextFunction;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('llama next() y adjunta req.user si el token es valido', () => {
    vi.mocked(verifyToken).mockReturnValue({
      userId: 42,
      email: 'user@example.com',
    });

    const req = mockReq('Bearer valid.token.here') as Request;
    const res = mockRes() as Response;
    const next = vi.fn() as NextFunction;

    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual({ userId: 42, email: 'user@example.com' });
    expect(res.status).not.toHaveBeenCalled();
  });
});
