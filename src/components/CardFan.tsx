import type { CardBackId } from '../engine/types';
import { CardBackView } from './PlayingCard';

/** UNO-style fan of face-down cards showing how many an opponent holds. */
export function CardFan({ count, cardBack }: { count: number; cardBack: CardBackId }) {
  const n = Math.min(count, 9);
  const mid = (n - 1) / 2;
  const step = n > 1 ? Math.min(11, 66 / (n - 1)) : 0;
  const turn = Math.min(8, 48 / Math.max(1, n));
  return (
    <div className="card-fan">
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i} className="card-fan-card"
          style={{ transform: `translate(${44 + (i - mid) * step - 11}px, ${2 + (i - mid) ** 2 * 0.45}px) rotate(${(i - mid) * turn}deg)` }}
        >
          <div className="card-fan-scale"><CardBackView cardBackId={cardBack} size="sm" /></div>
        </div>
      ))}
      <span key={count} className={`card-count pop-in ${count <= 2 ? 'card-count-low' : ''}`}>{count}</span>
    </div>
  );
}
