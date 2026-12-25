import { type ReactNode, type Ref } from 'react';
import { paperSurface } from '@/lib/book-physics';
import s from './book-reader.module.css';

type Face = (page: number, strip: [number, number]) => ReactNode;
type Options = {
  sheet: Ref<HTMLDivElement>; single: boolean; backwards: boolean;
  front: number; back: number; render: Face;
};

// Each face samples the same page at its original size. The reverse is read
// from the other edge, so lettering is upright on both sides of the fold.
export function TurningPage({sheet, single, backwards, front, back, render}: Options) {
  const count = single ? 6 : 8;
  // Perspective and device pixel rounding can expose the desk at a joint.
  // Overlap the clipped faces, compensating on the mirrored side as well.
  const bleed = 2.25;
  function face(page: number, i: number, reverse: boolean) {
    const left = i / count, right = (i + 1) / count;
    return <div className={reverse ? s.stripFace+' '+s.stripBack : s.stripFace}>
      <div className={s.stripContent} style={{width:'var(--page-width)',
        left:`calc(var(--page-width) * ${-left} - ${reverse ? bleed : 0}px)`}}>
        {render(page, [left * 100, right * 100])}
        <i className={s.paperLight}/>
      </div>
    </div>;
  }
  return <div ref={sheet} inert aria-hidden="true" className={s.turnSheet} data-paper-turn
    data-single={single} data-backwards={backwards}>
    <div className={s.paperShadow}/>
    {Array.from({length:count}, (_, i) => <div key={i} className={s.strip} data-segment
      style={{width:`calc(${100 / count}% + ${bleed}px)`}}>
      {face(front, i, false)}
      {face(back, count - i - 1, true)}
    </div>)}
  </div>;
}

// Dragging and release use the same surface. Sample the release once and
// leave the transforms and shading to the compositor until the sheet lands.
export function bindPage(root: HTMLElement) {
  const width = root.offsetWidth;
  root.style.setProperty('--page-width', width+'px');
  const backwards = root.dataset.backwards === 'true';
  const rightHinge = backwards && root.dataset.single === 'true';
  const strips = root.querySelectorAll<HTMLElement>('[data-segment]');
  const shadow = root.firstElementChild as HTMLElement;
  const animations: Animation[] = [];
  let start = 0, end = 0;

  function pose(p: number, corner: number) {
    const surface = paperSurface(p, strips.length, corner, rightHinge, backwards);
    const lift = Math.sin(Math.PI * p);
    const reach = Math.cos(Math.PI * p);
    const edge = (rightHinge ? -reach : reach) * 57 + lift * 12;
    return {
      shadow: {
        transform: 'translateX('+edge+'%) scaleX('+(.68+.54*Math.abs(reach))+')',
        opacity: Math.sqrt(lift) * .46,
      },
      parts: surface.map(({x, z, angle}) =>
        'translate3d('+x * width+'px,0,'+z * width+'px) rotateY('+angle+'rad)')
    };
  }

  function paint(progress: number, corner: number) {
    const frame = pose(progress, corner);
    shadow.style.opacity = String(frame.shadow.opacity);
    shadow.style.transform = frame.shadow.transform;
    strips.forEach((node, i) => { node.style.transform = frame.parts[i]; });
  }

  function cancel() {
    for (const a of animations) {
      a.onfinish = null;
      a.cancel();
    }
    animations.length = 0;
  }

  function settle(from: number, to: number, corner: number, duration: number, finish: () => void) {
    cancel();
    if (!duration || from === to) { finish(); return; }
    start = from;
    end = to;
    const frames = Array.from({length:33}, (_, i) => pose(from + (to - from) * i / 32, corner));
    const opts: KeyframeAnimationOptions = {
      duration, fill:'both', easing: from === 0 || from === 1 ? 'cubic-bezier(.34,.09,.34,1)' : 'cubic-bezier(.16,.48,.35,1)'
    };
    strips.forEach((node, i) => {
      animations.push(node.animate(frames.map(f => ({transform:f.parts[i]})), opts));
    });
    const sweep = shadow.animate(frames.map(f => f.shadow), opts);
    animations.push(sweep);
    sweep.onfinish = finish;
  }
  // Escape may arrive while a released leaf is still travelling. Recover its
  // eased position before cancelling, so it can return without snapping flat.
  function interrupt(corner: number) {
    const progress = animations[0]?.effect?.getComputedTiming().progress;
    if (progress == null) return;
    const position = start + (end - start) * progress;
    cancel();
    paint(position, corner);
    return position;
  }
  return {paint, settle, interrupt, cancel};
}
