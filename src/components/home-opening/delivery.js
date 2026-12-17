/* Each throw uses the paper's own dimensions. The release is airborne, then
   friction removes the remaining speed. The trailing leaf lands after the spine. */
export function paperDelivery(stack, control, signal) {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const desktopPlan = [
    // id, release (ms), flight, slide, approach x/y (sheet widths), initial spin,
    // pitch, bank, travel after touch, flex
    ['sunday', 0, 545, 250, 0.49, 2.45, 20, 23, -8, 0.147, 13],
    ['afternoon', 306, 490, 226, 0.8, 2.36, -19, 18, 12, 0.124, 11],
    ['little', 711, 502, 227, 0.23, 1.63, 15, 25, -6, 0.12, 15],
    ['weekend', 970, 455, 240, 1.7, 0.95, -19, 14, 18, 0.149, 10],
    ['special', 1332, 492, 360, 1.5, -0.44, -24, -9, 13, 0.226, 19],
    ['keepsake', 1900, 598, 240, 0.75, 1.46, 13, 19, 8, 0.089, 10],
  ];
  function throws() {
    const plan = desktopPlan.map((row) => row.slice());
    // Side releases keep the moving sheets clear of the introduction below the table.
    if (matchMedia('(max-width:850px)').matches) {
      const arcs = [
        [-1.67, 0.95, -14, 12, -16],
        [1.12, 1.41, 13, 12, 10],
        [-1.32, 0.4, 17, 8, -16],
        [1.54, 0.4, -17, 7, 19],
        [1.44, -0.45, -21, -8, 14],
        [1.65, 0.49, 14, 11, 13],
      ];
      plan.forEach((row, i) => row.splice(4, 5, ...arcs[i]));
    }
    return plan;
  }
  const limit = (x) => Math.max(0, Math.min(1, x)),
    sq = (x) => x * x;
  const papers = desktopPlan.map(([id]) => stack.querySelector('[data-edition="' + id + '"]'));
  let bundle = [],
    cycle = 0,
    playing = false;
  function finish() {
    cycle++;
    playing = false;
    bundle.forEach(({ el, wing, shade, animations }) => {
      animations.forEach((a) => a.cancel());
      wing.remove();
      shade.remove();
      el.classList.remove('dt-bent', 'dt-air');
    });
    stack.classList.remove('dt-flight');
    bundle = [];
    if (control) control.setAttribute('aria-label', 'Replay newspaper delivery');
  }
  function play() {
    finish();
    if (reduced.matches || !stack.offsetWidth || !Element.prototype.animate) return;
    const ticket = cycle,
      plan = throws();
    playing = true;
    if (control) control.setAttribute('aria-label', 'Restart newspaper delivery');
    const stats = papers.map((el) => {
      const css = getComputedStyle(el);
      return {
        w: parseFloat(css.width),
        h: parseFloat(css.height),
        left: css.left,
        top: css.top,
        rotation: parseFloat(css.getPropertyValue('--angle')),
        filter: css.filter,
      };
    });
    stack.classList.add('dt-flight');
    for (let i = 0; i < plan.length; i++) {
      const el = papers[i],
        face = el.firstElementChild;
      const [id, delay, air, slide, startX, startY, spin, pitch, bank, slip, flex] = plan[i];
      const { w, h, left, top, rotation, filter } = stats[i],
        duration = air + Math.max(465, slide + 80);
      const wing = face.cloneNode(true);
      wing.classList.add('dt-wing');
      wing.setAttribute('aria-hidden', 'true');
      wing.inert = true;
      el.append(wing);
      const shade = document.createElement('div');
      shade.className = 'dt-ground';
      shade.setAttribute('aria-hidden', 'true');
      Object.assign(shade.style, {
        width: w + 'px',
        height: h + 'px',
        top,
        left,
        zIndex: id === 'keepsake' ? '1' : 'auto',
      });
      el.before(shade);
      el.classList.add('dt-bent', 'dt-air');
      const animations = [];
      bundle.push({ el, wing, shade, animations });
      const track = [],
        floor = [],
        near = [],
        far = [];
      const length = Math.hypot(startX, startY);
      const headingX = startX / length,
        headingY = startY / length;
      const phase = i * 0.91;
      for (let j = 0; j <= 60; j++) {
        const t = (j / 60) * duration,
          u = limit(t / air),
          after = Math.max(0, t - air),
          r = 1 - u;
        // Flight under gravity. The last few degrees of pitch pivot about the edge on impact.
        const altitude = (1 - u * u) * (0.29 + 0.12 * u);
        const brake = sq(1 - limit(after / slide));
        const run = (length - slip) * r * (1 - 0.29 * u) + slip * brake;
        const sweep = Math.sin(u * Math.PI) * spin * 0.0036;
        const x = w * (run * headingX - sweep * headingY);
        const y = w * (run * headingY + sweep * headingX);
        const z = w * altitude;
        const settle = after > 0 ? Math.exp(-after / 74) * Math.cos(after / 51) : 1;
        const theta = rotation + spin * (0.88 * r * (1 - 0.12 * u) + 0.12 * brake);
        const tipping = pitch * (r * 0.68 + 0.32 * settle) + 4.3 * Math.sin(u * 2 * Math.PI) * r;
        const sway = bank * (r * 0.8 + 0.2 * settle) + 3 * Math.sin(phase + u * Math.PI) * r;
        const edge = after > 0 ? Math.exp(-after / 94) * Math.cos(after / 44) : 1;
        const curl = flex * ((0.57 + 0.22 * Math.sin(phase + u * 4.5)) * r + 0.43 * edge);
        const lag = after > 0 ? Math.sin(after / 46) * Math.exp(-after / 110) : 0;
        const correction =
          (Math.abs(Math.sin((tipping * Math.PI) / 180)) * h +
            Math.abs(Math.sin((sway * Math.PI) / 180)) * w) *
          0.45;
        const depth = z + correction;
        // The hand releases below/right of the camera. The lamp stays in the upper left.
        const opacity = limit(u / 0.1);
        track.push({
          transform:
            'perspective(' +
            w * 3.65 +
            'px) translate3d(' +
            x +
            'px,' +
            y +
            'px,' +
            depth +
            'px) rotateZ(' +
            theta +
            'deg) rotateX(' +
            tipping +
            'deg) rotateY(' +
            sway +
            'deg)',
          opacity,
        });
        const shadowX = x + depth * 0.4 + 1,
          shadowY = y + depth * 0.69 + 2;
        floor.push({
          transform:
            'translate3d(' +
            shadowX +
            'px,' +
            shadowY +
            'px,0) rotate(' +
            theta +
            'deg) scale(' +
            (1 - altitude * 0.15) +
            ')',
          opacity: opacity * (0.41 - 0.49 * altitude) * (1 - limit(after / 180)),
          filter: 'blur(' + Math.max(1.5, w * 0.016 + depth * 0.14) + 'px)',
        });
        const hinge = 'perspective(' + w * 2.65 + 'px) rotateX(';
        near.push({ transform: hinge + -curl * 0.56 + 'deg)' });
        far.push({
          transform: hinge + (curl + flex * 0.84 * lag) + 'deg) translateY(' + -Math.abs(curl) * 0.011 + '%)',
        });
      }
      const options = { duration, delay, fill: 'both', easing: 'linear' };
      function add(node, frames, opts = options) {
        const a = node.animate(frames, opts);
        animations.push(a);
      }
      add(el, track);
      add(shade, floor);
      add(face, near);
      add(wing, far);
      add(el, [{ filter: 'none' }, { filter: filter }], {
        duration: 205,
        delay: delay + air - 27,
        fill: 'both',
      });
      animations[0].finished.then(
        () => {
          if (cycle !== ticket) return;
          wing.remove();
          shade.remove();
          el.classList.remove('dt-bent', 'dt-air');
          animations.forEach((a) => a.cancel());
        },
        () => {},
      );
    }
    bundle[bundle.length - 1].animations[0].finished.then(
      () => {
        if (ticket === cycle) finish();
      },
      () => {},
    );
  }

  const cancel = () => {
    if (playing) finish();
  };
  stack.addEventListener('focusin', cancel, { signal });
  stack.addEventListener('pointerdown', cancel, { capture: true, signal });
  window.addEventListener('resize', cancel, { signal });
  reduced.addEventListener('change', cancel, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) cancel();
    },
    { signal },
  );
  signal.addEventListener('abort', finish, { once: true });
  return { play, finish };
}
