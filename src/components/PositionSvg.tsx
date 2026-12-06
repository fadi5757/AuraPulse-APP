import React from 'react';
import { PositionId } from '../types';

interface PositionSvgProps {
  positionId: PositionId;
  className?: string;
}

const HIM = '#22d3ee'; // Cyan
const HER = '#f472b6'; // Pink
const SURFACE = '#334155'; // Slate surface line

export const PositionSvg: React.FC<PositionSvgProps> = ({ positionId, className = 'w-full h-16' }) => {
  return (
    <svg
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {positionId === 'missionary' && (
        <>
          {/* Bed line */}
          <line x1="12" y1="60" x2="108" y2="60" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Her (Pink) supine base */}
          <circle cx="26" cy="52" r="5.5" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M33 55 C45 55, 58 55, 72 54 L90 43 L98 54"
            stroke={HER}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Him (Cyan) top */}
          <circle cx="34" cy="30" r="5.5" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M39 34 L68 42 L98 53"
            stroke={HIM}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M40 36 L34 51" stroke={HIM} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}

      {positionId === 'doggy' && (
        <>
          <line x1="12" y1="60" x2="108" y2="60" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Her (Pink) arched forward on hands & knees */}
          <circle cx="24" cy="40" r="5.2" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M28 45 L25 57 M30 43 C42 40, 52 38, 60 39 L58 57"
            stroke={HER}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Him (Cyan) kneeling upright behind */}
          <circle cx="77" cy="21" r="5.5" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M76 28 L72 44 L86 57 M72 44 L61 40"
            stroke={HIM}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M74 33 L60 39" stroke={HIM} strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}

      {positionId === 'cowgirl' && (
        <>
          <line x1="12" y1="60" x2="108" y2="60" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Him (Cyan) supine base */}
          <circle cx="26" cy="51" r="5.5" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M33 54 L96 55"
            stroke={HIM}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          {/* Her (Pink) upright on top facing toward him (left) */}
          <circle cx="62" cy="20" r="5.3" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M62 26 L63 45 L50 53"
            stroke={HER}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M61 32 L46 46" stroke={HER} strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}

      {positionId === 'reverse_cowgirl' && (
        <>
          <line x1="12" y1="60" x2="108" y2="60" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Him (Cyan) supine base */}
          <circle cx="25" cy="51" r="5.5" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M32 54 L98 55"
            stroke={HIM}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          {/* Her (Pink) upright on top facing away (right) */}
          <circle cx="66" cy="20" r="5.3" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M64 26 L62 45 L78 52"
            stroke={HER}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M66 32 L78 44" stroke={HER} strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}

      {positionId === 'spooning' && (
        <>
          <line x1="12" y1="60" x2="108" y2="60" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Him (Cyan) side-lying rear */}
          <circle cx="28" cy="40" r="5.3" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M34 42 C46 39, 58 43, 66 47 L88 53 L95 57"
            stroke={HIM}
            strokeWidth="3.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Her (Pink) side-lying front nested */}
          <circle cx="42" cy="47" r="5.0" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M48 48 C58 46, 68 49, 75 52 L92 56"
            stroke={HER}
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M36 44 L54 49" stroke={HIM} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {positionId === 'seated_lotus' && (
        <>
          <line x1="16" y1="60" x2="104" y2="60" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Him (Cyan) seated upright */}
          <circle cx="46" cy="22" r="5.3" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M46 28 L46 52 L66 56"
            stroke={HIM}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Her (Pink) seated in lap facing him */}
          <circle cx="72" cy="24" r="5.1" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M71 30 L64 47 L46 50"
            stroke={HER}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M48 34 L67 34" stroke={HIM} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M69 32 L50 31" stroke={HER} strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}

      {positionId === 'edge_of_bed' && (
        <>
          {/* Bed block */}
          <path d="M12 46 L68 46 L68 62" stroke={SURFACE} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="12" y1="62" x2="108" y2="62" stroke={SURFACE} strokeWidth="1.5" strokeOpacity="0.5" />
          {/* Her (Pink) reclining at bed edge */}
          <circle cx="26" cy="39" r="5.1" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M32 42 L65 42 L76 32"
            stroke={HER}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Him (Cyan) standing at edge */}
          <circle cx="84" cy="17" r="5.4" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M84 23 L79 42 L82 61"
            stroke={HIM}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M82 29 L67 39" stroke={HIM} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {positionId === 'standing' && (
        <>
          <line x1="20" y1="63" x2="100" y2="63" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Him (Cyan) standing upright */}
          <circle cx="48" cy="15" r="5.3" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M48 21 L50 42 L48 61"
            stroke={HIM}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Her (Pink) standing/supported facing him */}
          <circle cx="69" cy="18" r="5.0" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M68 24 L64 41 L52 44 M64 41 L71 61"
            stroke={HER}
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M50 28 L66 36" stroke={HIM} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {positionId === 'prone_flat' && (
        <>
          <line x1="12" y1="60" x2="108" y2="60" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Her (Pink) prone flat */}
          <circle cx="25" cy="52" r="5.0" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M31 54 L96 55"
            stroke={HER}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Him (Cyan) aligned flat above */}
          <circle cx="38" cy="39" r="5.2" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M44 42 L74 49 L98 52"
            stroke={HIM}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M44 43 L38 52" stroke={HIM} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {positionId === 'side_scissor' && (
        <>
          <line x1="12" y1="60" x2="108" y2="60" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
          {/* Him (Cyan) lateral left-facing/angled */}
          <circle cx="24" cy="44" r="5.2" fill={HIM} fillOpacity="0.22" stroke={HIM} strokeWidth="2.2" />
          <path
            d="M30 46 L56 49 L82 40"
            stroke={HIM}
            strokeWidth="3.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M56 49 L80 56" stroke={HIM} strokeWidth="2.6" strokeLinecap="round" />
          {/* Her (Pink) lateral interlocking from right */}
          <circle cx="94" cy="43" r="5.0" fill={HER} fillOpacity="0.22" stroke={HER} strokeWidth="2.2" />
          <path
            d="M88 46 L63 49 L41 37"
            stroke={HER}
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M63 49 L42 56" stroke={HER} strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
