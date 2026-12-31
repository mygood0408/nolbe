// 게임 배경(배경-C · 게임마다 풍경). [하늘색, 땅색, 장식 4개]. 장식은 가장자리에만 두고 누를 수 없다.
const S = {
  '02': ['#FFF3E0', '#FFE0B2', '🎨🖌️🌈🪣'], '05': ['#EDE7F6', '#C5CAE9', '🎵🎶🌙⭐'],
  '07': ['#E3F2FD', '#D7CCC8', '🧩🖼️📚🧸'], '08': ['#E8EAF6', '#C8E6C9', '🌤️🦋🌳🌼'],
  '10_14': ['#FFF8E1', '#D7CCC8', '🏪🌳🧺🌻'], '11': ['#E1F5FE', '#C5E1A5', '☀️☁️🌳🌷'],
  '12': ['#E0F7FA', '#A5D6A7', '☁️🌲🦒🌼'], '13': ['#CDEBFF', '#BFE3A0', '☀️⛰️🌳🚏'],
  '15': ['#F1F8E9', '#DCEDC8', '🌳🍄🌼🏡'],
  '17': ['#FCE4EC', '#F8BBD0', '👂🎈🌸🎀'], '18': ['#E8F5E9', '#D7CCC8', '📚🖍️🪴🧸'],
  '19': ['#E3F2FD', '#CFD8DC', '🚉⛰️🌳☁️'], '20_29': ['#FFF3E0', '#C8E6C9', '🌅🏠🌳🐓'],
  '21': ['#EDE7F6', '#D1C4E9', '🎪🎈⭐🎀'], '22': ['#E0F2F1', '#B2DFDB', '🔭☁️🌵🌼'],
  '23': ['#E8F5E9', '#A5D6A7', '🌲🌳🍄🌿'], '27': ['#E1F5FE', '#B3E5FC', '☁️🌈☂️⛅'],
  '28': ['#FFF0F5', '#FFCDD2', '💗🌷🎈🦋'], '31': ['#E8EAF6', '#9FA8DA', '✨🌙⭐🪐'],
  '32': ['#F9FBE7', '#E6EE9C', '🥕🌿🐝🌻'], '35': ['#FCE4EC', '#FFCC80', '🍭🧁🎂🍩'],
  '44': ['#E8F5E9', '#C5E1A5', '🌳🌼🦋🍄'], '36': ['#FFFDE7', '#FFE082', '✏️📐🌼📎'], '37': ['#FFF8E1', '#FFE0B2', '🎈🌸⭐🌈'],
  '39': ['#FFF3E0', '#BCAAA4', '🍳🧂🪴🕰️'], '40': ['#E3F2FD', '#BBDEFB', '🔤✏️📚🧸'],
  '41': ['#F3E5F5', '#CE93D8', '🌞🌚🐘🐜'], '42': ['#FFFDE7', '#C5E1A5', '❓🔎🌳🦉'],
  '43': ['#EFEBE9', '#D7CCC8', '🧸🧺🛏️🪟'],
};

// 게임 영역에 배경을 깐다. 38번처럼 자기 화면이 있는 게임은 그대로 둔다
export function paint(stage, id) {
  const s = S[id];
  if (!s) return;
  stage.style.background = `linear-gradient(${s[0]} 62%, ${s[1]} 62%)`;
  stage.insertAdjacentHTML('afterbegin', `<div class="scene" aria-hidden="true">${[...new Intl.Segmenter().segment(s[2])].map(x => `<i>${x.segment}</i>`).join('')}</div>`);
}
