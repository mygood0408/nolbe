// 앱이 소리로 읽는 문장 전부. node tools/lines.mjs → 한 줄에 하나씩 출력 (tools/record.py가 사용)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { lines as candy } from '../js/engine/candy.js';
import { lines as fingers } from '../js/engine/fingers.js';
import { lines as find } from '../js/engine/find.js';
import { lines as b } from '../js/engine/b.js';
import * as hangul from '../js/core/hangul.js';
import { lines as letterLines } from '../js/core/makeletter.js';
import { lines as pairLines } from '../js/core/pairs.js';
import { lines as dice } from '../js/engine/dice.js';
import { lines as friend } from '../js/engine/friend.js';
import { LINES } from '../js/core/voice.js';
import { phrases, NAME_ASK, NAME_DONE } from '../js/engine/write.js';

const json = f => JSON.parse(readFileSync(new URL(`../games/${f}.json`, import.meta.url), 'utf8'));
const index = json('index');
const rounds = index.flatMap(g => { const d = json(g.id); return d.builder === 'makeletter' || d.builder === 'pairs' ? [] : d.stages ? hangul.all() : d.levels?.flat() ?? d.themes?.flat() ?? [...d.rounds, ...(d.syllables ?? [])]; });
const ps = rounds.flatMap(r => (r.pick ? r.pick.map(phrases) : [r])).flatMap(r => [r.prompt, r.hint, r.praise, r.wrong]).filter(Boolean);
const made = { candy, fingers, find, friend, dice, B: b }; // 엔진이 만들어 읽는 문장
const spoken = index.filter(g => made[g.engine] && !json(g.id).builder).flatMap(g => { const d = json(g.id); return (d.levels?.flat() ?? d.themes?.flat() ?? d.rounds).flatMap(made[g.engine]); });
export const lines = [...new Set([...spoken, ...ps.map(p => p.voice ?? p.say), ...letterLines(json('game-40')).map(p => p.voice ?? p.say), ...pairLines(json('game-18')).map(p => p.voice ?? p.say), NAME_ASK, NAME_DONE, hangul.PICK_SAY, hangul.AGAIN, hangul.START_HERE, ...index.map(g => g.title), ...Object.values(LINES).flat()])];

if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(lines.join('\n'));
