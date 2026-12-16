import { uiArt } from '../assets.js';
import { Bird } from './Bird.jsx';
import { SPECIES } from './species.js';

/** 바구니 하나 (새 한 마리). 겹침 순서: 뒷면 → 새 → 앞면이라 새가 안에 앉은 것처럼 보인다. */
export function Basket({ index, type, selected, target, hinted, shake, hidden, onTap, slotRef }) {
  const cls = ['basket', target && 'target', hinted && 'hinted', shake && 'shake'].filter(Boolean).join(' ');
  return (
    <button type="button" className={cls} onClick={() => onTap(index)} aria-pressed={selected}
      aria-label={`바구니 ${index + 1}: ${type === null ? '비어 있음' : SPECIES[type].name}`}>
      <img src={uiArt('basket', 'back')} alt="" draggable="false" />
      <span className="bslot" ref={(el) => slotRef('basket', index, el)}>
        {type !== null && !hidden && <Bird type={type} art={selected ? 'selected' : 'idle'} className={selected ? 'selected' : ''} />}
      </span>
      <img className="front" src={uiArt('basket', 'front')} alt="" draggable="false" />
    </button>
  );
}
