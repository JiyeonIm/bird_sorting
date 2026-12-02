import { Bird, HiddenBird, Lock } from './Bird.jsx';
import { topGroup } from '../game/rules.js';

/**
 * 가지 하나. side: 'L'(왼쪽 화면 끝에서 중앙으로) | 'R'(오른쪽 끝에서 중앙으로)
 * birds는 안쪽(가장자리) → 바깥쪽(중앙) 순서.
 * hiddenSlots: 날아가는 중이라 숨겨야 하는 슬롯 인덱스 집합
 * veil: 안쪽에서부터 정체가 가려진 새의 수 (바깥쪽 새는 항상 보인다)
 * lockLeft: 이 가지가 열리려면 더 모아야 하는 새 종류 수 (0이면 열려 있음)
 */
export function Branch({ index, side, birds, capacity, veil = 0, lockLeft = 0, selected, target, hinted, shake, hiddenSlots, onSelect, slotRef }) {
  const group = selected ? topGroup(birds, veil) : null;
  const cls = ['branch', side, lockLeft > 0 && 'locked', target && 'target', hinted && 'hinted', shake && 'shake']
    .filter(Boolean)
    .join(' ');
  return (
    <button type="button" className={cls} onClick={() => onSelect(index)} aria-label={`가지 ${index + 1}`}>
      <span className="bar" />
      <span className="slots">
        {Array.from({ length: capacity }, (_, k) => {
          const type = birds[k];
          const lifted = group && k >= birds.length - group.count;
          const hidden = hiddenSlots?.has(k);
          const veiled = k < veil && k < birds.length - 1;
          return (
            <span key={k} className="slot" ref={(el) => slotRef(index, k, el)}>
              {type !== undefined && !hidden && (veiled
                ? <HiddenBird />
                : <Bird type={type} className={[lifted && 'selected', veil > 0 && 'reveal'].filter(Boolean).join(' ')} />)}
            </span>
          );
        })}
      </span>
      {lockLeft > 0 && <Lock count={lockLeft} className="on-branch" />}
    </button>
  );
}
