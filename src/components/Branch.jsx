import { Bird } from './Bird.jsx';
import { topGroup } from '../game/rules.js';

/**
 * 가지 하나. side: 'L'(왼쪽 화면 끝에서 중앙으로) | 'R'(오른쪽 끝에서 중앙으로)
 * birds는 안쪽(가장자리) → 바깥쪽(중앙) 순서.
 * hiddenSlots: 날아가는 중이라 숨겨야 하는 슬롯 인덱스 집합
 */
export function Branch({ index, side, birds, capacity, selected, target, hinted, shake, hiddenSlots, onSelect, slotRef }) {
  const group = selected ? topGroup(birds) : null;
  const cls = ['branch', side, target && 'target', hinted && 'hinted', shake && 'shake'].filter(Boolean).join(' ');
  return (
    <button type="button" className={cls} onClick={() => onSelect(index)} aria-label={`가지 ${index + 1}`}>
      <span className="bar" />
      <span className="slots">
        {Array.from({ length: capacity }, (_, k) => {
          const type = birds[k];
          const lifted = group && k >= birds.length - group.count;
          const hidden = hiddenSlots?.has(k);
          return (
            <span key={k} className="slot" ref={(el) => slotRef(index, k, el)}>
              {type !== undefined && !hidden && <Bird type={type} className={lifted ? 'selected' : ''} />}
            </span>
          );
        })}
      </span>
    </button>
  );
}
