import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { getImageStream } from '../services/s3';
import { requireSession, AuthRequest } from '../middleware/auth';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// Serve protected image through backend
router.get('/:imageId', requireSession, async (req: AuthRequest, res: Response) => {
  try {
    const { imageId } = req.params;
    const sessionId = req.session!.id;

    const image = await prisma.profileImage.findUnique({
      where: { id: imageId },
      include: { profile: true }
    });

    if (!image) return res.status(404).json({ error: 'Image not found' });

    // Check profile is in session
    const sessionProfile = await prisma.sessionProfile.findUnique({
      where: { sessionId_profileId: { sessionId, profileId: image.profileId } }
    });
    if (!sessionProfile) return res.status(403).json({ error: 'Access denied' });

    const stream = await getImageStream(image.s3Key);

    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");

    stream.pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// Admin: serve image without session restriction
router.get('/admin/:imageId', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { imageId } = req.params;
    const image = await prisma.profileImage.findUnique({ where: { id: imageId } });
    if (!image) return res.status(404).json({ error: 'Image not found' });

    const stream = await getImageStream(image.s3Key);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'no-store');
    stream.pipe(res);
  } catch (err) {
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

export default router;
