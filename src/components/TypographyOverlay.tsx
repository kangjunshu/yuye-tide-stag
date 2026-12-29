import React, { useImperativeHandle, useRef } from 'react';

export interface TypographyHandle {
  updateClimax: (climaxAlpha: number, hide: boolean) => void;
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function stagger(alpha: number, start: number, span: number) {
  const p = clamp01((alpha - start) / span);
  return p * p * (3 - 2 * p);
}

/**
 * Pure imperative-DOM-ref climax calligraphy layer for zero 60fps React re-renders.
 * Driven smoothly by Chapter 4's climaxAlpha (0..1).
 */
export const TypographyOverlay = React.forwardRef<TypographyHandle>((_, ref) => {
  const sealRef = useRef<SVGSVGElement | null>(null);
  const heroRef = useRef<SVGSVGElement | null>(null);
  const brandRef = useRef<HTMLDivElement | null>(null);
  const stagRef = useRef<HTMLDivElement | null>(null);
  const l1Ref = useRef<HTMLDivElement | null>(null);
  const l2Ref = useRef<HTMLDivElement | null>(null);

  useImperativeHandle(ref, () => ({
    updateClimax(climaxAlpha: number, hide: boolean) {
      const a = hide ? 0 : clamp01(climaxAlpha);

      const s = stagger(a, 0.0, 0.35);
      if (sealRef.current) {
        sealRef.current.style.opacity = s.toFixed(3);
        sealRef.current.style.transform = `translate(-50%, -50%) scale(${(0.92 + s * 0.08).toFixed(3)})`;
      }

      const h = stagger(a, 0.12, 0.38);
      if (heroRef.current) {
        heroRef.current.style.opacity = h.toFixed(3);
        heroRef.current.style.transform = `translate(-50%, -50%) translateY(${((1 - h) * 14).toFixed(1)}px) scale(${(0.95 + h * 0.05).toFixed(3)})`;
      }

      const b = stagger(a, 0.25, 0.36);
      if (brandRef.current) {
        brandRef.current.style.opacity = b.toFixed(3);
        brandRef.current.style.transform = `translateX(${((1 - b) * 10).toFixed(1)}px)`;
      }

      const st = stagger(a, 0.3, 0.36);
      if (stagRef.current) {
        stagRef.current.style.opacity = st.toFixed(3);
        stagRef.current.style.transform = `translateY(${((1 - st) * 8).toFixed(1)}px)`;
      }

      const l1 = stagger(a, 0.42, 0.36);
      if (l1Ref.current) {
        l1Ref.current.style.opacity = l1.toFixed(3);
        l1Ref.current.style.transform = `translateY(${((1 - l1) * 10).toFixed(1)}px)`;
      }

      const l2 = stagger(a, 0.56, 0.38);
      if (l2Ref.current) {
        l2Ref.current.style.opacity = l2.toFixed(3);
        l2Ref.current.style.transform = `translateY(${((1 - l2) * 10).toFixed(1)}px)`;
      }
    },
  }));

  return (
    <div className="typo-overlay" aria-hidden="true">
      <div className="climax-stage">
        <svg ref={sealRef} className="seal-frame" viewBox="0 0 180 260" style={{ opacity: 0 }}>
          <rect x="12" y="12" width="156" height="236" rx="18" ry="18" fill="none" stroke="#d93848" strokeWidth="6.5" />
          <text x="90" y="96" textAnchor="middle" fill="#d93848" fontSize="68" fontFamily="Noto Serif SC, Songti SC, serif" fontWeight="600">
            观
          </text>
          <text x="90" y="196" textAnchor="middle" fill="#d93848" fontSize="68" fontFamily="Noto Serif SC, Songti SC, serif" fontWeight="600">
            潮
          </text>
        </svg>

        <svg ref={heroRef} className="hero-brush" viewBox="0 0 420 420" style={{ opacity: 0 }}>
          <text x="208" y="308" textAnchor="middle" className="hero-char">
            潮
          </text>
        </svg>

        <div ref={brandRef} className="brand-label" style={{ opacity: 0 }}>
          <span className="yuye-word">
            YUYE<i className="yuye-dot" />
          </span>
          <span className="brand-sub">Tide Study</span>
        </div>

        <div ref={stagRef} className="stag-label" style={{ opacity: 0 }}>
          <span className="mini-seal">天青瓷</span>
          <div>
            <span>Celadon</span>
            <span>Tide Stag</span>
          </div>
        </div>

        <div className="couplet-block">
          <div ref={l1Ref} className="couplet-line" style={{ opacity: 0 }}>
            <div className="cn-row">
              <strong>霜落听潮</strong>
              <i className="round-seal">潮生</i>
            </div>
            <p>When frost yields to the tide</p>
          </div>

          <div ref={l2Ref} className="couplet-line" style={{ opacity: 0 }}>
            <div className="cn-row">
              <strong>万物生光</strong>
            </div>
            <p>light rises from the deep.</p>
          </div>
        </div>
      </div>
    </div>
  );
});

TypographyOverlay.displayName = 'TypographyOverlay';
