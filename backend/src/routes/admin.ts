import { Router, Response } from 'express';
import multer from 'multer';
import prisma from '../lib/prisma';
import { requireAdmin, AuthRequest } from '../middleware/auth';
import { uploadToS3, generateS3Key, deleteFromS3 } from '../services/s3';
import { generateSessionCode } from '../services/jwt';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// All admin routes require auth
router.use(requireAdmin);

// ─── PROFILES ───────────────────────────────────────────────────────────────

router.get('/profiles', async (_req: AuthRequest, res: Response) => {
  const profiles = await prisma.profile.findMany({
    include: { images: { orderBy: { order: 'asc' } } },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ profiles });
});

router.post('/profiles', upload.array('images', 10), async (req: AuthRequest, res: Response) => {
  try {
    const { name, age, location, bio, availability } = req.body;
    const files = req.files as Express.Multer.File[];

    const profile = await prisma.profile.create({
      data: { name, age: parseInt(age), location, bio, availability }
    });

    if (files?.length) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const key = generateS3Key(profile.id, file.originalname);
        await uploadToS3(key, file.buffer, file.mimetype);
        await prisma.profileImage.create({
          data: {
            profileId: profile.id,
            s3Key: key,
            isPrimary: i === 0,
            order: i,
          }
        });
      }
    }

    const created = await prisma.profile.findUnique({
      where: { id: profile.id },
      include: { images: true }
    });
    res.status(201).json({ profile: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create profile' });
  }
});

router.put('/profiles/:id', upload.array('images', 10), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, age, location, bio, availability } = req.body;
    const files = req.files as Express.Multer.File[];

    await prisma.profile.update({
      where: { id },
      data: { name, age: parseInt(age), location, bio, availability }
    });

    if (files?.length) {
      const existing = await prisma.profileImage.findMany({ where: { profileId: id } });
      for (const img of existing) {
        await deleteFromS3(img.s3Key);
        await prisma.profileImage.delete({ where: { id: img.id } });
      }
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const key = generateS3Key(id, file.originalname);
        await uploadToS3(key, file.buffer, file.mimetype);
        await prisma.profileImage.create({
          data: { profileId: id, s3Key: key, isPrimary: i === 0, order: i }
        });
      }
    }

    const updated = await prisma.profile.findUnique({ where: { id }, include: { images: true } });
    res.json({ profile: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.delete('/profiles/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const images = await prisma.profileImage.findMany({ where: { profileId: id } });
    for (const img of images) await deleteFromS3(img.s3Key);
    await prisma.profile.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete profile' });
  }
});

// ─── SESSIONS ───────────────────────────────────────────────────────────────

router.get('/sessions', async (_req: AuthRequest, res: Response) => {
  const sessions = await prisma.session.findMany({
    include: {
      client: true,
      profiles: { include: { profile: true } },
      viewLogs: { include: { profile: true } }
    },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ sessions });
});

router.post('/sessions', async (req: AuthRequest, res: Response) => {
  try {
    const { clientName, clientPhone, profileIds, durationMinutes = 15 } = req.body;

    let client = await prisma.client.findFirst({ where: { phone: clientPhone } });
    if (!client) {
      client = await prisma.client.create({ data: { name: clientName, phone: clientPhone } });
    } else {
      await prisma.client.update({ where: { id: client.id }, data: { name: clientName } });
    }

    const sessionCode = generateSessionCode();

    const session = await prisma.session.create({
      data: {
        sessionCode,
        clientId: client.id,
        adminId: req.admin!.id,
        durationMinutes: parseInt(durationMinutes),
        profiles: {
          create: profileIds.map((profileId: string) => ({ profileId }))
        }
      },
      include: { client: true, profiles: { include: { profile: true } } }
    });

    const link = `${process.env.FRONTEND_URL}/session/${sessionCode}`;
    res.status(201).json({ session, link });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

router.patch('/sessions/:id/revoke', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.session.update({
      where: { id: req.params.id },
      data: { isRevoked: true, isActive: false }
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke session' });
  }
});

router.patch('/sessions/:id/extend', async (req: AuthRequest, res: Response) => {
  try {
    const { minutes = 15 } = req.body;
    const session = await prisma.session.findUnique({ where: { id: req.params.id } });
    if (!session || !session.expiresAt) return res.status(400).json({ error: 'Session not started' });

    const newExpiry = new Date(session.expiresAt.getTime() + minutes * 60 * 1000);
    await prisma.session.update({ where: { id: req.params.id }, data: { expiresAt: newExpiry } });
    res.json({ success: true, expiresAt: newExpiry });
  } catch (err) {
    res.status(500).json({ error: 'Failed to extend session' });
  }
});

router.delete('/sessions/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.session.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete session' });
  }
});

// ─── ANALYTICS ──────────────────────────────────────────────────────────────

router.get('/analytics/session/:sessionId', async (req: AuthRequest, res: Response) => {
  try {
    const viewLogs = await prisma.viewLog.findMany({
      where: { sessionId: req.params.sessionId },
      include: { profile: true }
    });
    const imageViewLogs = await prisma.imageViewLog.findMany({
      where: { sessionId: req.params.sessionId },
      include: { image: { include: { profile: true } } }
    });
    res.json({ viewLogs, imageViewLogs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

export default router;
