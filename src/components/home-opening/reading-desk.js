import { paperDelivery } from './delivery';

// The homepage keeps native touch scrolling. The full desk owns its gestures.
export function mountDesk(root, renderEdition) {
  const controller = new AbortController();
  const { signal } = controller;
  function on(node, type, handler, capture = false) {
    node.addEventListener(type, handler, { signal, capture });
  }
  const dialog = root.querySelector('.dt-reading');
  const $ = (id) => dialog.querySelector('#' + id);
  const main = dialog.querySelector('.desk-scroll'),
    desk = $('desk'),
    reader = $('reader'),
    plain = $('text');
  const openBtn = $('open'),
    toggle = $('toggle'),
    fit = $('fit'),
    minus = $('minus'),
    plus = $('plus');
  const indexBox = $('indexBox'),
    resetBtn = $('resetDesk');
  const motionOff = matchMedia('(prefers-reduced-motion:reduce)');
  const homeArea = root.querySelector('.collection');
  // Store fractional offsets so a moved edition follows the reader between views.
  const locations = new Map();
  let lastZ = 3;
  const landing = surface(homeArea, homeArea, homeArea.querySelector('.replay'), true);
  const full = surface(main, $('frame'), $('replayMotion'), false);
  // 0 = desk, 1 = unfolded newsprint, 2 = single-column text.
  let mode = 0,
    z = 1,
    prevView = [1, 0, 0],
    readingView = null,
    active = null;
  function surface(main, frame, replay, home) {
    const stack = main.querySelector('.stack');
    const focusRing = stack.querySelector('.paperFocus');
    const delivery = paperDelivery(stack, replay, signal);
    function focusFrame() {
      const el = stack.querySelector('.paper:focus-within');
      focusRing.hidden = !el || !document.activeElement.matches(':focus-visible');
      if (focusRing.hidden) return;
      Object.assign(focusRing.style, {
        width: el.offsetWidth + 'px',
        height: el.offsetHeight + 'px',
        left: el.offsetLeft + 'px',
        top: el.offsetTop + 'px',
        rotate: getComputedStyle(el).getPropertyValue('--angle'),
        translate: el.style.translate || 'none',
      });
    }
    on(stack, 'focusin', () => requestAnimationFrame(focusFrame));
    on(stack, 'focusout', () => (focusRing.hidden = true));
    const pages = Array.from(stack.querySelectorAll('.paper'));
    const touches = new Map();
    let gesture = null,
      blockClick = false,
      pinch = null,
      allowHint = true,
      space = false;
    const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
    function hint() {
      if (!home) $('hint').hidden = mode !== 0 || !allowHint || z !== 1;
    }
    function geometry(el) {
      const frameBox = frame.getBoundingClientRect(),
        stack = el.parentNode.getBoundingClientRect();
      const W = frameBox.width,
        H = frameBox.height;
      const cx = stack.left - frameBox.left + el.offsetLeft + el.offsetWidth / 2,
        cy = stack.top - frameBox.top + el.offsetTop + el.offsetHeight / 2;
      const a = (parseFloat(getComputedStyle(el).getPropertyValue('--angle')) * Math.PI) / 180;
      const dx = (el.offsetWidth * Math.cos(a) + el.offsetHeight * Math.abs(Math.sin(a))) * 0.504;
      const dy = (el.offsetHeight * Math.cos(a) + el.offsetWidth * Math.abs(Math.sin(a))) * 0.504;
      return {
        W,
        H,
        minX: Math.min(0, dx - cx),
        maxX: Math.max(0, W - dx - cx),
        minY: Math.min(0, dy - cy + (home ? H * 0.12 : 0)),
        maxY: Math.max(0, H - dy - cy),
      };
    }
    function offset(el, g) {
      const p = locations.get(el.dataset.edition);
      return p ? [clamp(p.x * g.W, g.minX, g.maxX), clamp(p.y * g.H, g.minY, g.maxY)] : [0, 0];
    }
    function shift(el, g, x, y) {
      x = clamp(x, g.minX, g.maxX);
      y = clamp(y, g.minY, g.maxY);
      locations.set(el.dataset.edition, { x: x / g.W, y: y / g.H, order: el.style.zIndex });
      el.style.translate = x + 'px ' + y + 'px';
      return [x, y];
    }
    function rearrange() {
      if (!stack.offsetWidth) return;
      for (const el of pages) {
        const stored = locations.get(el.dataset.edition);
        cancelSlide(el);
        el.style.zIndex = stored?.order ?? '';
        el.style.translate = stored
          ? offset(el, geometry(el))
              .map((n) => n + 'px')
              .join(' ')
          : '';
      }
      focusFrame();
    }
    function cancelSlide(el) {
      el.getAnimations()
        .filter((a) => a.id === 'slip')
        .forEach((a) => a.cancel());
    }
    function slip(el, x, y, duration) {
      if (!motionOff.matches && duration)
        el.animate([{ translate: x + 'px ' + y + 'px' }, { translate: el.style.translate || '0px 0px' }], {
          id: 'slip',
          duration,
          easing: 'cubic-bezier(.18,.70,.32,1)',
        });
    }
    function resetDesk(quick = false) {
      release(true);
      pinch = null;
      touches.clear();
      delivery.finish();
      for (const el of pages) {
        cancelSlide(el);
        const [x, y] = offset(el, geometry(el));
        el.style.removeProperty('translate');
        el.style.removeProperty('z-index');
        if (!quick && (home || z === 1) && (x || y)) slip(el, x, y, 380);
      }
      lastZ = 3;
      locations.clear();
      allowHint = true;
      if (!home) {
        z = 1;
        resize();
        main.scrollTo(0, 0);
        hint();
      }
    }
    function release(cancel = false) {
      const g = gesture;
      gesture = null;
      main.classList.remove('dragging');
      if (!g) return;
      if (g.handle.hasPointerCapture(g.id)) g.handle.releasePointerCapture(g.id);
      if (g.el && g.moving) {
        const el = g.el;
        el.classList.remove('held');
        el.style.removeProperty('rotate');
        el.firstElementChild.style.removeProperty('transform');
        const [x, y] = offset(el, g.geo);
        if (cancel) {
          el.style.zIndex = g.order;
          shift(el, g.geo, ...g.home);
          slip(el, x, y, 170);
        } else if (!motionOff.matches) {
          const decay = clamp(1 - (performance.now() - g.last) / 90, 0, 1);
          const cap = Math.min(el.offsetWidth * 0.12, 46);
          shift(el, g.geo, x + clamp(g.vx * 38 * decay, -cap, cap), y + clamp(g.vy * 38 * decay, -cap, cap));
          slip(el, x, y, 234);
        }
      }
    }
    function coords(e) {
      return { x: e.clientX, y: e.clientY };
    }
    function fingers() {
      const [a, b] = [...touches.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)) };
    }
    function pointerDown(e) {
      if (home && e.pointerType === 'touch') blockClick = false;
      if (home && (e.pointerType === 'touch' || !e.target.closest('.paper'))) return;
      if ((!home && mode === 2) || e.button !== 0 || (e.target === main && e.clientX >= main.clientWidth))
        return;
      if (e.pointerType === 'touch' && mode === 1) return;
      if (e.pointerType === 'touch') {
        touches.set(e.pointerId, coords(e));
        if (touches.size >= 2) {
          if (touches.size === 2) {
            release(true);
            blockClick = true;
            const center = fingers(),
              r = main.getBoundingClientRect();
            pinch = {
              ...center,
              z,
              u: (main.scrollLeft + center.x - r.left) / main.scrollWidth,
              v: (main.scrollTop + center.y - r.top) / main.scrollHeight,
            };
          }
          return;
        }
      }
      if (gesture || pinch) return;
      blockClick = false;
      focusRing.hidden = true;
      const el = space ? null : e.target.closest('.paper');
      const handle = el ? el.querySelector('button') : main;
      const geo = el ? geometry(el) : null;
      gesture = {
        el,
        handle,
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        lx: e.clientX,
        ly: e.clientY,
        last: performance.now(),
        vx: 0,
        vy: 0,
        geo,
        home: el ? offset(el, geo) : [main.scrollLeft, main.scrollTop],
        order: el?.style.zIndex,
        moving: false,
      };
      if (e.pointerType === 'mouse') e.preventDefault();
    }
    function pointerMove(e) {
      if (touches.has(e.pointerId)) touches.set(e.pointerId, coords(e));
      if (pinch) {
        if (touches.size !== 2) return;
        const c = fingers(),
          r = main.getBoundingClientRect();
        z = clamp((pinch.z * c.d) / pinch.d, 0.75, 3);
        resize();
        rearrange();
        hint();
        main.scrollTo(pinch.u * main.scrollWidth - c.x + r.left, pinch.v * main.scrollHeight - c.y + r.top);
        return;
      }
      const g = gesture;
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x,
        dy = e.clientY - g.y,
        el = g.el;
      if (!g.moving) {
        if (Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 8 : 5)) return;
        g.moving = true;
        blockClick = true;
        allowHint = false;
        hint();
        if (g.handle.isConnected) g.handle.setPointerCapture(e.pointerId);
        main.classList.add('dragging');
        if (el) {
          cancelSlide(el);
          el.style.zIndex = ++lastZ;
          el.classList.add('held');
        }
      }
      if (!el) {
        main.scrollTo(g.home[0] - dx, g.home[1] - dy);
        return;
      }
      const now = performance.now(),
        delta = Math.max(8, now - g.last);
      g.vx = g.vx * 0.48 + (0.52 * (e.clientX - g.lx)) / delta;
      g.vy = g.vy * 0.48 + (0.52 * (e.clientY - g.ly)) / delta;
      g.lx = e.clientX;
      g.ly = e.clientY;
      g.last = now;
      // Avoid invalidating inherited styles on every line of type while dragging.
      if (!motionOff.matches) {
        el.style.rotate = clamp(-g.vx * 1.9, -3, 3) + 'deg';
        el.firstElementChild.style.transform =
          'perspective(85cqw) rotateX(' + clamp(g.vy * 2.2, -3, 3) + 'deg)';
      }
      shift(el, g.geo, g.home[0] + dx, g.home[1] + dy);
    }
    function pointerEnd(e) {
      touches.delete(e.pointerId);
      if (!touches.size) pinch = null;
      if (gesture?.id === e.pointerId) {
        const tap =
          e.type === 'pointerup' &&
          e.pointerType === 'touch' &&
          gesture.el &&
          !gesture.moving &&
          Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 8;
        const handle = gesture.handle;
        release(e.type === 'pointercancel');
        if (tap) {
          blockClick = true;
          choose(handle.closest('.paper'));
        }
      }
    }

    on(main, 'pointerdown', pointerDown);
    on(window, 'pointermove', pointerMove);
    on(window, 'pointerup', pointerEnd);
    on(window, 'pointercancel', pointerEnd);
    on(stack, 'click', (event) => {
      const paper = event.target.closest('.paper');
      if (paper && (!blockClick || event.detail === 0)) choose(paper);
    });
    function cancel() {
      release(true);
      touches.clear();
      pinch = null;
      space = false;
    }
    on(window, 'blur', cancel);
    on(window, 'resize', () => {
      cancel();
      rearrange();
    });
    on(window, 'keydown', (e) => {
      if (e.key === 'Escape' && gesture) {
        e.preventDefault();
        cancel();
      }
    });
    on(main, 'keydown', (e) => {
      if (!home && (indexBox.open || mode)) return;

      if (!home && e.code === 'Space' && !e.target.closest('button')) {
        space = true;
        e.preventDefault();
      }
      const el = e.target.closest('.paper');
      const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!el || !dirs[e.key] || gesture) return;
      e.preventDefault();
      delivery.finish();
      const g = geometry(el),
        [x, y] = offset(el, g),
        [dx, dy] = dirs[e.key],
        step = e.shiftKey ? 48 : 14;
      el.style.zIndex = ++lastZ;
      cancelSlide(el);
      shift(el, g, x + dx * step, y + dy * step);
      focusFrame();
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      allowHint = false;
      hint();
    });

    on(window, 'keyup', (e) => {
      if (e.code === 'Space') space = false;
    });
    on(replay, 'click', () => {
      resetDesk(true);
      delivery.play();
    });
    return { rearrange, delivery, resetDesk, hint, cancel };
  }
  function resize() {
    if (mode === 2) return;
    const base = mode
      ? Math.min(main.clientWidth * 0.94, 780)
      : Math.min(main.clientWidth * 0.98, main.clientHeight * 0.943, innerHeight * 0.9);
    const view = mode ? reader : desk;
    view.style.width = base * z + 'px';
    fit.textContent = Math.round(z * 100) + '%';
    plus.disabled = z >= 3;
    minus.disabled = z <= 0.75;
  }
  function zoom(value) {
    full.delivery.finish();
    const x = (main.scrollLeft + main.clientWidth / 2) / main.scrollWidth,
      y = (main.scrollTop + main.clientHeight / 2) / main.scrollHeight;
    z = Math.min(3, Math.max(0.75, value));
    resize();
    full.rearrange();
    full.hint();
    main.scrollTo(x * main.scrollWidth - main.clientWidth / 2, y * main.scrollHeight - main.clientHeight / 2);
  }
  function show(to) {
    $('replayMotion').hidden = !!to;
    resetBtn.hidden = !!to;
    reader.getAnimations().forEach((a) => a.cancel());
    if (mode === 1 && to === 2) readingView = [z, main.scrollLeft, main.scrollTop];
    if (!mode) {
      readingView = null;
      prevView = [z, main.scrollLeft, main.scrollTop];
    }
    mode = to;
    desk.hidden = !!mode;
    reader.hidden = mode !== 1;
    plain.hidden = mode !== 2;
    if (!mode) main.setAttribute('aria-label', 'Explore the newspapers');
    toggle.hidden = !mode;
    toggle.textContent = mode === 2 ? 'Paper view' : 'Read text';
    for (const el of [fit, plus, minus]) el.hidden = mode === 2;
    openBtn.textContent = mode ? 'Back to desk' : 'All editions';
    const v = !mode ? prevView : mode === 1 && readingView ? readingView : [1, 0, 0];
    z = v[0];
    resize();
    full.rearrange();
    main.scrollTo(v[1], v[2]);
    full.hint();
    main.focus({ preventScroll: true });
  }
  function openDesk() {
    landing.delivery.finish();
    dialog.showModal();
    show(0);
  }
  function choose(item) {
    full.delivery.finish();
    landing.delivery.finish();
    const launch = item.getBoundingClientRect(),
      id = item.dataset.edition;
    if (!dialog.open) {
      item.querySelector('button').focus({ preventScroll: true });
      openDesk();
    }
    active = desk.querySelector('[data-edition="' + id + '"] button');
    renderEdition(id);
    main.setAttribute('aria-label', active.getAttribute('aria-label').slice(5));
    show(1);
    openFrom(launch, item);
  }
  function openFrom(rect, item) {
    if (motionOff.matches) return;
    const dest = reader.firstElementChild.getBoundingClientRect();
    const x = rect.left + rect.width / 2 - dest.left - dest.width / 2;
    const y = rect.top + rect.height / 2 - dest.top - dest.height / 2;
    const angle = getComputedStyle(item).getPropertyValue('--angle').trim() || '0deg';
    const s = rect.width / dest.width;
    reader.style.transformOrigin = '50% ' + dest.height / 2 + 'px';
    reader.animate(
      [
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + s + ') rotate(' + angle + ')' },
        { transform: 'translate(0px,0px) scale(1) rotate(0deg)' },
      ],
      { duration: 435, easing: 'cubic-bezier(.19,.8,.3,1)' },
    );
  }

  function back() {
    show(0);
    active?.focus({ preventScroll: true });
  }
  function close() {
    full.cancel();
    full.delivery.finish();
    if (mode) show(0);
    dialog.close();
    landing.rearrange();
  }
  on(root.querySelector('.explore'), 'click', openDesk);
  on($('closeDesk'), 'click', close);
  on(dialog, 'cancel', (event) => {
    event.preventDefault();
    if (mode) back();
    else close();
  });
  on(resetBtn, 'click', () => full.resetDesk());
  on(plus, 'click', () => zoom(z + 0.25));
  on(minus, 'click', () => zoom(z - 0.25));
  on(fit, 'click', () => zoom(1));
  on(toggle, 'click', () => show(mode === 2 ? 1 : 2));
  on(openBtn, 'click', () => {
    if (mode) back();
    else {
      full.delivery.finish();
      indexBox.showModal();
    }
  });
  on($('issues'), 'click', (e) => {
    const id = e.target.closest('button')?.dataset.story;
    if (!id) return;
    indexBox.close();
    choose(desk.querySelector('[data-edition="' + id + '"]'));
  });
  on($('closeIndex'), 'click', () => indexBox.close());
  on(indexBox, 'click', (e) => {
    const r = indexBox.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      indexBox.close();
  });
  on(window, 'resize', () => {
    if (dialog.open) {
      resize();
      full.rearrange();
    }
  });
  on(main, 'wheel', full.delivery.finish);
  landing.delivery.play();
  homeArea.dataset.ready = '';
  return () => controller.abort();
}
