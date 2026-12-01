import React from 'react';

export function BrandLogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Warm Mediterranean tile rounded square */}
      <rect x="2" y="2" width="32" height="32" rx="10" fill="currentColor" />
      {/* Speech bubble silhouette */}
      <path
        d="M10.5 12.5C10.5 10.8431 11.8431 9.5 13.5 9.5H22.5C24.1569 9.5 25.5 10.8431 25.5 12.5V19.5C25.5 21.1569 24.1569 22.5 22.5 22.5H16.2L12.1 25.7C11.45 26.2 10.5 25.74 10.5 24.92V12.5Z"
        fill="#FFFDF9"
      />
      {/* Warm terracotta sound-wave accent dot & bar inside bubble */}
      <circle cx="15" cy="16" r="1.75" fill="#E06D3B" />
      <rect x="18.2" y="13.5" width="2.4" height="5" rx="1.2" fill="#0D7C7B" />
      <rect x="21.7" y="14.7" width="2" height="2.6" rx="1" fill="#0D7C7B" opacity="0.7" />
    </svg>
  );
}
