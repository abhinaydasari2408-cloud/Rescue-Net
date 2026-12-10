import React from 'react';

interface LogoProps {
  compact?: boolean;
}

export const RescueNetLogo: React.FC<LogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-orange-500/20 border border-cyan-400/35 shadow-lg shadow-cyan-500/10">
        <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" aria-hidden="true">
          <path
            d="M18 3L5 8.5V17.5C5 25.4 10.55 31.85 18 33.5C25.45 31.85 31 25.4 31 17.5V8.5L18 3Z"
            stroke="url(#shieldGrad)"
            strokeWidth="2.2"
            fill="rgba(6, 182, 212, 0.08)"
          />
          <circle cx="18" cy="14" r="2.3" fill="#22D3EE" />
          <circle cx="12.5" cy="21" r="2" fill="#F97316" />
          <circle cx="23.5" cy="21" r="2" fill="#3B82F6" />
          <path
            d="M18 16.3L13.7 19.5M18 16.3L22.3 19.5M14.5 21H21.5"
            stroke="#93C5FD"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="shieldGrad" x1="5" y1="3" x2="31" y2="33.5" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22D3EE" />
              <stop offset="0.55" stopColor="#3B82F6" />
              <stop offset="1" stopColor="#F97316" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-base font-bold tracking-tight text-white">RescueNet</span>
            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-cyan-300 border border-cyan-400/30">
              AI
            </span>
          </div>
          <p className="truncate text-[10px] font-medium text-slate-400">
            Emergency & Supply Command
          </p>
        </div>
      )}
    </div>
  );
};
