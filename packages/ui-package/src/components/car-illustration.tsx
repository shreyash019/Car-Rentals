/* eslint-disable @next/next/no-img-element -- this package doesn't depend on Next.js */
import { cn } from "../lib/cn";

export type CarType = "HATCHBACK" | "SEDAN" | "SUV" | "PREMIUM";

type Drawing = {
  /** Theme color of the paint. */
  paint: string;
  body: string;
  /** Darker strip along the bottom of the body. */
  sill: string;
  /** Line under the windows. */
  waist: string;
  windows: string[];
  /** Light across the front window. */
  shine: string;
  doors: string;
  handles: [x: number, y: number][];
  headlight: string;
  taillight: string;
  wheels: { rear: number; front: number; y: number; r: number };
  roofRail?: string;
};

/** Side views that face right, all on the same ground line (y = 99) and at the same scale. */
const CARS: Record<CarType, Drawing> = {
  HATCHBACK: {
    paint: "var(--car-hatchback)",
    body: "M40 85Q32 85 32 76L33 60Q34 50 41 45L57 25Q62 18 74 17L132 16Q150 16 165 27L190 47L234 53Q255 56 259 67L262 77Q262 85 254 85Z",
    sill: "M32 74L262 76L262 77Q262 85 254 85L40 85Q32 85 32 76Z",
    waist: "M37 52L194 51L250 60",
    windows: ["M52 46L66 28Q70 23 80 23L110 22.5L110 46Z", "M116 22.5L132 22.3Q147 22.3 160 32L178 46L116 46Z"],
    shine: "M124 22.5L134 22.3L148 46L136 46Z",
    doors: "M113 23L113 78M182 49Q184 64 176 78M62 50Q66 60 78 62",
    handles: [[92, 55], [160, 55]],
    headlight: "M238 57Q253 59 257 67L242 65Z",
    taillight: "M34 53L43 50L42 62L33 63Z",
    wheels: { rear: 76, front: 218, y: 81, r: 18 },
  },
  SEDAN: {
    paint: "var(--car-sedan)",
    body: "M18 85Q10 85 10 77L11 62Q12 53 21 51L58 46Q80 24 106 21L146 20Q165 20 181 31L206 47L256 54Q281 57 286 68L289 78Q289 85 281 85Z",
    sill: "M10 75L288.5 76L289 78Q289 85 281 85L18 85Q10 85 10 77Z",
    waist: "M14 56L60 51L208 51L274 60",
    windows: ["M70 46Q88 29 108 27L129 26.5L129 46Z", "M135 26.3L146 26Q161 26 174 35L192 46L135 46Z"],
    shine: "M143 26.2L153 26.4L170 46L158 46Z",
    doors: "M132 27L132 79M198 50Q201 65 193 79M72 50Q78 64 88 68",
    handles: [[110, 55], [177, 55]],
    headlight: "M266 58Q281 60 284 68L269 66Z",
    taillight: "M11 58L25 55L24 64L11 66Z",
    wheels: { rear: 63, front: 238, y: 81, r: 18 },
  },
  SUV: {
    paint: "var(--car-suv)",
    body: "M26 82Q18 82 18 73L19 46Q20 38 25 34L37 13Q41 7 51 7L150 7Q163 7 174 17L198 39L256 45Q277 48 280 59L282 73Q282 82 274 82Z",
    sill: "M18 69L282 70L282 73Q282 82 274 82L26 82Q18 82 18 73Z",
    waist: "M22 45L200 44L272 53",
    windows: ["M36 37L46 18Q48 14 54 14L76 14L76 37Z", "M82 14L122 14L122 37L82 37Z", "M128 14L149 14Q160 14 169 22L185 37L128 37Z"],
    shine: "M138 14L148 14L164 37L152 37Z",
    doors: "M79 14L79 62M125 14L125 76M190 41Q193 60 185 76",
    handles: [[106, 48], [170, 48]],
    headlight: "M260 49Q275 51 278 61L262 58Z",
    taillight: "M19 42L28 40L27 58L18 59Z",
    wheels: { rear: 70, front: 230, y: 78, r: 21 },
    roofRail: "M58 5L144 5",
  },
  PREMIUM: {
    paint: "var(--car-premium)",
    body: "M14 85Q5 85 5 77L7 63Q8 55 18 53L50 48Q88 24 124 22L148 22Q170 23 190 34L216 48L268 55Q290 59 294 69L297 78Q297 85 289 85Z",
    sill: "M5 76L296.7 77L297 78Q297 85 289 85L14 85Q5 85 5 77Z",
    waist: "M10 58L54 52L218 52L284 62",
    windows: ["M66 48Q94 30 124 28L134 27.8L134 48Z", "M140 27.7L148 27.7Q166 28 183 37L202 48L140 48Z"],
    shine: "M149 27.7L158 28L179 48L166 48Z",
    doors: "M137 28L137 80M207 51Q210 66 201 80M70 52Q76 64 86 69",
    handles: [[114, 56], [184, 56]],
    headlight: "M272 60Q289 62 292 68L268 65Z",
    taillight: "M7 60L30 56L30 60L7 65Z",
    wheels: { rear: 62, front: 246, y: 80, r: 19 },
  },
};

const SPOKES = [0, 72, 144, 216, 288];

function Wheel({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + 3} fill="var(--car-tyre)" opacity="0.55" />
      <circle r={r} fill="var(--car-tyre)" />
      <circle r={r * 0.66} fill="var(--car-rim)" />
      {/* Turned by the fx-car-* classes. */}
      <g data-car-wheel="">
        {SPOKES.map((angle) => (
          <path key={angle} transform={`rotate(${angle})`} d={`M-2.6 -${r * 0.56}L2.6 -${r * 0.56}L1.3 -4L-1.3 -4Z`} fill="var(--car-tyre)" opacity="0.45" />
        ))}
      </g>
      <circle r="2.6" fill="var(--car-tyre)" opacity="0.7" />
    </g>
  );
}

function CarShape({ type }: { type: CarType }) {
  const { paint, body, sill, waist, windows, shine, doors, handles, headlight, taillight, wheels, roofRail } = CARS[type];
  return (
    <>
      <ellipse cx={(wheels.rear + wheels.front) / 2} cy="99" rx={(wheels.front - wheels.rear) / 2 + 48} ry="4.5" fill="var(--car-tyre)" opacity="0.18" />
      {roofRail && <path d={roofRail} stroke="var(--car-tyre)" strokeWidth="2.5" strokeLinecap="round" />}
      <path d={body} fill={paint} />
      <path d={sill} fill="var(--car-tyre)" opacity="0.35" />
      <path d={waist} stroke="var(--gray-0)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.35" fill="none" />
      {windows.map((d) => (
        <path key={d} d={d} fill="var(--car-glass)" />
      ))}
      <path d={shine} fill="var(--gray-0)" opacity="0.16" />
      <path d={doors} stroke="var(--car-tyre)" strokeWidth="1.2" strokeLinecap="round" opacity="0.35" fill="none" />
      {handles.map(([x, y]) => (
        <rect key={x} x={x} y={y} width="11" height="2.6" rx="1.3" fill="var(--car-tyre)" opacity="0.45" />
      ))}
      <path d={headlight} fill="var(--gold-50)" />
      <path d={taillight} fill="var(--red-600)" />
      <Wheel x={wheels.rear} y={wheels.y} r={wheels.r} />
      <Wheel x={wheels.front} y={wheels.y} r={wheels.r} />
    </>
  );
}

export type CarIllustrationProps = {
  type: CarType;
  /** Text for screen readers. Leave it out when the name of the car is next to the drawing. */
  label?: string;
  className?: string;
};

/** Side view of a car. Our own drawing, without a car maker's logo. */
export function CarIllustration({ type, label, className }: CarIllustrationProps) {
  return (
    <svg
      viewBox="0 0 300 106"
      fill="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-car=""
      className={cn("h-auto w-full", className)}
    >
      <CarShape type={type} />
    </svg>
  );
}

export type CarPictureProps = {
  type: CarType;
  /** Address of a photo. It covers the drawing. */
  photo?: string;
  className?: string;
};

/** Photo of a car, or its drawing when there is no photo. For cards that show the name of the car as text, so screen readers skip it. */
export function CarPicture({ type, photo, className }: CarPictureProps) {
  return (
    <div className={cn("relative grid aspect-video place-items-center overflow-hidden bg-sky", className)}>
      <CarIllustration type={type} className="w-4/5" />
      {/* The drawing stays behind it: it shows until the photo has loaded, and when it can't load. */}
      {photo && <img src={photo} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
    </div>
  );
}

/** x, width and height of the houses behind the street. Those left of 0 show only with `overflow-visible`. */
const FAR: [number, number, number][] = [[-600, 86, 168], [-528, 60, 224], [-452, 92, 142], [-346, 56, 206], [-276, 84, 160], [-178, 60, 232], [-104, 72, 172], [-20, 90, 150], [64, 58, 210], [118, 84, 130], [208, 52, 240], [256, 78, 176], [340, 62, 226], [398, 92, 140], [486, 54, 198], [536, 124, 158]];
const NEAR: [number, number, number][] = [[-620, 80, 112], [-508, 100, 78], [-380, 72, 124], [-280, 92, 90], [-152, 84, 116], [-30, 96, 92], [90, 74, 122], [184, 104, 76], [318, 80, 112], [428, 66, 84], [520, 88, 128], [604, 60, 90]];
const GROUND_Y = 350;

function Houses({ houses, color, windows }: { houses: typeof FAR; color: string; windows?: boolean }) {
  return houses.map(([x, width, height]) => (
    <g key={x}>
      <rect x={x} y={GROUND_Y - height} width={width} height={height} rx="4" fill={color} />
      {windows && (
        <path
          d={`M${x + 16} ${GROUND_Y - height + 20}V${GROUND_Y - 18}M${x + width - 16} ${GROUND_Y - height + 20}V${GROUND_Y - 18}`}
          stroke="var(--sky)"
          strokeWidth="9"
          strokeDasharray="11 10"
          opacity="0.6"
        />
      )}
    </g>
  ));
}

function City() {
  return (
    <>
      <Houses houses={FAR} color="var(--scene-far)" />
      <Houses houses={NEAR} color="var(--scene-near)" windows />
    </>
  );
}

const TREES: [x: number, r: number][] = [[52, 40], [104, 28], [556, 34], [604, 46]];

/** One house with a garage, between hills and trees. */
function Home() {
  return (
    <>
      <path d="M-640 350V270Q-300 190 -60 262T330 236T700 250T1280 230V350Z" fill="var(--scene-far)" />
      {TREES.map(([x, r]) => (
        <g key={x} fill="var(--scene-near)">
          <rect x={x - 4} y={GROUND_Y - r * 1.5} width="8" height={r * 1.5} />
          <circle cx={x} cy={GROUND_Y - r * 1.8} r={r} />
        </g>
      ))}
      <path d="M150 230V350H500V262H372V230Z" fill="var(--scene-near)" />
      <path d="M124 238L261 180L398 238Z" fill="var(--scene-roof)" />
      <path d="M372 246H518V264H372Z" fill="var(--scene-roof)" />
      <path d="M182 254H226V296H182ZM296 254H340V296H296ZM238 266H284V350H238ZM396 276H478V350H396Z" fill="var(--sky)" />
      <path d="M396 294H478M396 312H478M396 330H478M204 254V296M318 254V296" stroke="var(--scene-near)" strokeWidth="3" />
    </>
  );
}

export type CarSceneProps = {
  type: CarType;
  /** What is behind the car. Default "city". */
  place?: "city" | "home";
  /** The car drives in from the left once, and stops. For the main picture of a page. */
  drive?: boolean;
  className?: string;
};

/**
 * A car on a street. Fills its box like a photo with object-cover, so it can stand in for a missing one.
 * With `overflow-visible`, the city, the sky and the road go on to the left of the box.
 */
export function CarScene({ type, place = "city", drive = false, className }: CarSceneProps) {
  return (
    <svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true" focusable="false" className={cn("size-full", className)}>
      {/* Much higher than the picture: a tall box shows sky there. */}
      <rect x="-640" y="-1500" width="1920" height="2000" fill="var(--sky)" />
      <circle cx="474" cy="104" r="34" fill="var(--gold-300)" opacity="0.8" />
      {place === "city" ? <City /> : <Home />}
      <rect x="-640" y={GROUND_Y} width="1920" height="26" fill="var(--scene-ground)" />
      <rect x="-640" y={GROUND_Y + 26} width="1920" height="140" fill="var(--scene-road)" />
      <path d="M-640 452H1280" stroke="var(--gray-0)" strokeWidth="5" strokeDasharray="46 34" opacity="0.55" />
      {/* A group, because a transform on an inner <svg> doesn't work in every browser. */}
      <g className={drive ? "fx-car-drive-in" : undefined}>
        <svg x="110" y="272" width="420" height="148.4" viewBox="0 0 300 106">
          <CarShape type={type} />
        </svg>
      </g>
    </svg>
  );
}
