/**
 * Line drawings for part 1 of the test, one for every caption. Ink outlines with a pale tone and a
 * touch of coloured pencil where the colour says something. Drawn on 96 × 72.
 *
 * Classes: f = pale tone, p = paper, k = ink, n = no outline, t = thin, w = thick line, b = limb,
 * r u g y o c = red, blue, green, yellow, brown, orange pencil.
 */
import type { ReactNode } from 'react';

/* ─── Pieces used more than once ─────────────────────────────────── */

function Sun({ x, y, r }: { x: number; y: number; r: number }) {
  const rays = Array.from({ length: 10 }, (_, k) => {
    const a = (k * Math.PI) / 5 - Math.PI / 2;
    const at = (d: number) => `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`;
    return `M${at(r + 4.5)}L${at(r + (k % 2 ? 9 : 12))}`;
  });
  return (
    <>
      <circle className="y" cx={x} cy={y} r={r} />
      <path d={rays.join('')} />
    </>
  );
}

const CLOUD = 'M15 35a9 9 0 0 1-.6-18A14 14 0 0 1 41 13.6 10.5 10.5 0 0 1 56.6 22 6.6 6.6 0 0 1 55 35Z';
const Cloud = ({ at = '0 0', tone = 'f' }: { at?: string; tone?: string }) => <path className={tone} transform={`translate(${at})`} d={CLOUD} />;

/** Height of the column: 0 = freezing, 1 = heat. */
function Thermometer({ x, level }: { x: number; level: number }) {
  const top = 44 - level * 30;
  return (
    <>
      <path className="p" d={`M${x - 4.5} 47V13a4.5 4.5 0 0 1 9 0v34a8 8 0 1 1-9 0Z`} />
      <path className={level > 0.5 ? 'r n' : 'u n'} d={`M${x - 2} ${top}h4V49a5.4 5.4 0 1 1-4 0Z`} />
      <path className="t" d={`M${x + 8} 16h5M${x + 8} 24h4M${x + 8} 32h5M${x + 8} 40h4`} />
    </>
  );
}

const Wind = ({ at = '0 0' }: { at?: string }) => (
  <path transform={`translate(${at})`} d="M8 24h34a7.5 7.5 0 1 0-7.5-7.5M4 35h50a8 8 0 1 1-8 8M10 46h20a6.5 6.5 0 1 1-6.5 6.5" />
);

const RAIN = 'M20 43l-4 9M33 43l-4 9M46 43l-4 9M59 43l-4 9M24 57l-3 7M37 57l-3 7M50 57l-3 7';

/** Two keys on a ring; `flat` = lying on something seen from the side. */
function Keys({ at, turn = 0, flat = false }: { at: string; turn?: number; flat?: boolean }) {
  return (
    <g transform={`translate(${at}) rotate(${turn})`}>
      {(flat ? [-20, 8] : [-24, 12]).map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <circle className="y" cx="9" cy="0" r="5" />
          <path className="w" d="M14 0h16M24 0v5M29 0v4.5" />
        </g>
      ))}
      <circle r="5.5" />
    </g>
  );
}

const HotChocolate = () => (
  <>
    <path d="M34 34h3a5.5 5.5 0 0 1 0 14h-3" />
    <path className="o" d="M11 28h24v24a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6Z" />
    <path className="p" d="M9 28c-2-6 3-9 6-8 0-7 12-8 15-1 5-1 8 4 6 9Z" />
    <path className="t" d="M16 12c-3-4 2-4 0-8M25 11c-3-4 2-4 0-8" />
  </>
);

const Tea = () => (
  <>
    <path d="M36 36h3a5.5 5.5 0 0 1 0 12h-5" />
    <path className="p" d="M8 32h28v10a12 12 0 0 1-12 12h-4A12 12 0 0 1 8 42Z" />
    <path className="f" d="M3 58h38l-5 4H8Z" />
    <path className="t" d="M15 32c0 5 3 4 3 8" />
    <path className="y t" d="M14 40h8v8h-8Z" />
    <path className="t" d="M17 26c-3-5 2-5 0-10M27 26c-3-5 2-5 0-10" />
  </>
);

const Muffin = () => (
  <>
    <path className="p" d="M55 44h32l-5 18H60Z" />
    <path className="t" d="M62 44l3 18M71 44v18M80 44l-3 18" />
    <path className="o" d="M55 46c-6-1-6-10 1-11 0-13 30-13 30 0 7 1 7 10 1 11Z" />
    <path className="k n" d="M63 33h2.6v2.6H63zM71 28h2.6v2.6H71zM78 35h2.6v2.6H78zM68 39h2.6v2.6H68zM61 40h2.2v2.2H61zM84 40h2.2v2.2H84z" />
  </>
);

const Apple = ({ at }: { at: string }) => (
  <g transform={`translate(${at})`}>
    <path className="r" d="M0-6C3-10 12-9 11 0 10 8 5 12 0 9-5 12-10 8-11 0-12-9-3-10 0-6Z" />
    <path d="M0-6c0-3 1-5 3-7" />
    <path className="g t" d="M3-9c2-4 6-4 8-3-1 4-5 5-8 3Z" />
  </g>
);

const Strawberry = ({ at }: { at: string }) => (
  <g transform={`translate(${at})`}>
    <path className="r" d="M0 9C-6 5-9 0-7-4-5-7-2-6 0-5 2-6 5-7 7-4 9 0 6 5 0 9Z" />
    <path className="g t" d="M-5-6 0-4l5-2-3-1 0-3-2 2-2-2v3Z" />
    <path className="t" d="M-3 0v1M3 0v1M0 3v1" />
  </g>
);

const Book = () => (
  <>
    <path className="p" d="M29 53h44v11H29a5.5 5.5 0 0 1 0-11Z" />
    <path className="t" d="M29 58.5h44" />
    <path className="u" d="M29 7h44v46H29a5.5 5.5 0 0 0-5.5 5.5v-46A5.5 5.5 0 0 1 29 7Z" />
    <path className="p t" d="M37 16h28v14H37Z" />
    <path className="t" d="M41 21h20M44 25h14" />
  </>
);

const Watch = () => (
  <>
    <path className="o" d="M37 24l3-19h16l3 19M37 48l3 19h16l3-19" />
    <circle className="p" cx="48" cy="36" r="17.5" />
    <circle className="t" cx="48" cy="36" r="13.5" />
    <path className="w" d="M48 27v9l6 4" />
    <path d="M65.5 33.5h3v5h-3" />
  </>
);

/** The clock on a cinema wall. */
function Clock({ h, m }: { h: number; m: number }) {
  const hand = (turn: number, len: number) => {
    const a = turn * 2 * Math.PI - Math.PI / 2;
    return `M48 36L${(48 + Math.cos(a) * len).toFixed(1)} ${(36 + Math.sin(a) * len).toFixed(1)}`;
  };
  const ticks = Array.from({ length: 12 }, (_, k) => {
    if (k % 3 === 0) return '';
    const a = (k * Math.PI) / 6;
    const from = 25;
    return `M${(48 + Math.cos(a) * from).toFixed(1)} ${(36 + Math.sin(a) * from).toFixed(1)}L${(48 + Math.cos(a) * 28).toFixed(1)} ${(36 + Math.sin(a) * 28).toFixed(1)}`;
  });
  return (
    <>
      <circle className="p" cx="48" cy="36" r="32" />
      <path className="t" d={ticks.join('')} />
      <text x="48" y="15" className="num">12</text>
      <text x="72.5" y="39.3" className="num">3</text>
      <text x="48" y="63.4" className="num">6</text>
      <text x="23.5" y="39.3" className="num">9</text>
      <path className="b" style={{ strokeWidth: 3.6 }} d={hand((h + m / 60) / 12, 12.5)} />
      <path className="b" style={{ strokeWidth: 2.6 }} d={hand(m / 60, 18.5)} />
      <circle className="k" cx="48" cy="36" r="2" />
    </>
  );
}

const BusFront = ({ n }: { n: string }) => (
  <>
    <path d="M20 32h-7v9M76 32h7v9" />
    <path className="k" d="M25 58h10v8H25ZM61 58h10v8H61Z" />
    <path className="c" d="M26 5h44a6 6 0 0 1 6 6v49H20V11a6 6 0 0 1 6-6Z" />
    <path className="k" d="M29 9h38v18H29Z" />
    <text x="48" y="24" className="sign">{n}</text>
    <path className="p" d="M25 31h46v17H25Z" />
    <path className="t" d="M48 31v17" />
    <circle className="y" cx="28.5" cy="54" r="2.7" />
    <circle className="y" cx="67.5" cy="54" r="2.7" />
    <path d="M40 54h16" />
  </>
);

/** Head and shoulders; the clothes are drawn over it. */
const Person = ({ at, hair, tone = 'p' }: { at: string; hair: string; tone?: string }) => (
  <g transform={`translate(${at})`}>
    <path className={tone} d="M-13 27c0-10 5-14 13-14s13 4 13 14Z" />
    <path className="p" d="M-3 6v8l3 3 3-3V6Z" />
    <circle className="p" cx="0" cy="0" r="8" />
    <path className="o" d={hair} />
    <path className="t" d="M-3 1.5v.5M3 1.5v.5M-2 4.7c1.3 1 2.7 1 4 0" />
  </g>
);
const SHORT_HAIR = 'M-8.5 0c-1-7 3-10 8.5-10S9.5-7 8.5 0C5-1 4-4 3-5-1-3-5-3-7-3-8-2-8-1-8.5 0Z';
const BUN = 'M-8.5 1c-1-8 3-11 8.5-11S9.5-7 8.5 1C6-1 5-4 3-6-1-3-5-3-7-2ZM-4-9.5a4 4 0 1 1 8 0Z';
const LONG_HAIR = 'M-8.5 9c-2-12-1-19 8.5-19S10.5-3 8.5 9L6 8C8-1 6-4 3-6-1-3-5-3-7-2-8 2-7 6-6 8Z';

/* ─── Pictures ───────────────────────────────────────────────────── */

const PICTURES: Record<string, ReactNode> = {
  // Test A
  'a toothbrush': (
    <g transform="rotate(-24 48 36)">
      <path className="u" d="M4 40a4.5 4.5 0 0 1 4.5-4.5H44c6 0 9 2 16 2h6v5h-6c-7 0-10 2-16 2H8.5A4.5 4.5 0 0 1 4 40Z" />
      <path className="u" d="M65 35.5h22a4 4 0 0 1 4 4v1a4 4 0 0 1-4 4H65Z" />
      <path className="p" d="M68 35.5v-12h20v12Z" />
      <path className="t" d="M72 35v-11M76 35v-11M80 35v-11M84 35v-11" />
    </g>
  ),
  'swimming shorts': (
    <>
      <path className="u" d="M29 10h38l1 9 9 38-24 4-5-23-5 23-24-4 9-38Z" />
      <path d="M28 19h40M47 19l-5 9M49 19l5 9" />
      <path className="t" d="M21 49l23 4M75 49l-23 4" />
    </>
  ),
  'a phone charger': (
    <>
      <path className="w" d="M14 21H6M14 32H6" />
      <path className="f" d="M18 12h20a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4Z" />
      <path className="y" d="M30 17l-8 11h6l-2 9 8-12h-6Z" />
      <path className="w" d="M42 27c17 0 3 36 18 38 9 1 15-3 15-10" />
      <path className="k" d="M65 8h20a3 3 0 0 1 3 3v40a3 3 0 0 1-3 3H65a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3Z" />
      <path className="p" d="M65 13h20v34H65Z" />
      <path className="g t" d="M70 26h10v13H70Z" />
      <path className="t" d="M73 26v-3h4v3" />
    </>
  ),
  sunglasses: (
    <>
      <path className="w" d="M10 26 4 21M86 26l6-5M42 28c3-4 9-4 12 0" />
      <path className="k" d="M9 25h34c1 16-5 25-16 25S8 41 9 25ZM53 25h34c1 16-5 25-16 25s-19-9-18-25Z" />
      <path className="light" d="M17 32l7-3M17 38l12-5M61 32l7-3M61 38l12-5" />
    </>
  ),
  'a board game': (
    <>
      <path className="g" d="M8 10h52v52H8Z" />
      <path className="p" d="M20 22h28v28H20Z" />
      <path className="t" d="M20 10v12M34 10v12M48 10v12M20 50v12M34 50v12M48 50v12M8 22h12M8 36h12M8 50h12M48 22h12M48 36h12M48 50h12" />
      <path className="y t n" d="M9 11h10v10H9ZM35 11h12v10H35ZM49 37h10v12H49ZM21 51h12v10H21Z" />
      <path className="r" d="M68 63c0-9 6-10 6-17h7c0 7 6 8 6 17Z" />
      <circle className="r" cx="77.5" cy="41" r="6.5" />
      <path className="p" d="M69 8h17a2.5 2.5 0 0 1 2.5 2.5v17A2.5 2.5 0 0 1 86 30H69a2.5 2.5 0 0 1-2.5-2.5v-17A2.5 2.5 0 0 1 69 8Z" />
      <path className="dots" d="M72 13.5v.01M83 13.5v.01M77.5 19v.01M72 24.5v.01M83 24.5v.01" />
    </>
  ),
  'a football shirt': (
    <>
      <path className="r" d="M34 6 19 12 6 29l12 9 6-6v32h44V32l6 6 12-9-13-17L58 6c-3 6-21 6-24 0Z" />
      <path d="M34 6c3 9 21 9 24 0M24 32V22M68 32V22" />
      <text x="46" y="45" className="shirt">10</text>
      <circle className="p" cx="80" cy="58" r="10" />
      <path className="k t" d="M80 53.5l4.5 3.2-1.7 5.2h-5.6l-1.7-5.2Z" />
      <path className="t" d="M80 53.5V48.5M84.5 56.7l5-1.5M82.8 62l3 4M77.2 62l-3 4M75.5 56.7l-5-1.5" />
    </>
  ),
  'a book': <Book />,
  'some chocolate': (
    <>
      <path className="o" d="M27 6h42v34H27Z" />
      <path className="t" d="M37.5 6v32M48 6v32M58.5 6v32M27 16.5h42M27 27h42" />
      <path className="r" d="M23 37l5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5v29H23Z" />
      <path className="p t" d="M31 45h34v13H31Z" />
      <path className="t" d="M37 51.5h22" />
    </>
  ),
  'by bike': (
    <>
      <circle className="p" cx="21" cy="47" r="16" />
      <circle className="p" cx="75" cy="47" r="16" />
      <path className="w" d="M21 47l15-22h25L45 47ZM36 25l9 22M64 47M61 25l14 22M61 25l-3-10h9a4 4 0 0 1 0 7M36 25l-2-7M27 18h13" />
      <circle className="k" cx="45" cy="47" r="3.5" />
    </>
  ),
  'by bus': (
    <>
      <path className="c" d="M12 12h70a7 7 0 0 1 7 7v36H7V17a5 5 0 0 1 5-5Z" />
      <path className="p" d="M12 20h13v14H12ZM29 20h13v14H29ZM46 20h13v14H46ZM64 20h20v33H64Z" />
      <path d="M74 20v33M7 42h53" />
      <circle className="k" cx="23" cy="56" r="7.5" />
      <circle className="k" cx="53" cy="56" r="7.5" />
      <circle className="p" cx="23" cy="56" r="2.5" />
      <circle className="p" cx="53" cy="56" r="2.5" />
    </>
  ),
  'by car': (
    <>
      <path className="r" d="M5 51v-9c0-4 3-7 7-8l13-2 11-13c2-2 4-3 6-3h16c3 0 5 1 7 3l11 13 9 2c4 1 6 4 6 8v9Z" />
      <path className="p" d="M31 32l9-10h8v10ZM53 22h7l9 10H53Z" />
      <path className="t" d="M55 38h5" />
      <circle className="k" cx="25" cy="52" r="8.5" />
      <circle className="k" cx="71" cy="52" r="8.5" />
      <circle className="p" cx="25" cy="52" r="3" />
      <circle className="p" cx="71" cy="52" r="3" />
    </>
  ),
  'on foot': (
    <>
      <path className="b" d="M49 24 47 43l10 9 2 14M47 43l-6 12-12 9" />
      <path className="r" d="M29 18h13v22H33a5 5 0 0 1-5-5V19a1 1 0 0 1 1-1Z" />
      <path className="b" style={{ strokeWidth: 5 }} d="M50 24l8 10 10-2" />
      <circle className="k" cx="53" cy="10" r="6.5" />
    </>
  ),
  'on the table': (
    <>
      <path className="w" d="M14 48v20M82 48v20M27 48v11M69 48v11" />
      <path className="o" d="M20 24h56l14 19H6Z" />
      <path className="o" d="M6 43h84v6H6Z" />
      <Keys at="33 35" flat />
    </>
  ),
  'under the newspaper': (
    <>
      <Keys at="60 52" turn={16} />
      <g transform="rotate(-7 42 34)">
        <path className="p" d="M12 7h58v50H12Z" />
        <text x="41" y="20" className="news">NEWS</text>
        <path className="t" d="M17 24h48" />
        <path className="f t" d="M17 29h21v13H17Z" />
        <path className="t" d="M43 30h22M43 34.5h22M43 39h22M43 43.5h22M43 48h22M17 47h21M17 51.5h21M43 52.5h12" />
      </g>
    </>
  ),
  'in his jacket': (
    <>
      <path className="u" d="M35 5 20 11 6 44l12 6 9-18v34h42V32l9 18 12-6-14-33L61 5 48 16Z" />
      <path d="M48 16v50M35 5l-3 12 9 5 7-6 7 6 9-5-3-12" />
      <circle className="y" cx="60" cy="35" r="5.5" />
      <circle className="p t" cx="60" cy="33.5" r="1.5" />
      <path className="w" d="M60 40.5V50" />
      <path className="p" d="M53 45h14v14H53Z" />
      <path className="t" d="M55 48h10" />
    </>
  ),
  'in the bathroom': (
    <>
      <path className="pale" d="M12 4h38v22H12Z" />
      <path className="t" d="M19 16l7-7M24 19l10-10" />
      <path className="f" d="M23 59h16v9H23Z" />
      <path className="p" d="M4 44h54c0 11-7 16-17 16H21C11 60 4 55 4 44Z" />
      <path className="w" d="M27 44v-9h9v3" />
      <path className="f" d="M60 34h34v5H60Z" />
      <Keys at="62 27" flat />
    </>
  ),

  // Test B
  'playing tennis': (
    <>
      <g transform="rotate(38 40 34)">
        <path className="b" d="M40 44v24" />
        <path className="w" d="M34 34l6 11 6-11" />
        <ellipse className="p" cx="40" cy="19" rx="15" ry="18" style={{ strokeWidth: 2.8 }} />
        <path className="t" d="M31 6v26M37 2v34M43 2v34M49 6v26M26 12h28M25 19h30M26 26h28" />
      </g>
      <circle className="y" cx="76" cy="52" r="9" />
      <path className="t" d="M69 46c4 3 4 9 0 12M83 46c-4 3-4 9 0 12" />
    </>
  ),
  'horse riding': (
    <>
      <path className="w" d="M24 38c-9 0-10 9-12 17" />
      <path className="o" d="M68 32c0 10-5 16-11 18l1 16h-5l-4-15c-6 1-12 0-17-2l-4 6 3 11h-5l-4-12 4-9c-5-4-4-12 0-15 8-3 18 0 27-1 6-2 8-8 11-14l3-5 2 4 13 8-2 5-8-1c-2 0-4 3-4 7Z" />
      <path className="t" d="M75 19v.5" />
      <path className="b" d="M45 30l4-13" />
      <path className="b" style={{ strokeWidth: 4.5 }} d="M45 31l8 7-4 10M49 19l7 7 6-1" />
      <circle className="k" cx="51" cy="8.5" r="5.5" />
    </>
  ),
  'indoor climbing': (
    <>
      <path className="f" d="M50 3h40v66H62Z" />
      <path className="r t" d="M60 13a4 3 0 1 1 8 0 4 3 0 1 1-8 0Z" />
      <path className="u t" d="M77 10a4 3 0 1 1 8 0 4 3 0 1 1-8 0Z" />
      <path className="g t" d="M66 33a4 3 0 1 1 8 0 4 3 0 1 1-8 0Z" />
      <path className="y t" d="M79 26a4 3 0 1 1 8 0 4 3 0 1 1-8 0ZM80 58a4 3 0 1 1 8 0 4 3 0 1 1-8 0Z" />
      <path className="r t" d="M77 43a4 3 0 1 1 8 0 4 3 0 1 1-8 0Z" />
      <path className="u t" d="M64 52a4 3 0 1 1 8 0 4 3 0 1 1-8 0Z" />
      <path className="t" d="M44 2 37 42c-3 10-7 18-11 27" />
      <path className="b" d="M41 26l-4 17" />
      <path className="b" style={{ strokeWidth: 5 }} d="M42 26l11-2 9-9M41 28l13 6 13-1M37 43l13 1 6 9 9-1M37 43l3 13 10 9" />
      <circle className="k" cx="40" cy="14.5" r="6" />
    </>
  ),
  'going swimming': (
    <>
      <path className="b" d="M14 47l36-13" />
      <path className="b" style={{ strokeWidth: 5 }} d="M50 32l3-16 18 5" />
      <circle className="k" cx="64" cy="34" r="6.5" />
      <path className="paper" d="M4 47c6-6 10-6 16 0s10 6 16 0 10-6 16 0 10 6 16 0 10-6 16 0v14H4Z" />
      <path className="wave" d="M4 47c6-6 10-6 16 0s10 6 16 0 10-6 16 0 10 6 16 0 10-6 16 0M10 59c6-6 10-6 16 0s10 6 16 0 10-6 16 0 10 6 16 0" />
    </>
  ),
  'sunny and warm': <Sun x={48} y={36} r={15} />,
  'rainy all day': (
    <g transform="translate(14 2)">
      <Cloud />
      <path className="rain" d={RAIN} />
    </g>
  ),
  'very windy': (
    <>
      <path d="M50 68h38" />
      <path className="w" d="M63 68c0-13 1-20 8-28" />
      <path className="g" d="M61 33c-5-9 3-18 12-15 7-6 19 0 17 10 5 8-3 16-11 14-6 5-17 1-18-9Z" />
      <Wind at="0 -2" />
      <path className="g t" d="M48 58c3-4 7-4 9-2-2 4-6 5-9 2ZM32 62c2-3 6-3 7-1-1 3-5 4-7 1Z" />
    </>
  ),
  'cloudy and cold': (
    <>
      <Cloud at="12 -2" tone="f2" />
      <Cloud at="-2 14" />
      <Thermometer x={78} level={0.12} />
    </>
  ),
  'a dog': (
    <>
      <path className="p" d="M30 20c5-10 31-10 36 0 4 9 5 18 1 27-3 9-10 16-19 16s-16-7-19-16c-4-9-3-18 1-27Z" />
      <path className="o" d="M34 13c-12-6-21 3-21 16 0 9 3 16 8 16 7 0 9-15 13-32ZM62 13c12-6 21 3 21 16 0 9-3 16-8 16-7 0-9-15-13-32Z" />
      <circle className="k" cx="40" cy="30" r="2.5" />
      <circle className="k" cx="56" cy="30" r="2.5" />
      <path className="r" d="M44 52c0 9 8 9 8 0Z" />
      <path className="k" d="M42 39h12c0 4-4 7-6 7s-6-3-6-7Z" />
      <path d="M48 46v5c-3 4-9 3-10-1M48 51c3 4 9 3 10-1" />
    </>
  ),
  'a cat': (
    <>
      <path className="f" d="M24 6l14 12c6-2 14-2 20 0L72 6c4 13 5 23 2 33-3 14-14 24-26 24S25 53 22 39c-3-10-2-20 2-33Z" />
      <path className="t" d="M48 18v9M42 19v6M54 19v6" />
      <path className="g" d="M35 35c0-4 8-4 8 0s-8 4-8 0ZM53 35c0-4 8-4 8 0s-8 4-8 0Z" />
      <path className="w" d="M39 33v4M57 33v4" />
      <path className="r" d="M45 44h6l-3 4Z" />
      <path d="M48 48c0 5-6 6-8 3M48 48c0 5 6 6 8 3" />
      <path className="t" d="M32 44 12 40M32 48l-20 2M64 44l20-4M64 48l20 2" />
    </>
  ),
  'a rabbit': (
    <>
      <path className="p" d="M43 30C30 22 28 4 35 2s11 11 12 26M53 30C66 22 68 4 61 2S50 13 49 28" />
      <path className="pink" d="M42 25c-6-6-8-16-6-18s6 7 7 17ZM54 25c6-6 8-16 6-18s-6 7-7 17Z" />
      <path className="p" d="M48 26c15 0 22 9 22 20S60 67 48 67 26 57 26 46s7-20 22-20Z" />
      <circle className="k" cx="39" cy="42" r="2.5" />
      <circle className="k" cx="57" cy="42" r="2.5" />
      <path className="pink" d="M45 49h6l-3 4Z" />
      <path d="M48 53c0 4-6 5-8 2M48 53c0 4 6 5 8 2" />
      <path className="p t" d="M45.5 57h5v5h-5ZM48 57v5" />
      <path className="t" d="M31 51l-14-1M31 55l-13 3M65 51l14-1M65 55l13 3" />
    </>
  ),
  'a tortoise': (
    <>
      <path d="M17 52l-9 5" />
      <path className="y" d="M21 53h14l-2 13H21ZM57 53h14v13H60Z" />
      <path className="y" d="M70 52c1-13 6-21 13-21 6 0 9 4 9 9s-5 7-9 8l-7 7Z" />
      <circle className="k" cx="85" cy="38" r="1.6" />
      <path className="g" d="M15 50c0-20 14-32 31-32s31 12 31 32Z" />
      <path className="t" d="M35 50l-6-13 9-10h16l9 10-6 13M38 27l-5-7M54 27l5-7M29 37l-12-3M63 37l12-3" />
      <path className="o" d="M11 50h70l-4 6H15Z" />
    </>
  ),
  'hot chocolate and apple cake': (
    <>
      <HotChocolate />
      <Apple at="76 24" />
      <path className="y" d="M51 38h38v20H51Z" />
      <path className="p" d="M51 45h38v5H51Z" />
      <path className="c t" d="M53 38c1-6 9-6 10 0ZM63 38c1-6 9-6 10 0ZM73 38c1-6 9-6 10 0Z" />
      <path className="f" d="M46 58h48l-5 4H51Z" />
    </>
  ),
  'tea and a muffin': (
    <>
      <Tea />
      <Muffin />
    </>
  ),
  'tea and cheesecake': (
    <>
      <Tea />
      <path className="p" d="M50 40v16l40 2V42Z" />
      <path className="o" d="M50 51v5l40 2v-5Z" />
      <path className="y" d="M50 40 78 30c6 1 11 5 12 12Z" />
      <Strawberry at="74 27" />
      <path className="f" d="M46 60h48l-5 4H51Z" />
    </>
  ),
  'hot chocolate and a muffin': (
    <>
      <HotChocolate />
      <Muffin />
    </>
  ),

  // Test C
  'a red dress': (
    <>
      <path d="M39 6v9M57 6v9" />
      <path className="r" d="M37 14c5 5 17 5 22 0l1 14-4 7 15 25c-14 6-32 6-46 0l15-25-4-7Z" />
      <path d="M40 35h16" />
      <path className="t" d="M44 40l-7 21M52 40l7 21M48 40v23" />
    </>
  ),
  'a green skirt and top': (
    <>
      <path className="g" d="M38 5 27 9l-6 13 9 4 3-3v14h30V23l3 3 9-4-6-13-11-4c-3 6-17 6-20 0Z" />
      <path className="g" d="M36 43h24l9 24H27Z" />
      <path d="M35 47h26" />
      <path className="t" d="M42 49l-4 17M48 49v18M54 49l4 17" />
    </>
  ),
  'black trousers': (
    <>
      <path className="black" d="M33 5h30l7 62H54l-6-40-6 40H26Z" />
      <path className="light" d="M32.5 12h31M48 12v13M36 15c0 4-1 6-4 7M60 15c0 4 1 6 4 7" />
    </>
  ),
  'a long blue dress': (
    <>
      <path d="M41 3v8M55 3v8" />
      <path className="u" d="M39 10c4 4 14 4 18 0l1 11-3 5 15 42H26l15-42-3-5Z" />
      <path d="M41 26h14" />
      <path className="t" d="M44 30l-8 38M52 30l8 38M48 30v38" />
    </>
  ),
  'the kitchen': (
    <>
      <path className="t" d="M20 13c-3-4 2-4 0-8M31 13c-3-4 2-4 0-8" />
      <path className="r" d="M14 20h23v12a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4Z" />
      <path d="M9 24h5M37 24h5M14 20h23M25.5 20v-3" />
      <path className="f" d="M6 36h84v31H6Z" />
      <path className="p" d="M12 46h28v15H12Z" />
      <path className="dots" d="M15 41v.01M22 41v.01M30 41v.01M37 41v.01" />
      <path d="M46 36v31M68 36v31M63 48v6M73 48v6" />
      <path className="w" d="M62 36V20a6 6 0 0 1 12 0v4" />
      <path className="t" d="M74 28v3" />
    </>
  ),
  'the bathroom': (
    <>
      <path className="w" d="M80 40V13a8 8 0 0 0-16 0v4" />
      <path className="f" d="M55 25a9 9 0 0 1 18 0Z" />
      <path className="rain" d="M58 29v4M64 29v4M70 29v4M58 36v2M64 36v2M70 36v2" />
      <path className="w" d="M21 59l-3 8M73 59l3 8" />
      <path className="p" d="M10 41h76v4a15 15 0 0 1-15 15H25a15 15 0 0 1-15-15Z" />
      <path className="w" d="M5 41h86" />
      <circle className="p t" cx="22" cy="35" r="4" />
      <circle className="p t" cx="30" cy="36" r="3" />
      <circle className="p t" cx="37" cy="34" r="4.5" />
    </>
  ),
  'the living room': (
    <>
      <path className="p" d="M29 5h24v13H29Z" />
      <path className="t" d="M29 15l7-6 6 5 4-3 7 6" />
      <path className="u" d="M17 42V30a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v12Z" />
      <path d="M41 24v21M17 60v6M65 60v6" />
      <path className="u" d="M9 40a5.5 5.5 0 0 1 11 0v7h42v-7a5.5 5.5 0 0 1 11 0v20H9Z" />
      <path className="w" d="M84 66V24M77 66h14" />
      <path className="y" d="M78 8h12l4 16H74Z" />
    </>
  ),
  'the bedroom': (
    <>
      <path className="p" d="M52 4h28v22H52Z" />
      <path className="y t" d="M71 8a6 6 0 1 0 4 9 7 7 0 0 1-4-9Z" />
      <path className="o" d="M7 22h7v44H7ZM85 40h6v26h-6Z" />
      <path className="p" d="M14 46h71v14H14Z" />
      <path className="p" d="M17 46c-3-9 0-11 9-11s12 2 10 11Z" />
      <path className="u" d="M36 46c0-6 4-9 10-9h27c8 0 12 3 12 9v14H36Z" />
      <path className="t" d="M36 50h49" />
    </>
  ),
  'half past eight': <Clock h={8} m={30} />,
  "seven o'clock": <Clock h={7} m={0} />,
  "eight o'clock": <Clock h={8} m={0} />,
  'half past six': <Clock h={6} m={30} />,
  'a plate of spaghetti': (
    <>
      <ellipse className="p" cx="42" cy="50" rx="39" ry="16" />
      <path className="y" d="M15 49c-1-15 12-25 27-25s28 10 27 25c-9 9-45 9-54 0Z" />
      <path className="t" d="M20 50c0-10 10-12 12-3M28 53c0-14 14-14 14-1M40 54c-1-13 13-15 14-3M52 53c1-10 10-10 12-3M20 40c4-6 9-6 11-2M54 38c4-3 9 0 10 4" />
      <path className="r" d="M26 32c1-9 9-13 16-13s16 4 17 13c-4 5-6 1-9 4s-6-2-9 1-6-2-8 0-6 0-7-5Z" />
      <circle className="o" cx="36" cy="25" r="4" />
      <circle className="o" cx="47" cy="25.5" r="4" />
      <path className="w" d="M89 32v35M84 6v11a5 5 0 0 0 10 0V6M89 6v26" />
    </>
  ),
  'fish and potatoes': (
    <>
      <ellipse className="p" cx="48" cy="42" rx="44" ry="24" />
      <ellipse className="t" cx="48" cy="41" rx="37" ry="18" />
      <ellipse className="y" cx="40" cy="52" rx="7.5" ry="5.5" />
      <ellipse className="y" cx="55" cy="53" rx="7.5" ry="5.5" />
      <ellipse className="y" cx="68" cy="47" rx="7" ry="5" />
      <path className="f" d="M13 36c10-15 34-16 48-2l13-10c3 6 3 14 0 20L61 37c-14 12-38 12-48-1Z" />
      <circle className="k" cx="22" cy="33" r="1.7" />
      <path className="t" d="M30 27c4 5 4 12 0 17M40 29c3 4 3 9 0 13M50 30c2 3 2 6 0 9" />
    </>
  ),
  'chicken curry and rice': (
    <>
      <path className="t" d="M34 13c-3-4 2-4 0-8M48 12c-3-4 2-4 0-8M62 13c-3-4 2-4 0-8" />
      <ellipse className="p" cx="48" cy="45" rx="44" ry="21" />
      <path className="c" d="M42 47c0-13 10-19 22-19 13 0 22 6 22 15S76 59 62 59s-20-5-20-12Z" />
      <path className="y t" d="M55 34l9-2 4 6-8 4-6-3ZM70 37l8 1 1 6-8 1-4-4ZM56 47l9-1 3 6-9 3-5-4Z" />
      <path className="p" d="M10 48c0-15 10-24 21-24s19 9 19 24c-6 10-34 10-40 0Z" />
      <path className="t" d="M20 38l3-1M28 31l3 1M36 36l3-1M17 47l3 1M26 43l3-1M34 46l3 1M42 43l2-1M24 52l3 0M33 53l3-1M41 50l3 0" />
    </>
  ),
  'a cheese pizza': (
    <>
      <circle className="o" cx="40" cy="37" r="31" />
      <circle className="y" cx="40" cy="37" r="25" />
      <path className="t" d="M40 37 15 37M40 37 22.3 19.3M40 37V12M40 37 22.3 54.7M40 37V62M40 37 57.7 54.7" />
      <path className="paper" d="M40 37 66 9l12 8-2 22Z" />
      <path d="M40 37 62 15M40 37h31" />
      <path className="o" d="M69 8c10 6 17 16 19 27l-6 2C80 27 74 19 65 13Z" />
      <path className="y" d="M65 13c9 6 15 14 17 24L49 34Z" />
      <path className="p t" d="M27 28a2 2 0 1 0 .1 0ZM33 48a2.5 2.5 0 1 0 .1 0ZM47 50a2 2 0 1 0 .1 0ZM30 39a1.5 1.5 0 1 0 .1 0ZM67 24a2 2 0 1 0 .1 0ZM71 30a1.5 1.5 0 1 0 .1 0Z" />
    </>
  ),

  // Test D
  'bus number 12': <BusFront n="12" />,
  'bus number 37': <BusFront n="37" />,
  'bus number 27': <BusFront n="27" />,
  'tram number 9': (
    <>
      <path d="M48 11 39 6.5 48 2l9 4.5Z" />
      <path className="t" d="M10 68h76M30 62l-6 8M66 62l6 8" />
      <path className="r" d="M31 11h34c5 0 7 3 8 8l2 43H21l2-43c1-5 3-8 8-8Z" />
      <path className="k" d="M35 14h26v18H35Z" />
      <text x="48" y="29" className="sign">9</text>
      <path className="p" d="M27 35h42l.6 13H26.4Z" />
      <path className="t" d="M48 35v13" />
      <circle className="y" cx="48" cy="55" r="3.5" />
    </>
  ),
  goggles: (
    <>
      <path className="w" d="M9 31C2 22 8 9 24 9h48c16 0 22 13 15 22" />
      <path className="u" d="M8 35c0-10 7-14 17-14s17 4 18 13c0 11-8 17-18 17S8 45 8 35ZM88 35c0-10-7-14-17-14s-17 4-18 13c0 11 8 17 18 17s17-6 17-16Z" />
      <path className="w" d="M43 35c3-3 7-3 10 0" />
      <path className="light" d="M16 33l7-6M61 33l7-6" />
    </>
  ),
  'a ring': (
    <>
      <path className="y" fillRule="evenodd" d="M48 26a20 20 0 1 0 .1 0ZM48 31.5a14.5 14.5 0 1 1-.1 0Z" />
      <path className="pale" d="M38 5h20l7 8-17 16-17-16Z" />
      <path className="t" d="M31 13h34M42 13l6 16 6-16M38 5l4 8 6-8 6 8 4-8" />
    </>
  ),
  'a locker key': (
    <>
      <path className="w" d="M36 24h47M66 24v10M75 24v8M82 24v6" />
      <path className="y" d="M24 10a14 14 0 1 0 .1 0ZM18 20.5a3.5 3.5 0 1 1-.1 0Z" />
      <path className="t" d="M18 26c2 9 6 12 10 14" />
      <path className="r" d="M28 38h34a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8v-8a8 8 0 0 1 8-8Z" />
      <text x="45" y="56" className="shirt">48</text>
    </>
  ),
  'a watch': <Watch />,
  'go to the aquarium': (
    <>
      <path className="pale" d="M8 10h80v52H8Z" />
      <path className="t" d="M8 18c5-4 8-4 13 0s9 4 14 0 9-4 13 0 9 4 14 0 8-4 13 0 8 4 13 0" />
      <path className="g" d="M18 62c-5-8 3-11 0-20 5 6 3 12 5 20ZM78 62c-4-10 4-12 2-24 5 8 3 16 4 24Z" />
      <path className="c" d="M50 33l10-7v14ZM28 33c7-10 17-10 24 0-7 10-17 10-24 0Z" />
      <circle className="k" cx="35" cy="31" r="1.5" />
      <path className="r" d="M50 51l-8-5v10ZM68 51c-6-8-13-8-19 0 6 8 13 8 19 0Z" />
      <circle className="k" cx="62" cy="49.5" r="1.3" />
      <path className="t" d="M25 24a2 2 0 1 0 .1 0ZM21 29a1.3 1.3 0 1 0 .1 0ZM72 40a2 2 0 1 0 .1 0ZM69 34a1.3 1.3 0 1 0 .1 0Z" />
    </>
  ),
  'go to the zoo': (
    <>
      <g transform="translate(4)">
        <path className="y" d="M60 68l3-37c0-4-1-6-4-7l-9-2c-4-2-3-8 1-9l10-3 1-6 4 5c6 1 10 6 11 12l11 47Z" />
        <path className="w" d="M69 10l2-7" />
        <circle className="k" cx="62" cy="14.5" r="1.5" />
        <path className="o t" d="M67 27l5-1 1 6-5 1ZM66 39l6 1 1 7-7 0ZM76 40l3 1 2 6-5 0ZM65 53l7-1 1 7-8 1ZM77 52l5 1 1 6-6 0Z" />
      </g>
      <path className="w" d="M12 26v42M46 26v42" />
      <path className="f" d="M5 8h43v18H5Z" />
      <text x="26.5" y="22.5" className="news">ZOO</text>
      <path d="M5 46h89M5 58h89M20 40v28M29 40v28M38 40v28M54 40v28M90 40v28" />
    </>
  ),
  'go bowling': (
    <>
      {['50 20', '82 20', '66 24'].map((at) => (
        <g key={at} transform={`translate(${at})`}>
          <path className="p" d="M-6 42c-5-11 0-19 2-25 1-4-2-6-2-11a6 6 0 0 1 12 0c0 5-3 7-2 11 2 6 7 14 2 25Z" />
          <path className="red" d="M-4 13h8M-4.5 17h9" />
        </g>
      ))}
      <circle className="k" cx="24" cy="48" r="17" />
      <path className="holes" d="M20 39v.01M27 38v.01M25 45v.01" />
    </>
  ),
  'go to the cinema': (
    <>
      <path className="p" d="M16 5h64v36H16Z" />
      <path className="r" d="M5 3h13c1 14-1 28-7 41H5ZM91 3H78c-1 14 1 28 7 41h6Z" />
      <path className="y t" d="M61 11a6 6 0 1 0 .1 0Z" />
      <path className="f t" d="M20 41l14-20 9 12 6-8 13 16Z" />
      <path className="k" d="M10 69c0-7 3-9 8-9s8 2 8 9ZM30 69c0-7 3-9 8-9s8 2 8 9ZM50 69c0-7 3-9 8-9s8 2 8 9ZM70 69c0-7 3-9 8-9s8 2 8 9Z" />
      <path className="heads" d="M18 54v.01M38 54v.01M58 54v.01M78 54v.01" />
    </>
  ),
  'apple pie': (
    <>
      <path className="f" d="M8 40h62l-8 20H16Z" />
      <path className="y" d="M7 40c0-14 14-21 32-21s32 7 32 21Z" />
      <path d="M17 26l28 14M31 20l32 20M61 26 35 40M47 20 13 40" />
      <path className="y" d="M4 40a4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 6 0l-2 4H6Z" />
      <Apple at="81 52" />
    </>
  ),
  'chocolate cake': (
    <>
      <path className="f" d="M4 60h84l-6 6H10Z" />
      <path className="o" d="M12 24v36h68V24Z" />
      <path className="cream" d="M12 42h68" />
      <path className="dark" d="M12 24c0-5 15-9 34-9s34 4 34 9v8c-3 6-7 1-9-1-3 9-9 9-11 1-3 5-7 5-9 1-3 9-9 8-11 0-3 5-7 4-9 0-3 7-8 6-10-1-3 3-6 5-9 0Z" />
      <circle className="r" cx="30" cy="13" r="4.5" />
      <circle className="r" cx="46" cy="11" r="4.5" />
      <circle className="r" cx="62" cy="13" r="4.5" />
    </>
  ),
  'pancakes with strawberries': (
    <>
      <ellipse className="p" cx="48" cy="59" rx="43" ry="8.5" />
      <path className="c" d="M22 50h52a4.5 4.5 0 0 1 0 9H22a4.5 4.5 0 0 1 0-9ZM24 42h50a4 4 0 0 1 0 8H24a4 4 0 0 1 0-8ZM22 34h50a4 4 0 0 1 0 8H22a4 4 0 0 1 0-8ZM25 26h48a4 4 0 0 1 0 8H25a4 4 0 0 1 0-8Z" />
      <Strawberry at="36 18" />
      <Strawberry at="60 18" />
      <Strawberry at="48 14" />
    </>
  ),
  'vanilla ice cream': (
    <>
      <path className="o" d="M63 26 77 3l7 4-14 23Z" />
      <path className="t" d="M68 18l7 4M72 11l7 4" />
      <path className="vanilla" d="M48 3a11 11 0 1 0 .1 0ZM37 14a11 11 0 1 0 .1 0ZM59 14a11 11 0 1 0 .1 0Z" />
      <path className="pale" d="M23 30h50c0 14-9 21-20 22v10h11v5H32v-5h11V52c-11-1-20-8-20-22Z" />
    </>
  ),

  // Test E
  headphones: (
    <>
      <path className="b" style={{ strokeWidth: 5 }} d="M20 42v-6a28 28 0 0 1 56 0v6" />
      <path className="r" d="M27 40v24h-7a8 8 0 0 1-8-8v-8a8 8 0 0 1 8-8ZM69 40v24h7a8 8 0 0 0 8-8v-8a8 8 0 0 0-8-8Z" />
    </>
  ),
  'a phone case': (
    <>
      <path className="k" d="M16 5h22a4 4 0 0 1 4 4v54a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4Z" />
      <path className="p" d="M16 11h22v48H16Z" />
      <path className="g" d="M55 3h27a6 6 0 0 1 6 6v54a6 6 0 0 1-6 6H55a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6Z" />
      <path className="p" d="M56 9h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H56a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2Z" />
      <path className="y t" d="M77 15l1.6 3.5 3.8.4-2.9 2.5.9 3.7-3.4-2-3.3 2 .8-3.7-2.8-2.5 3.7-.4ZM61 33l1.6 3.5 3.8.4-2.9 2.5.9 3.7-3.4-2-3.3 2 .8-3.7-2.8-2.5 3.7-.4ZM76 44l1.6 3.5 3.8.4-2.9 2.5.9 3.7-3.4-2-3.3 2 .8-3.7-2.8-2.5 3.7-.4ZM59 52l1.6 3.5 3.8.4-2.9 2.5.9 3.7-3.4-2-3.3 2 .8-3.7-2.8-2.5 3.7-.4Z" />
    </>
  ),
  rainy: (
    <g transform="translate(14 2)">
      <Cloud />
      <path className="rain" d={RAIN} />
    </g>
  ),
  'hot and sunny': (
    <>
      <Sun x={36} y={36} r={14} />
      <Thermometer x={78} level={0.92} />
    </>
  ),
  snowy: (
    <g transform="translate(14 0)">
      <Cloud />
      <path className="snow" d="M20 41v8M16.5 43l7 4M23.5 43l-7 4M37 45v8M33.5 47l7 4M40.5 47l-7 4M53 41v8M49.5 43l7 4M56.5 43l-7 4M27 57v8M23.5 59l7 4M30.5 59l-7 4M47 58v8M43.5 60l7 4M50.5 60l-7 4" />
    </g>
  ),
  'cold and windy': (
    <>
      <Wind at="2 2" />
      <Thermometer x={78} level={0.12} />
    </>
  ),
  'hotel receptionist': (
    <>
      <path className="f" d="M6 5h24v20H6ZM66 5h24v20H66Z" />
      <path className="t" d="M14 5v20M22 5v20M6 15h24M74 5v20M82 5v20M66 15h24" />
      <Person at="48 19" hair={BUN} tone="u" />
      <path className="o" d="M5 45h86v23H5Z" />
      <text x="48" y="61.5" className="news light-text">HOTEL</text>
      <path className="y" d="M67 44a8 8 0 0 1 16 0Z" />
      <path d="M75 36v-3M64 45h22" />
    </>
  ),
  teacher: (
    <>
      <path className="board" d="M36 5h55v38H36Z" />
      <text x="64" y="29" className="chalk">2 + 3 = 5</text>
      <path d="M36 47h55" />
      <Person at="19 24" hair={SHORT_HAIR} tone="g" />
      <path className="g" d="M6 51h26v18H6Z" />
      <path className="b" style={{ strokeWidth: 4.5 }} d="M31 48l9-10" />
      <path className="w" d="M40 38l9-9" />
    </>
  ),
  'supermarket assistant': (
    <>
      <Person at="40 15" hair={LONG_HAIR} tone="p" />
      <path className="g" d="M33 30h14v14H33Z" />
      <path className="f" d="M4 42h64v5H4ZM4 47h64v21H4Z" />
      <path className="r" d="M9 28h9v14H9Z" />
      <path className="y" d="M21 33h8v9h-8Z" />
      <path className="g t" d="M56 42v-9l2-3v-4h4v4l2 3v9Z" />
      <path className="f" d="M71 30h20v38H71Z" />
      <path className="pale" d="M74 16h16v11H74Z" />
      <path d="M82 27v3M75 36h12M75 41h12M75 46h12" />
      <path className="t" d="M12 57h48" />
    </>
  ),
  waitress: (
    <>
      <path className="b" style={{ strokeWidth: 4.5 }} d="M36 32l-9 11M51 31l12 3 7-11" />
      <path className="black" d="M36 26c4-2 12-2 16 0l2 18 5 21H29l5-21Z" />
      <path className="p" d="M37 45h14l4 14c-7 3-15 3-22 0Z" />
      <path className="p" d="M41 21v5l3 3 3-3v-5Z" />
      <circle className="p" cx="44" cy="15" r="8" />
      <path className="o" d="M35.5 16c-1-8 3-11 8.5-11s9.5 3 8.5 11c-3-2-4-5-6-7-4 3-7 3-9 3Z" />
      <path className="t" d="M41 16.5v.5M47 16.5v.5M42 19.7c1.3 1 2.7 1 4 0" />
      <path className="f" d="M56 20h34l-4 4H60Z" />
      <path className="pale" d="M61 8h7l-1 12h-5ZM78 8h7l-1 12h-5Z" />
      <path className="o" d="M70 13h6v7h-6Z" />
    </>
  ),
  'at the bus station': (
    <>
      <g transform="translate(26 14) scale(.8)">
        <BusFront n="5" />
      </g>
      <path className="w" d="M14 26v42M6 68h84" />
      <circle className="u" cx="14" cy="16" r="12" />
      <text x="14" y="19.8" className="stop">BUS</text>
      <path className="p t" d="M8 34h12v14H8Z" />
      <path className="t" d="M10 38h8M10 41h8M10 44h5" />
    </>
  ),
  'at the café': (
    <>
      <path className="p" d="M10 26h76v42H10Z" />
      <text x="48" y="14" className="news">CAFÉ</text>
      <path className="pale" d="M15 35h20v17H15Z" />
      <path className="o" d="M64 36h16v32H64Z" />
      <path className="dots" d="M68 53v.01" />
      <path className="r" d="M8 19h80l4 9a5.3 5.3 0 0 1-10.5 0 5.3 5.3 0 0 1-10.5 0 5.3 5.3 0 0 1-10.5 0 5.3 5.3 0 0 1-10.5 0 5.3 5.3 0 0 1-10.5 0 5.3 5.3 0 0 1-10.5 0 5.3 5.3 0 0 1-10.5 0 5.3 5.3 0 0 1-10.5 0Z" />
      <path className="t" d="M18 19l-4 9M28 19l-3 9M38 19l-2 9M48 19v9M58 19l2 9M68 19l3 9M78 19l4 9" />
      <path className="w" d="M40 55h18M49 55v13" />
      <path className="p" d="M43 47h9v4a4 4 0 0 1-4 4h-1a4 4 0 0 1-4-4ZM52 48.5h2a2 2 0 0 1 0 4h-2" />
    </>
  ),
  'in front of the library': (
    <>
      <path className="f" d="M8 26 48 4l40 22Z" />
      <path className="p" d="M41 14c3-1 5-1 7 .5 2-1.5 4-1.5 7-.5v7c-3-1-5-1-7 .5-2-1.5-4-1.5-7-.5Z" />
      <path className="t" d="M48 14.5v7" />
      <path className="p" d="M12 26h72v11H12Z" />
      <text x="48" y="34.7" className="plate">LIBRARY</text>
      <path className="p" d="M15 37h8v24h-8ZM73 37h8v24h-8ZM31 37h7v24h-7ZM58 37h7v24h-7Z" />
      <path className="o" d="M42 43h12v18H42Z" />
      <path className="f" d="M10 61h76v4H10ZM5 65h86v4H5Z" />
    </>
  ),
  'at the concert hall': (
    <>
      <path className="pale" d="M8 4h80v54H8Z" />
      <path className="k" d="M34 34c0-3 2-4 5-4h30c0 6-3 8-8 9-6 1-7 6-14 6H34Z" />
      <path className="p" d="M39 30 62 14c5 4 7 10 7 16Z" />
      <path className="w" d="M38 45v13M61 40v18M47 45v13" />
      <path className="r" d="M4 3h22c0 18-4 34-15 44v11H4ZM92 3H70c0 18 4 34 15 44v11h7Z" />
      <path className="o" d="M3 58h90v9H3Z" />
      <path className="t" d="M12 4c0 14-1 26-5 36M19 4c0 12-2 24-8 34M84 4c0 14 1 26 5 36M77 4c0 12 2 24 8 34" />
    </>
  ),
};

export const hasPicture = (caption: string) => caption in PICTURES;

export function Picture({ caption }: { caption: string }) {
  return (
    <svg className="pic" viewBox="0 0 96 72" role="img" aria-label={caption}>
      {PICTURES[caption]}
    </svg>
  );
}
