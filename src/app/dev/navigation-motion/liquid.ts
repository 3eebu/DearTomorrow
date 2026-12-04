export type Point = {x: number; y: number};
export type Capsule = Point & {width: number; height: number};
type Tendril = {base: Point; tip: Point; width: number; neck: number; bend: number};
export type Ink = {center: Point; outline: Point[]; tendrils: Tendril[]};

export const duration = 790;
const sampleCount = 64;
const angles = Array.from({length: sampleCount}, (_, index) => {
  const angle = 2 * Math.PI * index / sampleCount;
  return {angle, x: Math.cos(angle), y: Math.sin(angle)};
});

const unit = (n: number) => Math.min(1, Math.max(0, n));
const range = (t: number, from: number, to: number) => unit((t - from) / (to - from));
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: Point, b: Point, t: number): Point => ({x: mix(a.x, b.x, t), y: mix(a.y, b.y, t)});

export function capsuleOutline(box: Capsule): Point[] {
  const r = box.height / 2;
  const halfLine = Math.max(0, box.width / 2 - r);
  return angles.map(({x, y}) => {
    const dx = Math.abs(x);
    const dy = Math.abs(y);
    const reach = dy > 0 && r * dx <= halfLine * dy
      ? r / dy
      : halfLine * dx + Math.sqrt(Math.max(0, r * r - halfLine * halfLine * dy * dy));
    return {x: box.x + x * reach, y: box.y + y * reach};
  });
}

function blob(center: Point, t: number, direction: number, strain: number): Point[] {
  const radius = 12;
  const sx = 1 + strain * .16;
  const sy = 1 - strain * .12;
  return angles.map(({angle, x, y}) => {
    const irregularity = 1 + .042 * Math.cos(3 * angle - t * 7) + .031 * Math.sin(2 * angle + t * 5);
    const lean = strain * direction * y * 2.4;
    return {x: center.x + x * radius * sx * irregularity + lean, y: center.y + y * radius * sy * irregularity};
  });
}

function deform(points: Point[], center: Point, amount: number, direction: number, upward: boolean): Point[] {
  return points.map(point => {
    const x = point.x - center.x;
    const y = point.y - center.y;
    const edge = Math.tanh(x / 26) * direction;
    const lower = (Math.tanh(y / 9) + 1) / 2;
    // Release or fill starts at one shoulder. The opposite edge follows with less deflection.
    return {
      x: point.x + direction * amount * (3.2 * lower + 2.8 * edge),
      y: point.y + amount * ((upward ? -4.1 : 6.4) * lower * (.66 + .34 * edge) + 2.1 * Math.sin(x / 24)),
    };
  });
}

function blendOutline(first: Point[], last: Point[], t: number) {
  return first.map((point, index) => between(point, last[index], t));
}

function tether(base: Point, tip: Point, width: number, neck: number, bend: number): Tendril {
  return {base, tip, width, neck, bend};
}

export function transferInk(from: Capsule, to: Capsule, progress: number, interrupted?: Ink): Ink {
  const t = unit(progress);
  if (t === 0) return interrupted ?? {center: from, outline: capsuleOutline(from), tendrils: []};
  if (t === 1) return {center: to, outline: capsuleOutline(to), tendrils: []};
  const direction = Math.sign(to.x - (interrupted?.center.x ?? from.x)) || 1;
  const departure = {x: from.x + direction * 14, y: from.y + 34};
  const approach = {x: to.x - direction * 13, y: to.y + 36};
  const travel = range(t, .23, .77);
  const peel = ease(range(t, .025, .256));
  const spread = ease(range(t, .76, .966));
  const height = 24;
  let center = t < .23 ? between(from, departure, ease(range(t, 0, .23))) : {
    x: mix(departure.x, approach.x, ease(travel)),
    y: mix(departure.y, approach.y, travel) + height * Math.sin(Math.PI * travel) ** 1.4,
  };
  if (t > .77) center = between(approach, to, ease(range(t, .77, .956)));

  if (interrupted) {
    // Retarget from the shape actually on screen, then use the normal approach and attachment.
    const redirect = ease(range(t, 0, .77));
    if (t < .77) {
      center = between(interrupted.center, approach, redirect);
      center.y += Math.max(4, 45 - (interrupted.center.y - to.y)) * Math.sin(Math.PI * redirect);
    }
  }

  const settling = t >= .94 ? Math.sin(Math.PI * range(t, .94, 1)) * 1.1 : 0;
  const destination = capsuleOutline({...to, width: to.width + settling * 2, height: to.height - settling});
  const strain = Math.sin(Math.PI * travel) * .48 + Math.sin(t * 19) * .16;
  const drop = blob(center, t, direction, strain);
  let outline = drop;
  if (t < .26) {
    const initial = interrupted?.outline.map(p => ({
      x: p.x + center.x - interrupted.center.x,
      y: p.y + center.y - interrupted.center.y,
    })) ?? deform(capsuleOutline(from), from, Math.sin(Math.PI * peel), direction, false);
    outline = blendOutline(initial, drop, interrupted ? ease(range(t, 0, .255)) : peel);
  } else if (t >= .76) {
    outline = blendOutline(drop, deform(destination, to, Math.sin(Math.PI * spread), direction, true), spread);
  }

  const tendrils: Tendril[] = [];
  if (interrupted) {
    const retract = ease(range(t, 0, .22));
    if (retract < 1) interrupted.tendrils.forEach(previous => {
      const base = {x: previous.base.x + center.x - interrupted.center.x, y: previous.base.y + center.y - interrupted.center.y};
      tendrils.push(tether(base, between(previous.tip, base, retract), previous.width * (1 - retract), previous.neck * (1 - retract), previous.bend));
    });
  } else {
    const primary = range(t, .075, .34);
    const side = range(t, .096, .282);
    const base = {x: center.x - direction * 4, y: center.y - 5};
    if (primary > 0 && primary < 1) {
      const snap = ease(range(primary, .75, 1));
      tendrils.push(tether(base, between({x: from.x - direction * 13, y: from.y + 1}, base, snap),
        9 * Math.sin(primary * Math.PI) ** .6, 5.5 * (1 - ease(range(primary, .11, .74))), -direction * 10));
    }
    if (side > 0 && side < 1) {
      const anchor = {x: from.x + direction * 15, y: from.y + 8};
      const root = {x: center.x + direction * 3, y: center.y - 5};
      tendrils.push(tether(root, between(anchor, root, ease(range(side, .63, 1))),
        5.6 * Math.sin(side * Math.PI), 3.2 * (1 - side), direction * 8));
    }
  }

  const reach = range(t, .63, .918);
  if (reach > 0 && reach < 1) {
    const base = {x: center.x + direction * 4, y: center.y - 5};
    const grab = ease(range(reach, 0, .45));
    const anchor = {x: to.x - direction * 8, y: to.y + 4};
    tendrils.push(tether(base, between(base, anchor, grab),
      8.6 * Math.sin(Math.PI * reach) ** .7, grab * 5.5 * (1 - ease(range(reach, .66, 1))), direction * 10));
  }
  return {center, outline, tendrils};
}

const coords = ({x, y}: Point) => x.toFixed(2) + ' ' + y.toFixed(2);

function contour(points: Point[]) {
  const size = points.length;
  let path = 'M' + coords(points[0]);
  for (let i = 0; i < size; i++) {
    const prev = points[(i + size - 1) % size];
    const start = points[i];
    const end = points[(i + 1) % size];
    const next = points[(i + 2) % size];
    const c1 = {x: start.x + (end.x - prev.x) / 6, y: start.y + (end.y - prev.y) / 6};
    const c2 = {x: end.x - (next.x - start.x) / 6, y: end.y - (next.y - start.y) / 6};
    path += 'C' + coords(c1) + ' ' + coords(c2) + ' ' + coords(end);
  }
  return path + 'Z';
}

function ribbon({base, tip, width, neck, bend}: Tendril) {
  const length = Math.hypot(tip.x - base.x, tip.y - base.y);
  if (length < 1 || width < .1) return '';
  const nx = (base.y - tip.y) / length;
  const ny = (tip.x - base.x) / length;
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const curve = bend * Math.sin(Math.PI * t) * (.56 + .44 * t);
    const axis = between(base, tip, t);
    const taper = width * (1 - t) ** 2.2 + neck * t ** 2.8 + .65 * Math.sin(Math.PI * t);
    left.push({x: axis.x + (curve + taper) * nx, y: axis.y + (curve + taper) * ny});
    right.push({x: axis.x + (curve - taper) * nx, y: axis.y + (curve - taper) * ny});
  }
  return contour(right.concat(left.reverse()));
}

export function inkPath(ink: Ink) {
  return contour(ink.outline) + ink.tendrils.map(ribbon).join('');
}
