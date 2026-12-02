import { ImageResponse } from 'next/og';

export const alt = 'Konuş! — Турецкий и английский на 4 навыках бесплатно';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px',
        background: '#FAF6F0',
        color: '#1E242B',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        <svg width="88" height="88" viewBox="0 0 100 100" fill="none">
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
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '48px', fontWeight: 900, letterSpacing: '-0.02em' }}>
            Konuş!
          </span>
          <span style={{ fontSize: '21px', color: '#0B816F', fontWeight: 700 }}>
            Бесплатный тренажёр турецкого и английского
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '980px' }}>
        <div style={{ fontSize: '56px', fontWeight: 900, lineHeight: 1.1, color: '#1E242B' }}>
          133 юнита · 4 навыка · 0 ₽
        </div>
        <div style={{ fontSize: '27px', color: '#5C636B', lineHeight: 1.35 }}>
          Говорение, слушание, письмо и чтение с повторениями 1 → 3 → 7 → 14 дней и работой без
          интернета.
        </div>
      </div>

      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
        {['Говорение', 'Слушание', 'Письмо', 'Чтение', 'Офлайн PWA'].map((badge) => (
          <div
            key={badge}
            style={{
              padding: '12px 24px',
              borderRadius: '999px',
              background: '#FFFDF9',
              border: '2px solid #E6DDD0',
              color: '#0B816F',
              fontSize: '22px',
              fontWeight: 800,
            }}
          >
            {badge}
          </div>
        ))}
      </div>
    </div>,
    { ...size },
  );
}
