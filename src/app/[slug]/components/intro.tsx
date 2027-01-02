"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";

const PHRASES = [
  "Batendo o açaí…",
  "Cortando o morango…",
  "Caprichando na Nutella…",
  "Pronto!",
];
const SEEN_KEY = "kisabor:intro";

// Opening screen (like the PRESS START on Danielle's site): a cup fills with
// açaí from 0 to 100%, the toppings drop in and the screen slides away. Shown
// once per visit, skippable, and never with reduced motion. If JavaScript never
// runs, a CSS animation hides it on its own (see .intro in globals.css).
const Intro = () => {
  const [visible, setVisible] = useState(true);
  const [percent, setPercent] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const level = useRef<SVGGElement>(null);
  const wave = useRef<SVGPathElement>(null);
  const tops = useRef<SVGGElement>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = Boolean(sessionStorage.getItem(SEEN_KEY));
    } catch {}
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (seen || reduced) {
      setVisible(false);
      return;
    }

    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      timeline.kill();
      waveTween.kill();
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      gsap.to(root.current, {
        yPercent: -100,
        duration: 0.55,
        ease: "power3.inOut",
        onComplete: () => setVisible(false),
      });
    };

    const waveTween = gsap.to(wave.current, {
      x: -60,
      duration: 1.2,
      ease: "none",
      repeat: -1,
    });
    const progress = { p: 0 };
    const timeline = gsap
      .timeline({ onComplete: leave })
      .to(progress, {
        p: 100,
        duration: 2.1,
        ease: "power1.inOut",
        onUpdate: () => {
          setPercent(Math.round(progress.p));
          level.current?.setAttribute(
            "transform",
            `translate(0 ${150 - progress.p * 1.28})`,
          );
        },
      })
      .set(tops.current, { opacity: 1 })
      .from(tops.current!.children, {
        y: -40,
        duration: 0.5,
        ease: "bounce.out",
        stagger: 0.07,
      })
      .to({}, { duration: 0.25 });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") leave();
    };
    window.addEventListener("keydown", onKey);
    root.current?.querySelector("button")?.addEventListener("click", leave);
    return () => {
      window.removeEventListener("keydown", onKey);
      timeline.kill();
      waveTween.kill();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={root}
      className="intro fixed inset-0 z-[100] grid place-content-center justify-items-center gap-3 bg-[#2B0A26] text-center text-white"
      role="status"
      aria-label="Carregando o cardápio"
    >
      <svg viewBox="0 0 120 150" className="h-36 w-28" aria-hidden>
        <defs>
          <clipPath id="intro-cup">
            <path d="M14 22 L106 22 L95 144 L25 144Z" />
          </clipPath>
        </defs>
        <path
          d="M14 22 L106 22 L95 144 L25 144Z"
          fill="rgba(255,255,255,.08)"
          stroke="#FCDDEB"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <g clipPath="url(#intro-cup)">
          <g ref={level} transform="translate(0 150)">
            <path
              ref={wave}
              d="M-40 6 Q-25 -2 -10 6 T20 6 T50 6 T80 6 T110 6 T140 6 T170 6 V160 H-40Z"
              fill="#6A1A55"
            />
            <rect x="0" y="40" width="120" height="30" fill="#E4177C" />
            <text
              x="60"
              y="61"
              textAnchor="middle"
              fontFamily="Bagel Fat One"
              fontSize="15"
              fill="#fff"
            >
              Ki Sabor
            </text>
          </g>
        </g>
        <g ref={tops} opacity="0">
          <circle cx="44" cy="16" r="8" fill="#E8344A" />
          <circle cx="64" cy="12" r="8" fill="#FFE08A" />
          <circle cx="80" cy="17" r="7" fill="#E8344A" />
          <path d="M52 6 q8 -12 16 0z" fill="#fff" />
        </g>
      </svg>
      <p className="font-display text-4xl leading-none text-primary">
        <span className="block font-sans text-base text-[#D6B3CB]">mundo</span>
        Ki Sabor
      </p>
      <p className="font-display text-2xl" aria-hidden>
        {percent}%
      </p>
      <p className="min-h-6 text-[#D6B3CB]">
        {PHRASES[Math.min(3, Math.floor(percent / 34))]}
      </p>
      <button
        type="button"
        className="absolute bottom-[max(20px,env(safe-area-inset-bottom))] right-5 min-h-11 rounded-xl border border-white/40 px-4 font-semibold"
      >
        Pular introdução
      </button>
    </div>
  );
};

export default Intro;
