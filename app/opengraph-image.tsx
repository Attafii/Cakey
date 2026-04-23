import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export const alt = 'Cakey - Interactive 3D gift experience';

export const size = {
  width: 1200,
  height: 630
};

export const contentType = 'image/png';

function CakeIllustration() {
  return (
    <div
      style={{
        position: 'relative',
        width: 470,
        height: 470,
        borderRadius: 40,
        background: 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.06) 100%)',
        border: '1px solid rgba(255,255,255,0.16)',
        boxShadow: '0 28px 80px rgba(0,0,0,0.42)',
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 18% 18%, rgba(246,177,199,0.24), transparent 24%), radial-gradient(circle at 78% 18%, rgba(142,219,204,0.18), transparent 20%), radial-gradient(circle at 72% 84%, rgba(255,209,102,0.16), transparent 24%)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 46,
          right: 46,
          bottom: 48,
          height: 18,
          borderRadius: 999,
          background: 'rgba(0,0,0,0.28)',
          boxShadow: '0 0 0 1px rgba(255,255,255,0.04) inset'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 76,
          right: 76,
          bottom: 84,
          height: 20,
          borderRadius: 999,
          background: 'rgba(255,255,255,0.12)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 104,
          right: 104,
          bottom: 120,
          height: 102,
          borderRadius: 34,
          background: 'linear-gradient(180deg, #f58bc8 0%, #d67ad5 100%)',
          boxShadow: 'inset 0 -14px 0 rgba(87,40,86,0.12)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 122,
          right: 122,
          bottom: 206,
          height: 24,
          borderRadius: 999,
          background: 'linear-gradient(180deg, #fff8ef 0%, #f1dfcf 100%)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 136,
          right: 136,
          bottom: 232,
          height: 82,
          borderRadius: 30,
          background: 'linear-gradient(180deg, #f6b1c7 0%, #e98cbc 100%)',
          boxShadow: 'inset 0 -12px 0 rgba(97,34,76,0.1)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 150,
          right: 150,
          bottom: 302,
          height: 22,
          borderRadius: 999,
          background: 'linear-gradient(180deg, #fff8ef 0%, #f1dfcb 100%)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 172,
          right: 172,
          bottom: 318,
          height: 62,
          borderRadius: 26,
          background: 'linear-gradient(180deg, #f5a8d0 0%, #e08fd8 100%)',
          boxShadow: 'inset 0 -10px 0 rgba(87,40,86,0.12)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 180,
          right: 180,
          bottom: 342,
          height: 18,
          borderRadius: 999,
          background: 'linear-gradient(180deg, #fff8ef 0%, #f0ddcb 100%)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 204,
          bottom: 350,
          width: 16,
          height: 64,
          borderRadius: 999,
          background: 'linear-gradient(180deg, #ffe7a6 0%, #ffd166 100%)',
          transform: 'rotate(-2deg)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 238,
          bottom: 360,
          width: 16,
          height: 58,
          borderRadius: 999,
          background: 'linear-gradient(180deg, #ffe7a6 0%, #ffd166 100%)',
          transform: 'rotate(2deg)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 272,
          bottom: 350,
          width: 16,
          height: 64,
          borderRadius: 999,
          background: 'linear-gradient(180deg, #ffe7a6 0%, #ffd166 100%)',
          transform: 'rotate(-3deg)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 222,
          bottom: 406,
          width: 24,
          height: 30,
          borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
          background: 'linear-gradient(180deg, #fff9cf 0%, #ffbd52 58%, #ff7a59 100%)',
          transform: 'rotate(-8deg)',
          boxShadow: '0 0 20px rgba(255, 198, 90, 0.35)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 106,
          top: 114,
          width: 44,
          height: 44,
          borderRadius: 999,
          background: 'rgba(255,255,255,0.08)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: 82,
          top: 106,
          width: 18,
          height: 18,
          borderRadius: 999,
          background: '#8edbcc',
          boxShadow: '0 0 0 8px rgba(142,219,204,0.1)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 78,
          top: 262,
          width: 12,
          height: 12,
          borderRadius: 999,
          background: '#ffd166'
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: 96,
          bottom: 116,
          width: 14,
          height: 14,
          borderRadius: 999,
          background: '#fff4dc'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 134,
          bottom: 146,
          width: 10,
          height: 10,
          borderRadius: 999,
          background: '#8ecaf0'
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: 170,
          bottom: 208,
          width: 10,
          height: 10,
          borderRadius: 999,
          background: '#fff4dc'
        }}
      />
    </div>
  );
}

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          position: 'relative',
          display: 'flex',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          color: '#ffffff',
          background: 'linear-gradient(135deg, #05070c 0%, #090c14 48%, #110b12 100%)',
          fontFamily: 'Arial, Helvetica, sans-serif'
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 18% 18%, rgba(119,144,255,0.24), transparent 28%), radial-gradient(circle at 82% 18%, rgba(255,180,102,0.18), transparent 24%), radial-gradient(circle at 72% 82%, rgba(246,177,199,0.18), transparent 24%)'
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.08) 1px, transparent 0)',
            backgroundSize: '18px 18px',
            opacity: 0.15
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -120,
            bottom: -140,
            width: 440,
            height: 440,
            borderRadius: '999px',
            background: 'radial-gradient(circle, rgba(119,144,255,0.18) 0%, rgba(119,144,255,0.08) 36%, transparent 72%)'
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: -100,
            top: -110,
            width: 390,
            height: 390,
            borderRadius: '999px',
            background: 'radial-gradient(circle, rgba(255,180,102,0.18) 0%, rgba(255,180,102,0.06) 38%, transparent 72%)'
          }}
        />
        <div
          style={{
            display: 'flex',
            width: '100%',
            height: '100%',
            padding: 72,
            gap: 56,
            alignItems: 'center'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: '1 1 0%',
              maxWidth: 620
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                padding: '12px 18px',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.16)',
                background: 'rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.74)',
                fontSize: 22,
                letterSpacing: '0.24em'
              }}
            >
              CAKEY
            </div>
            <div
              style={{
                marginTop: 28,
                fontSize: 88,
                lineHeight: 0.92,
                letterSpacing: '-0.06em',
                fontWeight: 700,
                fontFamily: 'Georgia, Times New Roman, serif',
                textWrap: 'balance'
              }}
            >
              Interactive 3D gift experience
            </div>
            <div
              style={{
                marginTop: 24,
                fontSize: 29,
                lineHeight: 1.42,
                maxWidth: 560,
                color: 'rgba(255,255,255,0.78)'
              }}
            >
              Design a custom cake, write a wish, and share a reveal link that feels like a tiny celebration.
            </div>
            <div
              style={{
                display: 'flex',
                gap: 14,
                marginTop: 30,
                flexWrap: 'wrap'
              }}
            >
              {['Custom cakes', 'Secret wishes', 'Shareable reveals'].map((label) => (
                <div
                  key={label}
                  style={{
                    padding: '12px 18px',
                    borderRadius: 999,
                    border: '1px solid rgba(255,255,255,0.12)',
                    background: 'rgba(255,255,255,0.05)',
                    color: 'rgba(255,255,255,0.78)',
                    fontSize: 21
                  }}
                >
                  {label}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', flex: '0 0 auto' }}>
            <CakeIllustration />
          </div>
        </div>
      </div>
    ),
    {
      ...size
    }
  );
}