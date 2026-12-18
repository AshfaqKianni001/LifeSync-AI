import React from 'react';

interface BrandMarkProps {
  className?: string;
  size?: number;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = '', size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="36" height="36" rx="9" fill="#0d0d0d" className="dark:fill-[#1b1b1b]" />
    <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="8.25" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
    <circle cx="18" cy="18" r="10.5" stroke="#53b559" strokeWidth="1.5" strokeOpacity="0.4" />
    <path
      d="M11.5 18C11.5 14.4101 14.4101 11.5 18 11.5C21.5899 11.5 24.5 14.4101 24.5 18"
      stroke="#8b5cf6"
      strokeWidth="2.25"
      strokeLinecap="round"
    />
    <path
      d="M24.5 18C24.5 21.5899 21.5899 24.5 18 24.5C14.4101 24.5 11.5 21.5899 11.5 18"
      stroke="#53b559"
      strokeWidth="2.25"
      strokeLinecap="round"
    />
    <circle cx="18" cy="11.5" r="2" fill="#ededed" />
    <circle cx="18" cy="24.5" r="2" fill="#53b559" />
    <circle cx="18" cy="18" r="2.25" fill="#8b5cf6" />
  </svg>
);
