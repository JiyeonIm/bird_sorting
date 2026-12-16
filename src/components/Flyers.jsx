import { useLayoutEffect, useRef } from 'react';
import { Bird } from './Bird.jsx';

export const MOVE_MS = 480;
export const HOME_MS = 620; // 완성된 새들이 둥지로 날아가는 시간

// 화면 위를 날아가는 새들. 실제 게임 상태와 무관한 연출 전용 레이어.
// flyer = { id, type, kind: 'move' | 'home', from: rect, to: rect, delay }
function Flyer({ flyer }) {
  const { from, to, kind, delay } = flyer;
  const ref = useRef(null);

  useLayoutEffect(() => {
    if (kind === 'move') {
      const midX = (from.x + to.x) / 2;
      const midY = Math.min(from.y, to.y) - 46;
      ref.current.animate(
        [
          { transform: `translate(${from.x}px, ${from.y}px)` },
          { transform: `translate(${midX}px, ${midY}px) rotate(${to.x > from.x ? 10 : -10}deg) scale(1.12)`, offset: 0.5 },
          { transform: `translate(${to.x}px, ${to.y}px)` },
        ],
        { duration: MOVE_MS, delay, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' },
      );
    } else {
      const tilt = to.x > from.x ? 12 : -12;
      ref.current.animate(
        [
          { transform: `translate(${from.x}px, ${from.y}px)`, opacity: 1 },
          { transform: `translate(${from.x}px, ${from.y - 12}px) rotate(${tilt}deg) scale(1.1)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${to.x}px, ${to.y}px) scale(.8)`, opacity: 1, offset: 0.95 },
          { transform: `translate(${to.x}px, ${to.y}px) scale(.6)`, opacity: 0 },
        ],
        { duration: HOME_MS, delay, easing: 'ease-in-out', fill: 'both' },
      );
    }
    // 연출은 처음 나타날 때 한 번만 시작한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={ref} className="flyer" style={{ width: from.width, height: from.height }}>
      <Bird type={flyer.type} art="fly" label="" />
    </div>
  );
}

export function Flyers({ flyers }) {
  return flyers.map((f) => <Flyer key={f.id} flyer={f} />);
}
