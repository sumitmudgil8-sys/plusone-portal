import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';
import { signSessionToken } from '../services/jwt';
import { requireSession, AuthRequest } from '../middleware/auth';

const router = Router();

// Client enters phone number to start session
router.post('/:sessionCode/verify', async (req: Request, res: Response) => {
  try {
    const { sessionCode } = req.params;
    const { phone, fingerprint } = req.body;
    const ip = req.ip;

    if (!phone) return res.status(400).json({ error: 'Phone number required' });

    const session = await prisma.session.findUnique({
      where: { sessionCode },
      include: { client: true, profiles: { include: { profile: { include: { images: true } } } } }
    });

    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (session.isRevoked) return res.status(403).json({ error: 'This session has been revoked' });

    // Normalize phone
    const normalizedPhone = phone.replace(/\D/g, '');
    const storedPhone = session.client.phone.replace(/\D/g, '');
    if (normalizedPhone !== storedPhone) {
      return res.status(401).json({ error: 'Phone number does not match' });
    }

    // If session already started, check device binding
    if (session.startedAt && session.expiresAt) {
      if (new Date() > session.expiresAt) {
        return res.status(410).json({ error: 'Session has expired' });
      }
      if (session.fingerprint && session.fingerprint !== fingerprint) {
        return res.status(403).json({ error: 'Session already active on another device' });
      }
    }

    // Start session if first time
    const now = new Date();
    const expiresAt = session.startedAt
      ? session.expiresAt!
      : new Date(now.getTime() + session.durationMinutes * 60 * 1000);

    const updatedSession = await prisma.session.update({
      where: { id: session.id },
      data: {
        startedAt: session.startedAt ?? now,
        expiresAt,
        ipAddress: ip,
        fingerprint: fingerprint || null,
        isActive: true,
      }
    });

    const token = signSessionToken({
      sessionId: session.id,
      clientId: session.clientId,
      sessionCode: session.sessionCode,
      expiresAt: expiresAt.toISOString(),
    });

    res.json({
      token,
      expiresAt: expiresAt.toISOString(),
      client: { name: session.client.name },
      sessionId: session.id,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// Get session profiles (protected)
router.get('/:sessionCode/profiles', requireSession, async (req: AuthRequest, res: Response) => {
  try {
    const session = await prisma.session.findUnique({
      where: { id: req.session!.id },
      include: {
        profiles: {
          include: {
            profile: {
              include: {
                images: { orderBy: { order: 'asc' } }
              }
            }
          }
        }
      }
    });

    if (!session) return res.status(404).json({ error: 'Session not found' });

    const profiles = session.profiles.map(sp => ({
      id: sp.profile.id,
      name: sp.profile.name,
      age: sp.profile.age,
      location: sp.profile.location,
      bio: sp.profile.bio,
      availability: sp.profile.availability,
      images: sp.profile.images.map(img => ({
        id: img.id,
        isPrimary: img.isPrimary,
        order: img.order,
      }))
    }));

    res.json({ profiles, expiresAt: req.session!.expiresAt });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profiles' });
  }
});

// Track profile view
router.post('/track/view', requireSession, async (req: AuthRequest, res: Response) => {
  try {
    const { profileId, durationSeconds } = req.body;
    const sessionId = req.session!.id;

    // Verify profile is allowed
    const sessionProfile = await prisma.sessionProfile.findUnique({
      where: { sessionId_profileId: { sessionId, profileId } }
    });
    if (!sessionProfile) return res.status(403).json({ error: 'Profile not allowed' });

    await prisma.viewLog.upsert({
      where: { sessionId_profileId: { sessionId, profileId } },
      update: {
        viewCount: { increment: 1 },
        totalSeconds: { increment: durationSeconds || 0 },
        lastViewed: new Date(),
      },
      create: {
        sessionId,
        profileId,
        viewCount: 1,
        totalSeconds: durationSeconds || 0,
      }
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Tracking failed' });
  }
});

// Track image reveal
router.post('/track/reveal', requireSession, async (req: AuthRequest, res: Response) => {
  try {
    const { imageId, revealSeconds } = req.body;
    const sessionId = req.session!.id;

    await prisma.imageViewLog.upsert({
      where: { sessionId_imageId: { sessionId, imageId } },
      update: {
        revealCount: { increment: 1 },
        totalRevealSeconds: { increment: revealSeconds || 0 },
        updatedAt: new Date(),
      },
      create: {
        sessionId,
        imageId,
        revealCount: 1,
        totalRevealSeconds: revealSeconds || 0,
      }
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Tracking failed' });
  }
});

export default router;
