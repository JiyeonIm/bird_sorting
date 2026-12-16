import { uiArt } from '../assets.js';
import { CAPACITY, isDone, topGroup } from '../game/rules.js';
import { Bird, Egg, EggBurst } from './Bird.jsx';
import { SPECIES } from './species.js';

/**
 * 가지 하나. 짝수 번째는 왼쪽 끝에서, 홀수 번째는 오른쪽 끝에서 중앙으로 뻗는다.
 * row: 그쪽 열에서 위에서부터 몇 번째 줄인가 (1부터). 위 가지가 사라지면 줄어든다
 * birds는 안쪽(가장자리) → 바깥쪽(중앙) 순서.
 * veil: 안쪽에서부터 알의 수, hiddenSlots: 날아가는 중이라 숨길 칸, revealed: 방금 알이 깨진 칸
 */
export function Branch({ index, row, birds, veil, selected, target, hinted, hiddenSlots, revealed, onSelect, slotRef }) {
  const lifted = selected ? topGroup(birds, veil).count : 0;
  const done = isDone(birds);
  const isEgg = (k) => k < veil && k < birds.length - 1;
  const cls = ['branch', index % 2 ? 'R' : 'L', target && 'target', hinted && 'hinted', done && 'done'].filter(Boolean).join(' ');
  const label = birds.map((t, k) => (isEgg(k) ? '알' : SPECIES[t].name)).join(', ') + (done ? ' (완성)' : '') || '비어 있음';
  return (
    <button type="button" className={cls} data-branch={index} style={{ gridRow: row }} onClick={() => onSelect(index)} aria-label={`가지 ${index + 1}: ${label}`} aria-pressed={selected}>
      <img className="bar" src={uiArt('branch', 'idle')} alt="" draggable="false" />
      <span className="slots">
        {Array.from({ length: CAPACITY }, (_, k) => {
          const up = k >= birds.length - lifted;
          return (
            <span key={k} className="slot" ref={(el) => slotRef(index, k, el)}>
              {k < birds.length && !hiddenSlots?.has(k) && (isEgg(k)
                ? <Egg />
                : <Bird type={birds[k]} art={done ? 'done' : up ? 'selected' : 'idle'} className={up ? 'selected' : ''} />)}
              {revealed === k && <EggBurst />}
            </span>
          );
        })}
      </span>
    </button>
  );
}
