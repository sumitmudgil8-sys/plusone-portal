'use client';

import { useState, useEffect } from 'react';

interface CountdownTimerProps {
  expiresAt: string;
  onExpire?: () => void;
}

export default function CountdownTimer({ expiresAt, onExpire }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    function calc() {
      const diff = Math.max(0, new Date(expiresAt).getTime() - Date.now());
      setTimeLeft(diff);
      if (diff === 0 && onExpire) onExpire();
    }
    calc();
    const interval = setInterval(calc, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  const minutes = Math.floor(timeLeft / 60000);
  const seconds = Math.floor((timeLeft % 60000) / 1000);
  const isCritical = timeLeft < 3 * 60 * 1000; // < 3 min
  const isExpired = timeLeft === 0;

  return (
    <div className={`flex items-center gap-2 ${isCritical ? 'timer-critical' : ''}`}>
      <svg
        className={`w-4 h-4 ${isCritical ? 'text-red-400' : 'text-gold'}`}
        fill="none" viewBox="0 0 24 24" stroke="currentColor"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className={`font-mono text-sm font-medium ${isCritical ? 'text-red-400' : 'text-gold'}`}>
        {isExpired
          ? 'Session Expired'
          : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`}
      </span>
    </div>
  );
}
