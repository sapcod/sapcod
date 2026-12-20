import { promises as fs } from 'fs';
import path from 'path';
import {
  createDefaultProjectLifecycle,
  EIGHT_PROJECT_PHASES,
  PhaseStatus,
  ProjectAmcState,
  ProjectLifecycleRecord,
} from './project-phases';
import { cleanReadableNote, parseNoteLog } from './note-utils';

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'project-phases.json');

async function readAllRecords(): Promise<Record<string, ProjectLifecycleRecord>> {
  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeAllRecords(records: Record<string, ProjectLifecycleRecord>): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(records, null, 2), 'utf-8');
}

export async function getProjectLifecycle(
  projectId: string,
  fallbackProgressPct = 0
): Promise<ProjectLifecycleRecord> {
  const all = await readAllRecords();
  if (all[projectId]) {
    // Ensure all 8 phases exist in order
    const existingMap = new Map(all[projectId].phases.map((p) => [p.phaseNumber, p]));
    const normalizedPhases = EIGHT_PROJECT_PHASES.map((def) => {
      const found = existingMap.get(def.phaseNumber);
      if (found) return found;
      return {
        phaseNumber: def.phaseNumber,
        key: def.key,
        title: def.title,
        localTitle: def.localTitle,
        description: def.description,
        status: 'PENDING' as PhaseStatus,
        startedAt: null,
        endedAt: null,
        updatedAt: null,
        updatedBy: null,
        note: '',
      };
    });
    return { ...all[projectId], phases: normalizedPhases };
  }
  const created = createDefaultProjectLifecycle(projectId, fallbackProgressPct);
  all[projectId] = created;
  await writeAllRecords(all);
  return created;
}

export async function getManyProjectLifecycles(
  projects: Array<{ id: string; progressPct?: number }>
): Promise<Record<string, ProjectLifecycleRecord>> {
  const all = await readAllRecords();
  let dirty = false;
  const result: Record<string, ProjectLifecycleRecord> = {};

  for (const p of projects) {
    if (!all[p.id]) {
      all[p.id] = createDefaultProjectLifecycle(p.id, p.progressPct ?? 0);
      dirty = true;
    }
    result[p.id] = all[p.id];
  }

  if (dirty) {
    await writeAllRecords(all);
  }
  return result;
}

export async function updateProjectPhase(params: {
  projectId: string;
  phaseNumber: number;
  status?: PhaseStatus;
  note?: string;
  addNote?: string;
  deleteNoteId?: string;
  startedAt?: string | null;
  endedAt?: string | null;
  updatedBy: string;
}): Promise<ProjectLifecycleRecord> {
  const all = await readAllRecords();
  const record = all[params.projectId] || createDefaultProjectLifecycle(params.projectId, 0);
  const nowIso = new Date().toISOString();

  record.phases = record.phases.map((ph) => {
    if (ph.phaseNumber !== params.phaseNumber) return ph;

    const nextStatus = params.status ?? ph.status;
    let nextStartedAt = params.startedAt !== undefined ? params.startedAt : ph.startedAt;
    let nextEndedAt = params.endedAt !== undefined ? params.endedAt : ph.endedAt;

    if (params.startedAt === undefined) {
      if (nextStatus === 'IN_PROGRESS' && !nextStartedAt) {
        nextStartedAt = nowIso;
      } else if (nextStatus === 'COMPLETED' && !nextStartedAt) {
        nextStartedAt = nowIso;
      } else if (nextStatus === 'PENDING') {
        nextStartedAt = null;
      }
    }

    if (params.endedAt === undefined) {
      if (nextStatus === 'COMPLETED') {
        nextEndedAt = ph.status === 'COMPLETED' && ph.endedAt ? ph.endedAt : nowIso;
      } else {
        nextEndedAt = null;
      }
    }

    let nextNotes = parseNoteLog(ph.notes, ph.note, ph.updatedBy || undefined, ph.updatedAt || undefined);
    let nextNote = cleanReadableNote(params.note !== undefined ? params.note : ph.note);

    if (typeof params.addNote === 'string' && params.addNote.trim()) {
      const cleanAdd = cleanReadableNote(params.addNote);
      if (cleanAdd) {
        nextNotes = [
          {
            id: `pnote-${Date.now()}`,
            text: cleanAdd,
            by: params.updatedBy,
            at: nowIso,
          },
          ...nextNotes,
        ];
        nextNote = cleanAdd;
      }
    }

    if (typeof params.deleteNoteId === 'string' && params.deleteNoteId) {
      nextNotes = nextNotes.filter((n) => n.id !== params.deleteNoteId);
      nextNote = nextNotes[0]?.text || '';
    }

    return {
      ...ph,
      status: nextStatus,
      startedAt: nextStartedAt,
      endedAt: nextEndedAt,
      note: nextNote,
      notes: nextNotes,
      updatedAt: nowIso,
      updatedBy: params.updatedBy,
    };
  });

  record.updatedAt = nowIso;
  all[params.projectId] = record;
  await writeAllRecords(all);
  return record;
}

export async function updateProjectAmc(params: {
  projectId: string;
  amcPatch: Partial<ProjectAmcState>;
}): Promise<ProjectLifecycleRecord> {
  const all = await readAllRecords();
  const record = all[params.projectId] || createDefaultProjectLifecycle(params.projectId, 0);
  const nowIso = new Date().toISOString();

  record.amc = {
    ...record.amc,
    ...params.amcPatch,
  };

  // Automatically sync Phase 8 (Paid AMC) timestamps when AMC becomes ACTIVE
  if (params.amcPatch.status === 'ACTIVE') {
    record.phases = record.phases.map((ph) => {
      if (ph.phaseNumber !== 8) return ph;
      return {
        ...ph,
        status: 'IN_PROGRESS',
        startedAt: ph.startedAt || params.amcPatch.startDate || nowIso,
        endedAt: params.amcPatch.endDate || ph.endedAt,
        updatedAt: nowIso,
        note: ph.note || `Active AMC Plan: ${record.amc.planName || 'Annual Maintenance'}`,
      };
    });
  }

  record.updatedAt = nowIso;
  all[params.projectId] = record;
  await writeAllRecords(all);
  return record;
}

export function computeLifecycleSummary(record: ProjectLifecycleRecord): {
  progressPct: number;
  activePhaseLabel: string;
} {
  const total = record.phases.length || 8;
  let score = 0;
  let active = record.phases[0];

  for (const ph of record.phases) {
    if (ph.status === 'COMPLETED') {
      score += 1;
    } else if (ph.status === 'IN_PROGRESS') {
      score += 0.5;
      active = ph;
    }
  }

  const inProgress = record.phases.find((p) => p.status === 'IN_PROGRESS');
  if (inProgress) {
    active = inProgress;
  } else {
    const lastCompleted = [...record.phases].reverse().find((p) => p.status === 'COMPLETED');
    if (lastCompleted) active = lastCompleted;
  }

  return {
    progressPct: Math.min(100, Math.round((score / total) * 100)),
    activePhaseLabel: active ? active.title : 'Phase 1: Planning & Requirement Analysis',
  };
}
