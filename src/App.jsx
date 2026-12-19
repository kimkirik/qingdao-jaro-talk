import React, { useState } from 'react';
import { MessageCircle, ListChecks, GitBranch } from 'lucide-react';
import PhraseTab from './components/PhraseTab.jsx';
import GuideTab from './components/GuideTab.jsx';
import SimTab from './components/SimTab.jsx';

const TABS = [
  { id: 'phrase', label: '회화 카드', Icon: MessageCircle },
  { id: 'guide', label: '앱 가입', Icon: ListChecks },
  { id: 'sim', label: '시뮬레이터', Icon: GitBranch },
];

export default function App() {
  const [tab, setTab] = useState(() => localStorage.getItem('qjt.tab') || 'phrase');
  const [jumpCat, setJumpCat] = useState(null);

  const go = (id) => {
    setTab(id);
    localStorage.setItem('qjt.tab', id);
    window.scrollTo({ top: 0 });
  };
  const openPhrases = (cat) => {
    setJumpCat(cat);
    go('phrase');
  };

  return (
    <div className="mx-auto min-h-[100dvh] max-w-md bg-canvas">
      <main className="pb-[calc(84px+env(safe-area-inset-bottom))]">
        {tab === 'phrase' && <PhraseTab jumpCat={jumpCat} onJumped={() => setJumpCat(null)} />}
        {tab === 'guide' && <GuideTab />}
        {tab === 'sim' && <SimTab onOpenPhrases={openPhrases} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-line bg-white/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-3">
          {TABS.map(({ id, label, Icon }) => {
            const on = tab === id;
            return (
              <button
                key={id}
                onClick={() => go(id)}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${on ? 'text-ink' : 'text-ink-5'}`}
                aria-current={on ? 'page' : undefined}
              >
                <Icon size={22} strokeWidth={on ? 2.4 : 2} />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
