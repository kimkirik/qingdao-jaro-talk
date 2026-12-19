// 중국어(zh-CN) 발음 엔진: 안드로이드 네이티브 TTS → 브라우저 Web Speech → 온라인 음성 순서로 시도
let cachedVoices = [];
let currentAudio = null;
let token = 0;

function loadVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  const list = window.speechSynthesis.getVoices();
  if (list && list.length) cachedVoices = list;
  return cachedVoices;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function pickZhVoice() {
  const voices = loadVoices();
  const zh = voices.filter((v) => /^zh[-_](CN|Hans)/i.test(v.lang) || v.lang.toLowerCase() === 'zh');
  const pool = zh.length ? zh : voices.filter((v) => v.lang.toLowerCase().startsWith('zh') && !/HK|TW/i.test(v.lang));
  if (!pool.length) return null;
  const pref = ['tingting', 'ting-ting', 'xiaoxiao', 'yaoyao', 'huihui', 'premium', 'enhanced', 'natural', 'google'];
  for (const kw of pref) {
    const f = pool.find((v) => v.name.toLowerCase().includes(kw));
    if (f) return f;
  }
  return pool.find((v) => v.localService) || pool[0];
}

export function stopSpeech() {
  token++;
  if (currentAudio) {
    try { currentAudio.pause(); } catch { /* ignore */ }
    currentAudio = null;
  }
  if (typeof window === 'undefined') return;
  if (window.AndroidTTS?.stop) { try { window.AndroidTTS.stop(); } catch { /* ignore */ } }
  if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch { /* ignore */ } }
}

function playOnline(text, rate, myToken, onEnd) {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q=${encodeURIComponent(text)}`;
  const a = new Audio();
  try { a.referrerPolicy = 'no-referrer'; } catch { /* ignore */ }
  currentAudio = a;
  a.src = url;
  a.playbackRate = rate;
  const done = () => { if (myToken === token) onEnd?.(); };
  a.onended = done;
  a.onerror = done;
  a.play().catch(done);
}

/** 중국어 문장을 읽는다. onEnd는 재생이 끝나면(또는 실패하면) 호출 */
export function speakZh(text, { rate = 1.0, onEnd } = {}) {
  if (!text || typeof window === 'undefined') { onEnd?.(); return; }
  stopSpeech();
  const myToken = ++token;
  const clean = String(text).replace(/[（(]/g, '，').replace(/[）)]/g, '，').replace(/，，/g, '，');

  // 1) 안드로이드 APK: 네이티브 TTS 브릿지 (완료 콜백 window.__zhTtsDone)
  if (window.AndroidTTS?.speak) {
    window.__zhTtsDone = () => { if (myToken === token) onEnd?.(); };
    try { window.AndroidTTS.speak(clean, 'zh-CN', Number(rate)); return; } catch { /* fallthrough */ }
  }

  // 2) 브라우저 Web Speech API
  const synth = window.speechSynthesis;
  const voice = synth ? pickZhVoice() : null;
  if (synth && (voice || loadVoices().length === 0)) {
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'zh-CN';
    if (voice) u.voice = voice;
    u.rate = rate;
    let finished = false;
    const fin = () => { if (finished) return; finished = true; if (myToken === token) onEnd?.(); };
    u.onend = fin;
    u.onerror = (e) => {
      if (finished || myToken !== token) return;
      if (e?.error === 'interrupted' || e?.error === 'canceled') return;
      finished = true;
      playOnline(clean, rate, myToken, onEnd);
    };
    try { synth.speak(u); return; } catch { /* fallthrough */ }
  }

  // 3) 온라인 음성(폴백)
  playOnline(clean, rate, myToken, onEnd);
}

export async function copyText(text) {
  try {
    if (window.AndroidClipboard?.copy) { window.AndroidClipboard.copy(text); return true; }
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
