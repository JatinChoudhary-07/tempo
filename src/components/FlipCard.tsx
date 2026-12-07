import { memo, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

interface Props {
  value: string;
  animate: boolean;
  duration: number;
}

/**
 * One split-flap card. Two static halves plus two 3D leaves:
 * the old top half folds down, then the new bottom half folds in.
 */
export const FlipCard = memo(function FlipCard({ value, animate, duration }: Props) {
  const [st, setSt] = useState({ curr: value, prev: value, id: 0 });

  useEffect(() => {
    setSt((s) => (s.curr === value ? s : { curr: value, prev: s.curr, id: s.id + 1 }));
  }, [value]);

  const flipping = animate && st.id > 0;

  return (
    <div
      className={`flip ${flipping ? 'is-flipping' : ''}`}
      style={{ '--flip-ms': `${duration}ms` } as CSSProperties}
      aria-hidden="true"
    >
      <div className="flip__half flip__half--top">
        <span className="flip__glyph">{st.curr}</span>
      </div>
      <div className="flip__half flip__half--bottom">
        <span className="flip__glyph">{flipping ? st.prev : st.curr}</span>
      </div>
      {flipping ? (
        <>
          <div key={`t${st.id}`} className="flip__half flip__half--top flip__leaf">
            <span className="flip__glyph">{st.prev}</span>
          </div>
          <div key={`b${st.id}`} className="flip__half flip__half--bottom flip__leaf">
            <span className="flip__glyph">{st.curr}</span>
          </div>
        </>
      ) : null}
      <span className="flip__seam" aria-hidden />
    </div>
  );
});
