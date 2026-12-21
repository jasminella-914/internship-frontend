import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { DataContext } from './contexts';
import { createSeedDatabase } from '../data/mockData';
import { nextId } from '../utils/helpers';

// v2: revised design data (phases, batches, SO packets). A new key makes every
// browser start from the new sample data instead of an old saved copy.
const STORAGE_KEY = 'imms-demo-db-v2';

// Primary-key field of every table (used to generate IDs and update rows).
const PK = {
  users: 'user_id', students: 'student_id', htes: 'hte_id', hteSupervisors: 'supervisor_id',
  moas: 'moa_id', deployments: 'deployment_id', studentRequirements: 'requirement_id',
  dtrEntries: 'dtr_id', journals: 'journal_id', issueLogs: 'issue_id', evaluations: 'evaluation_id',
  evaluationScores: 'score_id', hteRatings: 'rating_id', grades: 'grade_id', sipReports: 'report_id',
  auditLogs: 'log_id',
  // revised design
  batches: 'batch_id', hteChoices: 'choice_id', hteProposals: 'proposal_id', soPackets: 'packet_id',
  soPacketItems: 'item_id', feedback: 'feedback_id', exitRequirements: 'exit_id', programSettings: 'program_id',
  requirementTypes: 'requirement_type_id',
};

function loadInitial() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // Corrupted or blocked storage: fall back to the seed data.
  }
  return createSeedDatabase();
}

function reducer(state, action) {
  switch (action.type) {
    case 'insert': {
      const rows = state[action.table];
      const pk = PK[action.table];
      const row = action.row[pk] ? action.row : { ...action.row, [pk]: nextId(rows, pk) };
      return { ...state, [action.table]: [...rows, row] };
    }
    case 'update': {
      const pk = PK[action.table];
      return {
        ...state,
        [action.table]: state[action.table].map((r) => (r[pk] === action.id ? { ...r, ...action.changes } : r)),
      };
    }
    case 'remove': {
      // Removes rows by primary key (used for requirements the Coordinator added and then removed).
      const pk = PK[action.table];
      const ids = new Set(action.ids);
      return { ...state, [action.table]: state[action.table].filter((r) => !ids.has(r[pk])) };
    }
    case 'audit': {
      const entry = { log_id: nextId(state.auditLogs, 'log_id'), logged_at: new Date().toISOString(), ...action.entry };
      return { ...state, auditLogs: [...state.auditLogs, entry] };
    }
    case 'reset':
      return createSeedDatabase();
    default:
      return state;
  }
}

export default function DataProvider({ children }) {
  const [db, dispatch] = useReducer(reducer, undefined, loadInitial);

  // Persist every change so a page refresh keeps the demo state.
  useEffect(() => {
    try {
      // Photo previews (blob URLs) are not saved; they die on refresh anyway.
      const dtrEntries = db.dtrEntries.map((entry) => {
        const clean = { ...entry };
        delete clean.photo_preview;
        return clean;
      });
      const copy = { ...db, dtrEntries };      localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
    } catch {
      // Storage full or unavailable: the app still works in memory.
    }
  }, [db]);

  const insert = useCallback((table, row) => dispatch({ type: 'insert', table, row }), []);
  const update = useCallback((table, id, changes) => dispatch({ type: 'update', table, id, changes }), []);
  // FR-1.06: record sensitive actions in AuditLogs.
  const audit = useCallback((user_id, action, entity, entity_id) => dispatch({ type: 'audit', entry: { user_id, action, entity, entity_id } }), []);
  const remove = useCallback((table, ids) => dispatch({ type: 'remove', table, ids }), []);
  const reset = useCallback(() => dispatch({ type: 'reset' }), []);

  const value = useMemo(() => ({ db, insert, update, remove, audit, reset }), [db, insert, update, remove, audit, reset]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
