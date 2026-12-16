import { uiArt } from '../assets.js';

// 글자마다 새들의 색을 입히고 조금씩 들썩이게 한다: [글자, 색, 기울기, 높이]
const LINES = [
  { y: 84, size: 92, letters: [['B', '#ff8f7a', -5, 0], ['i', '#ffc93c', 4, -4], ['r', '#58b7f0', -3, 3], ['d', '#8ccf4d', 5, -2]] },
  { y: 160, size: 70, letters: [['S', '#a98be6', -4, 0], ['o', '#ffc93c', 3, -3], ['r', '#4fcdb0', -3, 2], ['t', '#ff8fb8', 4, -2], ['i', '#58b7f0', -3, 2], ['n', '#ff8f7a', 3, -3], ['g', '#8ccf4d', -2, 2]] },
];

/** 처음 화면의 게임 제목 */
export function Logo() {
  return (
    <h1 className="logo" aria-label="Bird Sorting">
      <img src={uiArt('branch', 'idle')} alt="" draggable="false" />
      <svg viewBox="0 0 330 190" aria-hidden="true">
        {['back', 'front'].map((layer) => LINES.map(({ y, size, letters }) => {
          let lift = 0; // dy는 앞 글자 기준이라 차이만큼만 준다
          return (
            <text key={layer + y} className={layer} x="165" y={layer === 'back' ? y + 5 : y} fontSize={size} textAnchor="middle">
              {letters.map(([char, fill, tilt, up], k) => {
                const dy = up - lift;
                lift = up;
                return <tspan key={k} dy={dy} rotate={tilt} fill={layer === 'back' ? undefined : fill}>{char}</tspan>;
              })}
            </text>
          );
        }))}
      </svg>
    </h1>
  );
}
