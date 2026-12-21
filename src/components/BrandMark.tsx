import React from 'react';

interface BrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ compact = false, inverted = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
      <svg
        width="32"
        height="32"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ssLogoBg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={inverted ? '#7652BA' : '#3A2859'} />
            <stop offset="100%" stopColor={inverted ? '#BA78A8' : '#7652BA'} />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#ssLogoBg)" />
        <path
          d="M20 7.5L30.5 11.5V19.6C30.5 26.2 26.1 31.1 20 33.4C13.9 31.1 9.5 26.2 9.5 19.6V11.5L20 7.5Z"
          stroke="#FFF6FA"
          strokeWidth="1.75"
          strokeLinejoin="round"
          fill="rgba(255,246,250,0.08)"
        />
        <path
          d="M12.5 23.6C15 18 25 18 27.5 23.6"
          stroke="#F4CBE0"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line x1="12.2" y1="23.6" x2="27.8" y2="23.6" stroke="#FFF6FA" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="20" y1="19.5" x2="20" y2="23.6" stroke="#FFF6FA" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="20" cy="14.6" r="1.7" fill="#F4CBE0" />
      </svg>
      {!compact && (
        <span
          className={`font-display text-[17px] font-bold tracking-[-0.02em] ${
            inverted ? 'text-[#FFF6FA]' : 'text-[#3A2859]'
          }`}
        >
          Suraksha<span className={inverted ? 'text-[#F4CBE0]' : 'text-[#8F4E7E]'}>Setu</span>
        </span>
      )}
    </span>
  );
};
