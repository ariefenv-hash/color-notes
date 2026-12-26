/**
 * AOSP Material Color Utilities: ViewingConditions, Cam16, Hct, HctSolver, DislikeAnalyzer, TonalPalette.
 * Direct TypeScript port aligned with AOSP frameworks/base / material-color-utilities.
 */

import {
  WHITE_POINT_D65,
  argbFromLinrgb,
  argbFromLstar,
  clampDouble,
  clampInt,
  delinearized,
  lerp,
  linearized,
  lstarFromArgb,
  lstarFromY,
  matrixMultiply,
  sanitizeDegreesDouble,
  xyzFromArgb,
  yFromLstar,
} from './colorUtils';

function signum(num: number): number {
  if (num < 0) return -1;
  if (num === 0) return 0;
  return 1;
}

export class ViewingConditions {
  static DEFAULT = ViewingConditions.make();

  readonly n: number;
  readonly aw: number;
  readonly nbb: number;
  readonly ncb: number;
  readonly c: number;
  readonly nc: number;
  readonly rgbD: [number, number, number];
  readonly fl: number;
  readonly flRoot: number;
  readonly z: number;

  private constructor(
    n: number,
    aw: number,
    nbb: number,
    ncb: number,
    c: number,
    nc: number,
    rgbD: [number, number, number],
    fl: number,
    flRoot: number,
    z: number
  ) {
    this.n = n;
    this.aw = aw;
    this.nbb = nbb;
    this.ncb = ncb;
    this.c = c;
    this.nc = nc;
    this.rgbD = rgbD;
    this.fl = fl;
    this.flRoot = flRoot;
    this.z = z;
  }

  static make(
    whitePoint: readonly [number, number, number] = WHITE_POINT_D65,
    adaptingLuminance = (200.0 / Math.PI) * yFromLstar(50.0) / 100.0,
    backgroundLstar = 50.0,
    surround = 2.0,
    discountingIlluminant = false
  ): ViewingConditions {
    const xyz = whitePoint;
    const rW = xyz[0] * 0.401288 + xyz[1] * 0.650173 + xyz[2] * -0.051461;
    const gW = xyz[0] * -0.250268 + xyz[1] * 1.204414 + xyz[2] * 0.045854;
    const bW = xyz[0] * -0.002079 + xyz[1] * 0.048952 + xyz[2] * 0.953127;
    const f = 0.8 + surround / 10.0;
    const c = f >= 0.9 ? lerp(0.59, 0.69, (f - 0.9) * 10.0) : lerp(0.525, 0.59, (f - 0.8) * 10.0);
    let d = discountingIlluminant
      ? 1.0
      : f * (1.0 - (1.0 / 3.6) * Math.exp((-adaptingLuminance - 42.0) / 92.0));
    d = clampDouble(0, 1, d);
    const nc = f;
    const rgbD: [number, number, number] = [
      d * (100.0 / rW) + 1.0 - d,
      d * (100.0 / gW) + 1.0 - d,
      d * (100.0 / bW) + 1.0 - d,
    ];
    const k = 1.0 / (5.0 * adaptingLuminance + 1.0);
    const k4 = k * k * k * k;
    const k4F = 1.0 - k4;
    const fl = k4 * adaptingLuminance + 0.1 * k4F * k4F * Math.cbrt(5.0 * adaptingLuminance);
    const n = yFromLstar(backgroundLstar) / whitePoint[1];
    const z = 1.48 + Math.sqrt(n);
    const nbb = 0.725 / Math.pow(n, 0.2);
    const ncb = nbb;
    const rgbAFactors = [
      Math.pow((fl * rgbD[0] * rW) / 100.0, 0.42),
      Math.pow((fl * rgbD[1] * gW) / 100.0, 0.42),
      Math.pow((fl * rgbD[2] * bW) / 100.0, 0.42),
    ];
    const rgbA = [
      (400.0 * rgbAFactors[0]) / (rgbAFactors[0] + 27.13),
      (400.0 * rgbAFactors[1]) / (rgbAFactors[1] + 27.13),
      (400.0 * rgbAFactors[2]) / (rgbAFactors[2] + 27.13),
    ];
    const aw = (2.0 * rgbA[0] + rgbA[1] + 0.05 * rgbA[2]) * nbb;
    return new ViewingConditions(n, aw, nbb, ncb, c, nc, rgbD, fl, Math.pow(fl, 0.25), z);
  }
}

export class Cam16 {
  readonly hue: number;
  readonly chroma: number;
  readonly j: number;
  readonly q: number;
  readonly m: number;
  readonly s: number;
  readonly jstar: number;
  readonly astar: number;
  readonly bstar: number;

  private constructor(
    hue: number,
    chroma: number,
    j: number,
    q: number,
    m: number,
    s: number,
    jstar: number,
    astar: number,
    bstar: number
  ) {
    this.hue = hue;
    this.chroma = chroma;
    this.j = j;
    this.q = q;
    this.m = m;
    this.s = s;
    this.jstar = jstar;
    this.astar = astar;
    this.bstar = bstar;
  }

  static fromInt(argb: number): Cam16 {
    return Cam16.fromIntInViewingConditions(argb, ViewingConditions.DEFAULT);
  }

  static fromIntInViewingConditions(argb: number, vc: ViewingConditions): Cam16 {
    const [x, y, z] = xyzFromArgb(argb);
    const rC = 0.401288 * x + 0.650173 * y - 0.051461 * z;
    const gC = -0.250268 * x + 1.204414 * y + 0.045854 * z;
    const bC = -0.002079 * x + 0.048952 * y + 0.953127 * z;

    const rD = vc.rgbD[0] * rC;
    const gD = vc.rgbD[1] * gC;
    const bD = vc.rgbD[2] * bC;

    const rAF = Math.pow((vc.fl * Math.abs(rD)) / 100.0, 0.42);
    const gAF = Math.pow((vc.fl * Math.abs(gD)) / 100.0, 0.42);
    const bAF = Math.pow((vc.fl * Math.abs(bD)) / 100.0, 0.42);

    const rA = (signum(rD) * 400.0 * rAF) / (rAF + 27.13);
    const gA = (signum(gD) * 400.0 * gAF) / (gAF + 27.13);
    const bA = (signum(bD) * 400.0 * bAF) / (bAF + 27.13);

    const a = (11.0 * rA + -12.0 * gA + bA) / 11.0;
    const b = (rA + gA - 2.0 * bA) / 9.0;
    const u = (20.0 * rA + 20.0 * gA + 21.0 * bA) / 20.0;
    const p2 = (40.0 * rA + 20.0 * gA + bA) / 20.0;
    const atan2 = Math.atan2(b, a);
    const atanDegrees = (atan2 * 180.0) / Math.PI;
    const hue = atanDegrees < 0 ? atanDegrees + 360.0 : atanDegrees >= 360 ? atanDegrees - 360.0 : atanDegrees;
    const hueRadians = (hue * Math.PI) / 180.0;

    const ac = p2 * vc.nbb;
    const j = 100.0 * Math.pow(ac / vc.aw, vc.c * vc.z);
    const q = (4.0 / vc.c) * Math.sqrt(j / 100.0) * (vc.aw + 4.0) * vc.flRoot;
    const huePrime = hue < 20.14 ? hue + 360 : hue;
    const eHue = 0.25 * (Math.cos((huePrime * Math.PI) / 180.0 + 2.0) + 3.8);
    const p1 = (50000.0 / 13.0) * eHue * vc.nc * vc.ncb;
    const t = (p1 * Math.hypot(a, b)) / (u + 0.305);
    const alpha = Math.pow(t, 0.9) * Math.pow(1.64 - Math.pow(0.29, vc.n), 0.73);
    const c = alpha * Math.sqrt(j / 100.0);
    const m = c * vc.flRoot;
    const s = 50.0 * Math.sqrt((alpha * vc.c) / (vc.aw + 4.0));
    const jstar = ((1.0 + 100.0 * 0.007) * j) / (1.0 + 0.007 * j);
    const mstar = (1.0 / 0.0228) * Math.log(1.0 + 0.0228 * m);
    const astar = mstar * Math.cos(hueRadians);
    const bstar = mstar * Math.sin(hueRadians);

    return new Cam16(hue, c, j, q, m, s, jstar, astar, bstar);
  }

  static fromJchInViewingConditions(j: number, c: number, h: number, vc: ViewingConditions): Cam16 {
    const q = (4.0 / vc.c) * Math.sqrt(j / 100.0) * (vc.aw + 4.0) * vc.flRoot;
    const m = c * vc.flRoot;
    const alpha = c / Math.sqrt(j / 100.0);
    const s = 50.0 * Math.sqrt((alpha * vc.c) / (vc.aw + 4.0));
    const hueRadians = (h * Math.PI) / 180.0;
    const jstar = ((1.0 + 100.0 * 0.007) * j) / (1.0 + 0.007 * j);
    const mstar = (1.0 / 0.0228) * Math.log(1.0 + 0.0228 * m);
    const astar = mstar * Math.cos(hueRadians);
    const bstar = mstar * Math.sin(hueRadians);
    return new Cam16(h, c, j, q, m, s, jstar, astar, bstar);
  }

  viewed(vc: ViewingConditions): number {
    const alpha = this.chroma === 0.0 || this.j === 0.0 ? 0.0 : this.chroma / Math.sqrt(this.j / 100.0);
    const t = Math.pow(alpha / Math.pow(1.64 - Math.pow(0.29, vc.n), 0.73), 1.0 / 0.9);
    const hRad = (this.hue * Math.PI) / 180.0;
    const eHue = 0.25 * (Math.cos(hRad + 2.0) + 3.8);
    const ac = vc.aw * Math.pow(this.j / 100.0, 1.0 / vc.c / vc.z);
    const p1 = eHue * (50000.0 / 13.0) * vc.nc * vc.ncb;
    const p2 = ac / vc.nbb;
    const hSin = Math.sin(hRad);
    const hCos = Math.cos(hRad);
    const gamma = (23.0 * (p2 + 0.305) * t) / (23.0 * p1 + 11.0 * t * hCos + 108.0 * t * hSin);
    const a = gamma * hCos;
    const b = gamma * hSin;
    const rA = (460.0 * p2 + 451.0 * a + 288.0 * b) / 1403.0;
    const gA = (460.0 * p2 - 891.0 * a - 261.0 * b) / 1403.0;
    const bA = (460.0 * p2 - 220.0 * a - 6300.0 * b) / 1403.0;

    const rCBase = Math.max(0, (27.13 * Math.abs(rA)) / (400.0 - Math.abs(rA)));
    const rC = signum(rA) * (100.0 / vc.fl) * Math.pow(rCBase, 1.0 / 0.42);
    const gCBase = Math.max(0, (27.13 * Math.abs(gA)) / (400.0 - Math.abs(gA)));
    const gC = signum(gA) * (100.0 / vc.fl) * Math.pow(gCBase, 1.0 / 0.42);
    const bCBase = Math.max(0, (27.13 * Math.abs(bA)) / (400.0 - Math.abs(bA)));
    const bC = signum(bA) * (100.0 / vc.fl) * Math.pow(bCBase, 1.0 / 0.42);

    const rF = rC / vc.rgbD[0];
    const gF = gC / vc.rgbD[1];
    const bF = bC / vc.rgbD[2];

    const x = 1.86206786 * rF - 1.01125463 * gF + 0.14918677 * bF;
    const y = 0.38752654 * rF + 0.62144744 * gF - 0.00897398 * bF;
    const z = -0.0158415 * rF - 0.03412294 * gF + 1.04996444 * bF;

    const lin = matrixMultiply([x, y, z], [
      [3.2413774792388685, -1.5376652402851851, -0.49885366846268053],
      [-0.9691452513005321, 1.8758853451067872, 0.04156585616912061],
      [0.05562093689691305, -0.20395524564742123, 1.0571799111220335],
    ]);
    return argbFromLinrgb(lin);
  }
}

class HctSolver {
  private static readonly SCALED_DISCOUNT_FROM_LINRGB = [
    [0.001200833568784504, 0.002389694492170889, 0.0002795742885861124],
    [0.0005891086651375999, 0.0029785502573438758, 0.0003270666104008398],
    [0.00010146692491640572, 0.0005364214359186694, 0.0032979401770712076],
  ] as const;

  private static readonly LINRGB_FROM_SCALED_DISCOUNT = [
    [1373.2198709594231, -1100.4251190754821, -7.278681089101213],
    [-271.815969077903, 559.6580465940733, -32.46047482791194],
    [1.9622899599665666, -57.173814538844006, 308.7233197812385],
  ] as const;

  private static readonly Y_FROM_LINRGB = [0.2126, 0.7152, 0.0722] as const;

  private static readonly CRITICAL_PLANES = [
    0.015176349177441876, 0.045529047532325624, 0.07588174588720938, 0.10623444424209313,
    0.13658714259697685, 0.16693984095186062, 0.19729253930674434, 0.2276452376616281,
    0.2579979360165119, 0.28835063437139563, 0.3188300904430532, 0.350925934958123,
    0.3848314933096426, 0.4205706726834747, 0.4581832740528306, 0.49770950039575627,
    0.539189777559637, 0.5826646705210392, 0.6281749619801349, 0.6757617752148337,
    0.7254664656649717, 0.7773307100501417, 0.8313965053240223, 0.8877061722687759,
    0.9463023445258011, 1.007227968036675, 1.0705262939619453, 1.1362408749576364,
    1.2044155640423757, 1.2750945160936222, 1.3483221912953425, 1.4241433598270778,
    1.5026030972094127, 1.583746790335601, 1.6676201342168854, 1.7542691293770527,
    1.8437400811157306, 1.9360795922026365, 2.0313345652794847, 2.129552194246674,
    2.2307799695932613, 2.335065685989444, 2.4424574351566927, 2.553003609446257,
    2.6667528971019036, 2.783754285457249, 2.904057054877776, 3.0277107827471333,
    3.1547653363801686, 3.285270877001614, 3.419277862003094, 3.556837049218952,
    3.6979994993040084, 3.8428165792154994, 3.9913399640154033, 4.1436216337282195,
    4.299713880014327, 4.459669304453035, 4.623540813405966, 4.791381622015007,
    4.963245251225753, 5.139185525092706, 5.319256571071774, 5.503512817946519,
    5.692008993572145, 5.884799124234385, 6.081937535648573, 6.283478852492107,
    6.489477997154632, 6.69999018873271, 6.915070941964804, 7.134776065874931,
    7.359161662925433, 7.588284127670939, 7.822200145107105, 8.060966689412426,
    8.304641022164652, 8.553280690517371, 8.80694352524317, 9.065687639040086,
    9.329571423718492, 9.598653548400357, 9.872992957128305, 10.152648866468183,
    10.437680763358344, 10.728148403198777, 11.024111807587846, 11.32563126180379,
    11.632767312476294, 11.945580765502985, 12.264132682509226, 12.588484378932908,
    12.918697420389105, 13.25483361977304, 13.596955034457595, 13.94512396342131,
    14.299402944303318, 14.659854750398137, 15.02654238860587, 15.399529096444625,
    15.778878340579862, 16.164653813757435, 16.556919432189983, 16.955739333491862,
    17.36117787414229, 17.773299627423366, 18.192169381841226, 18.61785213788233,
    19.05041310659956, 19.48991770744792, 19.93643156586435, 20.39002051214712,
    20.850750578772936, 21.31868799710198, 21.793899195299548, 22.27645079434625,
    22.76640960623397, 23.263842630421596, 23.76881705375179, 24.281400245834406,
    24.801659757431234, 25.32966332024505, 25.86547884476071, 26.409174418193106,
    26.960818304453036, 27.52047894270778, 28.088224946496894, 28.664125102975534,
    29.24824837352432, 29.840663891009914, 30.441440958380085, 31.050649048046427,
    31.66835779964015, 32.294637019877776, 32.92955668153363, 33.57318692166281,
    34.22559804258011, 34.88686050792154, 35.55704494389835, 36.23622213624317,
    36.924463030628106, 37.62183873218998, 38.32842050315669, 39.04427976161433,
    39.76948808141655, 40.50411719002087, 41.24823896815463, 42.001925448801414,
    42.765248816328215, 43.53828140560099, 44.32109570221895, 45.11376434168421,
    45.91635999907733, 46.72895549704927, 47.551623806880854, 48.38443804731194,
    49.22747148424667, 50.08079753077293, 50.94448974612141, 51.81862183675743,
    52.70326765429534, 53.5985012046109, 54.50439664758784, 55.42102829642131,
    56.348470617226875, 57.28679822905014, 58.23608590441655, 59.19640856857214,
    60.16784129944625, 61.15045932828071, 62.144338038834406, 63.149552968036675,
    64.16617980550778, 65.19429439340596, 66.23397272622706, 67.28529095122575,
    68.34832536846818, 69.42315243050298, 70.5098487416283, 71.60849105882353,
    72.71915629094463, 73.84192149860587, 74.97686389389835, 76.12406083982708,
    77.2835898503356, 78.45552859030675, 79.63995487447553, 80.83694666748685,
    82.04658208344625, 83.26893938525801, 84.50409698416465, 85.75213343944625,
    87.01312745873271, 88.28715789704927, 89.57430375743123, 90.87464418977304,
    92.18825849166281, 93.51522610760099, 94.85562662988085, 96.20953979877293,
    97.57704550257986, 98.95822377758784, 100.35315480910121, 101.76191893100991,
    103.18459662678008, 104.62126853050298, 106.07201542619453, 107.53691824804643,
    109.01605808090362, 110.50951615998778, 112.01737387100991, 113.53971275049689,
    115.07661448573271, 116.62816091495763, 118.19443402719453, 119.77551596242708,
    121.37148901222687, 122.98243561957214, 124.60843837841655, 126.24958003482353,
    127.90594348573271, 129.57761177982353, 131.26466811675743, 132.96719584787778,
    134.68527847596465, 136.41899965502985, 138.16844319022687, 139.93369303775743,
    141.71483330464015, 143.51194824804643, 145.32512227490362, 147.1544399416283,
    148.99998595389835, 150.8618451660154, 152.74010258100991, 154.63484335050298,
    156.54615277447553, 158.47411629987778, 160.41881952122687, 162.38034818082353,
    164.35878816748685, 166.35422551787778, 168.36674641482353, 170.3964371888344,
    172.44338431730675, 174.50767442342708, 176.5893942764969, 178.6886307911214,
    180.80547102690362, 182.94000218824317, 185.09231162364015, 187.26248682553363,
    189.45061542982353, 191.6567852154969, 193.8810841046109, 196.1236001616281,
    198.3844215931567,
  ];

  private static chromaticAdaptation(component: number): number {
    const af = Math.pow(Math.abs(component), 0.42);
    return (signum(component) * 400.0 * af) / (af + 27.13);
  }

  private static inverseChromaticAdaptation(adapted: number): number {
    const adaptedAbs = Math.abs(adapted);
    const base = Math.max(0, (27.13 * adaptedAbs) / (400.0 - adaptedAbs));
    return signum(adapted) * Math.pow(base, 1.0 / 0.42);
  }

  private static hueOf(linrgb: readonly [number, number, number]): number {
    const scaledDiscount = matrixMultiply(linrgb, HctSolver.SCALED_DISCOUNT_FROM_LINRGB);
    const rA = HctSolver.chromaticAdaptation(scaledDiscount[0]);
    const gA = HctSolver.chromaticAdaptation(scaledDiscount[1]);
    const bA = HctSolver.chromaticAdaptation(scaledDiscount[2]);
    const a = (11.0 * rA - 12.0 * gA + bA) / 11.0;
    const b = (rA + gA - 2.0 * bA) / 9.0;
    return Math.atan2(b, a);
  }

  private static areInCyclicOrder(a: number, b: number, c: number): boolean {
    const deltaAB = sanitizeDegreesDouble(b - a);
    const deltaAC = sanitizeDegreesDouble(c - a);
    return deltaAB < deltaAC;
  }

  private static intercept(source: number, mid: number, target: number): number {
    return (mid - source) / (target - source);
  }

  private static lerpPoint(
    source: readonly [number, number, number],
    t: number,
    target: readonly [number, number, number]
  ): [number, number, number] {
    return [
      source[0] + (target[0] - source[0]) * t,
      source[1] + (target[1] - source[1]) * t,
      source[2] + (target[2] - source[2]) * t,
    ];
  }

  private static setCoordinate(
    source: readonly [number, number, number],
    coordinate: number,
    target: readonly [number, number, number],
    axis: number
  ): [number, number, number] {
    const t = HctSolver.intercept(source[axis], coordinate, target[axis]);
    return HctSolver.lerpPoint(source, t, target);
  }

  private static isBounded(x: number): boolean {
    return 0.0 <= x && x <= 100.0;
  }

  private static nthVertex(y: number, n: number): [number, number, number] {
    const kR = HctSolver.Y_FROM_LINRGB[0];
    const kG = HctSolver.Y_FROM_LINRGB[1];
    const kB = HctSolver.Y_FROM_LINRGB[2];
    const coordA = n % 4 <= 1 ? 0.0 : 100.0;
    const coordB = n % 2 === 0 ? 0.0 : 100.0;
    if (n < 4) {
      const g = coordA;
      const b = coordB;
      const r = (y - g * kG - b * kB) / kR;
      return HctSolver.isBounded(r) ? [r, g, b] : [-1, -1, -1];
    }
    if (n < 8) {
      const b = coordA;
      const r = coordB;
      const g = (y - r * kR - b * kB) / kG;
      return HctSolver.isBounded(g) ? [r, g, b] : [-1, -1, -1];
    }
    const r = coordA;
    const g = coordB;
    const b = (y - r * kR - g * kG) / kB;
    return HctSolver.isBounded(b) ? [r, g, b] : [-1, -1, -1];
  }

  private static bisectToSegment(y: number, targetHue: number): [[number, number, number], [number, number, number]] {
    let left: [number, number, number] = [-1, -1, -1];
    let right: [number, number, number] = [-1, -1, -1];
    let leftHue = 0;
    let rightHue = 0;
    let initialized = false;
    let uncut = true;
    for (let n = 0; n < 12; n++) {
      const vertex = HctSolver.nthVertex(y, n);
      if (vertex[0] < 0) continue;
      const hue = HctSolver.hueOf(vertex);
      if (!initialized) {
        left = vertex;
        right = vertex;
        leftHue = hue;
        rightHue = hue;
        initialized = true;
        continue;
      }
      if (uncut || HctSolver.areInCyclicOrder(leftHue, hue, rightHue)) {
        uncut = false;
        if (HctSolver.areInCyclicOrder(leftHue, targetHue, hue)) {
          right = vertex;
          rightHue = hue;
        } else {
          left = vertex;
          leftHue = hue;
        }
      }
    }
    return [left, right];
  }

  private static midpoint(a: readonly [number, number, number], b: readonly [number, number, number]): [number, number, number] {
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  }

  private static criticalPlaneBelow(x: number): number {
    return Math.floor(x - 0.5);
  }

  private static criticalPlaneAbove(x: number): number {
    return Math.ceil(x - 0.5);
  }

  private static bisectToLimit(y: number, targetHue: number): [number, number, number] {
    const segment = HctSolver.bisectToSegment(y, targetHue);
    let left = segment[0];
    let leftHue = HctSolver.hueOf(left);
    let right = segment[1];
    for (let axis = 0; axis < 3; axis++) {
      if (left[axis] !== right[axis]) {
        let lPlane = -1;
        let rPlane = 255;
        if (left[axis] < right[axis]) {
          lPlane = HctSolver.criticalPlaneBelow(delinearized(left[axis]));
          rPlane = HctSolver.criticalPlaneAbove(delinearized(right[axis]));
        } else {
          lPlane = HctSolver.criticalPlaneAbove(delinearized(left[axis]));
          rPlane = HctSolver.criticalPlaneBelow(delinearized(right[axis]));
        }
        for (let i = 0; i < 8; i++) {
          if (Math.abs(rPlane - lPlane) <= 1) break;
          const mPlane = Math.floor((lPlane + rPlane) / 2.0);
          const midPlaneCoordinate = HctSolver.CRITICAL_PLANES[mPlane];
          const mid = HctSolver.setCoordinate(left, midPlaneCoordinate, right, axis);
          const midHue = HctSolver.hueOf(mid);
          if (HctSolver.areInCyclicOrder(leftHue, targetHue, midHue)) {
            right = mid;
            rPlane = mPlane;
          } else {
            left = mid;
            leftHue = midHue;
            lPlane = mPlane;
          }
        }
      }
    }
    return HctSolver.midpoint(left, right);
  }

  private static trueDelinearized(rgbComponent: number): number {
    const normalized = rgbComponent / 100.0;
    let d = 0.0;
    if (normalized <= 0.0031308) {
      d = normalized * 12.92;
    } else {
      d = 1.055 * Math.pow(normalized, 1.0 / 2.4) - 0.055;
    }
    return d * 255.0;
  }

  private static chromaticAdaptationY(linrgb: readonly [number, number, number]): number {
    const y =
      linrgb[0] * HctSolver.Y_FROM_LINRGB[0] +
      linrgb[1] * HctSolver.Y_FROM_LINRGB[1] +
      linrgb[2] * HctSolver.Y_FROM_LINRGB[2];
    return y;
  }

  private static findResultByJ(hueRadians: number, chroma: number, y: number): number {
    let j = Math.sqrt(y) * 11.0;
    const viewingConditions = ViewingConditions.DEFAULT;
    const tInnerCoeff = 1.0 / Math.pow(1.64 - Math.pow(0.29, viewingConditions.n), 0.73);
    const eHue = 0.25 * (Math.cos(hueRadians + 2.0) + 3.8);
    const p1 = eHue * (50000.0 / 13.0) * viewingConditions.nc * viewingConditions.ncb;
    const hSin = Math.sin(hueRadians);
    const hCos = Math.cos(hueRadians);

    for (let iterationRound = 0; iterationRound < 5; iterationRound++) {
      const jNormalized = j / 100.0;
      const alpha = chroma === 0.0 || j === 0.0 ? 0.0 : chroma / Math.sqrt(jNormalized);
      const t = Math.pow(alpha * tInnerCoeff, 1.0 / 0.9);
      const ac = viewingConditions.aw * Math.pow(jNormalized, 1.0 / viewingConditions.c / viewingConditions.z);
      const p2 = ac / viewingConditions.nbb;
      const gamma = (23.0 * (p2 + 0.305) * t) / (23.0 * p1 + 11.0 * t * hCos + 108.0 * t * hSin);
      const a = gamma * hCos;
      const b = gamma * hSin;
      const rA = (460.0 * p2 + 451.0 * a + 288.0 * b) / 1403.0;
      const gA = (460.0 * p2 - 891.0 * a - 261.0 * b) / 1403.0;
      const bA = (460.0 * p2 - 220.0 * a - 6300.0 * b) / 1403.0;
      const rCScaled = HctSolver.inverseChromaticAdaptation(rA);
      const gCScaled = HctSolver.inverseChromaticAdaptation(gA);
      const bCScaled = HctSolver.inverseChromaticAdaptation(bA);
      const linrgb = matrixMultiply([rCScaled, gCScaled, bCScaled], HctSolver.LINRGB_FROM_SCALED_DISCOUNT);
      if (linrgb[0] < 0 || linrgb[1] < 0 || linrgb[2] < 0) return 0;
      const kR = HctSolver.Y_FROM_LINRGB[0];
      const kG = HctSolver.Y_FROM_LINRGB[1];
      const kB = HctSolver.Y_FROM_LINRGB[2];
      const fnj = kR * linrgb[0] + kG * linrgb[1] + kB * linrgb[2];
      if (fnj <= 0) return 0;
      if (iterationRound === 4 || Math.abs(fnj - y) < 0.002) {
        if (linrgb[0] > 100.01 || linrgb[1] > 100.01 || linrgb[2] > 100.01) return 0;
        return argbFromLinrgb(linrgb);
      }
      j = j - ((fnj - y) * j) / (2.0 * fnj);
    }
    return 0;
  }

  static solveToInt(hueDegrees: number, chroma: number, lstar: number): number {
    if (chroma < 0.0001 || lstar < 0.0001 || lstar > 99.9999) {
      return argbFromLstar(lstar);
    }
    const sanitized = sanitizeDegreesDouble(hueDegrees);
    const hueRadians = (sanitized / 180.0) * Math.PI;
    const y = yFromLstar(lstar);
    const exactAnswer = HctSolver.findResultByJ(hueRadians, chroma, y);
    if (exactAnswer !== 0) {
      return exactAnswer;
    }
    const linrgb = HctSolver.bisectToLimit(y, hueRadians);
    return argbFromLinrgb(linrgb);
  }

  static solveToCam(hueDegrees: number, chroma: number, lstar: number): Cam16 {
    const argb = HctSolver.solveToInt(hueDegrees, chroma, lstar);
    return Cam16.fromInt(argb);
  }

  static isInGamut(hueDegrees: number, chroma: number, lstar: number): boolean {
    const argb = HctSolver.solveToInt(hueDegrees, chroma, lstar);
    const cam = Cam16.fromInt(argb);
    return Math.abs(cam.chroma - chroma) < 1.0 && Math.abs(lstarFromArgb(argb) - lstar) < 1.0;
  }

  static maxChroma(hueDegrees: number, lstar: number): number {
    if (lstar < 0.0001 || lstar > 99.9999) return 0;
    const hueRadians = (sanitizeDegreesDouble(hueDegrees) / 180.0) * Math.PI;
    const y = yFromLstar(lstar);
    const linrgb = HctSolver.bisectToLimit(y, hueRadians);
    const argb = argbFromLinrgb(linrgb);
    return Cam16.fromInt(argb).chroma;
  }

  static _unusedKeep?: (x: number) => number = HctSolver.trueDelinearized;
  static _unusedY?: (l: readonly [number, number, number]) => number = HctSolver.chromaticAdaptationY;
}

export class Hct {
  private _hue: number;
  private _chroma: number;
  private _tone: number;
  private _argb: number;

  private constructor(argb: number) {
    this._argb = argb >>> 0;
    const cam = Cam16.fromInt(this._argb);
    this._hue = cam.hue;
    this._chroma = cam.chroma;
    this._tone = lstarFromArgb(this._argb);
  }

  static from(hue: number, chroma: number, tone: number): Hct {
    const argb = HctSolver.solveToInt(hue, chroma, tone);
    return new Hct(argb);
  }

  static fromInt(argb: number): Hct {
    return new Hct(argb);
  }

  get hue(): number {
    return this._hue;
  }

  get chroma(): number {
    return this._chroma;
  }

  get tone(): number {
    return this._tone;
  }

  toInt(): number {
    return this._argb;
  }

  static solveToCam(hue: number, chroma: number, tone: number): Cam16 {
    return HctSolver.solveToCam(hue, chroma, tone);
  }

  static maxChroma(hue: number, tone: number): number {
    return HctSolver.maxChroma(hue, tone);
  }
}

export class DislikeAnalyzer {
  static isDisliked(hct: Hct): boolean {
    const huePasses = Math.round(hct.hue) >= 90.0 && Math.round(hct.hue) <= 111.0;
    const chromaPasses = Math.round(hct.chroma) > 16.0;
    const tonePasses = Math.round(hct.tone) < 65.0;
    return huePasses && chromaPasses && tonePasses;
  }

  static fixIfDisliked(hct: Hct): Hct {
    if (DislikeAnalyzer.isDisliked(hct)) {
      return Hct.from(hct.hue, hct.chroma, 70.0);
    }
    return hct;
  }
}

export class TonalPalette {
  readonly hue: number;
  readonly chroma: number;
  readonly keyColor: Hct;
  private readonly cache = new Map<number, number>();

  private constructor(hue: number, chroma: number, keyColor: Hct) {
    this.hue = hue;
    this.chroma = chroma;
    this.keyColor = keyColor;
  }

  static fromInt(argb: number): TonalPalette {
    const hct = Hct.fromInt(argb);
    return TonalPalette.fromHct(hct);
  }

  static fromHct(hct: Hct): TonalPalette {
    return new TonalPalette(hct.hue, hct.chroma, hct);
  }

  static fromHueAndChroma(hue: number, chroma: number): TonalPalette {
    const keyColor = new KeyColor(hue, chroma).create();
    return new TonalPalette(hue, chroma, keyColor);
  }

  tone(tone: number): number {
    const t = clampInt(0, 100, Math.round(tone));
    let argb = this.cache.get(t);
    if (argb === undefined) {
      argb = Hct.from(this.hue, this.chroma, t).toInt();
      this.cache.set(t, argb);
    }
    return argb;
  }

  getHct(tone: number): Hct {
    return Hct.fromInt(this.tone(tone));
  }
}

class KeyColor {
  private readonly hue: number;
  private readonly requestedChroma: number;
  private readonly chromaCache = new Map<number, number>();
  private static readonly MAX_CHROMA_VALUE = 200.0;

  constructor(hue: number, requestedChroma: number) {
    this.hue = hue;
    this.requestedChroma = requestedChroma;
  }

  create(): Hct {
    const pivotTone = 50;
    const toneStepSize = 1;
    const epsilon = 0.01;
    let lowerTone = 0;
    let upperTone = 100;
    while (lowerTone < upperTone) {
      const midTone = Math.floor((lowerTone + upperTone) / 2);
      const isAscending = this.maxChroma(midTone) < this.maxChroma(midTone + toneStepSize);
      const sufficientChroma = this.maxChroma(midTone) >= this.requestedChroma - epsilon;
      if (sufficientChroma) {
        if (Math.abs(lowerTone - pivotTone) < Math.abs(upperTone - pivotTone)) {
          upperTone = midTone;
        } else {
          if (lowerTone === midTone) {
            return Hct.from(this.hue, this.requestedChroma, lowerTone);
          }
          lowerTone = midTone;
        }
      } else {
        if (isAscending) {
          lowerTone = midTone + toneStepSize;
        } else {
          upperTone = midTone;
        }
      }
    }
    return Hct.from(this.hue, this.requestedChroma, lowerTone);
  }

  private maxChroma(tone: number): number {
    let cached = this.chromaCache.get(tone);
    if (cached === undefined) {
      cached = Hct.from(this.hue, KeyColor.MAX_CHROMA_VALUE, tone).chroma;
      this.chromaCache.set(tone, cached);
    }
    return cached;
  }
}
