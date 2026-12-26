/**
 * Fixed virtual canvas. Every screen is laid out in "stage pixels" (at least
 * 780×420) and scaled to the device, so nothing can scroll or reflow into an
 * overlap on any phone or tablet.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export const MIN_W = 780;
export const MIN_H = 420;

const StageContext = createContext({ w: MIN_W, h: MIN_H, scale: 1 });
export const useStage = () => useContext(StageContext);

export function Stage({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: MIN_W, h: MIN_H, scale: 1 });

  useEffect(() => {
    const el = box.current!;
    let lastW = 0;
    const measure = () => {
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      if (!vw || !vh) return;
      // The on-screen keyboard shrinks the height; keep the layout steady while typing.
      if (vw === lastW && document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'text') return;
      lastW = vw;
      const scale = Math.min(vw / MIN_W, vh / MIN_H);
      setSize({ w: vw / scale, h: vh / scale, scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="stage-safe">
      <div ref={box} className="relative w-full h-full overflow-hidden">
        <StageContext.Provider value={size}>
          <div
            id="stage"
            className="absolute left-0 top-0 origin-top-left overflow-hidden"
            style={{ width: size.w, height: size.h, transform: `scale(${size.scale})` }}
          >
            {children}
          </div>
        </StageContext.Provider>
      </div>
    </div>
  );
}
