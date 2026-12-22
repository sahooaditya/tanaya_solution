"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const signals = [
  { label: "Project", path: "M -28 63 C 70 63 115 114 247 129", delay: "0s" },
  { label: "Task", path: "M -24 128 C 65 128 150 130 247 129", delay: "-1.8s" },
  { label: "Team", path: "M -28 202 C 76 202 135 147 247 129", delay: "-3.1s" },
  { label: "Deadline", path: "M -28 63 C 70 63 115 114 247 129", delay: "-4.3s" },
  { label: "Review", path: "M -28 202 C 76 202 135 147 247 129", delay: "-1.4s" },
  { label: "Status", path: "M -24 128 C 65 128 150 130 247 129", delay: "-5.2s" },
];

const moments = [
  { title: "Project created", detail: "Website redesign", tag: "PROJECT" },
  { title: "Task assigned", detail: "Review homepage", tag: "TASK" },
  { title: "Milestone reached", detail: "Design approved", tag: "MILESTONE" },
];

export function WorkspaceMotion() {
  const svg = useRef<SVGSVGElement>(null);
  const [paused, setPaused] = useState(false);
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused) svg.current?.pauseAnimations?.();
    else svg.current?.unpauseAnimations?.();
  }, [paused]);

  return (
    <figure className="workspace-motion" data-paused={paused}>
      <div className="workspace-motion-scene">
        <svg ref={svg} viewBox="0 0 520 260" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={`${id}-glow`}>
              <stop stopColor="var(--motion-glow)" stopOpacity=".72" />
              <stop offset="1" stopColor="var(--motion-background)" stopOpacity="0" />
            </radialGradient>
            <pattern id={`${id}-dots`} width="13" height="13" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="var(--motion-accent)" opacity=".22" />
            </pattern>
            <filter id={`${id}-soft`} x="-50%" y="-100%" width="200%" height="300%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>
          <ellipse cx="245" cy="130" rx="260" ry="190" fill={`url(#${id}-glow)`} />
          <rect x="18" y="44" width="225" height="172" fill={`url(#${id}-dots)`} opacity=".55" />
          <g fill="none" stroke="var(--motion-accent)" strokeWidth="1">
            {[83, 125, 173, 220].map((radius) => (
              <circle key={radius} cx="246" cy="130" r={radius} opacity=".19" />
            ))}
            <g className="motion-trails" strokeWidth="2" strokeDasharray="5 11" opacity=".65">
              <path d="M -28 63 C 70 63 115 114 247 129" />
              <path d="M -24 128 C 65 128 150 130 247 129" />
              <path d="M -28 202 C 76 202 135 147 247 129" />
            </g>
          </g>
          {signals.map((signal) => (
            <g key={signal.label}>
              <animateMotion dur="6s" begin={signal.delay} repeatCount="indefinite" path={signal.path} />
              <rect x="-27" y="-9" width="54" height="18" rx="9" fill="var(--motion-glow)" opacity=".35" filter={`url(#${id}-soft)`} />
              <rect x="-27" y="-9" width="54" height="18" rx="9" fill="var(--motion-chip)" stroke="var(--motion-border)" />
              <text textAnchor="middle" y="3.5" fill="var(--motion-text)" fontSize="9" fontFamily="monospace">{signal.label}</text>
            </g>
          ))}
          <ellipse cx="365" cy="130" rx="145" ry="100" fill={`url(#${id}-glow)`} opacity=".45" />
          <circle cx="246" cy="65" r="3" fill="var(--motion-highlight)" />
          <text x="255" y="68" fill="var(--motion-accent)" fontSize="9" fontWeight="700" letterSpacing="1.2" fontFamily="monospace">WORKSPACE STREAM</text>
          <path d="M 244 79 H 486" stroke="#ffffff" opacity=".12" />
          {moments.map((moment, index) => (
            <g key={moment.title} className={`motion-moment motion-moment-${index}`}>
              <text x="245" y="101" fill="var(--motion-text)" fontSize="17" fontWeight="700">{moment.title}</text>
              <text x="245" y="120" fill="var(--motion-muted)" fontSize="12">{moment.detail}</text>
              <rect x="245" y="161" width="83" height="22" rx="5" fill="var(--motion-chip)" stroke="var(--motion-border)" />
              <text x="286.5" y="175" textAnchor="middle" fill="var(--motion-accent)" fontSize="9" fontWeight="700" letterSpacing=".5">{moment.tag}</text>
            </g>
          ))}
          <text x="245" y="142" fill="var(--motion-muted)" fontSize="8" letterSpacing=".8" fontFamily="monospace">PROGRESS</text>
          <rect x="245" y="148" width="240" height="3" rx="1.5" fill="var(--motion-chip)" />
          <rect className="motion-progress" x="245" y="148" width="240" height="3" rx="1.5" fill="var(--motion-highlight)" />
          <text x="485" y="198" textAnchor="end" fill="var(--motion-muted)" fontSize="9" fontFamily="monospace">WorkSphere</text>
        </svg>
      </div>
      <figcaption>
        <span>Workspace motion preview</span>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play animation" : "Pause animation"}>
          {paused ? <Play size={14} /> : <Pause size={14} />}
          {paused ? "Play" : "Pause"}
        </button>
      </figcaption>
    </figure>
  );
}
