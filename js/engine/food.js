// 39번 주문 받기의 음식 그림. 보기(선반·주문서) 그림은 icon(), 접시에 올라가는 모습은 layer()가 SVG로 그린다.
// 아이스크림은 콘 + 동글동글한 맛 덩어리, 햄버거는 옆에서 본 층, 피자는 위에서 본 도우 위에 손질한 토핑.

export const NAME = { // 소리로 읽는 이름
  cone: '콘', straw: '딸기맛', choco: '초코맛', banana: '바나나맛', melon: '메론맛', grape: '포도맛', milk: '우유맛', cherry: '체리',
  bun: '아래 빵', top: '위 빵', patty: '소고기 패티', chicken: '치킨 패티', cheese: '치즈', lettuce: '양상추', tomato: '토마토', onion: '양파', sauce: '소스', juice: '주스',
  dough: '도우', pepper: '피망', mushroom: '버섯', pepperoni: '페퍼로니', olive: '올리브',
};
export const MENU = {
  ice: ['cone', 'straw', 'choco', 'banana', 'melon', 'grape'],
  burger: ['bun', 'patty', 'chicken', 'cheese', 'lettuce', 'tomato', 'onion', 'sauce', 'top'],
  pizza: ['dough', 'sauce', 'cheese', 'pepper', 'mushroom', 'tomato', 'pepperoni', 'olive'],
};

const svg = (vb, body, cls = '') => `<svg class="fd ${cls}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const SCOOP = { // 맛 → [색, 진한 색, 알갱이 색]
  straw: ['#F48FB1', '#C2185B', '#FFC1D6'], choco: ['#8D6E63', '#4E342E', '#3E2723'], banana: ['#FFE082', '#D89B00', '#FFF3B0'],
  melon: ['#A5D6A7', '#388E3C', '#D7F0C8'], grape: ['#B39DDB', '#5E35B1', '#D9CCF2'], milk: ['#FFF3E0', '#B68B5A', '#FFFFFF'],
};

function scoop(k) {
  const [c, d, s] = SCOOP[k];
  const dots = [[48, 38], [104, 30], [78, 52], [122, 62], [40, 70], [92, 76]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${3 + (i % 3)}" fill="${s}" opacity=".7"/>`).join('');
  return svg('0 0 160 130', `<path d="M14 78C14 36 44 8 80 8s66 28 66 70c0 14-10 20-20 16-6 14-22 18-30 10-8 12-26 12-32 0-10 8-26 4-30-10-10 4-20-2-20-16Z" fill="${c}" stroke="${d}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M30 76C32 44 54 20 80 18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/>${dots}`, 'scoop');
}
const CONE = svg('0 0 160 190', `<defs><clipPath id="cc"><path d="M12 24h136L80 184Z"/></clipPath></defs>
  <path d="M12 24h136L80 184Z" fill="#E8B060"/>
  <g clip-path="url(#cc)" stroke="#B9762B" stroke-width="4" opacity=".75">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${-20 + i * 34} 10l80 200M${60 + i * 34} 10l-80 200"/>`).join('')}</g>
  <path d="M12 24h136L80 184Z" fill="none" stroke="#B9762B" stroke-width="6" stroke-linejoin="round"/>
  <rect x="6" y="12" width="148" height="20" rx="10" fill="#D79A45" stroke="#B9762B" stroke-width="5"/>`, 'cone');

const seeds = [[60, 30, -20], [92, 22, 15], [128, 34, 30], [82, 46, 70], [150, 24, -35], [46, 52, 10], [110, 50, -50], [170, 44, 25]]
  .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="4.5" fill="#FFF3C4" stroke="#C99A55" stroke-width="1.5" transform="rotate(${r} ${x} ${y})"/>`).join('');

// 접시에 올라가는 햄버거 층 (옆에서 본 모습): [그림, 높이, 쌓을 때 올라가는 높이]
const LAYER_BURGER = {
  bun: [svg('0 0 260 46', '<path d="M8 6h244c2 24-8 38-30 38H38C16 44 6 30 8 6Z" fill="#E8A24E" stroke="#A86A25" stroke-width="4" stroke-linejoin="round"/><path d="M20 12h220" stroke="#F2C27E" stroke-width="5" stroke-linecap="round"/>'), 46, 40],
  top: [svg('0 0 260 96', `<path d="M8 90C6 30 56 4 130 4s124 26 122 86Z" fill="#E8A24E" stroke="#A86A25" stroke-width="4" stroke-linejoin="round"/><path d="M44 52C56 30 84 18 110 16" fill="none" stroke="#F6CF8E" stroke-width="7" stroke-linecap="round"/>${seeds}`), 96, 0],
  patty: [svg('0 0 260 38', '<rect x="14" y="4" width="232" height="30" rx="15" fill="#5D3A1A" stroke="#33200E" stroke-width="4"/><g fill="#7A4E26">' + [40, 70, 104, 140, 176, 212].map((x, i) => `<circle cx="${x}" cy="${14 + (i % 2) * 10}" r="3.5"/>`).join('') + '</g><path d="M30 12h200" stroke="#7A4E26" stroke-width="3" stroke-linecap="round" opacity=".6"/>'), 38, 30],
  chicken: [svg('0 0 260 38', '<rect x="12" y="4" width="236" height="30" rx="14" fill="#DC9A3A" stroke="#A55F12" stroke-width="4"/><g fill="#F3BE6A">' + [34, 64, 96, 132, 168, 202, 228].map((x, i) => `<circle cx="${x}" cy="${12 + (i % 3) * 7}" r="4"/>`).join('') + '</g><g fill="#B87218">' + [50, 114, 186].map(x => `<circle cx="${x}" cy="22" r="3"/>`).join('') + '</g>'), 38, 30],
  cheese: [svg('0 0 260 34', '<path d="M6 4h248l-4 10h-24l-6 16-12-16H56l-10 10-8-10H10Z" fill="#FFCA28" stroke="#D99A00" stroke-width="4" stroke-linejoin="round"/>'), 34, 14],
  lettuce: [svg('0 0 290 34', '<path d="M4 14Q16-4 32 12t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 18 2v8Q276 40 260 24t-30 0-30 0-30 0-30 0-30 0-30 0-30 0-30 0Q16 34 4 24Z" fill="#7CB342" stroke="#4E8A23" stroke-width="4" stroke-linejoin="round"/><path d="M30 16h230" stroke="#A5D66A" stroke-width="4" stroke-linecap="round" opacity=".8"/>'), 34, 20],
  tomato: [svg('0 0 260 26', '<rect x="22" y="3" width="216" height="20" rx="10" fill="#E53935" stroke="#A81C1C" stroke-width="4"/><g fill="#FFD54F">' + [58, 100, 140, 182, 214].map(x => `<ellipse cx="${x}" cy="13" rx="4" ry="2.5"/>`).join('') + '</g><path d="M40 8h180" stroke="#F4817F" stroke-width="3" stroke-linecap="round"/>'), 26, 18],
  onion: [svg('0 0 260 20', '<rect x="30" y="3" width="200" height="14" rx="7" fill="#F3E5F5" stroke="#AB47BC" stroke-width="3"/><g stroke="#CE93D8" stroke-width="2">' + [60, 90, 120, 150, 180, 205].map(x => `<path d="M${x} 6v8"/>`).join('') + '</g>'), 20, 12],
  sauce: [svg('0 0 260 26', '<path d="M18 4h224c6 0 6 10 0 10h-30c-4 0-4 12-8 12s-4-12-8-12H40c-6 0-6-10-22-10Z" fill="#E64A19" stroke="#B53210" stroke-width="3" stroke-linejoin="round"/>'), 26, 10],
};

// 피자 토핑: 손질한 조각 하나(원점 기준)를 흩뿌린다
const PIECE = {
  pepper: [8, () => '<circle r="11" fill="none" stroke="#3E9B47" stroke-width="7"/><circle r="11" fill="none" stroke="#7CCB6F" stroke-width="2.5"/>'],
  mushroom: [6, () => '<path d="M-15 3C-15-12-6-18 0-18s15 6 15 21Z" fill="#EEDCC0" stroke="#B08955" stroke-width="3" stroke-linejoin="round"/><rect x="-6" y="3" width="12" height="12" rx="3" fill="#EEDCC0" stroke="#B08955" stroke-width="3"/>'],
  tomato: [6, () => '<circle r="15" fill="#E53935" stroke="#A81C1C" stroke-width="3"/><path d="M0-9v18M-9 0h18" stroke="#F4817F" stroke-width="2.5" stroke-linecap="round"/><circle r="4" fill="#FFB74D"/>'],
  pepperoni: [6, () => '<circle r="16" fill="#C2432E" stroke="#8C2A18" stroke-width="3"/><g fill="#8C2A18"><circle cx="-6" cy="-5" r="2.5"/><circle cx="6" cy="-2" r="2.5"/><circle cx="-2" cy="7" r="2.5"/></g>'],
  olive: [8, () => '<circle r="9" fill="#37383C" stroke="#1B1C1E" stroke-width="2.5"/><circle r="3.4" fill="#F3E5C0"/>'],
  cheese: [22, i => `<rect x="-14" y="-3.5" width="28" height="7" rx="3.5" fill="${i % 2 ? '#FFD54F' : '#FFF0B0'}" stroke="#E0B030" stroke-width="1.5"/>`],
};
function rnd(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
const code = k => [...k].reduce((a, c) => a + c.charCodeAt(0), 0);

function pizzaLayer(k, n) {
  if (k === 'dough') {
    const r = rnd(7), dots = Array.from({ length: 46 }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * 118; return `<circle cx="${150 + Math.cos(a) * d}" cy="${150 + Math.sin(a) * d}" r="${1.4 + r() * 2.2}" fill="${r() > .45 ? '#E0AA70' : '#FBE3C2'}" opacity=".8"/>`; }).join('');
    return svg('0 0 300 300', `<circle cx="150" cy="150" r="146" fill="#EFBE88" stroke="#C98C4B" stroke-width="5"/><circle cx="150" cy="150" r="122" fill="#F8D6A8" stroke="#E2AE72" stroke-width="3"/>${dots}`, 'pz');
  }
  if (k === 'sauce') return svg('0 0 300 300', '<circle cx="150" cy="150" r="114" fill="#D8452A"/><path d="M60 140a92 92 0 0 1 150-62M240 160a92 92 0 0 1-130 82M96 200a60 60 0 0 1 20-100" fill="none" stroke="#EE7452" stroke-width="7" stroke-linecap="round" opacity=".8"/>', 'pz');
  const [count, art] = PIECE[k], r = rnd(code(k) + n * 31), cnt = k === 'cheese' ? 34 : count;
  const items = Array.from({ length: cnt }, (_, i) => {
    const a = (i * 2.399 + r() * .9 + n), d = 18 + Math.sqrt((i + .5) / cnt) * 92, x = 150 + Math.cos(a) * d, y = 150 + Math.sin(a) * d;
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(r() * 360)}) scale(${(0.9 + r() * .3).toFixed(2)})">${art(i)}</g>`;
  }).join('');
  return svg('0 0 300 300', items, 'pz');
}

// 보기 그림 (선반·주문서). 그림이 따로 없으면 이모지
export function icon(k) {
  if (SCOOP[k]) return scoop(k);
  if (k === 'cone') return CONE;
  if (k === 'bun') return svg('0 0 64 64', '<path d="M6 22h52c0 22-8 34-20 34H26C14 56 6 44 6 22Z" fill="#E8A24E" stroke="#A86A25" stroke-width="4" stroke-linejoin="round"/>');
  if (k === 'top') return svg('0 0 64 64', '<path d="M6 46C6 16 20 6 32 6s26 10 26 40Z" fill="#E8A24E" stroke="#A86A25" stroke-width="4" stroke-linejoin="round"/><g fill="#FFF3C4"><ellipse cx="24" cy="22" rx="4" ry="2.4"/><ellipse cx="38" cy="18" rx="4" ry="2.4"/><ellipse cx="32" cy="32" rx="4" ry="2.4"/><ellipse cx="46" cy="30" rx="4" ry="2.4"/></g>');
  if (k === 'dough') return svg('0 0 64 64', '<circle cx="32" cy="32" r="27" fill="#EFBE88" stroke="#C98C4B" stroke-width="4"/><circle cx="32" cy="32" r="19" fill="#F8D6A8"/>');
  const t = (k, sc, dy = 0) => svg('0 0 64 64', `<g transform="translate(32 ${32 + dy}) scale(${sc})">${PIECE[k][1](0)}</g>`);
  return ({
    pepper: () => t('pepper', 1.5), mushroom: () => t('mushroom', 1.8, 2), tomato: () => t('tomato', 1.7), pepperoni: () => t('pepperoni', 1.7), olive: () => t('olive', 2.4),
    cheese: () => svg('0 0 64 64', '<path d="M6 48L58 22v26Z" fill="#FFCA28" stroke="#D99A00" stroke-width="4" stroke-linejoin="round"/><circle cx="42" cy="38" r="3.4" fill="#D99A00"/><circle cx="26" cy="43" r="2.6" fill="#D99A00"/>'),
    sauce: () => svg('0 0 64 64', '<path d="M6 28h52c0 16-11 28-26 28S6 44 6 28Z" fill="#F2F2F2" stroke="#8A8A8A" stroke-width="4" stroke-linejoin="round"/><ellipse cx="32" cy="28" rx="26" ry="7" fill="#D8452A" stroke="#8A8A8A" stroke-width="3"/>'),
    patty: () => svg('0 0 64 64', '<rect x="5" y="22" width="54" height="22" rx="11" fill="#5D3A1A" stroke="#33200E" stroke-width="4"/><g fill="#7A4E26"><circle cx="20" cy="31" r="2.5"/><circle cx="32" cy="36" r="2.5"/><circle cx="44" cy="30" r="2.5"/></g>'),
    chicken: () => svg('0 0 64 64', '<path d="M7 36c0-13 10-19 25-19s25 6 25 19-10 13-25 13S7 49 7 36Z" fill="#DC9A3A" stroke="#A55F12" stroke-width="4"/><g fill="#F3BE6A"><circle cx="22" cy="32" r="3"/><circle cx="34" cy="28" r="3"/><circle cx="44" cy="37" r="3"/><circle cx="28" cy="41" r="3"/></g>'),
    lettuce: () => svg('0 0 64 64', '<path d="M6 36Q10 16 22 26T36 20 50 26 58 36 48 52 30 56 14 50Z" fill="#7CB342" stroke="#4E8A23" stroke-width="4" stroke-linejoin="round"/><path d="M18 44Q32 34 48 34" fill="none" stroke="#B5DE82" stroke-width="3" stroke-linecap="round"/>'),
    onion: () => svg('0 0 64 64', '<circle cx="32" cy="32" r="22" fill="#F3E5F5" stroke="#AB47BC" stroke-width="4"/><circle cx="32" cy="32" r="12" fill="none" stroke="#CE93D8" stroke-width="4"/>'),
    cherry: () => svg('0 0 64 64', '<path d="M22 44C24 28 30 18 40 8M44 44C44 28 42 18 40 8" fill="none" stroke="#4E8A23" stroke-width="4" stroke-linecap="round"/><circle cx="22" cy="46" r="12" fill="#D32F2F" stroke="#8E1B1B" stroke-width="3"/><circle cx="44" cy="46" r="12" fill="#D32F2F" stroke="#8E1B1B" stroke-width="3"/><circle cx="18" cy="42" r="3" fill="#fff" opacity=".6"/><circle cx="40" cy="42" r="3" fill="#fff" opacity=".6"/>'),
    juice: () => svg('0 0 64 64', '<path d="M38 14V6h10" fill="none" stroke="#E53935" stroke-width="4" stroke-linecap="round"/><rect x="14" y="14" width="34" height="44" rx="5" fill="#FFB74D" stroke="#C77700" stroke-width="4"/><circle cx="31" cy="37" r="9" fill="#FB8C00" stroke="#fff" stroke-width="3"/>'),
  }[k] ?? (() => `<span class="em">?</span>`))();
}

// 접시에 올라간 모습. n = 이 재료를 올린 차례. 반환: { html, up(쌓은 높이가 얼마나 올라가는지) }
export function layer(menu, k, n) {
  if (menu === 'ice') return k === 'cone' ? { html: CONE, up: 0 } : { html: scoop(k), up: 76, scoop: true };
  if (menu === 'burger') { const [html, , up] = LAYER_BURGER[k]; return { html, up }; }
  return { html: pizzaLayer(k, n), up: 0 };
}
