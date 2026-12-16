// 임시 그림 만들기: node scripts/build-placeholders.mjs
// src/assets/의 SVG를 다시 쓴다. 의뢰한 PNG는 건드리지 않으며, PNG가 있으면 게임은 PNG를 쓴다.
import { writeFileSync } from 'node:fs';

// 순서 = 새 번호 (src/components/species.js와 같은 순서)
const BIRDS = {
  sparrow: `
      <use href="#feet"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#c98f5a"/>
      <ellipse cx="32" cy="42" rx="14" ry="12" fill="#f6e3c4"/>
      <path d="M12 38c-6-2-8 4-6 8 4-1 7-3 8-5z" fill="#a8703f"/>
      <ellipse cx="32" cy="20" rx="14" ry="6" fill="#a8703f" opacity=".0"/>
      <path d="M14 30c2-14 34-14 36 0-6-6-30-6-36 0z" fill="#a8703f"/>
      <use href="#eyes"/>
      <circle cx="19" cy="37" r="4" fill="#ff9f9f" opacity=".7"/><circle cx="45" cy="37" r="4" fill="#ff9f9f" opacity=".7"/>
      <path d="M29 34l3 3 3-3z" fill="#f2a43a"/>
    `,
  owl: `
      <use href="#feet"/>
      <path d="M12 18l6 8M52 18l-6 8" stroke="#8a78c8" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="32" cy="35" rx="21" ry="21" fill="#a893e0"/>
      <ellipse cx="32" cy="44" rx="13" ry="11" fill="#e6dcf8"/>
      <path d="M26 41l2 2 2-2M34 41l2 2 2-2M30 47l2 2 2-2" stroke="#a893e0" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <circle cx="23" cy="29" r="9" fill="#fff"/><circle cx="41" cy="29" r="9" fill="#fff"/>
      <circle cx="24" cy="30" r="5" fill="#3b2a22"/><circle cx="40" cy="30" r="5" fill="#3b2a22"/>
      <circle cx="25.8" cy="28" r="1.7" fill="#fff"/><circle cx="41.8" cy="28" r="1.7" fill="#fff"/>
      <path d="M29 35l3 4 3-4z" fill="#f2b84a"/>
    `,
  blue: `
      <use href="#feet"/>
      <path d="M28 14c-2-8 6-10 8-6M34 13c2-7 10-6 8 0" stroke="#4aa3e6" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#6cc0f5"/>
      <ellipse cx="32" cy="43" rx="13" ry="11" fill="#e8f6ff"/>
      <path d="M10 36c-8 0-10 8-6 12 6 0 10-6 10-10z" fill="#4aa3e6"/>
      <path d="M54 36c8 0 10 8 6 12-6 0-10-6-10-10z" fill="#4aa3e6" opacity="0"/>
      <use href="#eyes"/>
      <path d="M29 34l3 4 3-4z" fill="#ffb347"/>
      <circle cx="18" cy="38" r="3.5" fill="#ffb3c7" opacity=".7"/><circle cx="46" cy="38" r="3.5" fill="#ffb3c7" opacity=".7"/>
    `,
  duck: `
      <use href="#feet"/>
      <path d="M32 6c-3 2-3 6 0 7" stroke="#ffc83d" stroke-width="3" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#ffd95c"/>
      <ellipse cx="14" cy="42" rx="7" ry="9" fill="#ffc83d"/>
      <use href="#eyes"/>
      <ellipse cx="32" cy="39" rx="12" ry="5.5" fill="#ff9f43"/>
      <path d="M22 39h20" stroke="#e2802a" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="17" cy="37" r="3.5" fill="#ff9f9f" opacity=".6"/><circle cx="47" cy="37" r="3.5" fill="#ff9f9f" opacity=".6"/>
    `,
  parrot: `
      <use href="#feet"/>
      <path d="M24 16c-4-8 0-12 4-10M32 14c0-8 6-10 8-6M40 16c4-6 10-4 8 2" stroke="#ff6f61" stroke-width="3.6" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#ff8f7d"/>
      <ellipse cx="32" cy="45" rx="13" ry="9" fill="#ffd1c4"/>
      <path d="M12 38c-6 2-6 10-2 12 4-2 7-6 8-9z" fill="#4cc9a8"/>
      <ellipse cx="32" cy="29" rx="16" ry="11" fill="#fff" opacity=".0"/>
      <circle cx="24" cy="30" r="6" fill="#fff"/><circle cx="40" cy="30" r="6" fill="#fff"/>
      <circle cx="24.6" cy="30.4" r="3.4" fill="#3b2a22"/><circle cx="40.6" cy="30.4" r="3.4" fill="#3b2a22"/>
      <circle cx="25.6" cy="29.2" r="1.1" fill="#fff"/><circle cx="41.6" cy="29.2" r="1.1" fill="#fff"/>
      <path d="M27 35c0-4 10-4 10 0 0 5-3 8-5 8-1 0-2-1-2-2 0-1-3-2-3-6z" fill="#ffe08a" stroke="#e0a93a" stroke-width="1"/>
    `,
  peacock: `
      <use href="#feet"/>
      <g transform="translate(32 40)">
        <path d="M-28 -6c-4-16 8-26 12-24M-14 -14c-4-18 8-24 12-22M0 -16c0-16 10-20 12-16M0 -16" fill="none"/>
      </g>
      <g>
        <ellipse cx="14" cy="34" rx="7" ry="13" fill="#5bc8b0" transform="rotate(-25 14 34)"/>
        <ellipse cx="50" cy="34" rx="7" ry="13" fill="#5bc8b0" transform="rotate(25 50 34)"/>
        <circle cx="10" cy="26" r="3.2" fill="#ffe08a"/><circle cx="54" cy="26" r="3.2" fill="#ffe08a"/>
        <circle cx="10" cy="26" r="1.4" fill="#4a90d9"/><circle cx="54" cy="26" r="1.4" fill="#4a90d9"/>
      </g>
      <circle cx="26" cy="8" r="3" fill="#ffe08a"/><circle cx="32" cy="5" r="3" fill="#ffe08a"/><circle cx="38" cy="8" r="3" fill="#ffe08a"/>
      <path d="M26 11l3 5M32 8v7M38 11l-3 5" stroke="#5bc8b0" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="32" cy="37" rx="19" ry="19" fill="#8fe3cf"/>
      <ellipse cx="32" cy="44" rx="11" ry="10" fill="#e3fbf4"/>
      <use href="#eyes"/>
      <path d="M29 34l3 4 3-4z" fill="#f2a43a"/>
    `,
  penguin: `
      <use href="#feet"/>
      <ellipse cx="32" cy="36" rx="21" ry="21" fill="#5f719a"/>
      <path d="M11 38c-6 2-6 10-2 12 4-2 7-6 8-9z" fill="#4a5a82"/>
      <path d="M53 38c6 2 6 10 2 12-4-2-7-6-8-9z" fill="#4a5a82"/>
      <ellipse cx="32" cy="43" rx="13" ry="12" fill="#fff"/>
      <path d="M15 28c0-8 8-10 17-4 9-6 17-4 17 4 0 8-6 11-17 11S15 36 15 28z" fill="#fff"/>
      <use href="#eyes"/>
      <circle cx="18" cy="36" r="3.5" fill="#ff9f9f" opacity=".7"/><circle cx="46" cy="36" r="3.5" fill="#ff9f9f" opacity=".7"/>
      <path d="M27 34l5 5 5-5z" fill="#ff9f43"/>
    `,
  flamingo: `
      <path d="M26 54v6M38 54v6" stroke="#ff8fb0" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M26 14c2-7 10-7 12 0" stroke="#ff7fab" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#ff9ec1"/>
      <ellipse cx="32" cy="44" rx="13" ry="10" fill="#ffd6e4"/>
      <path d="M10 38c-7-2-9 5-5 10 5-1 9-4 10-7z" fill="#ff7fab"/>
      <use href="#eyes"/>
      <path d="M24 35c0-5 16-5 16 0 0 7-6 10-10 10 1-4-6-4-6-10z" fill="#ffe9f1" stroke="#ff7fab" stroke-width="1"/>
      <path d="M26.5 42c3 2 7 2 9-1l-2 5c-3 1-6 0-7-4z" fill="#3b2a22"/>
    `,
  whiteeye: `
      <use href="#feet"/>
      <ellipse cx="32" cy="36" rx="21" ry="20" fill="#a9cf4e"/>
      <ellipse cx="32" cy="46" rx="13" ry="9" fill="#f7f6dc"/>
      <ellipse cx="32" cy="38" rx="8" ry="5" fill="#ffe36b"/>
      <path d="M12 36c-6 0-8 7-4 12 5-2 8-6 8-10z" fill="#7fa833"/>
      <path d="M52 36c6 0 8 7 4 12-5-2-8-6-8-10z" fill="#7fa833"/>
      <circle cx="24" cy="30" r="7" fill="#fff"/><circle cx="40" cy="30" r="7" fill="#fff"/>
      <use href="#eyes"/>
      <path d="M30 34l2 6 2-6z" fill="#55504a"/>
    `,
  crow: `
      <use href="#feet"/>
      <path d="M26 17l-2-9 6 5 2-8 3 8 5-4-2 8z" fill="#3f3d47"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#55525f"/>
      <ellipse cx="32" cy="46" rx="12" ry="8" fill="#77738a"/>
      <path d="M11 34c-7 2-7 12-2 16 5-3 8-7 8-12z" fill="#3f3d47"/>
      <path d="M53 34c7 2 7 12 2 16-5-3-8-7-8-12z" fill="#3f3d47"/>
      <circle cx="24" cy="30" r="5.4" fill="#f4f0ff"/><circle cx="40" cy="30" r="5.4" fill="#f4f0ff"/>
      <use href="#eyes"/>
      <path d="M26 35h12l-6 9z" fill="#ffc53d"/>
    `,
  hoopoe: `
      <use href="#feet"/>
      <g stroke="#ee8a3c" stroke-width="5" stroke-linecap="round"><path d="M24 19L17 9M29 17L26 5M35 17L38 5M40 19L47 9"/></g>
      <g fill="#3b2a22"><circle cx="17" cy="8" r="3"/><circle cx="26" cy="5" r="3"/><circle cx="38" cy="5" r="3"/><circle cx="47" cy="8" r="3"/></g>
      <ellipse cx="32" cy="36" rx="21" ry="20" fill="#f7a55a"/>
      <path d="M14 44q18 8 36 0M17 50q15 7 30 0" stroke="#3b2a22" stroke-width="3.4" fill="none"/>
      <path d="M14 47q18 8 36 0" stroke="#fff" stroke-width="2.6" fill="none"/>
      <use href="#eyes"/>
      <path d="M30 33q2 8 1 12 5-5 3-12z" fill="#55443a"/>
    `,
  longtail: `
      <path d="M46 46L58 58" stroke="#4a4550" stroke-width="5" stroke-linecap="round"/>
      <use href="#feet"/>
      <ellipse cx="32" cy="36" rx="22" ry="21" fill="#fffdf8" stroke="#d9cfc4" stroke-width="1.6"/>
      <path d="M18 20q6-6 10-4l-4 8zM46 20q-6-6-10-4l4 8z" fill="#4a4550"/>
      <path d="M11 38c-4 3-3 9 1 11 4-2 6-6 5-10z" fill="#c9a5a0"/>
      <path d="M53 38c4 3 3 9-1 11-4-2-6-6-5-10z" fill="#c9a5a0"/>
      <use href="#eyes"/>
      <circle cx="19" cy="37" r="4" fill="#ffc2c2" opacity=".8"/><circle cx="45" cy="37" r="4" fill="#ffc2c2" opacity=".8"/>
      <path d="M30 34h4l-2 3z" fill="#4a4550"/>
    `,
};

const EYES = {
  open: `<circle cx="24" cy="30" r="3.4" fill="#3b2a22"/><circle cx="40" cy="30" r="3.4" fill="#3b2a22"/>
    <circle cx="25.2" cy="28.8" r="1.1" fill="#fff"/><circle cx="41.2" cy="28.8" r="1.1" fill="#fff"/>`,
  happy: '<path d="M20 31q4-5 8 0M36 31q4-5 8 0" stroke="#3b2a22" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
};
const FEET = '<path d="M26 54v6M38 54v6"/>';
const WINGS = '<path d="M16 34Q2 14 5 10q12 2 20 18zM48 34Q62 14 59 10q-12 2-20 18z" fill="#fff" stroke="#b9a58f" stroke-width="1.6" stroke-linejoin="round"/>';
const NOTES = `<g fill="#ff7f6a"><ellipse cx="51" cy="14" rx="3.2" ry="2.5"/><path d="M53 14V4l6 2v3l-4-1.300v6.300z"/></g>`;

const svg = (body, viewBox = '3 2 58 59') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="${viewBox}">\n${body}\n</svg>\n`;

const bird = (body, { eyes = 'open', feet = FEET, back = '', front = '' } = {}) => svg(
  `<defs><g id="eyes">${EYES[eyes]}</g><g id="feet" stroke="#e8955f" stroke-width="2.6" stroke-linecap="round" fill="none">${feet}</g></defs>
${back}${body}${front}`,
);

const save = (path, text) => writeFileSync(new URL(`../src/assets/${path}.svg`, import.meta.url), text);

Object.values(BIRDS).forEach((body, i) => {
  const name = `birds/bird_${String(i + 1).padStart(2, '0')}`;
  save(`${name}_idle`, bird(body));
  save(`${name}_selected`, bird(body, { eyes: 'happy' }));
  save(`${name}_done`, bird(body, { eyes: 'happy', front: NOTES }));
  save(`${name}_fly`, bird(body, { feet: '', back: WINGS }));
});

const SHELL = 'M32 8C20 8 12 24 12 37c0 13 9 21 20 21s20-8 20-21C52 24 44 8 32 8z';
const SPOTS = '<g fill="#cdbfe0"><circle cx="23" cy="26" r="3"/><circle cx="42" cy="22" r="2.4"/><circle cx="44" cy="44" r="3.4"/><circle cx="22" cy="47" r="2.6"/></g>';
const egg = `<path d="${SHELL}" fill="#f4ecfa" stroke="#b7a6cc" stroke-width="2.4"/>${SPOTS}`;
const question = '<path d="M27 31q0-6 5.500-6t5.500 5.500q0 3.500-5.500 5.500v4" stroke="#8d7aa8" stroke-width="3.600" fill="none" stroke-linecap="round"/><circle cx="32.500" cy="46" r="2.300" fill="#8d7aa8"/>';
save('ui/egg_idle', svg(egg + question));
save('ui/egg_crack', svg(`${egg}<path d="M13 34l7-5 6 7 6-8 7 8 6-6 7 5" stroke="#8d7aa8" stroke-width="2.600" fill="none" stroke-linejoin="round"/>`));
save('ui/egg_broken', svg(`<path d="M12 40l7-5 6 7 7-8 7 8 6-6 7 4c0 11-9 18-20 18s-20-7-20-18z" fill="#f4ecfa" stroke="#b7a6cc" stroke-width="2.400" stroke-linejoin="round"/>
<path d="M8 22l10-12 5 10zM44 9l12 7-9 7z" fill="#f4ecfa" stroke="#b7a6cc" stroke-width="2" stroke-linejoin="round"/>`));

save('ui/branch_idle', `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="120" viewBox="0 0 1200 120" preserveAspectRatio="none">
<path d="M0 22H1120Q1180 22 1180 62T1120 102H0z" fill="#a87850"/><path d="M0 22H1120Q1174 22 1178 56Q1150 72 1100 72H0z" fill="#d0a173"/>
<path d="M60 48H420M520 40H800M860 54H1040" stroke="#b98a5d" stroke-width="7" stroke-linecap="round"/>
<path d="M1120 30Q1130 -6 1196 2Q1192 46 1120 30z" fill="#6fbf8f"/><path d="M1080 26Q1060 -6 1010 2Q1020 34 1080 26z" fill="#8fd3a0"/>
</svg>
`);

const WEAVE = '<defs><pattern id="weave" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#ebc88f"/><rect width="4.500" height="9" fill="#dcae6f"/></pattern></defs>';
save('ui/basket_back', svg('<ellipse cx="32" cy="40" rx="29" ry="8" fill="#9a6a38"/>', '0 0 64 64'));
save('ui/basket_front', svg(`${WEAVE}<path d="M3 40Q32 54 61 40L55 58Q54 62 49 62H15Q10 62 9 58z" fill="url(#weave)" stroke="#b07a42" stroke-width="1.600" stroke-linejoin="round"/>
<path d="M3 40Q32 54 61 40" stroke="#b07a42" stroke-width="5.500" fill="none" stroke-linecap="round"/><path d="M3 40Q32 54 61 40" stroke="#e0b377" stroke-width="3" fill="none" stroke-linecap="round"/>`, '0 0 64 64'));
const TWIGS = [[4, 42, 60, 38], [5, 47, 59, 50], [8, 53, 56, 46], [9, 43, 54, 55], [14, 57, 51, 54]]
  .map(([a, b, c, d], i) => `<path d="M${a} ${b}L${c} ${d}" stroke="${i % 2 ? '#7d5a35' : '#c79a62'}" stroke-width="2.500" stroke-linecap="round"/>`).join('');
save('ui/nest_back', svg('<ellipse cx="32" cy="41" rx="28" ry="8" fill="#6b4a2a"/>', '0 0 64 64'));
save('ui/nest_front', svg(`<path d="M3 40Q32 52 61 40Q60 60 32 61Q4 60 3 40z" fill="#a37845"/>${TWIGS}
<path d="M50 42q8-9 11-3q-4 6-11 3z" fill="#7cc08a"/>`, '0 0 64 64'));
console.log('임시 그림을 만들었다.');
