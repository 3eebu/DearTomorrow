export type Capsule = {x: number; y: number; width: number; height: number};

export const duration = 650;
const diameter = 24;
const releaseEnd = .28;
const arrivalStart = .72;

const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function ballBelow(capsule: Capsule): Capsule {
  return {x: capsule.x, y: capsule.y + 34, width: diameter, height: diameter};
}

function interpolate(from: Capsule, to: Capsule, position: number, size = position): Capsule {
  return {
    x: mix(from.x, to.x, position),
    y: mix(from.y, to.y, position),
    width: mix(from.width, to.width, size),
    height: mix(from.height, to.height, size),
  };
}

export function transferInk(from: Capsule, to: Capsule, t: number, interrupted?: Capsule): Capsule {
  if (t <= 0) return interrupted ?? from;
  if (t >= 1) return to;

  const departure = interrupted ?? ballBelow(from);
  const arrival = ballBelow(to);
  if (!interrupted && t < releaseEnd) return interpolate(from, departure, ease(t / releaseEnd));
  if (t >= arrivalStart) return interpolate(arrival, to, ease((t - arrivalStart) / (1 - arrivalStart)));

  const start = interrupted ? 0 : releaseEnd;
  const flight = (t - start) / (arrivalStart - start);
  return interpolate(departure, arrival, ease(flight), ease(Math.min(1, 2 * flight)));
}

export function inkPath({x, y, width, height}: Capsule): string {
  const r = height / 2;
  const left = (x - width / 2 + r).toFixed(2);
  const right = (x + width / 2 - r).toFixed(2);
  const top = (y - r).toFixed(2);
  const bottom = (y + r).toFixed(2);
  const radius = r.toFixed(2);
  return ['M', left, top, 'H', right, 'A', radius, radius, 0, 0, 1, right, bottom,
    'H', left, 'A', radius, radius, 0, 0, 1, left, top, 'Z'].join(' ');
}
