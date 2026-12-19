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
COUNT = dict(zip("123456789", "한 두 세 네 다섯 여섯 일곱 여덟 아홉".split()))
NAMES = dict(zip("ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ", "기역 니은 디귿 리을 미음 비읍 시옷 이응 지읒 치읓 키읔 티읕 피읖 히읗".split()))


def plain(s):
    """소리가 같으면 같아지도록 바꾼다 (3개=세 개, ㄱ=기역, 알을=아를, 내=네)"""
    s = re.sub(r"([1-9])(?=\s*(개|장|마리))", lambda m: COUNT[m[1]], s)
    s = re.sub(r"10|[1-9]", lambda m: DIGIT[m[0]], s)
    s = re.sub("[ㄱ-ㅎ]", lambda m: NAMES.get(m[0], m[0]), s).replace("기억", "기역")
    s = unicodedata.normalize("NFD", re.sub(r"[^가-힣a-zA-Z]", "", s).replace("따라서볼까", "따라써볼까"))
    s = re.sub("([\u11a8-\u11c2])\u110b", lambda m: LINK.get(m[1], m[1] + "\u110b"), s)  # 받침 + 이응 -> 다음 글자 첫소리
    s = s.replace("\u1174", "\u1166").replace("\u1162", "\u1166").replace("\u1164", "\u1168")  # 의=에, 애=에, 얘=예
    return s


LINK = {chr(0x11A8 + i): chr(0x1100 + c) for i, c in {0: 0, 1: 1, 3: 2, 6: 3, 7: 5, 15: 6, 16: 7, 18: 9, 19: 10, 21: 12, 22: 14, 23: 15, 24: 16, 25: 17}.items()}


def score(line, heard):  # 1이면 대본과 같은 소리
    return max(SequenceMatcher(None, plain(t), plain(heard), autojunk=False).ratio() for t in (line, READ.get(line, line)))


def result(line):  # 검사한 wav가 바뀌면 다시 검사하도록 크기와 시각을 같이 적는다
    w = wav_path(line)
    return w.with_suffix(".json"), f"{w.stat().st_size}-{w.stat().st_mtime_ns}"


if __name__ == "__main__" and sys.argv[1] == "report":
    rows, missing = [], 0
    for line in all_lines():
        f, stamp = result(line) if wav_path(line).exists() else (None, None)
        if not f or not f.exists() or json.loads(f.read_text("utf-8"))["stamp"] != stamp:
            missing += 1
            continue
        heard = json.loads(f.read_text("utf-8"))["heard"]
        if score(line, heard) < 1:
            rows.append((score(line, heard), wav_path(line).stem, line, heard))
    for sc, stem, line, heard in sorted(rows):
        print(f"{sc:.2f} {stem} | {line} | {heard}")
    print(f"다른 문장 {len(rows)}, 검사 안 된 문장 {missing}")
elif __name__ == "__main__":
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
        if score(line, heard) == 1:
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
