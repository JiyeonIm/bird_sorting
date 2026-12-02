import { useLayoutEffect, useRef } from 'react';
import { Bird } from './Bird.jsx';

// 화면 위를 날아가는 새들. 실제 게임 상태와 무관한 연출 전용 레이어.
// flyer = { id, type, kind: 'move' | 'away', from: DOMRect-like, to: DOMRect-like, delay }

function Flyer({ flyer }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !el.animate) return;
    const { from, to, kind, delay = 0 } = flyer;
    if (kind === 'move') {
      const midX = (from.x + to.x) / 2;
      const midY = Math.min(from.y, to.y) - 46;
      el.animate(
        [
          { transform: `translate(${from.x}px, ${from.y}px) rotate(0deg) scale(1)` },
          { transform: `translate(${midX}px, ${midY}px) rotate(${to.x > from.x ? 10 : -10}deg) scale(1.12)`, offset: 0.5 },
          { transform: `translate(${to.x}px, ${to.y}px) rotate(0deg) scale(1)` },
        ],
        { duration: 480, delay, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' },
      );
    } else {
      // 가득 모이면 함께 날아간다
      const dir = flyer.dir ?? 1;
      el.animate(
        [
          { transform: `translate(${from.x}px, ${from.y}px) rotate(0deg) scale(1)`, opacity: 1 },
          { transform: `translate(${from.x}px, ${from.y - 26}px) rotate(${-8 * dir}deg) scale(1.15)`, opacity: 1, offset: 0.22 },
          { transform: `translate(${from.x + dir * 150}px, ${from.y - 420}px) rotate(${24 * dir}deg) scale(.7)`, opacity: 0 },
        ],
        { duration: 1100, delay, easing: 'ease-in', fill: 'both' },
      );
    }
  }, [flyer]);

  return (
    <div ref={ref} className="flyer" style={{ width: flyer.from.width, height: flyer.from.height }}>
      <Bird type={flyer.type} className="flying" />
    </div>
  );
}

export function Flyers({ flyers }) {
  return flyers.map((f) => <Flyer key={f.id} flyer={f} />);
}
