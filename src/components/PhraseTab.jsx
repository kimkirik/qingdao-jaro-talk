import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Copy, Maximize2, Check, Play, Square, X, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { CATEGORIES, ALL_ITEMS } from '../data/phrases.js';
import { speakZh, stopSpeech, copyText } from '../utils/speech.js';

const load = (k, d) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; }
};

export default function PhraseTab({ jumpCat, onJumped }) {
  const [cat, setCat] = useState(() => load('qjt.cat', 'all'));
  const [mode, setMode] = useState('all');
  const [rate, setRate] = useState(() => load('qjt.rate', 1.0));
  const [done, setDone] = useState(() => new Set(load('qjt.done', [])));
  const [playingId, setPlayingId] = useState(null);
  const [auto, setAuto] = useState(false);
  const [toast, setToast] = useState('');
  const [fullIdx, setFullIdx] = useState(-1);
  const autoRef = useRef(false);
  const chipRef = useRef(null);

  useEffect(() => {
    if (jumpCat) { setCat(jumpCat); setMode('all'); onJumped?.(); }
  }, [jumpCat]);
  useEffect(() => { localStorage.setItem('qjt.cat', JSON.stringify(cat)); }, [cat]);
  useEffect(() => { localStorage.setItem('qjt.rate', JSON.stringify(rate)); }, [rate]);
  useEffect(() => { localStorage.setItem('qjt.done', JSON.stringify([...done])); }, [done]);
  useEffect(() => () => { autoRef.current = false; stopSpeech(); }, []);
  useEffect(() => {
    const el = chipRef.current?.querySelector('[data-on="1"]');
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [cat]);

  const list = useMemo(
    () => ALL_ITEMS.filter((it) => (cat === 'all' || it.cat === cat) && (mode === 'all' || it.type === mode)),
    [cat, mode]
  );
  const scope = cat === 'all' ? ALL_ITEMS : ALL_ITEMS.filter((i) => i.cat === cat);
  const doneCount = scope.filter((i) => done.has(i.id)).length;
  const pct = scope.length ? Math.round((doneCount / scope.length) * 100) : 0;

  const flash = (m) => { setToast(m); clearTimeout(flash.t); flash.t = setTimeout(() => setToast(''), 1400); };

  const stopAll = () => { autoRef.current = false; setAuto(false); setPlayingId(null); stopSpeech(); };

  const play = (it) => {
    autoRef.current = false; setAuto(false);
    if (playingId === it.id) { stopAll(); return; }
    setPlayingId(it.id);
    speakZh(it.zh, { rate, onEnd: () => setPlayingId((p) => (p === it.id ? null : p)) });
  };

  const playFrom = (start = 0) => {
    if (!list.length) return;
    autoRef.current = true; setAuto(true);
    const step = (i) => {
      if (!autoRef.current) return;
      if (i >= list.length) { stopAll(); flash('연속듣기 완료'); return; }
      const it = list[i];
      setPlayingId(it.id);
      document.getElementById(`card-${it.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      speakZh(it.zh, { rate, onEnd: () => setTimeout(() => step(i + 1), 900) });
    };
    step(start);
  };

  const toggleDone = (id) => setDone((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const copy = async (it) => { const ok = await copyText(it.zh); flash(ok ? '중국어를 복사했어요' : '복사에 실패했어요'); };

  return (
    <div>
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-20 bg-canvas/90 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
        <div className="px-5 pt-5 pb-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[13px] font-medium text-ink-4">칭다오 자로회화</p>
              <h1 className="mt-0.5 text-[24px] font-bold tracking-tight">회화 카드</h1>
            </div>
            <div className="text-right">
              <p className="text-[12px] text-ink-4">암기 완료</p>
              <p className="text-[15px] font-bold tabular-nums">{doneCount}<span className="text-ink-5 font-medium"> / {scope.length}</span></p>
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div ref={chipRef} className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-3">
          {[{ id: 'all', name: '전체', emoji: '' }, ...CATEGORIES].map((c) => {
            const on = cat === c.id;
            return (
              <button
                key={c.id}
                data-on={on ? '1' : '0'}
                onClick={() => { stopAll(); setCat(c.id); }}
                className={`press shrink-0 rounded-full px-3.5 py-2 text-[14px] font-semibold ${on ? 'bg-ink text-white' : 'bg-white text-ink-3'}`}
              >
                {c.emoji && <span className="mr-1">{c.emoji}</span>}{c.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 px-5 pb-3">
          <div className="flex flex-1 rounded-xl bg-line p-1">
            {[['all', '전체'], ['word', '단어'], ['sentence', '문장']].map(([id, label]) => (
              <button
                key={id}
                onClick={() => { stopAll(); setMode(id); }}
                className={`flex-1 rounded-lg py-1.5 text-[13px] font-semibold transition ${mode === id ? 'bg-white text-ink shadow-sm' : 'text-ink-4'}`}
              >{label}</button>
            ))}
          </div>
          <button
            onClick={() => setRate((r) => (r === 1 ? 0.8 : 1))}
            className="press rounded-xl bg-white px-3 py-2 text-[13px] font-bold tabular-nums text-ink-2"
            aria-label="재생 속도"
          >{rate === 1 ? '1.0x' : '0.8x'}</button>
          <button
            onClick={() => (auto ? stopAll() : playFrom(0))}
            className={`press flex items-center gap-1 rounded-xl px-3 py-2 text-[13px] font-bold ${auto ? 'bg-brand text-white' : 'bg-white text-ink-2'}`}
          >
            {auto ? <Square size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
            연속듣기
          </button>
        </div>
      </header>

      {/* 카드 목록 */}
      <div className="space-y-3 px-5 pt-1">
        {list.map((it, idx) => {
          const isDone = done.has(it.id);
          const isPlaying = playingId === it.id;
          return (
            <article
              key={it.id}
              id={`card-${it.id}`}
              className={`fade-up rounded-3xl bg-white p-5 shadow-card transition ${isPlaying ? 'ring-2 ring-brand/60' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-ink-4">
                  {cat === 'all' && <>{it.emoji} {it.catName} · </>}{it.type === 'word' ? '단어' : '문장'}
                </span>
                <button
                  onClick={() => toggleDone(it.id)}
                  className={`press flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold ${isDone ? 'bg-brand-soft text-brand' : 'bg-canvas text-ink-5'}`}
                  aria-pressed={isDone}
                >
                  <Check size={14} strokeWidth={3} />{isDone ? '외웠어요' : '암기'}
                </button>
              </div>

              <p lang="zh-CN" className={`font-zh mt-3 font-semibold leading-snug text-ink ${it.type === 'word' ? 'text-[34px]' : 'text-[26px]'}`}>{it.zh}</p>
              <p className="mt-2 text-[15px] font-medium text-brand">{it.py}</p>
              <p className="mt-0.5 text-[14px] text-ink-4">{it.ko}</p>

              <p className="mt-4 text-[17px] font-semibold text-ink-2">{it.mean}</p>
              {it.tip && (
                <p className="mt-3 rounded-2xl bg-canvas px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-3">💡 {it.tip}</p>
              )}

              <div className="mt-4 grid grid-cols-3 gap-2">
                <button
                  onClick={() => play(it)}
                  className={`press flex items-center justify-center gap-1.5 rounded-2xl py-3 text-[14px] font-bold ${isPlaying ? 'playing bg-brand text-white' : 'bg-brand-soft text-brand'}`}
                ><Volume2 size={18} />{isPlaying ? '재생 중' : '듣기'}</button>
                <button onClick={() => copy(it)} className="press flex items-center justify-center gap-1.5 rounded-2xl bg-canvas py-3 text-[14px] font-bold text-ink-2">
                  <Copy size={17} />복사
                </button>
                <button onClick={() => { stopAll(); setFullIdx(idx); }} className="press flex items-center justify-center gap-1.5 rounded-2xl bg-canvas py-3 text-[14px] font-bold text-ink-2">
                  <Maximize2 size={17} />크게
                </button>
              </div>
            </article>
          );
        })}
        {!list.length && <p className="py-20 text-center text-ink-4">해당하는 카드가 없어요.</p>}
        <p className="py-6 text-center text-[12px] text-ink-5">{list.length}개 카드 · 칭다오 자로회화</p>
      </div>

      {fullIdx >= 0 && list[fullIdx] && (
        <FullView
          list={list}
          idx={fullIdx}
          setIdx={setFullIdx}
          rate={rate}
          onClose={() => setFullIdx(-1)}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-50 flex justify-center">
          <div className="fade-up rounded-full bg-ink/90 px-4 py-2.5 text-[13px] font-semibold text-white">{toast}</div>
        </div>
      )}
    </div>
  );
}

function fitSize(text, rotated) {
  const n = [...text].length;
  const unit = rotated ? 'vh' : 'vw';
  const base = n <= 3 ? 26 : n <= 6 ? 17 : n <= 10 ? 12.5 : n <= 16 ? 10 : n <= 24 ? 8.2 : 6.8;
  return `min(${base}${unit}, ${rotated ? base * 1.9 : base * 0.95}${rotated ? 'vw' : 'vh'})`;
}

function FullView({ list, idx, setIdx, rate, onClose }) {
  const it = list[idx];
  const [rotated, setRotated] = useState(false);
  const [playing, setPlaying] = useState(false);
  const startX = useRef(null);

  useEffect(() => {
    const el = document.documentElement;
    el.requestFullscreen?.().catch(() => {});
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopSpeech();
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, []);

  const close = () => { stopSpeech(); onClose(); };
  const move = (d) => { stopSpeech(); setPlaying(false); setIdx((i) => Math.min(list.length - 1, Math.max(0, i + d))); };
  const speak = () => {
    if (playing) { stopSpeech(); setPlaying(false); return; }
    setPlaying(true);
    speakZh(it.zh, { rate, onEnd: () => setPlaying(false) });
  };

  const box = rotated
    ? { width: '100vh', height: '100vw', transform: 'translate(-50%, -50%) rotate(90deg)', top: '50%', left: '50%', position: 'absolute' }
    : { width: '100%', height: '100%', position: 'absolute', inset: 0 };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-white" role="dialog" aria-label="큰 글씨 보기">
      <div
        style={box}
        className="flex flex-col"
        onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (startX.current == null || rotated) return;
          const dx = e.changedTouches[0].clientX - startX.current;
          if (Math.abs(dx) > 60) move(dx < 0 ? 1 : -1);
          startX.current = null;
        }}
      >
        <div className="flex items-center justify-between px-5 pt-[calc(14px+env(safe-area-inset-top))]">
          <button onClick={close} className="press flex h-11 w-11 items-center justify-center rounded-full bg-canvas" aria-label="닫기"><X size={22} /></button>
          <span className="text-[13px] font-semibold tabular-nums text-ink-4">{idx + 1} / {list.length}</span>
          <button onClick={() => setRotated((r) => !r)} className="press flex h-11 items-center gap-1 rounded-full bg-canvas px-4 text-[13px] font-bold text-ink-2" aria-label="가로로 돌리기">
            <RotateCw size={16} />{rotated ? '세로' : '가로'}
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center" onClick={speak}>
          <p lang="zh-CN" className="font-zh font-bold leading-[1.25] text-ink" style={{ fontSize: fitSize(it.zh, rotated), wordBreak: 'break-all' }}>{it.zh}</p>
          <p className="mt-6 text-[clamp(16px,4.5vw,26px)] font-medium text-brand">{it.py}</p>
          <p className="mt-2 text-[clamp(15px,4vw,22px)] font-semibold text-ink-3">{it.mean}</p>
        </div>

        <div className="flex items-center justify-center gap-4 px-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
          <button onClick={() => move(-1)} disabled={idx === 0} className="press flex h-14 w-14 items-center justify-center rounded-full bg-canvas text-ink-2 disabled:opacity-30" aria-label="이전"><ChevronLeft size={26} /></button>
          <button onClick={speak} className={`press flex h-14 items-center gap-2 rounded-full px-7 text-[16px] font-bold ${playing ? 'playing bg-brand text-white' : 'bg-brand-soft text-brand'}`}>
            <Volume2 size={20} />{playing ? '재생 중' : '들려주기'}
          </button>
          <button onClick={() => move(1)} disabled={idx === list.length - 1} className="press flex h-14 w-14 items-center justify-center rounded-full bg-canvas text-ink-2 disabled:opacity-30" aria-label="다음"><ChevronRight size={26} /></button>
        </div>
      </div>
    </div>
  );
}
