'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import ProtectedImage from './ProtectedImage';
import { api } from '@/lib/api';
import { Profile } from '@/types';

interface ProfileCardProps {
  profile: Profile;
  sessionToken: string;
  clientName: string;
  clientPhone: string;
  sessionId: string;
}

export default function ProfileCard({
  profile, sessionToken, clientName, clientPhone, sessionId
}: ProfileCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentImageIdx, setCurrentImageIdx] = useState(0);
  const viewStartRef = useRef<number>(0);
  const viewTracked = useRef(false);

  const primaryImage = profile.images.find(i => i.isPrimary) || profile.images[0];

  // Track view start when card mounts
  useEffect(() => {
    viewStartRef.current = Date.now();
    return () => {
      // Track on unmount
      const duration = Math.round((Date.now() - viewStartRef.current) / 1000);
      if (duration > 1) {
        api.post('/api/session/track/view',
          { profileId: profile.id, durationSeconds: duration },
          { headers: { 'X-Session-Token': sessionToken } }
        ).catch(() => {});
      }
    };
  }, [profile.id, sessionToken]);

  const handleRevealEnd = useCallback((durationSeconds: number) => {
    const imageId = profile.images[currentImageIdx]?.id;
    if (!imageId) return;
    api.post('/api/session/track/reveal',
      { imageId, revealSeconds: Math.round(durationSeconds) },
      { headers: { 'X-Session-Token': sessionToken } }
    ).catch(() => {});
  }, [profile.images, currentImageIdx, sessionToken]);

  return (
    <div
      className={`profile-card bg-charcoal-light border border-ivory/10 overflow-hidden cursor-pointer transition-all duration-300 ${
        isExpanded ? 'border-gold/40' : ''
      }`}
      style={{ borderRadius: '2px' }}
    >
      {/* Primary image */}
      <div className="relative" style={{ paddingTop: '130%' }}>
        <div className="absolute inset-0">
          {primaryImage ? (
            <ProtectedImage
              imageId={primaryImage.id}
              sessionToken={sessionToken}
              clientName={clientName}
              clientPhone={clientPhone}
              onRevealEnd={handleRevealEnd}
              className="w-full h-full"
            />
          ) : (
            <div className="w-full h-full skeleton flex items-center justify-center">
              <span className="text-ivory/30 text-xs">No image</span>
            </div>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="p-5">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-serif text-xl text-ivory font-light tracking-wide">{profile.name}</h3>
          <span className="text-gold text-sm font-sans ml-2 mt-1">{profile.age}</span>
        </div>

        <div className="flex items-center gap-1 mb-3">
          <svg className="w-3 h-3 text-gold/60" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
          </svg>
          <span className="text-ivory/50 text-xs font-sans tracking-wide">{profile.location}</span>
        </div>

        <p className="text-ivory/60 text-sm font-sans leading-relaxed line-clamp-2 mb-4">
          {profile.bio}
        </p>

        <div className="flex items-center justify-between">
          <span className="text-gold text-xs font-sans tracking-widest uppercase border border-gold/30 px-3 py-1">
            {profile.availability}
          </span>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-ivory/40 hover:text-gold text-xs font-sans tracking-wide transition-colors"
          >
            {isExpanded ? 'Less ↑' : 'More ↓'}
          </button>
        </div>

        {/* Expanded: additional images */}
        {isExpanded && profile.images.length > 1 && (
          <div className="mt-5 pt-5 border-t border-ivory/10 animate-fade-in">
            <p className="text-gold text-xs tracking-widest uppercase mb-4 font-sans">Gallery</p>
            <div className="grid grid-cols-3 gap-2">
              {profile.images.map((img, idx) => (
                <div
                  key={img.id}
                  className="relative cursor-pointer"
                  style={{ paddingTop: '100%' }}
                  onClick={() => setCurrentImageIdx(idx)}
                >
                  <div className="absolute inset-0">
                    <ProtectedImage
                      imageId={img.id}
                      sessionToken={sessionToken}
                      clientName={clientName}
                      clientPhone={clientPhone}
                      onRevealEnd={handleRevealEnd}
                      className="w-full h-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
