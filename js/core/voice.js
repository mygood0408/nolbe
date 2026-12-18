// 안내 음성: 녹음 파일(audioFile)이 있으면 재생, 없거나 실패하면 TTS로 say를 읽는다.
let audio;
let voice;

export function stop() {
  speechSynthesis.cancel();
  audio?.pause();
}

export function say(p) {
  if (typeof p === 'string') p = { say: p };
  stop();
  return new Promise(done => {
    const tts = () => {
      const u = new SpeechSynthesisUtterance(p.say);
      u.lang = 'ko-KR';
      u.rate = 0.9;
      u.pitch = 1.1;
      voice ??= speechSynthesis.getVoices().find(v => v.lang.startsWith('ko'));
      if (voice) u.voice = voice;
      u.onend = u.onerror = done;
      speechSynthesis.speak(u);
    };
    if (!p.audioFile) return tts();
    audio = new Audio(p.audioFile);
    audio.onended = done;
    audio.onerror = tts;
    audio.play().catch(tts);
  });
}
