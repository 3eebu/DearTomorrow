"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./about-keepsake.module.css";

const recording = {
  title: "Javeda Zindagi",
  credit: "Violin cover by Elena Blinova",
};

const petals = [
  { path: "M 1399 570 L 1404 544 Q 1430 493 1488 495 L 1534 522 L 1534 575 L 1422 575 L 1418 559 Z", className: styles.looseRight },
  { path: "M 609 922 L 618 896 Q 650 871 667 846 Q 702 831 743 845 L 751 878 L 713 935 Z", className: styles.looseBottom },
];

// Each feather ends before the eye region. Its inverse on the fixed painting
// gives the moving patch exactly the coverage it replaces along the join.
const details = [
  { name: "upper-blossom", x: 312, y: 115, rx: 126, ry: 139, angle: 9, className: styles.upperBlossom },
  { name: "outer-petal", x: 119, y: 225, rx: 94, ry: 83, angle: 12, className: styles.outerPetal },
  { name: "bud", x: 766, y: 177, rx: 105, ry: 70, angle: -13, className: styles.bud },
  { name: "right-petal", x: 1424, y: 805, rx: 110, ry: 83, angle: 14, className: styles.rightPetal },
  { name: "lower-blossom", x: 1233, y: 901, rx: 99, ry: 78, angle: -25, className: styles.lowerBlossom },
  { name: "hair-curl", x: 1347, y: 199, rx: 113, ry: 50, angle: 14, className: styles.hair },
];

function Watercolor() {
  const id = useId();
  const frame = useRef<SVGSVGElement>(null);
  const [motion, setMotion] = useState<"still" | "running" | "paused">("still");

  useEffect(() => {
    const artwork = frame.current;
    if (!artwork || !("IntersectionObserver" in window)) return;
    let inView = false;
    const sync = () => setMotion(current =>
      inView && !document.hidden ? "running" : current === "still" ? "still" : "paused",
    );
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(artwork);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <figure className={styles.painting}>
      <svg
        ref={frame}
        className={styles.watercolor}
        data-watercolor-motion={motion}
        width="1536" height="1024" viewBox="0 0 1536 1024"
        role="img"
        aria-label="Watercolor of a woman’s brown eyes framed by blush flowers and loose strands of dark hair"
        focusable="false"
      >
        <defs>
          <image id={id + "-paint"} href="/about/watercolor-eyes.webp" width="1536" height="1024" />
          {petals.map(({ path }, index) => (
            <clipPath id={id + "-loose-" + index} key={path}><path d={path} /></clipPath>
          ))}
          <radialGradient id={id + "-feather"}>
            <stop offset=".37" stopColor="white" />
            <stop offset=".69" stopColor="white" stopOpacity=".54" />
            <stop offset=".88" stopColor="white" stopOpacity=".14" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id + "-feather-cut"} href={`#${id}-feather`}>
            <stop offset=".37" stopColor="black" />
            <stop offset=".69" stopColor="black" stopOpacity=".54" />
            <stop offset=".88" stopColor="black" stopOpacity=".14" />
            <stop offset="1" stopColor="black" stopOpacity="0" />
          </radialGradient>
          <mask id={id + "-fixed"} x="0" y="0" width="1536" height="1024" maskUnits="userSpaceOnUse">
            <rect width="1536" height="1024" fill="white" />
            {details.map(({ name, x, y, rx, ry, angle }) => (
              <ellipse key={name} cx={x} cy={y} rx={rx} ry={ry}
                transform={`rotate(${angle} ${x} ${y})`} fill={`url(#${id}-feather-cut)`} />
            ))}
            {petals.map(({ path }) => <path key={path} d={path} fill="black" />)}
          </mask>
          {details.map(({ name, x, y, rx, ry, angle }) => {
            const extent = Math.max(rx, ry);
            return (
              <g key={name}>
                <mask id={id + "-" + name} maskUnits="userSpaceOnUse"
                  x={x-extent} y={y-extent} width={extent*2} height={extent*2}>
                  <ellipse cx={x} cy={y} rx={rx} ry={ry}
                    transform={`rotate(${angle} ${x} ${y})`} fill={`url(#${id}-feather)`} />
                </mask>
                {/* Bound the composited layer to the feather, not the full image referenced by use. */}
                <clipPath id={id + "-bounds-" + name}>
                  <rect x={x-extent-6} y={y-extent-6} width={extent*2+12} height={extent*2+12} />
                </clipPath>
              </g>
            );
          })}
        </defs>
        <use className={styles.still} href={`#${id}-paint`} />
        <g className={styles.animated}>
          <use href={`#${id}-paint`} mask={`url(#${id}-fixed)`} />
          {details.map(({ name, className }) => (
            <g key={name} className={`${styles.attached} ${styles.moving} ${className}`}
              clipPath={`url(#${id}-bounds-${name})`}>
              <use mask={`url(#${id}-${name})`} href={`#${id}-paint`} />
            </g>
          ))}
          {petals.map(({ path, className }, index) => (
            <g key={path} className={`${styles.moving} ${className}`}>
              <use href={`#${id}-paint`} clipPath={`url(#${id}-loose-${index})`} />
            </g>
          ))}
        </g>
      </svg>
      <figcaption>The eyes I fell in love with, and the eyes I dream of seeing again in our daughter</figcaption>
    </figure>
  );
}

export function MusicKeepsake({ source }: { source: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, []);

  async function togglePlayback() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    setFailed(false);
    if (player.error) player.load();
    try {
      await player.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }

  return (
    <aside className={styles.music} aria-label="A song for her">
      <div className={styles.song}>
        <p className={styles.label}>A song for her</p>
        <h3>{recording.title}</h3>
        <p className={styles.credit}>{recording.credit}</p>
      </div>
      <audio ref={audio} src={source} preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <div className={styles.actions}>
        <button type="button" onClick={togglePlayback}>
          <span className={styles.playMark} aria-hidden="true">
            <svg viewBox="0 0 38 38" fill="none">
              <path d={playing ? "M14.5 13.5h3.5v11h-3.5Zm6.5 0h3.5v11H21Z" : "M16 13.5v11l9-5.5-9-5.5Z"} fill="currentColor" />
              <path pathLength="1" d="M32 27C38 16 31 6 21 5 10 3 4 10 4 19c1 11 8 16 18 14 4-1 7-3 10-6Z" />
            </svg>
          </span>
          {playing ? "Pause song" : failed ? "Try again" : "Play song"}
        </button>
        {failed && <p className={styles.audioError} role="status">The song couldn’t play.</p>}
      </div>
    </aside>
  );
}

export function AboutKeepsake({ children }: { children: ReactNode }) {
  const portrait = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = portrait.current;
    const text = ink.current;
    const header = document.querySelector<HTMLElement>(".dt-global-header");
    const footer = document.querySelector<HTMLElement>(".dt-bottom-nav");
    if (!frame?.parentElement || !text || !header || !window.IntersectionObserver || !window.ResizeObserver ||
        !CSS.supports("background-clip", "text") || !CSS.supports("mask-image", "linear-gradient(black, transparent)")) return;

    const motion = matchMedia("screen and (prefers-reduced-motion: no-preference) and (forced-colors: none)");
    let visible = false;
    let pending = 0;
    let top = 0;

    // One moving gradient for the whole letter, including long, reflowing
    // paragraphs. Nothing to split, measure or animate per word.
    const paint = () => {
      pending = 0;
      const art = frame.getBoundingClientRect();
      const edge = Math.round(art.bottom - text.getBoundingClientRect().top);
      // The eyes are about halfway down the portrait, including its caption.
      const presence = Math.min(1, Math.max(0, 1 + (art.top - top) / (art.height * .5)));
      text.style.setProperty("--edge", edge + "px");
      text.style.setProperty("--presence", presence.toFixed(3));
    };

    function schedule() {
      if (!pending) pending = requestAnimationFrame(paint);
    }

    const sync = () => {
      top = header.offsetHeight;
      const enabled = visible && motion.matches && !document.hidden;
      const readingRoom = innerHeight - top - frame.offsetHeight - (footer?.offsetHeight ?? 0);
      const pin = enabled && readingRoom >= 6 * parseFloat(getComputedStyle(text).lineHeight);
      frame.style.top = pin ? top + "px" : "";
      frame.toggleAttribute("data-pinned", pin);
      text.toggleAttribute("data-ink", enabled);
      if (enabled) {
        window.addEventListener("scroll", schedule, { passive: true });
        schedule();
      } else {
        window.removeEventListener("scroll", schedule);
        cancelAnimationFrame(pending);
        pending = 0;
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { rootMargin: "100px 0px" });
    observer.observe(frame.parentElement);
    const resize = new ResizeObserver(sync);
    for (const element of [header, frame, text]) resize.observe(element);
    if (footer) resize.observe(footer);
    window.addEventListener("resize", sync);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", sync);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(pending);
    };
  }, []);

  return (
    <div className={styles.keepsake}>
      <div ref={portrait} className={styles.portrait} data-portrait>
        <Watercolor />
      </div>
      <div ref={ink} className={styles.story}>{children}</div>
    </div>
  );
}
