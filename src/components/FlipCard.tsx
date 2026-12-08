import { memo, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

interface Props {
  value: string;
  animate: boolean;
  duration: number;
}

/**
 * One split-flap card. Two static halves plus two 3D leaves:
 * the old top half folds down, then the new bottom half folds in.
 * Leaves are unmounted once the flip settles so the previous digit
 * can never ghost through the (semi-transparent) static halves.
 */
export const FlipCard = memo(function FlipCard({ value, animate, duration }: Props) {
  const [curr, setCurr] = useState(value);
  const [prev, setPrev] = useState(value);
  const [flipping, setFlipping] = useState(false);
  const [flipId, setFlipId] = useState(0);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prevRef.current === value) return;
    const old = prevRef.current;
    prevRef.current = value;

    if (!animate) {
      setCurr(value);
      setPrev(value);
      setFlipping(false);
      return;
    }

    setPrev(old);
    setCurr(value);
    setFlipId((id) => id + 1);
    setFlipping(true);
    const timer = setTimeout(() => setFlipping(false), duration + 60);
    return () => clearTimeout(timer);
  }, [value, animate, duration]);

  return (
    <div
      className={`flip ${flipping ? 'is-flipping' : ''}`}
      style={{ '--flip-ms': `${duration}ms` } as CSSProperties}
      aria-hidden="true"
    >
      <div className="flip__half flip__half--top">
        <span className="flip__glyph">{curr}</span>
      </div>
      <div className="flip__half flip__half--bottom">
        <span className="flip__glyph">{flipping ? prev : curr}</span>
      </div>
      {flipping ? (
        <>
          <div key={`t${flipId}`} className="flip__half flip__half--top flip__leaf">
            <span className="flip__glyph">{prev}</span>
          </div>
          <div key={`b${flipId}`} className="flip__half flip__half--bottom flip__leaf">
            <span className="flip__glyph">{curr}</span>
          </div>
        </>
      ) : null}
      <span className="flip__seam" aria-hidden />
    </div>
  );
});
