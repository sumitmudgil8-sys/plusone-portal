import { Request, Response, NextFunction } from 'express';
import { verifySessionToken, verifyAdminToken } from '../services/jwt';
import prisma from '../lib/prisma';

export interface AuthRequest extends Request {
  session?: {
    id: string;
    clientId: string;
    sessionCode: string;
    expiresAt: Date;
    client: { name: string; phone: string };
  };
  admin?: { id: string; email: string; name: string };
}

export async function requireSession(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const token = req.headers['x-session-token'] as string;
    if (!token) {
      return res.status(401).json({ error: 'Session token required' });
    }

    const payload = verifySessionToken(token);
    const fingerprint = req.headers['x-fingerprint'] as string;
    const ip = req.ip;

    const session = await prisma.session.findUnique({
      where: { id: payload.sessionId },
      include: { client: true }
    });

    if (!session) return res.status(401).json({ error: 'Invalid session' });
    if (session.isRevoked) return res.status(401).json({ error: 'Session revoked' });
    if (!session.isActive) return res.status(401).json({ error: 'Session not active' });
    if (!session.expiresAt || new Date() > session.expiresAt) {
      return res.status(401).json({ error: 'Session expired' });
    }

    // Device binding check
    if (session.fingerprint && session.fingerprint !== fingerprint) {
      return res.status(403).json({ error: 'Session bound to another device' });
    }
    if (session.ipAddress && session.ipAddress !== ip) {
      // Log suspicious activity but don't block (IP can change on mobile)
      console.warn(`IP mismatch for session ${session.id}: ${session.ipAddress} vs ${ip}`);
    }

    req.session = {
      id: session.id,
      clientId: session.clientId,
      sessionCode: session.sessionCode,
      expiresAt: session.expiresAt,
      client: { name: session.client.name, phone: session.client.phone }
    };

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Admin token required' });

    const payload = verifyAdminToken(token);
    const admin = await prisma.admin.findUnique({ where: { id: payload.adminId } });
    if (!admin) return res.status(401).json({ error: 'Admin not found' });

    req.admin = { id: admin.id, email: admin.email, name: admin.name };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid admin token' });
  }
}
