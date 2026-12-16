// The story scene: the whole engagement from the client's side.
// One field of shapes and one warm light. The scene is a function of `t`; the page picks a stop.
//
//   t 0     the storm             unchanged from the site
//   t 1     slows, spreads, warms unchanged from the site
//   1→1.8   off your hands        the warm glow gathers into one light and goes into the cloud; the cloud lifts
//   1.8→3   order arrives         the light leads; shapes come down in a stream and lock into ruled pages, flaws and all
//   3→4     nothing gets past     the light rakes across; doubles, gaps, overwrites and strays show red
//   4→5     put right             the light visits each one: doubles come out, gaps are filled, overwrites turned back,
//                                 strays carried to where they belong; two it cannot decide alone stay lit amber
//   5→6     they ask you          the light carries those two up to the viewer and everything waits
//   6→7     it holds              they go back; one gleam crosses the whole surface; one pulse; daylight comes up
//   7→11    put to work           the pages bind into a book, which is shown doing what clean books are for:
//                                 matching the record, sending invoices and being paid, standing up reports,
//                                 and being ready for whoever asks for them
//   11→12   handed to you         the book closes and comes to rest in front of the viewer; the light settles beside it
import {
  WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, BoxGeometry, SphereGeometry, InstancedBufferGeometry, InstancedBufferAttribute,
  ShaderMaterial, Mesh, Vector2, Vector3, Matrix3, DoubleSide, LinearSRGBColorSpace, ColorManagement, AdditiveBlending, CustomBlending, OneFactor, OneMinusSrcAlphaFactor,
} from 'three';

ColorManagement.enabled = false;

const NIGHT = [0.05, 0.056, 0.072];
const MORNING = [0.95, 0.89, 0.81];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const bump = (a, b, x) => Math.sin(Math.PI * clamp((x - a) / (b - a)));

let _s = 20190701;
const rnd = () => ((_s = (_s * 16807) % 2147483647) / 2147483647);

// where each use of the book starts and ends
export const USES = [[7.75, 8.55], [8.55, 9.4], [9.4, 10.25], [10.25, 11.0]];
// seconds each stretch of t takes when a stop plays through it: [from, to, seconds]
const PACE = [
  [0, 1, 3.2], [1, 2, 3.4], [2, 3, 4.2], [3, 4, 4.0], [4, 5, 7.5], [5, 6, 3.0], [6, 7, 5.0], [7, USES[0][0], 2.3],
  [USES[0][0], USES[0][1], 4.2], [USES[1][0], USES[1][1], 3.2], [USES[2][0], USES[2][1], 3.2], [USES[3][0], USES[3][1], 3.2], [11, 12, 4.4],
];
export const FRAMES = [
  [0.5, 'the storm'], [1.12, 'slows, spreads, warms'], [1.8, 'it’s off your hands'], [3.02, 'order arrives'],
  [4.02, 'nothing gets past'], [5.02, 'put right'], [6.02, 'they ask you'], [7.02, 'it holds'],
  [USES[0][0] + 0.02, 'bound together'], [USES[1][0], 'matches the record'], [USES[2][0], 'invoices out, money in'],
  [USES[3][0], 'reports that stand up'], [11.02, 'ready for whoever asks'], [99, 'handed to you'],
];

// ---------------------------------------------------------------------------
// shaders
// ---------------------------------------------------------------------------
const SHARED = /* glsl */`
uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar; uniform vec3 uCam;
uniform vec3 uTile;   // width, height, depth
uniform float uBand;  // where the gleam is, along (x + z/2)
uniform float uDay; uniform float uDayG;
uniform vec3 uSun; uniform vec3 uSunC; uniform vec3 uAmb;
uniform vec3 uLight; uniform float uLightI; uniform float uLightR;
const vec3 WARM = vec3(1., .72, .44);
const float PI = 3.14159265;
float ss(float x){ x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
float eq(float a, float b){ return 1. - step(.5, abs(a - b)); }
float fogAmt(vec3 w){ return smoothstep(uFogNear, uFogFar, length(w - uCam)); }
float bandGlow(vec3 w, float width){ float d = (w.x + w.z * .5 - uBand) / width; return exp(-d * d); }
float lightAtt(vec3 w){ vec3 d = uLight - w; float q = 1. + dot(d, d) / (uLightR * uLightR); return uLightI / (q * sqrt(q)); }
`;

// what the light has found, and what it has put right (shared by the pieces and their marks)
const STATE = /* glsl */`
uniform float uRakeX; uniform float uFixC; uniform float uAsk; uniform float uAns;
float foundAt(float x){ return smoothstep(-.4, .2, uRakeX - x); }
float fixOf(float idx, float st){ return clamp((uFixC - idx - .3 - st * .15) / .55, 0., 1.); }
float askOf(float idx){ return clamp((uFixC - idx - .3) / .4, 0., 1.); }
`;

const TILE_VS = /* glsl */`
attribute vec2 aG;    // its place
attribute vec2 aOT;   // when it comes down, and its tone
attribute vec4 aErr;  // kind (1 overwritten, 2 double, 3 missing, 4 stray, 5 question), turn in the fix pass, where the rake finds it, stagger or which question
attribute vec2 aAlt;  // where a stray first lands
attribute vec3 aB;    // its page: centre x, centre z, number
attribute vec4 aRnd;
uniform float uStorm; uniform float uStill; uniform float uLift; uniform float uLevel; uniform float uFile; uniform float uPulse; uniform float uRowZ;
uniform vec3 uHold[2]; uniform mat3 uHoldRot; uniform float uHoldS;
uniform vec4 uPg;     // page width and depth in cells, pitch, number of pages
uniform vec3 uBook; uniform float uStep; uniform vec3 uTray[3];
uniform float uPack; uniform float uInv; uniform float uRep; uniform float uGive; uniform float uCover;
uniform float uFk; uniform float uTr; uniform float uFly; uniform float uZip; uniform float uTwin; uniform vec3 uGate[3];
${SHARED}
${STATE}
varying vec3 vN; varying vec3 vW; varying vec4 vA; varying float vAmb; varying vec3 vL; varying float vH; varying float vTw;
// ---- the pages in flight: the same pieces as the storm, flying on purpose ----
vec3 pathA(float s){ return vec3(-6.5 + 13. * s, 2.6 + 3.2 * sin(PI * s), -2.4 + 2. * sin(2. * PI * s)); }
float colH(float j){ return 1.5 + 6.2 * pow(j / 6., 1.25) + .45 * sin(j * 2.4); }
// shape k: 0 and 5 are the book; 1 two strands closing into one; 2 a loop out and back; 3 standing columns; 4 three streams
vec3 form(float k, vec3 home, vec4 r, out float gold, out float vis){
  gold = 0.; vis = 1.;
  vec3 c = vec3(r.y - .5, r.z - .5, r.x - .5);
  if (k < .5 || k > 4.5) {
    if (uTwin > .5) return vec3(12., 9., -22.) + c * 7.;   // the record arrives from far off
    return home;
  }
  if (k < 1.5) {
    // matches the record: two strands wound round each other; the light runs along them and closes them into one
    float s = r.w;
    float f = uZip * 1.3 - .15;
    float zip = 1. - smoothstep(f - .09, f + .09, s);
    float ph = s * 31.4 - uFly * .7 + uTwin * PI * (1. - zip);
    float rad = .26 + 1.2 * (1. - zip);
    gold = exp(-pow((s - f) / .05, 2.));
    vis = 1. - uTwin * zip;
    return pathA(s) + rad * vec3(0., cos(ph), sin(ph)) + c * .45;
  }
  if (k < 2.5) {
    // invoices out, money in: a figure of eight through the book; pale on the way out, gold on the way home
    float ph = 6.2832 * fract(r.w + uFly * .045);
    float sn = sin(ph), cs = cos(ph);
    gold = smoothstep(.05, .4, -sin(2. * ph));
    return vec3(5.5 * sn + .3, 2.7 + 4.2 * sn * cs, -.6 + 1.6 * sn * cs - .8 * sn * sn) + c * .9;
  }
  if (k < 3.5) {
    // reports: seven columns, each taller than the last, every piece still rising inside its column
    float tot = 0.;
    for (int j = 0; j < 7; j++) tot += colH(float(j));
    float pick = r.w * tot; float acc = 0.; float x = 0.; float H = 1.;
    for (int j = 0; j < 7; j++) { float hh = colH(float(j)); if (pick >= acc && pick < acc + hh) { x = -5.4 + 1.8 * float(j); H = hh; } acc += hh; }
    float yy = fract(r.x * 7.31 + uFly * .22 / H);
    vis = smoothstep(0., .05, yy) * smoothstep(1., .95, yy);
    return vec3(x + c.x * 1.1, .2 + yy * H, -2.2 + c.y * 1.1);
  }
  // ready for whoever asks: three streams arc out from the book, each through its own gate
  float i = floor(r.w * 3.); float u = fract(r.w * 3. + uFly * .05);
  vec3 g = i < .5 ? uGate[0] : (i < 1.5 ? uGate[1] : uGate[2]);
  vis = smoothstep(0., .06, u) * smoothstep(1., .9, u);
  float uu = u * 1.12;
  vec3 p = mix(uBook + vec3(0., .8, 0.), g, uu); p.y += sin(PI * min(uu, 1.)) * 4.2;
  return p + c * mix(1.1, .7, u);
}
mat3 rotAxis(vec3 a, float t){ float c = cos(t), s = sin(t), o = 1. - c;
  return mat3(o*a.x*a.x + c, o*a.x*a.y + a.z*s, o*a.z*a.x - a.y*s,
              o*a.x*a.y - a.z*s, o*a.y*a.y + c, o*a.y*a.z + a.x*s,
              o*a.z*a.x + a.y*s, o*a.y*a.z - a.x*s, o*a.z*a.z + c); }
void main(){
  float kind = aErr.x;
  float isFlip = eq(kind, 1.), isDup = eq(kind, 2.), isMiss = eq(kind, 3.), isMove = eq(kind, 4.), isQ = eq(kind, 5.);
  float isE = step(.5, kind);
  vec3 G = vec3(aG.x, 0., aG.y);
  vec3 Gw = mix(G, vec3(aAlt.x, 0., aAlt.y), isMove);

  // the storm: a funnel, faster toward the middle, swaying as it climbs (as on the site)
  float h = aRnd.x;
  float y = .8 + pow(h, 1.25) * 13.;
  float rad = (.7 + 5.8 * pow(aRnd.y, .65)) * (.3 + h);
  float ang = aRnd.z * 6.2832 + uStorm * (2.2 / (.6 + rad * .4));
  vec3 S = vec3(cos(ang) * rad, y + sin(uStorm * .8 + aRnd.w * 31.) * .3, sin(ang) * rad);
  S.xz += vec2(sin(y * .45 + uStorm * .35), cos(y * .38 + uStorm * .3)) * (1.1 * h);
  S.xz *= 1. + .3 * uStill;
  S.y = mix(S.y, S.y * .82 + 1.1, uStill) + 2.2 * uLift;   // the light takes the weight: the cloud lifts
  vec3 axis = normalize(aRnd.yzx - .5 + 1e-3);

  // order arrives: each shape comes down through the stream above its row, then to its own place
  float f = clamp((uFile - aOT.x) / .18, 0., 1.);
  float e = f * f * (3. - 2. * f);
  vec3 M = vec3(Gw.x + (aRnd.x - .5) * 1.1, 1.9 + 1.9 * aRnd.y, sign(Gw.z) * uRowZ * .7 + (aRnd.w - .5) * 1.3);
  vec3 P = mix(mix(S, M, e), mix(M, Gw, e), e);
  float sc = mix(2.6, 1., e);

  // what is wrong with it, and how the light puts it right
  float st = aErr.w * (1. - isQ); float qi = aErr.w;
  float found = isE * e * foundAt(aErr.z);
  float g = isE * (1. - isQ) * fixOf(aErr.y, st);
  float gs = g * g * (3. - 2. * g);
  float qa = isQ * askOf(aErr.y);
  float live = 1. - isQ * uAns;
  float rise = sin(PI * g);
  float flipLike = isFlip + isQ;
  // overwritten: sits proud and the wrong way up; it lifts, turns over, sets flush
  P.y += flipLike * live * e * .03 * (1. - smoothstep(.8, 1., g)) + isFlip * rise * (.35 + .3 * aRnd.z);
  // a double: lying on top of the real one, askew; it goes into the light
  P.y += isDup * e * uTile.y * 1.4;
  P = mix(P, uLight, isDup * gs);
  // a stray: lying in the aisle; it is carried to where it belongs
  P = mix(P, G, isMove * gs); P.y += isMove * sin(PI * gs) * .7;
  // missing: nothing there until it comes out of the light
  P = mix(P, mix(uLight, G, gs), isMiss);
  sc *= (1. - isDup * gs) * mix(1., step(.001, g) * min(1., g * 4.), isMiss);
  vec3 hax = vec3(cos(aRnd.z * 6.2832), 0., sin(aRnd.z * 6.2832));
  float tilt = flipLike * live * e * mix(.3, PI, smoothstep(0., 1., g));
  float yaw = (isDup + isMove) * e * (aRnd.x - .5) * 1.1 * (1. - gs);
  float spin = mod(aRnd.w * 40. + uStorm * (1.5 + 3. * aRnd.y), 6.2832) * (1. - e) * (1. - uLevel);
  mat3 Rm = rotAxis(hax, tilt) * rotAxis(vec3(0., 1., 0.), yaw) * rotAxis(axis, spin);
  P.y += uPulse * .05 * e;

  // the two only the client can answer: carried up to the viewer, held, then put back
  float k = isQ * uAsk;
  vec3 H = qi < 1.5 ? uHold[0] : uHold[1];
  P = mix(P, H, k);
  P.y += sin(PI * k) * .45;
  Rm = mat3(normalize(mix(Rm[0], uHoldRot[0], k)), normalize(mix(Rm[1], uHoldRot[1], k)), normalize(mix(Rm[2], uHoldRot[2], k)));
  sc *= 1. + k * uHoldS + isFlip * rise * 1.1 + found * (1. - step(.999, g)) * .5 * (1. - k) * (1. - isMiss);

  // ---- after daylight: the pages bind into a book ----
  float b = aB.z; vec2 loc = aG - aB.xy;
  float lc = floor(loc.x / uPg.z + (uPg.x - 1.) * .5 + .5); float lr = floor(loc.y / uPg.z + (uPg.y - 1.) * .5 + .5);
  float top = step(uPg.w - 1.5, b);
  float pe = ss((uPack - b * .06) / .4);
  vec3 dest = uBook + vec3(0., b * uStep, 0.);
  P += (dest - vec3(aB.x, 0., aB.y)) * pe; P.y += sin(PI * pe) * (1.1 + b * .1);
  // ready for whoever asks: the top three pages go out to three waiting places
  float gi = uPg.w - 1. - b;
  float ge = step(gi, 2.5) * ss((uGive - gi * .2) / .55);
  vec3 tray = gi < .5 ? uTray[0] : (gi < 1.5 ? uTray[1] : uTray[2]);
  P += (tray - dest) * ge; P.y += sin(PI * ge) * 1.5;
  // invoices: three slips leave the top page, and come back warm
  float band = floor(lr / 5.);
  float sj = band == 1. ? 0. : (band == 3. ? 1. : (band == 5. ? 2. : -1.));
  float isS = top * step(-.5, sj);
  float p = clamp((uInv - sj * .15) / .6, 0., 1.);
  P += isS * sin(PI * p) * vec3(13., 2.2, -11.);
  float pay = isS * smoothstep(.5, .6, p) * (1. - smoothstep(0., .09, uInv - sj * .15 - .6));
  // reports: columns stand up out of the top page
  float nb = floor((uPg.x - 2.) / 5.); float j = max(floor((lc - 2.) / 5.), 0.);
  float inb = top * step(1.5, lc) * step(j, nb - .5) * step(mod(lc - 2., 5.), 3.5) * step(uPg.y * .28, lr) * step(lr, uPg.y * .87);
  float hj = .45 + 1.25 * pow(j / max(nb - 1., 1.), 1.15) + .16 * sin(j * 2.4);
  float bar = inb * hj * ss((uRep * 1.35 - j * .06) / .35) * (1. - smoothstep(.86, 1., uRep));
  float solid = step(.01, bar);

  // the upper pages take flight (the lower ones stay put, so the book is always there to come home to)
  float fp = step(2.5, b) * (1. - isDup);
  float gold = 0.; float fw = 0.;
  if (fp > .5 && (uFk > .5 || uTr > 0.)) {
    float ga, gb, va, vb;
    vec3 Fa = form(uFk, P, aRnd, ga, va); vec3 Fb = form(uFk + 1., P, aRnd, gb, vb);
    float et = ss(uTr * 1.5 - aRnd.x * .5);
    float ina = (uFk > .5 && uFk < 4.5) ? 1. : 0.; float inb = (uFk + 1. < 4.5) ? 1. : 0.;
    fw = mix(ina, inb, et);
    float a2 = aRnd.z * 6.2832;
    P = mix(Fa, Fb, et) + sin(PI * et) * vec3(cos(a2), .5, sin(a2)) * 1.6;   // the flock opens out as it turns from one shape to the next
    gold = mix(ga, gb, et) * fw;
    float tw = uFk < .5 ? et : (uFk < 1.5 ? 1. - et : 0.);                   // the record's strand exists only while it is being matched
    sc *= mix(1., mix(va, vb, et), max(fw, uTwin)) * mix(1., tw, uTwin);
    Rm = rotAxis(axis, (aRnd.w * 40. + uFly * (.5 + 1.1 * aRnd.y)) * max(fw, uTwin)) * Rm;
    sc *= 1. + 1.3 * max(fw, uTwin);
  } else {
    sc *= 1. - uTwin;
  }

  vec3 dim = vec3(mix(uTile.x, uPg.z, solid), uTile.y + bar, mix(uTile.z, uPg.z, solid));
  vec3 w = P + Rm * (position * dim * sc);
  w.y += dim.y * .5 * e * (1. - k) * (1. - fw) * (1. - uTwin);

  vec3 white = vec3(.985, .975, .955), ink = vec3(.12, .12, .115);
  float wrong = flipLike * live * (1. - step(.5, g));
  float tone = mix(aOT.y, 1. - aOT.y, wrong);
  tone = mix(tone, 0., solid);
  // the book closes: a dark cover with a pale label
  float label = step(uPg.x * .26, lc) * step(lc, uPg.x * .74) * step(uPg.y * .2, lr) * step(lr, uPg.y * .34);
  tone = mix(tone, 1. - label, top * ss(uCover * 1.4 - (lc / uPg.x) * .4));
  vec3 alb = mix(white, ink, tone);
  float red = found * (1. - smoothstep(.35, .8, g)) * (1. - qa);

  vW = w; vN = Rm * normal; vA = vec4(alb, red); vAmb = max(max(qa * e * (1. - uAns), pay), gold); vTw = uTwin;
  vL = vec3(position.xz, k * step(.5, abs(normal.y)));
  vH = (position.y + .5) * bar;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

const TILE_FS = /* glsl */`
uniform float uWarm; uniform float uBeat; uniform float uPulse; uniform float uGlowUp;
${SHARED}
varying vec3 vN; varying vec3 vW; varying vec4 vA; varying float vAmb; varying vec3 vL; varying float vH; varying float vTw;
void main(){
  vec3 n = normalize(vN); vec3 v = normalize(uCam - vW);
  vec3 alb = mix(vA.rgb, vec3(.2, .4, 1.), vTw);
  // night: one cold light from above, the warm wash of the call, then the one warm light that does the work
  vec3 night = alb * (vec3(.04, .05, .075) + vec3(.4, .5, .74) * max(dot(n, normalize(vec3(-.35, .8, .5))), 0.));
  night += alb * WARM * uWarm * .8 * max(dot(n, normalize(vec3(-.7, .3, .65))), 0.);
  vec3 Ld = normalize(uLight - vW);
  night += alb * WARM * lightAtt(vW) * (.3 + .7 * max(dot(n, Ld), 0.));
  night += pow(1. - max(dot(n, v), 0.), 3.) * vec3(.09, .12, .2);
  vec3 dayc = alb * (uAmb + uSunC * max(dot(n, normalize(uSun)), 0.));
  dayc *= 1. - .16 * step(.001, vH) * (1. - smoothstep(0., .45, vH)) - .1 * step(.001, vH) * (1. - abs(n.y));
  vec3 col = mix(night, dayc, uDay);
  col += vec3(1., .86, .6) * (bandGlow(vW, .55) * .9 + uPulse * .2 + uGlowUp * .22);
  col = mix(col, vec3(1.25, .2, .08), vA.a * .92);
  col = mix(col, vec3(1.3, .8, .26), vAmb * (.42 + .2 * uBeat));
  // held up to the viewer: a pale face with a few ruled lines and a lit edge
  vec2 q = abs(vL.xy);
  float edge = smoothstep(.39, .5, max(q.x, q.y));
  float rule = (1. - smoothstep(.025, .06, abs(q.y - .2))) + (1. - smoothstep(.025, .06, q.y));
  vec3 face = mix(vec3(1.0, .965, .9), vec3(.3, .25, .2), min(rule, 1.) * step(q.x, .33) * .7);
  face = mix(face, vec3(1.5, .98, .4), edge * (.7 + .3 * uBeat));
  col = mix(col, face, vL.z);
  gl_FragColor = vec4(mix(col, uFog, fogAmt(vW)), 1.);
}`;

const GROUND_VS = /* glsl */`
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GROUND_FS = /* glsl */`
uniform float uWarm; uniform float uSeated; uniform vec2 uField; uniform float uPack;
${SHARED}
varying vec3 vW;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
void main(){
  vec2 p = vW.xz;
  float inside = step(abs(p.x), uField.x + .05) * step(abs(p.y), uField.y + .05) * uSeated * (1. - ss(uPack * 1.4));
  vec3 night = vec3(.045, .05, .066) + vec3(.035, .045, .075) * exp(-dot(p, p) / 90.);
  night += vec3(.16, .1, .05) * uWarm * exp(-dot(p + vec2(5., -4.), p + vec2(5., -4.)) / 60.);
  night *= mix(1., .6, inside);
  night += WARM * vec3(.5, .46, .4) * lightAtt(vW) * .55;
  vec3 dayc = vec3(.905, .884, .846) * (.975 + .03 * (noise(p * 5.) * .6 + noise(p * 21.) * .4));
  dayc *= (uAmb + uSunC * normalize(uSun).y) * mix(1., .8, inside);
  vec3 col = mix(night, dayc, uDayG);
  col += vec3(1., .8, .5) * bandGlow(vW, .6) * .4;
  gl_FragColor = vec4(mix(col, uFog, fogAmt(vW)), 1.);
}`;

// a soft glow under each thing that is wrong
const GLOW_VS = /* glsl */`
attribute vec4 aM;  // centre x, centre z, half width, half depth
attribute vec3 aE;  // kind, turn in the fix pass, where the rake finds it
${SHARED}
${STATE}
varying vec2 vUv; varying vec3 vC; varying float vF;
void main(){
  float isQ = eq(aE.x, 5.);
  float g = (1. - isQ) * fixOf(aE.y, 0.); float qa = isQ * askOf(aE.y);
  float red = foundAt(aE.z) * (1. - smoothstep(.15, .7, g)) * (1. - qa);
  float amb = qa * (1. - uAsk) * (1. - uAns);
  vC = vec3(1., .16, .05) * red * .7 + vec3(1., .66, .2) * amb * .7;
  vUv = position.xy * 2.;
  vec3 w = vec3(aM.x + position.x * (aM.z * 2. + 1.3), .05, aM.y + position.y * (aM.w * 2. + 1.3));
  vF = 1. - fogAmt(w);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;
const GLOW_FS = /* glsl */`
varying vec2 vUv; varying vec3 vC; varying float vF;
void main(){ float a = exp(-dot(vUv, vUv) * 5.) - .0067; gl_FragColor = vec4(vC * max(a, 0.) * vF, 1.); }`;

// an outlined sheet: the record the book is checked against, and the places waiting for a page
const GHOST_VS = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const GHOST_FS = /* glsl */`
uniform vec3 uCol; uniform float uA; uniform float uLines; uniform float uRows; uniform float uPitch; uniform vec2 uSize;
varying vec2 vUv;
void main(){
  float bx = min(min(vUv.x, 1. - vUv.x) * uSize.x, min(vUv.y, 1. - vUv.y) * uSize.y);
  float border = 1. - smoothstep(.05, .08, bx);
  float lr = ((1. - vUv.y) * uSize.y - .05) / uPitch; float row = floor(lr);
  float line = (row < 2. || mod(row, 5.) > 3.5) ? 1. : 0.;
  line *= step(0., lr) * step(lr, uRows);
  line *= step(.14, fract(lr)) * step(fract(lr), .86) * step(.1, bx);
  float a = max(border, line * uLines) * uA;
  gl_FragColor = vec4(uCol * a, a);
}`;

const ORB_VS = /* glsl */`
varying vec3 vN; varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const ORB_FS = /* glsl */`
uniform vec3 uCore; uniform vec3 uEdge; uniform vec3 uCam;
varying vec3 vN; varying vec3 vW;
void main(){ float f = pow(1. - max(dot(normalize(vN), normalize(uCam - vW)), 0.), 1.6); gl_FragColor = vec4(mix(uCore, uEdge, f), 1.); }`;
const HALO_VS = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const HALO_FS = /* glsl */`
uniform vec3 uCol; uniform float uGain; uniform float uOpacity;
varying vec2 vUv;
void main(){ float a = max(exp(-dot(vUv, vUv) * 4.6) - .01, 0.); gl_FragColor = vec4(uCol * a * uGain, a * uOpacity); }`;

// ---------------------------------------------------------------------------
// camera path: [t, position, look-at]
// ---------------------------------------------------------------------------
const KEYS = [
  [0.0, [0.0, 3.0, 21.5], [0.6, 6.8, 0.0]],
  [1.0, [4.5, 7.4, 17.0], [0.4, 6.0, 0.0]],
  [1.8, [0.5, 5.2, 25.5], [0.0, 4.6, 0.0]],
  [2.4, [-1.5, 4.0, 19.0], [0.0, 2.6, -0.5]],
  [3.0, [-2.2, 3.6, 10.6], [0.4, 0.0, -0.8]],
  [3.55, [-0.6, 2.2, 9.0], [0.4, 0.1, -0.3]],
  [4.0, [0.6, 7.6, 13.8], [0.4, 0.0, 1.0]],
  [5.0, [-1.4, 2.8, 9.6], [-0.3, 0.1, 0.4]],
  [6.0, [0.3, 2.1, 8.8], [0.3, 0.5, 0.0]],
  [7.0, [-1.0, 6.6, 15.0], [0.0, 0.0, -0.6]],
  [7.75, [3.7, 4.6, 9.0], [-0.6, 0.5, 0.3]],
  [8.55, [3.8, 4.3, 8.4], [0.2, 0.5, 0.3]],
  [9.4, [5.4, 4.2, 9.8], [1.8, 0.6, -0.6]],
  [10.25, [3.6, 3.4, 8.8], [0.2, 0.9, 0.2]],
  [11.0, [10.4, 12.0, 21.5], [9.0, 0.0, 0.6]],
  [12.0, [1.8, 3.4, 9.8], [-0.1, 0.3, 1.5]],
];
const KEYS_FLY = KEYS.filter((k) => k[0] <= 7.75).concat([
  [8.15, [1.5, 2.4, 20.5], [0.2, 4.0, -2.0]],
  [8.55, [0.2, 2.6, 21.0], [0.0, 3.8, -1.6]],
  [9.0, [-2.6, 3.0, 21.0], [0.0, 2.9, -0.4]],
  [9.4, [-3.6, 3.2, 20.5], [0.0, 2.9, -0.4]],
  [9.85, [2.8, 1.7, 18.5], [0.2, 4.3, -2.0]],
  [10.25, [4.0, 1.8, 18.0], [0.3, 4.5, -2.0]],
  [10.7, [4.2, 6.6, 17.0], [0.2, 2.3, -4.5]],
  [11.0, [5.0, 7.0, 17.0], [0.2, 2.3, -4.5]],
  [12.0, [1.8, 3.4, 9.8], [-0.1, 0.3, 1.5]],
]);
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t; const t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
function pathAt(k, t, which) {
  t = clamp(t, k[0][0], k[k.length - 1][0]);
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const u = (t - k[i][0]) / (k[i + 1][0] - k[i][0]);
  const g = (j) => k[clamp(j, 0, k.length - 1)][which];
  const a = g(i - 1); const b = g(i); const c = g(i + 1); const d = g(i + 2);
  return [0, 1, 2].map((ax) => catmull(a[ax], b[ax], c[ax], d[ax], u));
}
// piecewise value with eased steps between keys
function keyed(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t <= keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], sstep(keys[i][0], keys[i + 1][0], t));
  }
  return keys[keys.length - 1][1];
}

// ---------------------------------------------------------------------------
export async function initWorld({ canvas, stage, onState }) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const narrow = innerWidth / innerHeight < 1;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  const dprCap = small ? 1.5 : 1.75;

  // the surface: 5 × 2 ruled pages with aisles between them
  const NX = 5; const NZ = 2; const NB = NX * NZ;
  const BW = small ? 23 : 38; const BH = small ? 28 : 46; const AX = small ? 3 : 5; const AZ = small ? 4 : 6;
  const C = NX * BW + (NX - 1) * AX; const R = NZ * BH + (NZ - 1) * AZ;
  const W = 21; const PX = W / C; const D = R * PX;
  const XR = W / 2 + 1;
  const rowZ = ((BH + AZ) / 2) * PX;
  const gx = (col) => (col - (C - 1) / 2) * PX; const gz = (row) => (row - (R - 1) / 2) * PX;
  const isInk = (lr) => lr < 2 || lr % 5 === 4;
  const pageC = (bx, bz) => [gx(bx * (BW + AX) + (BW - 1) / 2), gz(bz * (BH + AZ) + (BH - 1) / 2)];
  const pageNo = (bx, bz) => (bz === 0 ? bx : NB - 1 - bx);   // the order the light laid them down; the last is the top of the book
  const sz = small ? 0.7 : 1;                                // cluster sizes follow the grid

  // ---- what is wrong, and where ----
  // [page column, page row, kind]: 1 overwritten, 2 double, 3 missing, 4 stray, 5 the two questions
  const PLAN = [[4, 0, 1], [4, 1, 3], [4, 0, 2], [3, 1, 2], [3, 0, 4], [3, 1, 1], [2, 0, 3], [2, 1, 5], [2, 0, 2], [1, 1, 4], [1, 0, 1], [1, 1, 3], [0, 0, 2], [0, 1, 4]];
  const seen = {};
  const clusters = PLAN.map(([bx, bz, kind]) => {
    const second = seen[`${bx}${bz}`]; seen[`${bx}${bz}`] = true;
    const cols = Math.max(3, Math.round((kind === 1 ? 4 : kind === 3 ? 6 : kind === 2 ? 6 : 5) * sz));
    const rows = kind === 1 || kind === 3 ? 2 : 1;
    // strays belong near the aisle they are lying in; the rest sit in the upper or lower half of the page
    let lr = kind === 4 ? (bz === 0 ? BH - 8 : 6) : Math.round(BH * (second ? 0.66 : 0.28) + rnd() * BH * 0.1);
    while (isInk(lr) || isInk(lr + rows - 1)) lr++;
    const lc = kind === 5 ? Math.round(BW * 0.5) : Math.round(3 + rnd() * (BW - cols - 6));
    return { bx, bz, kind, cols, rows, lr, lc, tiles: [] };
  });

  const cellCount = NB * BW * BH;
  const nDup = clusters.filter((c) => c.kind === 2).reduce((n, c) => n + c.cols, 0);
  const N = cellCount + nDup;
  const aG = new Float32Array(N * 2); const aOT = new Float32Array(N * 2); const aErr = new Float32Array(N * 4);
  const aAlt = new Float32Array(N * 2); const aB = new Float32Array(N * 3); const aRnd = new Float32Array(N * 4);
  const at = new Int32Array(C * R).fill(-1);
  let i = 0;
  const put = (x, z, order, tone, bx, bz) => {
    aG[i * 2] = x; aG[i * 2 + 1] = z; aOT[i * 2] = order; aOT[i * 2 + 1] = tone;
    const pc = pageC(bx, bz); aB[i * 3] = pc[0]; aB[i * 3 + 1] = pc[1]; aB[i * 3 + 2] = pageNo(bx, bz);
    aRnd[i * 4] = rnd(); aRnd[i * 4 + 1] = rnd(); aRnd[i * 4 + 2] = rnd(); aRnd[i * 4 + 3] = rnd();
    return i++;
  };
  // the light works along the far row left to right, then back along the near row
  const orderOf = (x, bz, lr) => ((bz === 0 ? (x + W / 2) / W * 0.5 : 0.5 + (1 - (x + W / 2) / W) * 0.5) + (lr / BH) * 0.035 + rnd() * 0.02) * 0.72;
  for (let bz = 0; bz < NZ; bz++) for (let bx = 0; bx < NX; bx++) for (let lr = 0; lr < BH; lr++) for (let lc = 0; lc < BW; lc++) {
    const col = bx * (BW + AX) + lc; const row = bz * (BH + AZ) + lr;
    at[row * C + col] = put(gx(col), gz(row), orderOf(gx(col), bz, lr), isInk(lr) ? 1 : 0, bx, bz);
  }
  clusters.forEach((c) => {
    const col0 = c.bx * (BW + AX) + c.lc; const row0 = c.bz * (BH + AZ) + c.lr;
    c.cx = gx(col0 + (c.cols - 1) / 2); c.cz = gz(row0 + (c.rows - 1) / 2);
    c.hx = (c.cols * PX) / 2; c.hz = (c.rows * PX) / 2;
    if (c.kind === 5) {
      // two pieces a little apart
      const spread = Math.round(BW * 0.14);
      [[col0 - spread, row0], [col0 + spread, row0 + 2]].forEach(([cc, rr], n) => { const j = at[rr * C + cc]; aErr[j * 4] = 5; aErr[j * 4 + 3] = n + 1; c.tiles.push(j); });
      c.cx = gx(col0); c.cz = gz(row0 + 1); c.hx = spread * PX; c.hz = PX * 1.5;
      return;
    }
    const th = 0.5 * (rnd() < 0.5 ? -1 : 1);
    for (let r = 0; r < c.rows; r++) for (let k = 0; k < c.cols; k++) {
      const j0 = at[(row0 + r) * C + col0 + k];
      const stg = (k / c.cols) * 0.8 + r * 0.2;
      let j = j0;
      if (c.kind === 2) j = put(aG[j0 * 2] + PX * 0.34, aG[j0 * 2 + 1] + PX * 0.3, aOT[j0 * 2] + 0.01, aOT[j0 * 2 + 1], c.bx, c.bz);
      if (c.kind === 4) {
        // lying askew in the middle aisle, level with where it belongs
        const u = (k - (c.cols - 1) / 2) * PX * 0.95;
        aAlt[j * 2] = c.cx + u * Math.cos(th); aAlt[j * 2 + 1] = u * Math.sin(th);
      }
      aErr[j * 4] = c.kind; aErr[j * 4 + 3] = stg; c.tiles.push(j);
    }
    if (c.kind === 4) { c.ax = c.cx; c.az = 0; }
  });
  // the fix pass runs right to left
  clusters.sort((a, b) => b.cx - a.cx);
  clusters.forEach((c, n) => c.tiles.forEach((j) => { aErr[j * 4 + 1] = n; aErr[j * 4 + 2] = c.cx; }));
  const NE = clusters.length;
  const ask = clusters.find((c) => c.kind === 5);
  const qMid = [ask.cx, 0, ask.cz];

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.1, 260);
  const tileH = small ? 0.045 : 0.03;
  const book0 = [0, 0, 0.3];
  const trays = [1, 2, 3].map((k) => (narrow ? new Vector3(book0[0], 0, book0[2] - k * (BH * PX + 0.9)) : new Vector3(book0[0] + k * (BW * PX + 0.9), 0, book0[2])));
  const U = {
    uFog: { value: new Vector3(...NIGHT) }, uFogNear: { value: 14 }, uFogFar: { value: 62 }, uCam: { value: new Vector3() },
    uTile: { value: new Vector3(PX * 0.86, tileH, PX * 0.64) }, uField: { value: new Vector2(W / 2, D / 2) },
    uBand: { value: -1e3 }, uDay: { value: 0 }, uDayG: { value: 0 },
    uSun: { value: new Vector3(0.3, 0.9, 0.3) }, uSunC: { value: new Vector3(1.1, 0.96, 0.8) }, uAmb: { value: new Vector3(0.74, 0.72, 0.7) },
    uLight: { value: new Vector3(0, 5, 0) }, uLightI: { value: 0 }, uLightR: { value: 3 },
    uStorm: { value: 0 }, uStill: { value: 0 }, uLift: { value: 0 }, uWarm: { value: 0 }, uLevel: { value: 0 }, uFile: { value: 0 }, uSeated: { value: 0 }, uRowZ: { value: rowZ },
    uRakeX: { value: -1e3 }, uFixC: { value: -1 }, uAsk: { value: 0 }, uAns: { value: 0 }, uPulse: { value: 0 }, uGlowUp: { value: 0 }, uBeat: { value: 0 },
    uHold: { value: [new Vector3(), new Vector3()] }, uHoldRot: { value: new Matrix3() }, uHoldS: { value: 0.17 / (PX * 0.86) - 1 },
    uPg: { value: { x: BW, y: BH, z: PX, w: NB } }, uBook: { value: new Vector3(...book0) }, uStep: { value: tileH * 2.3 }, uTray: { value: trays },
    uPack: { value: 0 }, uInv: { value: 0 }, uRep: { value: 0 }, uGive: { value: 0 }, uCover: { value: 0 },
    uFk: { value: 0 }, uTr: { value: 0 }, uFly: { value: 0 }, uZip: { value: 0 }, uTwin: { value: 0 },
    uGate: { value: narrow ? [new Vector3(-4.5, 2.45, -9), new Vector3(0, 2.45, -13), new Vector3(4.5, 2.45, -9)] : [new Vector3(-6.4, 2.45, -6), new Vector3(0.6, 2.45, -11.5), new Vector3(6.6, 2.45, -6)] },
  };

  const ground = new Mesh(new PlaneGeometry(600, 600), new ShaderMaterial({ uniforms: U, vertexShader: GROUND_VS, fragmentShader: GROUND_FS }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const box = new BoxGeometry(1, 1, 1);
  const instanced = (base, count, attrs) => {
    const g = new InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.getAttribute('position'));
    if (base.getAttribute('normal')) g.setAttribute('normal', base.getAttribute('normal'));
    g.instanceCount = count;
    Object.entries(attrs).forEach(([name, [arr, size]]) => g.setAttribute(name, new InstancedBufferAttribute(arr, size)));
    return g;
  };
  const tiles = new Mesh(instanced(box, N, { aG: [aG, 2], aOT: [aOT, 2], aErr: [aErr, 4], aAlt: [aAlt, 2], aB: [aB, 3], aRnd: [aRnd, 4] }),
    new ShaderMaterial({ uniforms: U, vertexShader: TILE_VS, fragmentShader: TILE_FS }));
  tiles.frustumCulled = false;
  scene.add(tiles);
  // the same pieces drawn a second time, in blue: the record the book is matched against (flight version only)
  const twin = new Mesh(tiles.geometry, new ShaderMaterial({ uniforms: { ...U, uTwin: { value: 1 } }, vertexShader: TILE_VS, fragmentShader: TILE_FS }));
  twin.frustumCulled = false; twin.visible = false;
  scene.add(twin);

  // a glow under each thing that is wrong (for a stray, under where it is lying)
  const mM = new Float32Array(NE * 4); const mE = new Float32Array(NE * 3);
  clusters.forEach((c, n) => {
    mM[n * 4] = c.kind === 4 ? c.ax : c.cx; mM[n * 4 + 1] = c.kind === 4 ? c.az : c.cz; mM[n * 4 + 2] = c.hx; mM[n * 4 + 3] = c.kind === 4 ? c.hx * 0.5 : c.hz;
    mE[n * 3] = c.kind; mE[n * 3 + 1] = n; mE[n * 3 + 2] = c.cx;
  });
  const quad = new PlaneGeometry(1, 1);
  const glows = new Mesh(instanced(quad, NE, { aM: [mM, 4], aE: [mE, 3] }),
    new ShaderMaterial({ uniforms: U, vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }));
  glows.frustumCulled = false; glows.renderOrder = 2;
  scene.add(glows);

  // outlined sheets: the record, and three places waiting for a page
  const pageW = BW * PX; const pageD = BH * PX;
  const ghost = (lines) => {
    const u = { uCol: { value: new Vector3(0.2, 0.38, 0.9) }, uA: { value: 0 }, uLines: { value: lines }, uRows: { value: BH }, uPitch: { value: PX }, uSize: { value: new Vector2(pageW + 0.1, pageD + 0.1) } };
    const m = new Mesh(new PlaneGeometry(pageW + 0.1, pageD + 0.1), new ShaderMaterial({
      uniforms: u, vertexShader: GHOST_VS, fragmentShader: GHOST_FS, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    }));
    m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.renderOrder = 2; m.visible = false; m.u = u;
    scene.add(m);
    return m;
  };
  const record = ghost(1);
  const places = trays.map(() => ghost(0));

  // the light
  const orbU = { uCore: { value: new Vector3(1.7, 1.38, 0.95) }, uEdge: { value: new Vector3(1.2, 0.74, 0.3) }, uCam: U.uCam };
  const orb = new Mesh(new SphereGeometry(1, 28, 18), new ShaderMaterial({ uniforms: orbU, vertexShader: ORB_VS, fragmentShader: ORB_FS }));
  const haloU = { uCol: { value: new Vector3(1, 0.74, 0.42) }, uGain: { value: 1 }, uOpacity: { value: 0 } };
  const halo = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    uniforms: haloU, vertexShader: HALO_VS, fragmentShader: HALO_FS, transparent: true, depthWrite: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  }));
  halo.renderOrder = 3;
  scene.add(orb, halo);

  // ---- where the light is, and how it carries itself ----
  const A = [-5.5, 3.6, 4.5]; const B = [0.2, 6.6, 0];
  const xl = -W / 2 + 1; const xr = W / 2 - 1;
  const serp = (u) => [u < 5 ? lerp(xl, xr, u / 5) : lerp(xr, xl, (u - 5) / 5), 2.0, lerp(-rowZ, rowZ, sstep(4.7, 5.3, u))];
  const rakeY = 0.4; const hov = 0.55;
  const qUp = [qMid[0], 0.6, qMid[2]]; const lamp = [0, 4.6, -0.5]; const rest = [0.5, 1.5, 0.2];
  const fixStart = [XR - 3, 1.3, 0];
  const over = [book0[0] - 0.9, 2.6, book0[2] - 0.7]; const side = [book0[0] + 1.7, 2.4, book0[2] - 1.4]; const high = [book0[0] - 0.3, 3.5, book0[2] - 0.6];
  const overTrays = [trays[1].x, 3.0, trays[1].z - 0.6]; const beside = [book0[0] + pageW / 2 + 0.75, 0.8, book0[2] + 1.6];
  const em = { scale: 1, gain: 0, amber: 0 };
  // one turn of the fix pass: go to it, do what it needs, and show it
  function fixPass(c) {
    const n = Math.min(NE - 1, Math.floor(c)); const f = clamp(c - n);
    const ev = clusters[n]; const pv = n === 0 ? null : clusters[n - 1];
    const from = pv ? [pv.cx, hov, pv.cz] : fixStart;
    const first = ev.kind === 4 ? [ev.ax, hov, ev.az] : [ev.cx, hov, ev.cz];
    let pos = lerp3(from, first, sstep(0, 0.32, f));
    pos[1] += Math.sin(Math.PI * clamp(f / 0.32)) * 0.25;                // a small hop between them
    const d = clamp((f - 0.3) / 0.6); const b = Math.sin(Math.PI * d);
    em.scale = 1; em.gain = 0; em.amber = 0;
    if (ev.kind === 1) { pos[1] -= 0.22 * b; em.gain = 0.6 * b; }                                   // overwritten: leans in close and turns it back
    if (ev.kind === 2) { em.scale = 1 + 0.6 * b; em.gain = 0.35 * b; }                              // a double: takes it in, and swells
    if (ev.kind === 3) { em.scale = 1 - 0.32 * b; em.gain = 0.9 * b; }                              // missing: gives it out, and flares
    if (ev.kind === 4) { pos = lerp3(pos, [ev.cx, hov, ev.cz], sstep(0.3, 0.85, f)); pos[1] += 0.4 * b; } // a stray: carries it home
    if (ev.kind === 5) { pos[0] += 0.16 * Math.sin(d * Math.PI * 4) * b; em.amber = b; }             // not sure: looks from both sides, and leaves it lit
    return pos;
  }
  const pathA = (q) => [-6.5 + 13 * q, 2.6 + 3.2 * Math.sin(Math.PI * q), -2.4 + 2 * Math.sin(2 * Math.PI * q)];
  const colH = (j) => 1.5 + 6.2 * Math.pow(j / 6, 1.25) + 0.45 * Math.sin(j * 2.4);
  const heart = [book0[0] + 0.3, 2.7, -0.6]; const fount = [book0[0], 3.4, book0[2]];
  // it runs along the two strands closing them, sits at the crossing of the loop, walks the tops of the columns, then stands over the book
  function lightFly(t, zip) {
    const w = (n) => (t - USES[n][0]) / (USES[n][1] - USES[n][0]);
    if (t < USES[1][0]) { em.gain = 0.5 * bump(0.05, 0.95, zip); return lerp3(over, pathA(clamp(zip * 1.3 - 0.15)), sstep(0.05, 0.4, w(0))); }
    if (t < USES[2][0]) { const b = 0.5 + 0.5 * Math.sin(time * 3.1); em.scale = 1 + 0.25 * b; em.gain = 0.35 * b; return lerp3(pathA(1), heart, sstep(0, 0.4, w(1))); }
    if (t < USES[3][0]) { const j = clamp((w(2) - 0.4) / 0.55) * 6; return lerp3(heart, [-5.4 + 1.8 * j, colH(j) + 0.9, -2.2], sstep(0.05, 0.4, w(2))); }
    if (t < 11.0) return lerp3([5.4, colH(6) + 0.9, -2.2], fount, sstep(0, 0.4, w(3)));
    return lerp3(fount, [beside[0], beside[1], beside[2] + 1.0], sstep(11.1, 11.9, t));
  }
  function lightAt(t, file, clock) {
    em.scale = 1; em.gain = 0; em.amber = 0;
    if (t < 1.3) return A;
    if (t < 1.8) return lerp3(A, B, sstep(1.3, 1.8, t));
    if (t < 3.0) return lerp3(lerp3(B, serp(clamp((file - 0.14) / 0.74) * 10), sstep(0, 0.16, file)), rest, sstep(0.9, 1, file));
    if (t < 3.2) return lerp3(rest, [-XR, rakeY, 0], sstep(3.0, 3.2, t));
    if (t < 3.9) return [lerp(-XR, XR, (t - 3.2) / 0.7), rakeY, 0];
    if (t < 4.06) return lerp3([XR, rakeY, 0], fixStart, sstep(3.9, 4.04, t));
    if (t < 4.86) return fixPass(clock);
    const lastC = clusters[NE - 1];
    if (t < 5.0) return lerp3([lastC.cx, hov, lastC.cz], qUp, sstep(4.86, 5.0, t));
    if (t < 6.2) return qUp;
    if (t < 6.6) return lerp3(qUp, lamp, sstep(6.2, 6.6, t));
    if (t < USES[0][0]) return lerp3(lamp, over, sstep(7.05, 7.7, t));
    if (fly) return lightFly(t, U.uZip.value);
    if (t < USES[1][0]) { const m = (t - USES[0][0]) / 0.8; const b = bump(0.5, 0.82, m); em.scale = 1 + 0.35 * b; em.gain = 0.5 * b; return [over[0], over[1] - 0.7 * b, over[2]]; }
    if (t < USES[2][0]) {
      const v = (t - USES[1][0]) / 0.85; let b = 0;
      for (let j = 0; j < 3; j++) b = Math.max(b, bump(j * 0.15 + 0.5, j * 0.15 + 0.72, v));    // brightens as each one comes back
      em.scale = 1 + 0.3 * b; em.gain = 0.5 * b;
      return lerp3(over, side, sstep(USES[1][0], USES[1][0] + 0.25, t));
    }
    if (t < USES[3][0]) return lerp3(side, high, sstep(USES[2][0], USES[2][0] + 0.4, t));
    if (t < 11.0) return lerp3(high, overTrays, sstep(USES[3][0], 10.9, t));
    return lerp3(overTrays, [beside[0], beside[1], beside[2] + 1.0], sstep(11.1, 11.9, t));
  }

  // ---- stop target → t ----
  // a stop that plays through from the one before runs at its own pace; anything else travels quickly
  let tCur = 0; let vCur = 0; let tw = null;
  const spanDur = (a, b) => {
    const lo = Math.min(a, b); const hi = Math.max(a, b);
    return PACE.reduce((d, [p, q, secs]) => d + (Math.max(0, Math.min(hi, q) - Math.max(lo, p)) / (q - p)) * secs, 0);
  };
  function setTarget(t, { instant = false, from = null } = {}) {
    if (instant) { tCur = t; vCur = 0; tw = null; return; }
    if (tw && Math.abs(tw.p1 - t) < 1e-4) return;
    if (!tw && Math.abs(tCur - t) < 1e-4) return;
    const play = from !== null && t > tCur && tCur >= from - 0.35;
    const Dn = play ? Math.max(1.6, spanDur(tCur, t)) : clamp(1.2 + Math.abs(t - tCur) * 0.9, 1.6, 4.6);
    // a play-through from rest answers at once: a short ramp up, an even pace, then a longer settle
    tw = { p0: tCur, v0: vCur, p1: t, D: Dn, s: 0, even: play && Math.abs(vCur) < 1e-3, a: clamp(0.3 / Dn, 0.02, 0.2), z: clamp(0.9 / Dn, 0.06, 0.3) };
  }
  function stepTween(dt) {
    if (!tw) return;
    tw.s = Math.min(1, tw.s + dt / tw.D);
    const s1 = tw.s; const s2 = s1 * s1; const s3 = s2 * s1;
    const { p0, v0, p1, D: Dn } = tw;
    if (tw.even) {
      const { a, z } = tw; const v = 1 / (1 - a / 2 - z / 2);
      const E = s1 < a ? (v * s2) / (2 * a) : s1 > 1 - z ? 1 - (v * (1 - s1) * (1 - s1)) / (2 * z) : v * (s1 - a / 2);
      const dE = s1 < a ? (v * s1) / a : s1 > 1 - z ? (v * (1 - s1)) / z : v;
      tCur = p0 + (p1 - p0) * E; vCur = ((p1 - p0) * dE) / Dn;
    } else {
      tCur = (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s1) * Dn * v0 + (-2 * s3 + 3 * s2) * p1;
      vCur = ((6 * s2 - 6 * s1) * p0 + (3 * s2 - 4 * s1 + 1) * Dn * v0 + (-6 * s2 + 6 * s1) * p1) / Dn;
    }
    if (tw.s >= 1) { tw = null; vCur = 0; tCur = p1; }
  }

  const camPos = new Vector3(); const camLook = new Vector3(); const dir = new Vector3();
  const vr = new Vector3(); const vu = new Vector3(); const vf = new Vector3(); const vy = new Vector3(); const vz = new Vector3(); const hc = new Vector3();
  let vw = 1; let vh = 1; let asp = 1; let pullBase = 1; let lastOff = null;
  function resize() {
    vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
    renderer.setSize(vw, vh, false);
    asp = vw / vh;
    camera.aspect = asp;
    camera.fov = asp < 0.8 ? 54 : 40;
    pullBase = asp < 0.8 ? 1.3 : asp < 1.15 ? 1.25 : asp < 1.5 ? 1.12 : 1;
    lastOff = null;
    camera.updateProjectionMatrix();
  }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else addEventListener('resize', resize);

  let visible = false;
  new IntersectionObserver((en) => {
    visible = en[en.length - 1].isIntersecting;
    canvas.classList.toggle('on', visible);
  }).observe(stage);

  const dMax = W / 2 + D / 4;
  const mix3 = (out, a, b, k) => out.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  let last = performance.now(); let time = 0; let perk = 0; let perkCur = 0; let fly = true;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden) return;
    time += dt;
    stepTween(dt);
    const t = tCur;

    // frames 1–2, as on the site
    U.uStorm.value += dt * (0.04 + 0.96 * (1 - sstep(0.05, 0.85, t)));
    const still = sstep(0.25, 1.0, t);
    U.uStill.value = still;
    U.uLevel.value = sstep(0.3, 1.0, t);
    // the warm wash gathers into one light
    U.uWarm.value = still * (1 - sstep(1.02, 1.5, t));
    U.uLift.value = sstep(1.35, 1.95, t);
    const file = clamp((t - 1.8) / 1.2);
    U.uFile.value = file;
    U.uSeated.value = sstep(2.0, 3.0, t);
    U.uRakeX.value = t < 3.2 ? -1e3 : t >= 3.9 ? 1e3 : lerp(-XR, XR, (t - 3.2) / 0.7);
    const clock = t < 4.06 ? -1 : clamp((t - 4.06) / 0.8) * NE;
    U.uFixC.value = t >= 4.86 ? NE + 2 : clock;
    const ask = sstep(5.04, 5.8, t) * (1 - sstep(6.0, 6.2, t));
    U.uAsk.value = ask;
    U.uAns.value = sstep(6.13, 6.22, t);
    U.uBand.value = t <= 6.18 ? -1e3 : t >= 6.5 ? 1e3 : lerp(-dMax - 2.5, dMax + 2.5, (t - 6.18) / 0.32);
    U.uPulse.value = Math.sin(Math.PI * clamp((t - 6.48) / 0.12));
    const day = sstep(6.6, 6.9, t); const dayG = sstep(6.68, 6.98, t);
    U.uDay.value = day; U.uDayG.value = dayG;
    U.uGlowUp.value = Math.sin(Math.PI * sstep(6.58, 6.98, t));
    U.uBeat.value = 0.5 + 0.5 * Math.sin(time * 2.6);
    // the book and what it is for
    U.uPack.value = clamp((t - 7.0) / 0.73);
    const match = fly ? 0 : clamp((t - USES[0][0]) / 0.8);
    U.uInv.value = fly ? 0 : clamp((t - USES[1][0]) / 0.85);
    U.uRep.value = fly ? 0 : clamp((t - USES[2][0]) / 0.85);
    const giveIn = clamp((t - USES[3][0]) / 0.72); const giveBack = sstep(11.05, 11.45, t);
    U.uGive.value = fly ? 0 : giveIn * (1 - giveBack);
    // the flight version: which shape the flock is leaving, and how far it is into the next one
    let fk = 0; let ftr = 0; const len0 = USES[0][1] - USES[0][0];
    if (fly) {
      if (t >= 11.0) { fk = 4; ftr = clamp((t - 11.0) / 0.4); }
      else for (let n = 0; n < 4; n++) if (t >= USES[n][0]) { fk = n; ftr = clamp((t - USES[n][0]) / (0.4 * (USES[n][1] - USES[n][0]))); }
    }
    U.uFk.value = fk; U.uTr.value = ftr; U.uFly.value += dt;
    U.uZip.value = fly ? clamp((t - USES[0][0] - 0.36 * len0) / (0.56 * len0)) : 0;
    twin.visible = fly && t > USES[0][0] && t < USES[2][0] && U.uZip.value < 1;
    U.uCover.value = sstep(11.4, 11.85, t);
    const hand = sstep(11.3, 11.9, t);
    U.uBook.value.set(book0[0], book0[1], book0[2] + hand);

    const morning = sstep(7.0, 9.0, t);
    const el = lerp(0.3, 0.42, morning); const az = 2.82;
    U.uSun.value.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    mix3(U.uFog.value, NIGHT, MORNING, dayG);
    renderer.setClearColor(((U.uFog.value.x * 255) << 16) | ((U.uFog.value.y * 255) << 8) | (U.uFog.value.z * 255), 1);
    U.uFogNear.value = lerp(14, 16, dayG); U.uFogFar.value = lerp(62, 70, dayG);

    // camera
    const offX = asp > 1.15 ? Math.round(-vw * 0.16) : 0; const offY = asp < 0.8 ? Math.round(vh * 0.17) : 0;
    if (lastOff !== offX * 10000 + offY) { lastOff = offX * 10000 + offY; if (offX || offY) camera.setViewOffset(vw, vh, offX, offY, vw, vh); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }
    camPos.set(...pathAt(fly ? KEYS_FLY : KEYS, t, 1));
    camLook.set(...pathAt(fly ? KEYS_FLY : KEYS, t, 2));
    // during the fix pass the light is the one that moves. The camera stands back far enough to keep it in view
    // and only drifts, right to left, at a fraction of the light's pace
    const follow = sstep(4.0, 4.35, t) * (1 - sstep(4.8, 4.98, t));
    if (follow > 0) {
      const amp = asp < 1 ? 5.2 : 3.6;
      const x = lerp(amp + 1.0, -amp - 0.2, sstep(0, 1, clamp(clock / NE)));
      camPos.lerp(hc.set(x + 0.8, 7.2, 14.5), follow); camLook.lerp(hc.set(x, 0, 0.6), follow);
    }
    // narrow screens: the three places run away from the viewer, so look down the line of them
    const line = (narrow && !fly ? 1 : 0) * sstep(USES[3][0], 10.9, t) * (1 - sstep(11.1, 11.8, t));
    if (line > 0) { camPos.lerp(hc.set(0.5, 11, 9), line); camLook.lerp(hc.set(0, 0, -7.5), line); }
    const usesN = (narrow && !fly ? 1 : 0) * sstep(7.2, 7.75, t) * (1 - sstep(USES[3][0], 10.6, t));   // keep the book centred while it works
    if (usesN > 0) { camPos.lerp(hc.set(1.5, 5.4, 9.4), usesN); camLook.lerp(hc.set(0.1, 0.6, 0.3), usesN); }
    const close = (narrow ? 1 : 0) * sstep(11.2, 11.9, t);   // and bring the closed book to the middle
    if (close > 0) { camPos.lerp(hc.set(1.5, 3.7, 9.9), close); camLook.lerp(hc.set(0.75, 0.3, 1.5), close); }
    const back = fly && asp < 1.15 ? 1 + 0.45 * sstep(USES[0][0], USES[0][0] + 0.3, t) * (1 - sstep(11.0, 11.5, t)) : 1;
    dir.subVectors(camPos, camLook).multiplyScalar(pullBase * back);
    camera.position.copy(camLook).add(dir);
    const drift = (0.05 + 0.5 * still * (1 - sstep(1.2, 1.9, t))) * (1 - ask); // at the question, everything waits
    camera.position.x += Math.sin(time * 0.23) * drift;
    camera.position.y += Math.sin(time * 0.31) * drift * 0.5;
    camera.lookAt(camLook);
    camera.updateMatrixWorld();
    U.uCam.value.copy(camera.position);

    // where the two questions are held, in front of the viewer
    const m = camera.matrixWorld.elements;
    vr.set(m[0], m[1], m[2]); vu.set(m[4], m[5], m[6]); vf.set(-m[8], -m[9], -m[10]);
    hc.copy(camera.position).addScaledVector(vf, 1.7).addScaledVector(vu, -0.06);
    const gap = asp < 0.8 ? 0.13 : 0.17;
    U.uHold.value[0].copy(hc).addScaledVector(vr, -gap);
    U.uHold.value[1].copy(hc).addScaledVector(vr, gap);
    vy.copy(vf).multiplyScalar(-1).addScaledVector(vu, 0.32).normalize();
    vz.crossVectors(vr, vy);
    U.uHoldRot.value.set(vr.x, vy.x, vz.x, vr.y, vy.y, vz.y, vr.z, vy.z, vz.z);

    // the light
    const L = lightAt(t, file, Math.max(0, clock));
    const lp = U.uLight.value.set(L[0], L[1], L[2]);
    if (ask > 0) { hc.addScaledVector(vu, 0.2).addScaledVector(vf, 0.25); lp.lerp(hc, ask); }
    lp.y += Math.sin(time * 1.3) * 0.04 * (1 - ask) * sstep(1.3, 1.8, t);
    perkCur += (perk - perkCur) * Math.min(1, dt * 7);
    U.uLightI.value = em.gain + keyed(t, [[1.02, 0], [1.5, 1.5], [1.8, 1.7], [3.0, 1.8], [3.2, 2.5], [3.9, 2.5], [4.05, 1.9], [5.0, 1.7], [5.8, 1.3], [6.2, 1.5], [6.6, 1.9], [7.0, 1.0]]);
    U.uLightR.value = keyed(t, [[1.3, 3.2], [1.8, 4.2], [2.1, 3.2], [3.0, 3.2], [3.2, 3.6], [3.9, 3.6], [4.05, 2.8], [5.04, 3.0], [5.8, 1.6], [6.2, 3.0], [6.6, 8.0]]);
    const dist = lp.distanceTo(camera.position);
    const ang = keyed(t, [[1.05, 0], [1.45, 0.013], [5.04, 0.013], [5.8, 0.0105], [6.2, 0.013], [7.0, 0.015], [11.1, 0.015], [11.9, 0.011]]) * (asp < 0.8 ? 1.25 : 1) * em.scale * (1 + 0.25 * perkCur);
    orb.position.copy(lp); orb.scale.setScalar(Math.max(1e-4, dist * ang));
    orb.visible = ang > 1e-4;
    mix3(orbU.uCore.value, [1.7, 1.38, 0.95], [1.12, 0.8, 0.34], dayG);
    mix3(orbU.uEdge.value, lerp3([1.2, 0.74, 0.3], [1.3, 0.62, 0.12], em.amber), [0.98, 0.52, 0.1], dayG);
    const form = sstep(1.02, 1.45, t);
    halo.position.copy(lp); halo.quaternion.copy(camera.quaternion);
    halo.scale.setScalar(dist * lerp(0.36, lerp(0.15, 0.1, dayG), form) * (asp < 0.8 ? 1.25 : 1) * (1 + (em.scale - 1) * 0.6 + em.gain * 0.35 + 0.3 * perkCur));
    haloU.uGain.value = sstep(1.0, 1.3, t) * lerp(lerp(0.22, 0.95, form), 0.9, dayG) * (1 + em.gain * 0.5);
    haloU.uOpacity.value = dayG * 0.6;
    mix3(haloU.uCol.value, lerp3([1, 0.74, 0.42], [1, 0.6, 0.2], em.amber), [1, 0.7, 0.3], dayG);
    halo.visible = t > 1.0;

    // the record, laid over the book: line for line
    const topY = (NB - 1) * U.uStep.value + tileH + 0.02;
    record.visible = match > 0 && match < 1;
    if (record.visible) {
      const d = sstep(0.08, 0.6, match); const flash = bump(0.58, 0.86, match);
      record.position.set(lerp(book0[0] - 3.4, book0[0], d), lerp(topY + 2.3, topY, d), lerp(book0[2] + 1.6, book0[2], d));
      record.rotation.y = lerp(0.5, 0, d); record.rotation.x = -Math.PI / 2 + lerp(0.32, 0, d);
      record.u.uA.value = sstep(0, 0.14, match) * (1 - sstep(0.8, 1, match)) * 0.9;
      mix3(record.u.uCol.value, [0.2, 0.38, 0.9], [1.0, 0.72, 0.3], flash);
    }
    // the places waiting for a page
    places.forEach((pl, k) => {
      const a = sstep(0, 0.16, giveIn) * (1 - sstep(11.0, 11.3, t));
      pl.visible = a > 0;
      if (!pl.visible) return;
      if (fly) {
        const g = U.uGate.value[k];
        pl.position.set(g.x, g.y, g.z); pl.rotation.x = 0; pl.rotation.y = Math.atan2(book0[0] - g.x, book0[2] - g.z);
        pl.u.uA.value = a * 0.9;
        mix3(pl.u.uCol.value, [0.5, 0.47, 0.42], [1.0, 0.66, 0.2], sstep(0.3, 0.7, giveIn) * (0.75 + 0.25 * Math.sin(time * 2.4 + k * 2.1)));
        return;
      }
      const landed = sstep(0.75, 1, clamp((U.uGive.value - k * 0.2) / 0.55));
      pl.position.set(trays[k].x, 0.012, trays[k].z); pl.rotation.x = -Math.PI / 2; pl.rotation.y = 0;
      pl.u.uA.value = a * 0.85;
      mix3(pl.u.uCol.value, [0.5, 0.47, 0.42], [1.0, 0.66, 0.2], landed);
    });

    renderer.render(scene, camera);
    if (onState) onState({ t, day: dayG, moving: !!tw });
  }
  requestAnimationFrame(frame);
  return { setTarget, setPerk: (p) => { perk = p; }, setFly: (on) => { fly = !!on; }, seconds: spanDur, get t() { return tCur; }, get moving() { return !!tw; } };
}
