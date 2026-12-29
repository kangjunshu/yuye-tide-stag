import React, { useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import {
  ARTIFACT_NOTES,
  CHAPTER_VIGNETTES,
  ESSAY_SECTIONS,
  ESSAY_SUBTITLE,
  ESSAY_TITLE,
} from '../story/chapters';

interface EssayDrawerProps {
  open: boolean;
  onClose: () => void;
  onJumpChapter: (chapterIdx: number) => void;
  petalsShaken: number;
  lanternsPlaced: number;
  chimesRung: number;
}

export const EssayDrawer: React.FC<EssayDrawerProps> = ({
  open,
  onClose,
  onJumpChapter,
  petalsShaken,
  lanternsPlaced,
  chimesRung,
}) => {
  const [tab, setTab] = useState<'essay' | 'artifacts'>('essay');

  return (
    <div className={`essay-backdrop ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden={!open}>
      <aside
        className={`essay-drawer ${open ? 'is-open' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="观潮手记"
      >
        <div className="drawer-head">
          <div className="drawer-title-wrap">
            <span className="drawer-seal" aria-hidden="true">观潮</span>
            <div>
              <h2>{ESSAY_TITLE}</h2>
              <p>{ESSAY_SUBTITLE}</p>
            </div>
          </div>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="关闭手记">
            <X size={18} strokeWidth={1.6} />
          </button>
        </div>

        <div className="drawer-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'essay'}
            className={tab === 'essay' ? 'is-active' : ''}
            onClick={() => setTab('essay')}
          >
            手记
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'artifacts'}
            className={tab === 'artifacts' ? 'is-active' : ''}
            onClick={() => setTab('artifacts')}
          >
            器物志
          </button>
        </div>

        <div className="drawer-body">
          {tab === 'essay' ? (
            <>
              <div className="essay-flow">
                {ESSAY_SECTIONS.map((sec) => (
                  <article key={sec.heading} className="essay-section">
                    <h3>{sec.heading}</h3>
                    <p>{sec.body}</p>
                  </article>
                ))}
              </div>

              <footer className="essay-colophon">
                <span className="colophon-label">卷尾记</span>
                <p>
                  此行轻叩风铃 <em>{chimesRung}</em> 声，摇落梅樱 <em>{petalsShaken}</em> 瓣，河面放灯{' '}
                  <em>{lanternsPlaced}</em> 盏。
                </p>
              </footer>
            </>
          ) : (
            <div className="artifact-list">
              {ARTIFACT_NOTES.map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  className="artifact-row"
                  onClick={() => {
                    onJumpChapter(item.chapterIdx);
                    onClose();
                  }}
                >
                  <span className="artifact-num">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="artifact-info">
                    <div className="artifact-title-row">
                      <h3>{item.title}</h3>
                      <span className="artifact-ch">
                        {CHAPTER_VIGNETTES[item.chapterIdx]?.name}
                        <ArrowUpRight size={13} strokeWidth={1.6} />
                      </span>
                    </div>
                    <span className="artifact-mat">{item.material}</span>
                    <p>{item.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
