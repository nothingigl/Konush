import React from 'react';

/**
 * Primary color Konuş brand icon mark:
 * Teal squircle with symmetrical warm-cream sound-wave arcs and terracotta accent dot.
 */
export function BrandLogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="4" width="92" height="92" rx="26" fill="#0B816F" />
      <path
        d="M31.5 25 A28 28 0 0 0 31.5 67"
        stroke="#F5F2E9"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d="M68.5 25 A28 28 0 0 1 68.5 67"
        stroke="#F5F2E9"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d="M40.5 35.5 A14.5 14.5 0 0 0 40.5 56.5"
        stroke="#F5F2E9"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d="M59.5 35.5 A14.5 14.5 0 0 1 59.5 56.5"
        stroke="#F5F2E9"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <circle cx="50" cy="70.5" r="7.2" fill="#DF7A57" />
    </svg>
  );
}

/**
 * Monochrome Konuş emblem (sound-wave arcs + dot in currentColor)
 * for subtle surfaces such as footers or monochrome badges.
 */
export function BrandLogoMono({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M27.5 19 A35 35 0 0 0 27.5 73"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M72.5 19 A35 35 0 0 1 72.5 73"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M38.5 33 A18 18 0 0 0 38.5 59"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M61.5 33 A18 18 0 0 1 61.5 59"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <circle cx="50" cy="77" r="9" fill="currentColor" />
    </svg>
  );
}
