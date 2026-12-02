import React from 'react';

interface EduLogoProps {
  inverted?: boolean;
  size?: 'sm' | 'md';
}

export const EduLogo: React.FC<EduLogoProps> = ({ inverted = false, size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-lg' : 'text-[21px]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <path
          d="M7 10.5L27 5.5C28.2 5.2 29.2 6.3 28.9 7.5L28.3 9.7C28.1 10.4 27.5 11 26.8 11.2L6.8 16.2C5.6 16.5 4.6 15.4 4.9 14.2L5.5 12C5.7 11.3 6.3 10.7 7 10.5Z"
          fill={inverted ? '#60A5FA' : '#127CE5'}
        />
        <path
          d="M7 19.2L24.5 14.8C25.7 14.5 26.7 15.6 26.4 16.8L25.8 19C25.6 19.7 25 20.3 24.3 20.5L6.8 24.9C5.6 25.2 4.6 24.1 4.9 22.9L5.5 20.7C5.7 20 6.3 19.4 7 19.2Z"
          fill={inverted ? '#93C5FD' : '#127CE5'}
        />
        <path
          d="M7 27.9L21 24.4C22.2 24.1 23.2 25.2 22.9 26.4L22.3 28.6C22.1 29.3 21.5 29.9 20.8 30.1L6.8 33.6C5.6 33.9 4.6 32.8 4.9 31.6L5.5 29.4C5.7 28.7 6.3 28.1 7 27.9Z"
          fill={inverted ? '#BFDBFE' : '#0F66C2'}
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight ${textSize} ${
          inverted ? 'text-white' : 'text-[#0C0D10]'
        }`}
      >
        Edu <span className={inverted ? 'text-[#60A5FA]' : 'text-[#127CE5]'}>tizim</span>
      </span>
    </span>
  );
};
