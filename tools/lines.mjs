// 앱이 소리로 읽는 문장 전부. node tools/lines.mjs → 한 줄에 하나씩 출력 (tools/record.py가 사용)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { LINES } from '../js/core/voice.js';
import { phrases, NAME_ASK, NAME_DONE } from '../js/engine/write.js';

const json = f => JSON.parse(readFileSync(new URL(`../games/${f}.json`, import.meta.url), 'utf8'));
const index = json('index');
const rounds = index.flatMap(g => { const d = json(g.id); return d.themes?.flat() ?? d.rounds; });
const ps = rounds.flatMap(r => (r.pick ? r.pick.map(phrases) : [r])).flatMap(r => [r.prompt, r.hint, r.praise]).filter(Boolean);
export const lines = [...new Set([...ps.map(p => p.voice ?? p.say), NAME_ASK, NAME_DONE, ...index.map(g => g.title), ...Object.values(LINES).flat()])];

if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(lines.join('\n'));
