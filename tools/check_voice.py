"""녹음을 받아써서 대본과 비교한다 . 이미 검사한 wav는 건너뛴다.
작은 모델(faster-whisper small)로 전부 듣고, 대본과 다르게 들린 것만 큰 모델(whisper turbo)로 다시 듣는다.

python tools/check_voice.py 0 2      2개로 나눈 것 중 0번 몫을 검사 (0 2와 1 2를 동시에 실행)
python tools/check_voice.py report   대본과 다른 문장 목록
"""
import json, pathlib, re, sys, unicodedata
from difflib import SequenceMatcher

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from record import READ, WORK, all_lines, wav_path

sys.stdout.reconfigure(encoding="utf-8")
DIGIT = dict(zip("123456789", "일이삼사오육칠팔구")) | {"10": "십"}


def plain(s):
    s = re.sub(r"10|[1-9]", lambda m: DIGIT[m[0]], s)
    return unicodedata.normalize("NFD", re.sub(r"[^가-힣a-zA-Z]", "", s))


def result(line):  # 검사한 wav가 바뀌면 다시 검사하도록 크기와 시각을 같이 적는다
    w = wav_path(line)
    return w.with_suffix(".json"), f"{w.stat().st_size}-{w.stat().st_mtime_ns}"


if sys.argv[1] == "report":
    rows, missing = [], 0
    for line in all_lines():
        f, stamp = result(line) if wav_path(line).exists() else (None, None)
        if not f or not f.exists() or json.loads(f.read_text("utf-8"))["stamp"] != stamp:
            missing += 1
            continue
        heard = json.loads(f.read_text("utf-8"))["heard"]
        score = SequenceMatcher(None, plain(READ.get(line, line)), plain(heard), autojunk=False).ratio()
        if score < 1:
            rows.append((score, wav_path(line).stem, line, heard))
    for score, stem, line, heard in sorted(rows):
        print(f"{score:.2f} {stem} | {line} | {heard}")
    print(f"다른 문장 {len(rows)}, 검사 안 된 문장 {missing}")
else:
    i, n = int(sys.argv[1]), int(sys.argv[2])
    todo = []
    for line in all_lines()[i::n]:
        if wav_path(line).exists():
            f, stamp = result(line)
            if not f.exists() or json.loads(f.read_text("utf-8"))["stamp"] != stamp:
                todo.append((line, f, stamp))

    def save(f, stamp, heard):
        f.write_text(json.dumps({"stamp": stamp, "heard": heard}, ensure_ascii=False), "utf-8")

    from faster_whisper import WhisperModel
    from whisper.audio import load_audio  # faster-whisper 자체 읽기는 이 PC의 av 버전과 안 맞는다
    small, again = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4), []
    for line, f, stamp in todo:
        heard = "".join(s.text for s in small.transcribe(load_audio(str(wav_path(line))), language="ko", temperature=0)[0]).strip()
        if plain(heard) == plain(READ.get(line, line)):
            save(f, stamp, heard)
        else:
            again.append((line, f, stamp))
    print(f"작은 모델 {len(todo)}개 중 {len(again)}개가 다르게 들림", flush=True)
    if again:
        import torch, whisper
        torch.set_num_threads(4)
        big = whisper.load_model("turbo")
        for line, f, stamp in again:
            save(f, stamp, big.transcribe(str(wav_path(line)), language="ko", fp16=False, temperature=0)["text"].strip())
