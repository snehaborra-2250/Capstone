import React from 'react';

interface LogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ variant = 'dark', compact = false }) => {
  const textColor = variant === 'light' ? 'text-white' : 'text-slate-900';
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="7" fill="#0B1528" />
        <rect x="5.5" y="6.5" width="2.2" height="15" rx="0.8" fill="#60A5FA" />
        <rect x="9.5" y="6.5" width="1.6" height="15" rx="0.8" fill="#FFFFFF" />
        <rect x="13" y="6.5" width="3" height="15" rx="0.8" fill="#FFFFFF" />
        <rect x="17.8" y="6.5" width="1.8" height="10" rx="0.8" fill="#A78BFA" />
        <rect x="21" y="6.5" width="1.8" height="15" rx="0.8" fill="#FFFFFF" />
        <rect x="17.5" y="18.2" width="2.4" height="3.3" rx="0.6" fill="#3B82F6" />
      </svg>
      {!compact && (
        <span className={`font-display text-lg font-bold tracking-tight ${textColor}`}>
          BarCode<span className="text-blue-600">X</span>
        </span>
      )}
    </span>
  );
};
