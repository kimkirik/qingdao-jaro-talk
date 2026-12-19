import React, { useEffect, useState } from 'react';
import { ChevronDown, Check, Copy, RotateCcw } from 'lucide-react';
import { APP_GUIDES, PROFILE_FIELDS, deliveryMemo } from '../data/guides.js';
import { copyText } from '../utils/speech.js';

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export default function GuideTab() {
  const [checks, setChecks] = useState(() => load('qjt.checks', {}));
  const [open, setOpen] = useState(() => load('qjt.open', 'taobao'));
  const [profile, setProfile] = useState(() => load('qjt.profile', {}));
  const [toast, setToast] = useState('');

  useEffect(() => { localStorage.setItem('qjt.checks', JSON.stringify(checks)); }, [checks]);
  useEffect(() => { localStorage.setItem('qjt.open', JSON.stringify(open)); }, [open]);
  useEffect(() => { localStorage.setItem('qjt.profile', JSON.stringify(profile)); }, [profile]);

  const flash = (m) => { setToast(m); clearTimeout(flash.t); flash.t = setTimeout(() => setToast(''), 1400); };
  const doCopy = async (text) => { const ok = await copyText(text); flash(ok ? '복사했어요' : '복사에 실패했어요'); };

  const total = APP_GUIDES.reduce((n, g) => n + g.steps.length, 0);
  const doneAll = Object.values(checks).filter(Boolean).length;
  const memo = deliveryMemo(profile);

  return (
    <div className="px-5 pt-[calc(20px+env(safe-area-inset-top))]">
      <p className="text-[13px] font-medium text-ink-4">번외 · 출국 전 준비</p>
      <div className="mt-0.5 flex items-end justify-between">
        <h1 className="text-[24px] font-bold tracking-tight">앱 가입 가이드</h1>
        <p className="text-[15px] font-bold tabular-nums">{doneAll}<span className="font-medium text-ink-5"> / {total}</span></p>
      </div>

      {/* 내 정보 */}
      <section className="mt-5 rounded-3xl bg-white p-5 shadow-card">
        <h2 className="text-[16px] font-bold">내 수취 정보</h2>
        <p className="mt-1 text-[13px] text-ink-4">입력하면 아래 복붙 문장에 자동으로 들어가요. 이 기기에만 저장돼요.</p>
        <div className="mt-4 space-y-3">
          {PROFILE_FIELDS.map((f) => (
            <label key={f.key} className="block">
              <span className="text-[12px] font-semibold text-ink-4">{f.label}</span>
              <input
                type={f.type || 'text'}
                value={profile[f.key] || ''}
                placeholder={f.placeholder}
                onChange={(e) => setProfile((p) => ({ ...p, [f.key]: f.upper ? e.target.value.toUpperCase() : e.target.value }))}
                className="mt-1 w-full rounded-xl bg-canvas px-3.5 py-3 text-[15px] font-medium outline-none placeholder:text-ink-5 focus:ring-2 focus:ring-brand/40"
              />
            </label>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-brand-soft p-4">
          <p className="text-[12px] font-semibold text-brand">배송 메모 (备注) 복붙용</p>
          <p lang="zh-CN" className="font-zh mt-1.5 text-[15px] leading-relaxed text-ink">{memo}</p>
          <p className="mt-1.5 text-[12px] text-ink-3">“체크인 날짜 · 택배함 금지 · 프런트 전달” 요청이 담겨 있어요.</p>
          <button onClick={() => doCopy(memo)} className="press mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand py-3 text-[14px] font-bold text-white">
            <Copy size={16} />메모 복사
          </button>
        </div>
      </section>

      {/* 앱별 아코디언 */}
      <div className="mt-4 space-y-3">
        {APP_GUIDES.map((g) => {
          const isOpen = open === g.id;
          const cnt = g.steps.filter((_, i) => checks[`${g.id}-${i}`]).length;
          const complete = cnt === g.steps.length;
          return (
            <section key={g.id} className="overflow-hidden rounded-3xl bg-white shadow-card">
              <button onClick={() => setOpen(isOpen ? '' : g.id)} className="flex w-full items-center gap-3.5 p-5 text-left" aria-expanded={isOpen}>
                <span className="font-zh flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[15px] font-bold text-white" style={{ background: g.color }}>{g.zh}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-bold">{g.name} <span className="font-zh font-medium text-ink-4">{g.zh}</span></span>
                  <span className="block truncate text-[12px] text-ink-4">{g.role}</span>
                </span>
                <span className={`text-[13px] font-bold tabular-nums ${complete ? 'text-brand' : 'text-ink-4'}`}>{complete ? '완료' : `${cnt}/${g.steps.length}`}</span>
                <ChevronDown size={20} className={`text-ink-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              <div className="mx-5 h-1 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(cnt / g.steps.length) * 100}%`, background: g.color }} />
              </div>

              {isOpen && (
                <ol className="fade-up px-5 pb-4 pt-3">
                  {g.steps.map((st, i) => {
                    const key = `${g.id}-${i}`;
                    const on = !!checks[key];
                    const copyVal = st.memo ? memo : st.copyKey ? profile[st.copyKey] : st.copy;
                    return (
                      <li key={key} className="flex gap-3 border-b border-line py-3.5 last:border-0">
                        <button
                          onClick={() => setChecks((c) => ({ ...c, [key]: !on }))}
                          className={`press mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${on ? 'bg-brand text-white' : 'border-2 border-ink-5/50 text-transparent'}`}
                          aria-pressed={on}
                          aria-label={`${st.t} 완료 표시`}
                        ><Check size={14} strokeWidth={3.2} /></button>
                        <div className="min-w-0 flex-1">
                          <p className={`text-[15px] font-semibold ${on ? 'text-ink-4 line-through decoration-ink-5' : 'text-ink'}`}>{st.t}</p>
                          <p className="mt-1 text-[13px] leading-relaxed text-ink-3">{st.d}</p>
                          {copyVal && (
                            <button onClick={() => doCopy(copyVal)} className="press mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-canvas px-2.5 py-1.5 text-[12px] font-semibold text-ink-2">
                              <Copy size={13} className="shrink-0" /><span className="font-zh truncate">{copyVal}</span>
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </div>

      <button
        onClick={() => { if (confirm('체크리스트를 모두 초기화할까요?')) setChecks({}); }}
        className="mx-auto mt-6 flex items-center gap-1.5 py-2 text-[13px] font-semibold text-ink-4"
      ><RotateCcw size={14} />체크 초기화</button>
      <p className="pb-6 pt-2 text-center text-[12px] leading-relaxed text-ink-5">앱 화면·메뉴 이름은 업데이트에 따라 조금씩 달라질 수 있어요.</p>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-50 flex justify-center">
          <div className="fade-up rounded-full bg-ink/90 px-4 py-2.5 text-[13px] font-semibold text-white">{toast}</div>
        </div>
      )}
    </div>
  );
}
