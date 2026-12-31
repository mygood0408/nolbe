// 게임 데이터 점검: node tests/data.test.mjs — 풀 수 없는 문제, 틀린 정답, 빠진 파일을 잡는다.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { split } from '../js/engine/util.js';
import { strokes } from '../js/engine/jamo.js';
import { lines } from '../tools/lines.mjs';
import { all } from '../js/core/hangul.js';
import { NAME as FOOD } from '../js/engine/food.js';
globalThis.localStorage = { getItem: () => null, setItem() {} };
import { make, route } from '../js/engine/maze.js';
const builders = { firstsound: await import('../js/core/firstsound.js'), makeletter: await import('../js/core/makeletter.js'), pairs: await import('../js/core/pairs.js') };

const json = f => JSON.parse(readFileSync(f, 'utf8'));
const index = json('games/index.json');
const CATS = ['수', '글', '관찰·집중', '논리·순서', '오감·표현'];
assert.equal(index.length, 30);
assert.equal(new Set(index.map(g => g.id)).size, 30);

const check = {
  A(r) {
    const ok = r.items.filter(i => i.answer);
    assert.ok(ok.length >= 1 && ok.length < r.items.length);
    if (r.items[0].count) assert.equal(Math.max(...r.items.map(i => i.count)), ok[0].count);
    if (r.jamo) r.items.forEach(i => assert.equal(split(i.word[0])[0] === r.jamo, !!i.answer, i.word));
  },
  B(r) {
    if (r.layout === 'receipt') return assert.ok(r.prices.length && r.prices.reduce((a, p) => a + p[1], 0) <= 10);
    if (r.layout === 'dress') return assert.ok(r.sky && r.wear.length && r.wrong.say);
    if (r.layout === 'train') return r.hidden.forEach(i => assert.ok(i < r.seq.length && r.choices.includes(r.seq[i])));
    if (r.layout === 'puzzle') return assert.ok(r.cols * r.rows >= 4 && r.pic);
    const need = {};
    r.targets.forEach(t => Object.entries(t.need).forEach(([k, n]) => { need[k] = (need[k] ?? 0) + n; }));
    assert.ok(Object.keys(need).length);
    Object.entries(need).forEach(([k, n]) => assert.ok(r.pieces.filter(p => p.key === k).length >= n, k));
    if (r.layout === 'syl') { // 칸마다 글자 하나: 칸 조각 = 그 글자의 자모, 모든 조각 key가 겹치지 않게 칸 수만큼
      assert.equal(r.targets.length, r.two ? 2 : 1);
      r.targets.forEach((t, i) => assert.equal(t.slots.map(x => x.key).sort().join(''), [...split(r.two ? r.goal[i] : r.goal)].filter(Boolean).sort().join('')));
      assert.ok(r.word.includes(r.goal));
    }
  },
  find(r) {
    if (r.diffs) return r.diffs.forEach(d => assert.ok(r.scene[d.i] && d.to !== r.scene[d.i][0]));
    r.find.forEach(p => assert.equal(r.hide.filter(h => h[0] === p).length, 1, p));
  },
  C: r => assert.equal(new Set(r.items.map(i => i.size)).size, r.items.length),
  D: r => assert.ok(r.dots.length >= 5 && r.box.length >= 3),
  F: r => { assert.deepEqual(r.left.map(i => i.key).sort(), r.right.map(i => i.key).sort()); if (r.words) assert.equal(new Set(r.left.map(i => i.key[0])).size, r.left.length); },
  write: r => r.lines ? assert.ok(r.lines.flat().every(([x, y]) => x >= 8 && x <= 292 && y >= 8 && y <= 292), r.item) : r.pick.forEach(w => [...w].forEach(ch => assert.ok(strokes(ch).length))),
  candy: r => assert.ok(r.mode === 'split' ? r.total >= 2 && r.total <= 10 : r.mode === 'pairs' ? r.left.every(n => n > 0 && n < r.total) && new Set(r.left).size === r.left.length : r.parts.every(n => n > 0)),
  run: r => assert.ok(['candy', 'dodge'].includes(r.mode) && r.sec > 10),
  order: r => assert.ok(r.steps.length >= 2 && [...r.steps.flat(), ...(r.side ?? [])].every(k => FOOD[k]) && r.steps.flat().length + (r.side?.length ?? 0) <= 6),
  fingers: r => assert.ok(r.target >= (r.both ? 2 : 1) && r.target <= 10),
  maze: r => { const o = make(r.cols, r.rows), w = route(o, r.cols, 0, r.cols * r.rows - 1); assert.ok(w[0] === 0 && w.at(-1) === r.cols * r.rows - 1 && w.length >= r.cols + r.rows - 1); },
  xylo: r => r.notes.forEach(n => assert.ok('CDEGA'.includes(n))),
  dice: r => r.values.forEach(v => assert.ok(v >= 1 && v <= 6)),
  memory: r => assert.equal(new Set(r.pics).size, r.pics.length),
};

for (const g of index) {
  const def = json(`games/${g.id}.json`);
  for (const k of ['id', 'title', 'category', 'engine']) assert.equal(def[k], g[k], `${g.id} ${k}`);
  assert.ok(CATS.includes(g.category) && check[g.engine], g.id);
  const sets = def.stages ? [all()] : def.cards ? def.cards.map((_, i) => builders[def.builder].build(def, i + 1)) : def.levels ?? def.themes ?? [def.rounds];
  sets.forEach(s => assert.ok(def.passScore >= 0 && def.passScore <= s.length, g.id));
  sets.flat().forEach((r, i) => {
    try {
      if (g.engine !== 'write') assert.ok(r.prompt.say && (def.silentHint || r.hint.say));
      check[g.engine](r);
      if (def.builder === 'firstsound') { const n = def.cards[sets.findIndex(x => x.includes(r))]; assert.equal(r.items.length, n); assert.equal(new Set(r.items.map(x => x.word)).size, n); }
    } catch (e) { e.message = `${g.id} ${i + 1}번 문제: ${e.message}`; throw e; }
  });
}

// 아이 이름에 나올 수 있는 모든 글자를 획으로 만들 수 있고, 획이 칸(300×300)을 벗어나지 않는다
for (let c = 0xAC00; c <= 0xD7A3; c++) {
  const ch = String.fromCharCode(c);
  assert.ok(strokes(ch).flat().every(([x, y]) => x >= 8 && x <= 292 && y >= 8 && y <= 292), ch);
}

// 오프라인 목록(sw.js)에 실제 파일이 빠짐없이 있다
const core = eval(readFileSync('sw.js', 'utf8').match(/const CORE = (\[[\s\S]*?\]);/)[1]);
core.filter(f => f !== './').forEach(f => readFileSync(f));
for (const d of ['js', 'js/core', 'js/engine', 'js/screens', 'games', 'css']) {
  readdirSync(d, { withFileTypes: true }).filter(f => f.isFile())
    .forEach(f => assert.ok(core.includes(`${d}/${f.name}`), `sw.js에 없음: ${d}/${f.name}`));
}

// 읽는 문장마다 녹음 파일이 있다 (문장을 바꿨으면 tools/record.py로 다시 녹음)
const voice = json('audio/index.json');
lines.forEach(l => assert.ok(voice[l], `녹음 없음: ${l}`));
assert.deepEqual(Object.values(voice).sort(), readdirSync('audio').filter(f => f.endsWith('.mp3')).sort());

console.log('data: all checks passed');
