'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { api, getImageUrl } from '@/lib/api';

interface ProtectedImageProps {
  imageId: string;
  sessionToken: string;
  clientName: string;
  clientPhone: string;
  onRevealStart?: () => void;
  onRevealEnd?: (durationSeconds: number) => void;
  className?: string;
}

export default function ProtectedImage({
  imageId,
  sessionToken,
  clientName,
  clientPhone,
  onRevealStart,
  onRevealEnd,
  className = '',
}: ProtectedImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [imgSrc, setImgSrc] = useState<string>('');
  const revealStartTime = useRef<number>(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load image via secure endpoint
  useEffect(() => {
    let objectUrl: string;
    api.get(`/api/images/${imageId}`, {
      responseType: 'blob',
      headers: { 'X-Session-Token': sessionToken },
    }).then(res => {
      objectUrl = URL.createObjectURL(res.data);
      setImgSrc(objectUrl);
    }).catch(console.error);

    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [imageId, sessionToken]);

  // Draw watermark on canvas overlay
  const drawWatermark = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    canvas.width = img.offsetWidth;
    canvas.height = img.offsetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
    const lines = [clientName, clientPhone, today];

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-30 * Math.PI / 180);

    const fontSize = Math.max(12, Math.min(18, canvas.width / 18));
    ctx.font = `${fontSize}px Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lineHeight = fontSize * 1.6;
    const totalHeight = lines.length * lineHeight;
    const startY = -totalHeight / 2;

    lines.forEach((line, i) => {
      ctx.fillText(line, 0, startY + i * lineHeight + lineHeight / 2);
    });

    // Repeat watermark pattern
    const spacingX = canvas.width * 0.7;
    const spacingY = canvas.height * 0.7;
    const offsets = [
      [-spacingX, -spacingY], [spacingX, -spacingY],
      [-spacingX, spacingY], [spacingX, spacingY],
    ];
    offsets.forEach(([dx, dy]) => {
      ctx.save();
      ctx.translate(dx, dy);
      lines.forEach((line, i) => {
        ctx.fillText(line, 0, startY + i * lineHeight + lineHeight / 2);
      });
      ctx.restore();
    });

    ctx.restore();
  }, [clientName, clientPhone]);

  useEffect(() => {
    if (isLoaded) {
      drawWatermark();
      window.addEventListener('resize', drawWatermark);
      return () => window.removeEventListener('resize', drawWatermark);
    }
  }, [isLoaded, drawWatermark]);

  const startReveal = useCallback(() => {
    revealStartTime.current = Date.now();
    setIsRevealed(true);
    onRevealStart?.();
  }, [onRevealStart]);

  const endReveal = useCallback(() => {
    if (!isRevealed) return;
    const duration = (Date.now() - revealStartTime.current) / 1000;
    setIsRevealed(false);
    onRevealEnd?.(duration);
    if (holdTimer.current) clearTimeout(holdTimer.current);
  }, [isRevealed, onRevealEnd]);

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    holdTimer.current = setTimeout(startReveal, 150);
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    if (holdTimer.current) clearTimeout(holdTimer.current);
    endReveal();
  };

  // Mouse handlers (desktop)
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    holdTimer.current = setTimeout(startReveal, 150);
  };
  const handleMouseUp = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    endReveal();
  };
  const handleMouseLeave = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    endReveal();
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden select-none ${className}`}
      style={{ touchAction: 'none' }}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onContextMenu={e => e.preventDefault()}
    >
      {/* Skeleton loader */}
      {!isLoaded && (
        <div className="absolute inset-0 skeleton" style={{ minHeight: '280px' }} />
      )}

      {/* Protected image */}
      {imgSrc && (
        <img
          ref={imgRef}
          src={imgSrc}
          alt=""
          onLoad={() => { setIsLoaded(true); setTimeout(drawWatermark, 50); }}
          className={`w-full h-full object-cover transition-all duration-300 ${isRevealed ? 'image-revealed' : 'image-protected'}`}
          draggable={false}
          style={{ display: isLoaded ? 'block' : 'none' }}
        />
      )}

      {/* Watermark canvas overlay */}
      <canvas
        ref={canvasRef}
        className="watermark-container pointer-events-none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />

      {/* Tap to reveal hint */}
      {isLoaded && !isRevealed && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
          style={{ background: 'rgba(28, 28, 28, 0.1)' }}
        >
          <div className="bg-charcoal/80 backdrop-blur-sm px-4 py-2 border border-gold/30 text-center">
            <p className="text-gold text-xs font-sans tracking-widest uppercase">
              Hold to View
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
