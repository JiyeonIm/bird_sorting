import { Bird, Lock } from './Bird.jsx';

/**
 * 임시 보관 바구니. 종류 상관없이 capacity마리까지 담을 수 있고,
 * 담긴 새는 한 마리씩 골라서 꺼낼 수 있다.
 * 겹침 순서: 입구(뒤) → 새 → 엮은 몸통(앞)이라 새가 바구니 안에 앉은 것처럼 보인다.
 * lockedSlots: 지금 잠겨 있는 칸 수 (뒤쪽 칸부터 잠긴다), lockLeft: 열리려면 더 모아야 하는 새 종류 수
 * onTap(k): k번째 칸을 눌렀을 때 (빈 칸 포함)
 */
export function Basket({ birds, capacity, lockedSlots = 0, lockLeft = 0, selectedSlot, target, hinted, shake, hiddenSlots, onTap, slotRef }) {
  const cls = ['basket', target && 'target', hinted && 'hinted', shake && 'shake'].filter(Boolean).join(' ');

  // 바구니 어디를 눌러도(몸통, 새, 빈 칸) 반응한다. 누른 가로 위치에서 가장 가까운 칸을 고른다.
  const handleClick = (e) => {
    const slots = [...e.currentTarget.querySelectorAll('.bslot')];
    let best = 0;
    let bestDist = Infinity;
    slots.forEach((el, k) => {
      const r = el.getBoundingClientRect();
      const dist = Math.abs(e.clientX - (r.left + r.width / 2));
      if (dist < bestDist) { best = k; bestDist = dist; }
    });
    onTap(best);
  };

  return (
    <div className={cls} style={{ '--cap': capacity }} role="group" aria-label="임시 보관 바구니" onClick={handleClick}>
      <span className="basket-opening" aria-hidden="true" />
      {Array.from({ length: capacity }, (_, k) => {
        const type = birds[k];
        const hidden = hiddenSlots?.has(k);
        const sealed = k >= capacity - lockedSlots;
        return (
          <span key={k} className={`bslot${sealed ? ' sealed' : ''}`} ref={(el) => slotRef('basket', k, el)}>
            {type !== undefined && !hidden && <Bird type={type} className={selectedSlot === k ? 'selected' : ''} />}
            {sealed && <Lock count={lockLeft} className="on-basket" />}
          </span>
        );
      })}
      <svg className="basket-body" viewBox="0 0 200 64" aria-hidden="true">
        <defs>
          <pattern id="weave" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="14" height="14" fill="#ebc88f" />
            <rect width="7" height="14" fill="#dcae6f" />
          </pattern>
        </defs>
        <path d="M8 10H192L176 52Q173 62 162 62H38Q27 62 24 52Z" fill="url(#weave)" stroke="#b07a42" strokeWidth="3" strokeLinejoin="round" />
        <rect x="2" y="2" width="196" height="16" rx="8" fill="#cf9a5a" stroke="#a8733c" strokeWidth="3" />
        <path d="M14 8H186" stroke="#e8c28a" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="basket-label" aria-hidden="true">임시 보관</span>
    </div>
  );
}
