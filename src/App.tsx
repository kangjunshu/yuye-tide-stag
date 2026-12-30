import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Eye,
  EyeOff,
  Orbit,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { tideAudio } from './audio/tideAudio';
import { TypographyOverlay, type TypographyHandle } from './components/TypographyOverlay';
import { EssayDrawer } from './components/EssayDrawer';
import { CHAPTER_VIGNETTES } from './story/chapters';
import { ACTS, TideStage, type StageStats } from './scene/TideStage';

export const App: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<TideStage | null>(null);
  const typoRef = useRef<TypographyHandle | null>(null);
  const orbitRef = useRef(false);
  const essayOpenRef = useRef(false);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const [chapterIdx, setChapterIdx] = useState(0);
  const [interactedChapters, setInteractedChapters] = useState<Record<number, boolean>>({});
  const [essayOpen, setEssayOpen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [orbit, setOrbit] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [stats, setStats] = useState<StageStats>({ petalsShaken: 0, lanternsPlaced: 0, chimesRung: 0 });
  const whisperTimerRef = useRef<number | null>(null);

  const flashWhisper = useCallback((msg: string) => {
    setWhisper(msg);
    if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
    whisperTimerRef.current = window.setTimeout(() => setWhisper(null), 3000);
  }, []);

  useEffect(() => {
    orbitRef.current = orbit;
  }, [orbit]);

  useEffect(() => {
    essayOpenRef.current = essayOpen;
  }, [essayOpen]);

  const jumpChapter = useCallback((idx: number, instant = false) => {
    const clamped = Math.max(0, Math.min(CHAPTER_VIGNETTES.length - 1, idx));
    setChapterIdx(clamped);
    stageRef.current?.setChapter(clamped, instant);
    if (clamped === 10) {
      tideAudio.playJadeChime(0.11);
    }
  }, []);

  useEffect(() => {
    if (!hostRef.current) return;

    const stage = new TideStage(hostRef.current, {
      onFrame: (_clock, climaxAlpha) => {
        typoRef.current?.updateClimax(climaxAlpha, orbitRef.current);
      },
      onStagClick: () => {
        tideAudio.playFrostShake();
      },
      onWhisper: (msg) => {
        flashWhisper(msg);
      },
      onStatsChange: (nextStats) => {
        setStats(nextStats);
      },
      onInteract: (chIdx) => {
        setInteractedChapters((prev) => (prev[chIdx] ? prev : { ...prev, [chIdx]: true }));
      },
    });
    stageRef.current = stage;

    const qs = new URLSearchParams(window.location.search);
    if (qs.get('clean') === '1') setHudHidden(true);
    if (qs.get('essay') === '1') setEssayOpen(true);

    const qCh = qs.get('ch');
    if (qCh !== null) {
      const ch = parseInt(qCh, 10);
      if (!Number.isNaN(ch)) {
        const clampedCh = Math.max(0, Math.min(CHAPTER_VIGNETTES.length - 1, ch));
        stage.setChapter(clampedCh, true);
        setChapterIdx(clampedCh);
      }
    }
    if (qs.get('pause') === '1') {
      stage.setPlaying(false);
      setPlaying(false);
    }
    if (qs.get('orbit') === '1') {
      stage.setOrbitEnabled(true);
      setOrbit(true);
    }

    return () => {
      stage.dispose();
      stageRef.current = null;
    };
  }, [flashWhisper]);

  // Direct scroll-wheel & touch-swipe navigation across the 11 chapters
  useEffect(() => {
    const stepChapter = (dir: 1 | -1) => {
      const now = performance.now();
      if (now - wheelLockRef.current < 680) return;
      wheelLockRef.current = now;
      setChapterIdx((curr) => {
        const next = Math.max(0, Math.min(CHAPTER_VIGNETTES.length - 1, curr + dir));
        if (next !== curr) {
          stageRef.current?.setChapter(next, false);
          if (next === 10) tideAudio.playJadeChime(0.11);
        }
        return next;
      });
    };

    const onWheel = (e: WheelEvent) => {
      if (orbitRef.current || essayOpenRef.current) return;
      if (Math.abs(e.deltaY) < 28) return;
      stepChapter(e.deltaY > 0 ? 1 : -1);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (orbitRef.current || essayOpenRef.current) return;
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (orbitRef.current || essayOpenRef.current || touchStartYRef.current === null) return;
      const endY = e.changedTouches[0]?.clientY;
      if (endY === undefined) return;
      const dy = touchStartYRef.current - endY;
      touchStartYRef.current = null;
      if (Math.abs(dy) > 48) {
        stepChapter(dy > 0 ? 1 : -1);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && essayOpenRef.current) {
        setEssayOpen(false);
        return;
      }
      if (essayOpenRef.current || orbitRef.current) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        stepChapter(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepChapter(-1);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const togglePlay = useCallback(() => {
    setPlaying((p) => {
      const next = !p;
      stageRef.current?.setPlaying(next);
      return next;
    });
  }, []);

  const toggleOrbit = useCallback(() => {
    setOrbit((o) => {
      const next = !o;
      stageRef.current?.setOrbitEnabled(next);
      return next;
    });
  }, []);

  const shakeNow = useCallback(() => {
    stageRef.current?.triggerShake(1.2);
    tideAudio.playFrostShake();
    setInteractedChapters((prev) => (prev[chapterIdx] ? prev : { ...prev, [chapterIdx]: true }));
  }, [chapterIdx]);

  const current = CHAPTER_VIGNETTES[chapterIdx] ?? CHAPTER_VIGNETTES[0];
  const activeLine = interactedChapters[chapterIdx] ? current.interactLine : current.line;

  return (
    <div className={`gallery-shell ${current.isDay ? 'is-day' : ''}`}>
      <div ref={hostRef} className="webgl-host" />
      <TypographyOverlay ref={typoRef} />

      {/* Top-Left Borderless Brand & Floating Gallery Vignette (ZERO bottom box!) */}
      {!hudHidden && (
        <header className="corner-header">
          <div className="corner-title">
            <span className="corner-brand">
              YUYE<i className="yuye-dot" />
            </span>
            <span className="corner-act">
              {current.code} · {current.name}
            </span>
          </div>

          {!orbit && !essayOpen && chapterIdx < 10 && (
            <div className="gallery-vignette" key={`${chapterIdx}-${interactedChapters[chapterIdx] ? 1 : 0}`}>
              <i className="vignette-rule" />
              <p className="vignette-line">{activeLine}</p>
              <span className="vignette-cue">{current.cue}</span>
            </div>
          )}
        </header>
      )}

      {/* Top-Right Adaptive Minimal Gallery Icon Controls */}
      <div className="corner-tools" aria-label="交互工具">
        {!hudHidden && (
          <>
            <button type="button" onClick={togglePlay} aria-label={playing ? '暂停' : '播放'} title={playing ? '暂停动态' : '继续动态'}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button type="button" onClick={shakeNow} aria-label="抖落梅樱" title="抖落梅樱">
              <Sparkles size={15} />
            </button>
            <button
              type="button"
              className={essayOpen ? 'is-active' : ''}
              onClick={() => setEssayOpen((v) => !v)}
              aria-label="观潮手记"
              title="观潮手记"
            >
              <BookOpen size={15} />
            </button>
            <button
              type="button"
              className={orbit ? 'is-active' : ''}
              onClick={toggleOrbit}
              aria-label="3D 环视"
              title="3D 环视"
            >
              <Orbit size={15} />
            </button>
            <button
              type="button"
              className={soundOn ? 'is-active' : ''}
              onClick={() => setSoundOn(tideAudio.toggle())}
              aria-label={soundOn ? '静音' : '潮汐音景'}
              title={soundOn ? '静音' : '潮汐音景'}
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setHudHidden((h) => !h)}
          aria-label={hudHidden ? '显示界面' : '纯画面'}
          title={hudHidden ? '显示界面' : '纯画面'}
        >
          {hudHidden ? <Eye size={15} /> : <EyeOff size={15} />}
        </button>
      </div>

      {/* Right-Edge Minimal Vertical 11-Dot Chapter Rail */}
      {!hudHidden && !essayOpen && (
        <nav className="vertical-rail" aria-label="章节导航">
          {ACTS.map((a) => (
            <button
              key={a.code}
              type="button"
              className={chapterIdx === a.id ? 'is-active' : ''}
              onClick={() => jumpChapter(a.id)}
              aria-label={`${a.code} ${a.label}`}
            >
              <span>{a.label}</span>
              <i />
            </button>
          ))}
        </nav>
      )}

      {/* Ch 6 Epilogue Whisper-Clean Hairline Links (NO rounded pill boxes!) */}
      {!hudHidden && !orbit && !essayOpen && chapterIdx === 10 && (
        <div className="epilogue-links">
          <button type="button" onClick={() => setEssayOpen(true)}>
            <span>读《观潮手记》</span>
            <ArrowUpRight size={13} />
          </button>
          <span className="epilogue-sep">·</span>
          <button type="button" onClick={() => jumpChapter(0)}>
            <span>重游十一章</span>
          </button>
        </div>
      )}

      {orbit && (
        <div className="orbit-hint">拖动 360° 观赏天青瓷鹿 · 滚轮放大金缮与梅樱</div>
      )}

      {!orbit && !hudHidden && !essayOpen && whisper && (
        <div className={`whisper-line ${chapterIdx === 10 ? 'is-low' : ''}`} key={whisper}>
          {whisper}
        </div>
      )}

      <EssayDrawer
        open={essayOpen}
        onClose={() => setEssayOpen(false)}
        onJumpChapter={(idx) => jumpChapter(idx)}
        petalsShaken={stats.petalsShaken}
        lanternsPlaced={stats.lanternsPlaced}
        chimesRung={stats.chimesRung}
      />
    </div>
  );
};

export default App;
