import React, { useEffect, useState } from 'react';

interface GoldenHourRingProps {
  createdAt: number;
  size?: number;
}

export const GoldenHourRing: React.FC<GoldenHourRingProps> = ({ createdAt, size = 64 }) => {
  const [elapsedSec, setElapsedSec] = useState(() =>
    Math.max(0, Math.floor((Date.now() - createdAt) / 1000))
  );

  useEffect(() => {
    setElapsedSec(Math.max(0, Math.floor((Date.now() - createdAt) / 1000)));
    const id = window.setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - createdAt) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [createdAt]);

  const totalSec = 3600;
  const remainingSec = Math.max(0, totalSec - elapsedSec);
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;

  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = remainingSec / totalSec;
  const dashOffset = circumference * (1 - progress);

  const ringColor =
    remainingSec > 2400 ? '#22C55E' : remainingSec > 1200 ? '#F59E0B' : '#FF4D4F';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-mono text-[11px] font-semibold text-slate-100">
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </span>
        <span className="text-[8px] uppercase tracking-wider text-slate-400 mt-0.5">
          Golden Hr
        </span>
      </div>
    </div>
  );
};
