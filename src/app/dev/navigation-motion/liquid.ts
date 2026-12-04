export type Point = {x: number; y: number};
export type Capsule = Point & {width: number; height: number};
export type Ink = {center: Point; outline: Point[]};

export const duration = 820;
export const releaseEnd = .34;
export const arrivalStart = .66;

const sampleCount = 80;
const angles = Array.from({length: sampleCount}, (_, index) => {
  const angle = 2 * Math.PI * index / sampleCount;
  return {x: Math.cos(angle), y: Math.sin(angle)};
});

const drips = [
  {offset: -.28, radius: .13, depth: 12, appear: .04, retract: .59},
  {offset: .025, radius: .17, depth: 27, appear: 0, retract: .84},
  {offset: .295, radius: .125, depth: 17, appear: .12, retract: .73},
];

const unit = (n: number) => Math.min(1, Math.max(0, n));
const range = (t: number, start: number, end: number) => unit((t - start) / (end - start));
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: Point, b: Point, t: number): Point => ({x: mix(a.x, b.x, t), y: mix(a.y, b.y, t)});

function capsuleOutline(box: Capsule): Point[] {
  const radius = box.height / 2;
  const halfLine = Math.max(0, box.width / 2 - radius);
  return angles.map(({x, y}) => {
    const dx = Math.abs(x);
    const dy = Math.abs(y);
    const reach = dy > 0 && radius * dx <= halfLine * dy
      ? radius / dy
      : halfLine * dx + Math.sqrt(Math.max(0, radius * radius - halfLine * halfLine * dy * dy));
    return {x: box.x + x * reach, y: box.y + y * reach};
  });
}

function capsuleInk(box: Capsule): Ink {
  return {center: box, outline: capsuleOutline(box)};
}

function dropCenter(box: Capsule, direction: number): Point {
  return {x: box.x + direction * 9, y: box.y + 38};
}

function dropOutline(center: Point, direction: number, stretch: number): Point[] {
  return angles.map(({x, y}) => ({
    x: center.x + x * 11.5 * (1 + .10 * stretch) + y * direction * stretch * 1.4,
    y: center.y + y * 12 * (1 - .08 * stretch),
  }));
}

function blendOutline(first: Point[], last: Point[], progress: number): Point[] {
  return first.map((point, index) => between(point, last[index], progress));
}

// A continuous lower edge keeps the three rounded drips part of the same sheet of ink.
function drippingCapsule(box: Capsule, progress: number, direction: number): Ink {
  const pull = ease(range(progress, .18, .92));
  const gather = ease(range(progress, .48, 1));
  const drop = dropCenter(box, direction);
  const sheet: Capsule = {
    ...between(box, drop, pull),
    width: mix(box.width, 29, pull),
    height: mix(box.height, 21, pull),
  };

  const lobes = drips.map(({offset, radius, depth, appear, retract}) => ({
    offset,
    radius,
    depth: depth * ease(range(progress, appear, appear + .29)) * (1 - ease(range(progress, retract, 1))),
  }));

  const outline = capsuleOutline(sheet).map(point => {
    const edge = (point.x - sheet.x) * direction / sheet.width;
    const lower = ease(unit((point.y - sheet.y) / (sheet.height / 2)));
    let x = point.x;
    let y = point.y;
    for (const lobe of lobes) {
      const distance = (edge - lobe.offset) / lobe.radius;
      if (Math.abs(distance) >= 1) continue;
      const squared = distance ** 2;
      const bulb = (1 - (.28 * squared + .72 * squared ** 2)) ** 2;
      const length = lobe.depth * lower;
      y += bulb * length;
      x += direction * distance * bulb * length * .22;
    }
    return {x, y};
  });

  return {
    center: between(sheet, drop, gather),
    outline: blendOutline(outline, dropOutline(drop, direction, 0), gather),
  };
}

export function transferInk(from: Capsule, to: Capsule, progress: number, interrupted?: Ink): Ink {
  const t = unit(progress);
  if (t === 0) return interrupted ?? capsuleInk(from);
  if (t === 1) return capsuleInk(to);
  const direction = Math.sign(to.x - (interrupted?.center.x ?? from.x)) || 1;

  if (t >= arrivalStart) {
    // Play the departure geometry backward at the destination.
    return drippingCapsule(to, 1 - range(t, arrivalStart, 1), -direction);
  }
  if (!interrupted && t < releaseEnd) {
    return drippingCapsule(from, range(t, 0, releaseEnd), direction);
  }

  const departure = interrupted?.center ?? dropCenter(from, direction);
  const approach = dropCenter(to, -direction);
  const travel = range(t, interrupted ? 0 : releaseEnd, arrivalStart);
  const arch = Math.sin(Math.PI * travel) ** 2;
  const center = between(departure, approach, ease(travel));
  center.y += Math.min(14, Math.max(0, approach.y + 14 - departure.y)) * arch;
  const drop = dropOutline(center, direction, arch);

  if (!interrupted) return {center, outline: drop};

  // Shift the visible outline with its own center as it gathers into the traveling drop.
  const outline = interrupted.outline.map(point => ({
    x: point.x + center.x - departure.x,
    y: point.y + center.y - departure.y,
  }));
  return {center, outline: blendOutline(outline, drop, ease(range(travel, 0, .46)))};
}

const coords = ({x, y}: Point) => x.toFixed(2) + ' ' + y.toFixed(2);

export function inkPath({outline}: Ink) {
  const size = outline.length;
  let path = 'M' + coords(outline[0]);
  for (let index = 0; index < size; index++) {
    const previous = outline[(index + size - 1) % size];
    const start = outline[index];
    const end = outline[(index + 1) % size];
    const next = outline[(index + 2) % size];
    const c1 = {x: start.x + (end.x - previous.x) / 6, y: start.y + (end.y - previous.y) / 6};
    const c2 = {x: end.x - (next.x - start.x) / 6, y: end.y - (next.y - start.y) / 6};
    path += 'C' + coords(c1) + ' ' + coords(c2) + ' ' + coords(end);
  }
  return path + 'Z';
}
