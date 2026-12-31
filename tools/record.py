"""안내 음성 녹음 만들기 (Qwen3-TTS, 여자 Serena). 이미 만든 문장은 건너뛴다.

C:/tts/qwen3/.venv/Scripts/python.exe tools/record.py            빠진 문장만 voice-work/*.wav 로 생성
C:/tts/qwen3/.venv/Scripts/python.exe tools/record.py --build    wav -> audio/*.mp3 + audio/index.json
다시 녹음하려면 voice-work 안의 그 wav를 지우고 실행한다. 받아쓰기 확인은 tools/check_voice.py.
"""
import hashlib, json, pathlib, subprocess, sys, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORK, OUT = ROOT / "voice-work", ROOT / "audio"
BATCH = 6
INSTRUCT = "네 살 아이에게 말하듯 밝고 다정하게, 대본에 있는 말만 또박또박 읽어 주세요."
# 화면 글자와 다르게 읽어야 하는 문장
READ = {
    # 짧은 낱말은 한 글자씩 또렷하게 (기침 소리·늘어짐·너무 빠름 방지)
    "나비": "나 비", "기차": "기 차", "사과": "사 과", "오이": "오 이",
    "티읕!": "티읃!", "히읗!": "히읃!", "치읓!": "치읃!", "키읔!": "키윽!", "피읖!": "피읍!",
    "책": "책!", "고래": "고래!", "됴! 잘 썼어!": "됴오! 잘 썼어!",
    "1부터 차례로 점을 이어 볼까? 무엇이 나올까?": "일부터 차례로 점을 이어 볼까? 무엇이 나올까?",
    "1 다음은 2야. 2를 찾아봐.": "일 다음은 이야. 이를 찾아봐.",
    "1, 2, 3, 4, 5 순서야.": "일, 이, 삼, 사, 오 순서야.",
    "1부터 7까지 이어 볼까?": "일부터 칠까지 이어 볼까?",
    "이번엔 10까지 있어. 끝까지 이어 볼까?": "이번엔 십까지 있어. 끝까지 이어 볼까?",
    # 자음 이름은 소리 나는 대로 적어야 바르게 읽는다 (표준 발음)
    "디귿을 따라 써 볼까?": "디그슬 따라 써 볼까?",
    "지읒을 따라 써 볼까?": "지으슬 따라 써 볼까?",
    "치읓을 따라 써 볼까?": "치으슬 따라 써 볼까?",
    "키읔을 따라 써 볼까?": "키으글 따라 써 볼까?",
    "티읕을 따라 써 볼까?": "티으슬 따라 써 볼까?",
    "피읖을 따라 써 볼까?": "피으블 따라 써 볼까?",
    "히읗을 따라 써 볼까?": "히으슬 따라 써 볼까?",
    "지읒! 잘 썼어!": "지읃! 잘 썼어!",
    "치읓! 잘 썼어!": "치읃! 잘 썼어!",
    "키읔! 잘 썼어!": "키윽! 잘 썼어!",
    "티읕! 잘 썼어!": "티읃! 잘 썼어!",
    "피읖! 잘 썼어!": "피읍! 잘 썼어!",
    "히읗! 잘 썼어!": "히읃! 잘 썼어!",
    "티읕으로 시작하는 말은 무엇일까?": "티으스로 시작하는 말은 무엇일까?",
    "맞아! 토끼, 티읕으로 시작해!": "맞아! 토끼, 티으스로 시작해!",
    "비 오는 날 풀잎에서 만나.": "비 오는 날 풀리페서 만나.",
}


def wav_path(line):
    return WORK / (hashlib.sha1(line.encode()).hexdigest()[:12] + ".wav")


def all_lines():
    out = subprocess.run(["node", str(ROOT / "tools/lines.mjs")], capture_output=True, encoding="utf-8", check=True).stdout
    return [l for l in out.splitlines() if l]


def trim(wav, sr):
    import librosa
    parts = [p for p in librosa.effects.split(wav, top_db=35) if p[1] - p[0] >= int(sr * 0.15)]
    if not parts:
        return wav
    pad = int(sr * 0.08)
    return wav[max(parts[0][0] - pad, 0):parts[-1][1] + pad]


def generate(lines):
    import soundfile as sf, torch
    from qwen_tts import Qwen3TTSModel
    model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice", device_map="cuda:0", dtype=torch.bfloat16)
    left = sorted(lines, key=len)  # 길이가 비슷한 것끼리 묶어야 빠르다
    for take in range(4):  # 가끔 없는 말을 길게 붙이므로, 글자 수에 비해 너무 길면 다시
        again = []
        for i in range(0, len(left), BATCH):
            group = left[i:i + BATCH]
            t = time.time()
            # 실패해도 끝나도록 최대 길이를 정한다 (1초 = 12.5토큰)
            cap = int((max(len(READ.get(l, l)) for l in group) * 0.35 + 4) * 12.5)
            wavs, sr = model.generate_custom_voice(text=[READ.get(l, l) for l in group], language=["Korean"] * len(group),
                                                   speaker=["Serena"] * len(group), instruct=[INSTRUCT] * len(group), max_new_tokens=cap)
            for line, wav in zip(group, wavs):
                wav = trim(wav, sr)
                if len(wav) / sr > len(line.replace(" ", "")) * 0.24 + 1.5 and take < 3:
                    again.append(line)
                else:
                    sf.write(wav_path(line), wav, sr)
            print(f"{take + 1}회 {min(i + BATCH, len(left))}/{len(left)} ({time.time() - t:.0f}초)", flush=True)
        left = again
        if not left:
            break


def build(lines):
    OUT.mkdir(exist_ok=True)
    index = {}
    for line in lines:
        src = wav_path(line)
        # 파일 이름이 내용에서 나오므로, 다시 녹음하면 이름도 바뀌어 기기에 옛 소리가 남지 않는다
        name = hashlib.sha1(src.read_bytes()).hexdigest()[:12] + ".mp3"
        index[line] = name
        if not (OUT / name).exists():
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", "loudnorm=I=-18:TP=-2:LRA=11",
                            "-ar", "24000", "-ac", "1", "-b:a", "48k", str(OUT / name)], check=True)
    for old in OUT.glob("*.mp3"):
        if old.name not in index.values():
            old.unlink()
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print(f"{len(index)}문장, {sum(f.stat().st_size for f in OUT.glob('*.mp3')) / 1e6:.1f}MB")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    WORK.mkdir(exist_ok=True)
    lines = all_lines()
    if "--build" in sys.argv:
        build(lines)
    else:
        todo = [l for l in lines if not wav_path(l).exists()]
        print(f"만들 문장 {len(todo)}/{len(lines)}", flush=True)
        if len(sys.argv) > 1:  # 시험용: 개수 제한
            todo = todo[::max(1, len(todo) // int(sys.argv[1]))][:int(sys.argv[1])]
        if todo:
            generate(todo)
