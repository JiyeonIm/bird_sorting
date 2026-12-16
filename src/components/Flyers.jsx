import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bird } from './Bird.jsx';

export const MOVE_MS = 480;
export const AWAY_MS = 1500;
const SING_MS = 600; // 6마리가 모이면 날아가기 전에 노래하는 시간

// 화면 위를 날아가는 새들. 실제 게임 상태와 무관한 연출 전용 레이어.
// flyer = { id, type, kind: 'move' | 'away', from: rect, to: rect, delay, dir }
function Flyer({ flyer }) {
  const { from, to, kind, delay } = flyer;
  const ref = useRef(null);
  const [art, setArt] = useState(kind === 'away' ? 'done' : 'fly');

  useEffect(() => {
    if (kind !== 'away') return undefined;
    const id = setTimeout(() => setArt('fly'), delay + SING_MS);
    return () => clearTimeout(id);
  }, [kind, delay]);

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
      const { dir } = flyer;
      ref.current.animate(
        [
          { transform: `translate(${from.x}px, ${from.y}px)`, opacity: 1 },
          { transform: `translate(${from.x}px, ${from.y - 10}px) rotate(${-8 * dir}deg) scale(1.12)`, opacity: 1, offset: SING_MS / AWAY_MS },
          { transform: `translate(${from.x + dir * 150}px, ${from.y - 420}px) rotate(${24 * dir}deg) scale(.7)`, opacity: 0 },
        ],
        { duration: AWAY_MS, delay, easing: 'ease-in', fill: 'both' },
      );
    }
    // 연출은 처음 나타날 때 한 번만 시작한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={ref} className="flyer" style={{ width: from.width, height: from.height }}>
      <Bird type={flyer.type} art={art} label="" />
    </div>
  );
}

export function Flyers({ flyers }) {
  return flyers.map((f) => <Flyer key={f.id} flyer={f} />);
}
