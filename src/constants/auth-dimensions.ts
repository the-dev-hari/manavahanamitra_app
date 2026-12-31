/**
 * Every size and position for the Login / Register screens lives here.
 *
 * Numbers are "design units". The screen multiplies them by one scale factor,
 * so the whole layout grows and shrinks together.
 */

export type Point = { x: number; y: number };
/** Cubic Bezier: start, control 1, control 2, end */
export type Segment = [Point, Point, Point, Point];

export type SceneSpec = {
  width: number;
  height: number;
  /** The car drives along these segments. The "01" badge sits at the last point. */
  drivePath: Segment[];
  /** Step 2 (OTP verification) road segments from "01" to "02". */
  verifyPath: Segment[];
  /** Step 3 (Desktop success / failed) road segments to the result badge. */
  resultPath: Segment[];
  /** Extra road that is only drawn (the car does not use it). */
  tailPath: Segment[];
  mainCircle: { cx: number; cy: number; ring: number; photo: number };
  familyCircle: { cx: number; cy: number; ring: number; photo: number };
  stepLabel: { x: number; y: number; width: number; titleSize: number; textSize: number };
  verifyLabel: { x: number; y: number; width: number; titleSize: number; textSize: number };
  title: { x: number; y: number; size: number; lineHeight: number };
  logo: { x: number; y: number; size: number };
  road: { width: number; dash: number; badge: number };
  car: { width: number; height: number };
};

const p = (x: number, y: number): Point => ({ x, y });

export const BREAKPOINTS = {
  /** Side-by-side layout (desktop & tablet) needs at least this width AND height. Otherwise stacked. */
  wideMinWidth: 700,
  wideMinHeight: 500,
};

/** If your car_icon.png does not face RIGHT, change this (e.g. 180 if it faces left). */
export const CAR_ROTATION_OFFSET = 0;

export const ANIMATION = { carDurationMs: 600, samplesPerSegment: 24, stopAt: 1 };

/* ---------------------------- Desktop / laptop ---------------------------- */
export const DESKTOP = {
  scene: {
    width: 1190,
    height: 750,
    drivePath: [
      [p(76, 385), p(100, 285), p(170, 232), p(290, 222)],
      [p(290, 222), p(420, 214), p(410, 128), p(530, 130)],
      [p(530, 130), p(660, 132), p(788, 136), p(788, 162)],
    ],
    verifyPath: [
      [p(910, 136), p(1020, 96), p(1140, 150), p(1130, 220)],
      [p(1130, 220), p(1124, 255), p(1095, 272), p(1070, 272)],
    ],
    resultPath: [
      [p(770, 412), p(705, 450), p(712, 502), p(785, 514)],
      [p(785, 514), p(890, 530), p(1005, 536), p(1102, 538)],
    ],
    tailPath: [],
    mainCircle: { cx: 430, cy: 400, ring: 210, photo: 182 },
    familyCircle: { cx: 150, cy: 495, ring: 98, photo: 86 },
    stepLabel: { x: 814, y: 148, width: 320, titleSize: 15, textSize: 13 },
    verifyLabel: { x: 814, y: 272, width: 340, titleSize: 15, textSize: 13 },
    title: { x: 34, y: 105, size: 32, lineHeight: 39 },
    logo: { x: 32, y: 22, size: 42 },
    road: { width: 12, dash: 2, badge: 13 },
    car: { width: 56, height: 30 },
  } as SceneSpec,
  form: { x: 710, y: 206, width: 440 },
  header: { right: 40, top: 26, text: 16, gap: 28 },
  type: { heading: 38, body: 15, label: 13, button: 16 },
  control: { inputHeight: 52, buttonHeight: 48, radius: 8, gap: 16, registerGap: 12 },
  minScale: 0.55,
  maxScale: 1.6,
  /** footer height = screen width / footerRatio, limited to maxFooter design units */
  footerRatio: 14,
  maxFooter: 64,
};

/* --------------------------- Mobile / small view -------------------------- */
export const MOBILE = {
  scene: {
    width: 360,
    height: 432,
    drivePath: [[p(46, 330), p(46, 292), p(110, 208), p(212, 225)]],
    verifyPath: [[p(212, 225), p(260, 225), p(283, 178), p(283, 225)]],
    resultPath: [],
    tailPath: [
      [p(283, 225), p(284, 270), p(310, 302), p(376, 306)],
      // Runs off the right edge on tablets.
      [p(376, 306), p(442, 310), p(600, 310), p(900, 310)],
    ],
    mainCircle: { cx: 138, cy: 350, ring: 58, photo: 50 },
    familyCircle: { cx: 68, cy: 384, ring: 30, photo: 27 },
    stepLabel: { x: 207, y: 262, width: 145, titleSize: 15, textSize: 11 },
    verifyLabel: { x: 245, y: 150, width: 115, titleSize: 14, textSize: 10 },
    title: { x: 24, y: 104, size: 24, lineHeight: 31 },
    logo: { x: 22, y: 22, size: 34 },
    road: { width: 11, dash: 1.5, badge: 10 },
    car: { width: 38, height: 21 },
  } as SceneSpec,
  card: { padding: 24, radius: 26, maxWidth: 520 },
  type: { heading: 22, body: 13, label: 13, button: 14 },
  control: { inputHeight: 56, buttonHeight: 48, radius: 10, gap: 18 },
  /** Art is designed for a 780-tall phone. */
  designScreenHeight: 780,
  maxScale: 1.5,
  footerRatio: 8,
  maxFooter: 90,
};

export const COLORS = {
  green: '#056608',
  greenDark: '#03480A',
  greenLight: '#EAF6EC',
  greenRing: '#D8ECD9',
  ink: '#10381F',
  muted: '#5F7466',
  road: '#3A403C',
  roadMobile: '#14281A',
  border: '#82A78B',
  page: '#FBFDF9',
  white: '#FFFFFF',
  error: '#B3261E',
};