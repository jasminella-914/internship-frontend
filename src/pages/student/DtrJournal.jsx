import { useState } from 'react';
import DtrPage from './DtrPage';
import JournalPage from './JournalPage';
import RateHte from './RateHte';

const TABS = [
  { key: 'attendance', label: 'Attendance' },
  { key: 'journal', label: 'Weekly Journal' },
  { key: 'exit', label: 'Exit Requirements' },
];

// "DTR & Journal" menu of the revised Student design: one page with three tabs.
// For now each tab shows the existing page; the tabs get their new design in the Student step.
export default function DtrJournal() {
  const [tab, setTab] = useState('attendance');
  return (
    <>
      <div className="tabs" role="tablist" aria-label="DTR and journal">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? 'active' : ''}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'attendance' && <DtrPage />}
      {tab === 'journal' && <JournalPage />}
      {tab === 'exit' && <RateHte />}
    </>
  );
}
