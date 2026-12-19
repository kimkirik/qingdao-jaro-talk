import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, AlertTriangle, Copy, ArrowRight, MessageCircle, Search, Stethoscope, CalendarDays, Zap } from 'lucide-react';
import { ROUTES, buildSlots, INCIDENTS } from '../data/guides.js';
import { copyText } from '../utils/speech.js';

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const PER_ORDER = 2; // 1회 1계정 최대 2펜
const NAMES = ['나', '동행 A', '동행 B'];

function Seg({ value, options, onChange }) {
  return (
    <div className="flex rounded-xl bg-line p-1">
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} className={`flex-1 rounded-lg py-2 text-[14px] font-semibold transition ${value === v ? 'bg-white text-ink shadow-sm' : 'text-ink-4'}`}>{label}</button>
      ))}
    </div>
  );
}

function Node({ n, Icon, title, children, last }) {
  return (
    <div className="relative flex gap-4">
      <div className="flex flex-col items-center">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-[14px] font-bold text-white">{n}</span>
        {!last && <span className="mt-1 w-px flex-1 bg-ink-5/40" />}
      </div>
      <div className="min-w-0 flex-1 pb-7">
        <h3 className="flex items-center gap-1.5 pt-1.5 text-[16px] font-bold"><Icon size={17} className="text-ink-4" />{title}</h3>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

export default function SimTab({ onOpenPhrases }) {
  const [cfg, setCfg] = useState(() => load('qjt.sim', { people: 2, target: 4, dose: 10, route: 'jd' }));
  const [qty, setQty] = useState(2);
  const [incident, setIncident] = useState(null);
  const [toast, setToast] = useState('');
  useEffect(() => { localStorage.setItem('qjt.sim', JSON.stringify(cfg)); }, [cfg]);
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));

  const flash = (m) => { setToast(m); clearTimeout(flash.t); flash.t = setTimeout(() => setToast(''), 1400); };
  const doCopy = async (t) => flash((await copyText(t)) ? '복사했어요' : '복사에 실패했어요');

  const plan = useMemo(() => {
    const slots = buildSlots(cfg.route);
    let remain = cfg.target;
    const rows = slots.map((s) => {
      const capacity = s.cap ? cfg.people * PER_ORDER : 0;
      const pens = Math.min(capacity, remain);
      remain -= pens;
      // 인원별 분배 (1인 최대 2펜)
      const per = [];
      let left = pens;
      for (let i = 0; i < cfg.people; i++) { const k = Math.min(PER_ORDER, left); per.push(k); left -= k; }
      return { ...s, capacity, pens, per };
    });
    const max = rows.reduce((n, r) => n + r.capacity, 0);
    return { rows, remain, max };
  }, [cfg]);

  const kw = [`替尔泊肽注射液 ${cfg.dose}mg`, `穆峰达 ${cfg.dose}mg`];
  const route = ROUTES.find((r) => r.id === cfg.route);
  const inc = INCIDENTS.find((i) => i.id === incident);

  return (
    <div className="px-5 pt-[calc(20px+env(safe-area-inset-top))]">
      <p className="text-[13px] font-medium text-ink-4">번외 · 마운자로 고르기</p>
      <h1 className="mt-0.5 text-[24px] font-bold tracking-tight">순서도 시뮬레이터</h1>

      {/* 설정 */}
      <section className="mt-5 space-y-5 rounded-3xl bg-white p-5 shadow-card">
        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink-3">인원</p>
          <Seg value={cfg.people} onChange={set('people')} options={[[1, '1명'], [2, '2명'], [3, '3명']]} />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-ink-3">목표 펜 수</p>
            <p className="text-[12px] text-ink-5">3일 일정 최대 {plan.max}펜</p>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-line p-1">
            <button onClick={() => set('target')(Math.max(1, cfg.target - 1))} className="press flex h-9 w-9 items-center justify-center rounded-lg bg-white" aria-label="줄이기"><Minus size={16} /></button>
            <span className="w-12 text-center text-[17px] font-bold tabular-nums">{cfg.target}</span>
            <button onClick={() => set('target')(Math.min(12, cfg.target + 1))} className="press flex h-9 w-9 items-center justify-center rounded-lg bg-white" aria-label="늘리기"><Plus size={16} /></button>
          </div>
        </div>
        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink-3">용량 (펜 1개 총량)</p>
          <Seg value={cfg.dose} onChange={set('dose')} options={[[10, '10mg'], [20, '20mg'], [40, '40mg']]} />
        </div>
        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink-3">경로</p>
          <div className="space-y-2">
            {ROUTES.map((r) => {
              const on = cfg.route === r.id;
              return (
                <button key={r.id} onClick={() => set('route')(r.id)} className={`press flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${on ? 'bg-brand-soft' : 'bg-canvas'}`}>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${on ? 'border-brand' : 'border-ink-5/60'}`}>{on && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}</span>
                  <span>
                    <span className={`block text-[15px] font-bold ${on ? 'text-brand' : 'text-ink'}`}>{r.name}</span>
                    <span className="block text-[12px] text-ink-4">{r.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 순서도 */}
      <section className="mt-4 rounded-3xl bg-white p-5 shadow-card">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 className="text-[17px] font-bold">나의 순서도</h2>
          <span className="text-[12px] font-semibold text-ink-4">{cfg.people}명 · {cfg.target}펜 · {cfg.dose}mg · {route?.name}</span>
        </div>

        <Node n={1} Icon={CalendarDays} title="일차별 분산">
          <div className="space-y-2">
            {plan.rows.map((r, i) => (
              <div key={i} className="rounded-2xl bg-canvas p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-ink-4">{r.day}</span>
                  <span className={`text-[14px] font-bold tabular-nums ${r.pens ? 'text-brand' : 'text-ink-5'}`}>{r.capacity ? `${r.pens}펜` : '탐색'}</span>
                </div>
                <p className="mt-1 text-[15px] font-bold">{r.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{r.act}</p>
                {r.pens > 0 && (
                  <p className="mt-2 text-[12px] font-semibold text-ink-4">
                    {r.per.map((k, j) => (k ? `${NAMES[j]} ${k}펜` : null)).filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
          {plan.remain > 0 ? (
            <p className="mt-2.5 flex items-start gap-1.5 rounded-2xl bg-[#FFF1F0] p-3 text-[13px] font-semibold leading-relaxed text-[#E5484D]">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />{plan.remain}펜이 남아요. 1인 1회 2펜 한도로는 3일 안에 {plan.max}펜까지만 가능해요. 인원을 늘리거나 목표를 줄여 주세요.
            </p>
          ) : (
            <p className="mt-2.5 text-[13px] font-semibold text-ink-4">✓ 1인 1회 최대 2펜 기준으로 나눴어요.</p>
          )}
        </Node>

        <Node n={2} Icon={Search} title="검색 · 수량 제한">
          <p className="text-[13px] text-ink-3">검색어를 눌러 복사하세요.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {kw.map((k) => (
              <button key={k} onClick={() => doCopy(k)} className="press font-zh flex items-center gap-1.5 rounded-xl bg-canvas px-3 py-2 text-[14px] font-semibold"><Copy size={13} className="text-ink-4" />{k}</button>
            ))}
          </div>
          <p className="mt-4 text-[13px] font-semibold text-ink-3">1회 주문 수량</p>
          <div className="mt-2"><Seg value={qty} onChange={setQty} options={[[1, '1펜'], [2, '2펜'], [3, '3펜']]} /></div>
          {qty >= 3 ? (
            <p className="fade-up mt-2.5 flex items-start gap-1.5 rounded-2xl bg-[#FFF1F0] p-3 text-[13px] font-semibold leading-relaxed text-[#E5484D]">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />3펜 이상은 처방 반려·주문 차단 위험이 커요. 1~2펜씩 나눠서 날짜·계정을 분산하세요.
            </p>
          ) : (
            <p className="mt-2.5 text-[13px] font-semibold text-ink-4">✓ {qty}펜은 안전 범위예요.</p>
          )}
        </Node>

        <Node n={3} Icon={Stethoscope} title="문진 → 처방 → 결제">
          <div className="space-y-2">
            {[
              ['문진 (问诊)', '적응증: 성인 2형 당뇨 또는 체중관리(BMI 28 이상, 또는 24 이상 + 동반질환). 키·체중을 정확히 입력.'],
              ['금기사항 체크', '갑상선수질암 본인·가족력, 다발성내분비선종증 2형, 췌장염 병력, 임신·수유 중이면 처방 불가.'],
              ['처방 (处方)', '인터넷병원 의사가 전자처방 발행 → 약사 심사(审方)까지 보통 5~30분.'],
              ['결제 (支付)', '위챗페이·알리페이로 결제 후 픽업 코드 / 배달 상태 확인.'],
            ].map(([t, d], i) => (
              <div key={t} className="flex gap-3 rounded-2xl bg-canvas p-3.5">
                <span className="text-[13px] font-bold tabular-nums text-brand">{i + 1}</span>
                <div>
                  <p className="text-[14px] font-bold">{t}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </Node>

        <Node n={4} Icon={Zap} title="돌발 상황이 생겼다면" last>
          <div className="grid grid-cols-3 gap-2">
            {INCIDENTS.map((x) => {
              const on = incident === x.id;
              return (
                <button key={x.id} onClick={() => setIncident(on ? null : x.id)} className={`press rounded-2xl py-3 text-[14px] font-bold ${on ? 'bg-[#E5484D] text-white' : 'bg-[#FFF1F0] text-[#E5484D]'}`}>{x.label}</button>
              );
            })}
          </div>
          {inc ? (
            <div key={inc.id} className="fade-up mt-3 rounded-2xl border border-line p-4">
              <p className="text-[12px] font-semibold text-ink-4">앱에 이렇게 떠요 · <span className="font-zh">{inc.zh}</span></p>
              <ol className="mt-3 space-y-3">
                {inc.steps.map((st, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[12px] font-bold text-white">{i + 1}</span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold">{st.t}</p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{st.d}</p>
                      {st.link && (
                        <button onClick={() => onOpenPhrases(st.link)} className="press mt-2 inline-flex items-center gap-1 rounded-lg bg-brand-soft px-2.5 py-1.5 text-[12px] font-bold text-brand">
                          <MessageCircle size={13} />{st.link === 'pharmacy' ? '약국' : '병원'} 회화 카드 열기<ArrowRight size={13} />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-ink-4">버튼을 누르면 대처 경로가 바로 나와요.</p>
          )}
        </Node>
      </section>

      <p className="py-6 text-center text-[12px] leading-relaxed text-ink-5">
        정보 정리용 시뮬레이터예요. 실제 처방·복용은 반드시 의사·약사의 판단을 따르세요.
      </p>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-50 flex justify-center">
          <div className="fade-up rounded-full bg-ink/90 px-4 py-2.5 text-[13px] font-semibold text-white">{toast}</div>
        </div>
      )}
    </div>
  );
}
