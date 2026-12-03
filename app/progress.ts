import {validStudyEntry, type Written, type Submission} from './study/model';
import { interview, modules, projects } from './curriculum';
import { questions, questionsFor } from './questions';

export type Project = {url: string; checks: boolean[]};
export type Practice = {answer: string; done: boolean};
export type Attempt = {exam: string; date: string; answers: Record<string, number>; legacyScore?: number};
export type EntryValue = boolean | string | Project | Practice | Attempt | Written | Submission;
export type Entries = Record<string, EntryValue>;

const boolKeys = new Set([
  ...modules.flatMap(({id, skills}) => skills.map((_, index) => 'skill:' + id + ':' + index)),
  ...interview.map((_, index) => 'interview:' + index),
]);
const textKeys = new Set(modules.map(({id}) => 'note:' + id));
const practiceKeys = new Set(modules.map(({id}) => 'practice:' + id));
const projectKeys = new Set(projects.map(({id}) => 'project:' + id));
const examIds = new Set(['final', ...modules.map(({id}) => id)]);

export function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function validUrl(value: string) {
  try { return ['http:', 'https:'].includes(new URL(value).protocol); }
  catch { return false; }
}

export function isEntry(key: string, value: unknown): value is EntryValue {
  if (/^(work3|test3|folio3):/.test(key)) return validStudyEntry(key,value);
  if (boolKeys.has(key)) return typeof value === 'boolean';
  if (textKeys.has(key)) return typeof value === 'string' && value.length <= 12000;
  if (!object(value)) return false;
  if (practiceKeys.has(key)) {
    return typeof value.answer === 'string' && value.answer.length <= 12000 && typeof value.done === 'boolean';
  }
  if (projectKeys.has(key)) {
    return typeof value.url === 'string' && value.url.length <= 1000 &&
      (!value.url || validUrl(value.url)) && Array.isArray(value.checks) &&
      value.checks.length === 3 && value.checks.every((flag) => typeof flag === 'boolean');
  }
  if (!/^attempt:[a-z0-9-]{8,60}$/.test(key) || typeof value.date !== 'string' ||
      !Number.isFinite(Date.parse(value.date)) || !object(value.answers)) return false;

  const answers = value.answers;
  if (value.exam === 'legacy') {
    return Number.isInteger(value.legacyScore) && Number(value.legacyScore) >= 0 &&
      Number(value.legacyScore) <= 100 && !Object.keys(answers).length;
  }
  if (value.legacyScore !== undefined || typeof value.exam !== 'string' || !examIds.has(value.exam)) return false;
  const variants = value.exam === 'final' ? [0, 1] : [0];
  return variants.some((variant) => {
    const items = questionsFor(value.exam as string, variant);
    return Object.keys(answers).length === items.length && items.every((question) => {
      const selected = answers[question.id];
      return Number.isInteger(selected) && Number(selected) >= 0 && Number(selected) < question.options.length;
    });
  });
}

export function result(attempt: Attempt) {
  const items = questions.filter(({id}) => Object.hasOwn(attempt.answers, id));
  const correct = items.filter(({id, correct}) => attempt.answers[id] === correct).length;
  return {items, correct, score: attempt.legacyScore ?? (items.length ? Math.round(correct / items.length * 100) : 0)};
}

const legacyModules = ['theory', 'http', 'sql', 'python', 'automation', 'infra', 'brokers', 'automation', 'evals'];
const legacySkills = [
  ['theory:4', 'theory:4', 'theory:4', 'theory:8', 'theory:2'],
  ['http:4', 'http:5', 'http:7', 'http:8', 'manual:1', 'manual:2', 'manual:0', 'http:9'],
  ['sql:2', 'sql:4', 'sql:5', 'sql:7', 'sql:8', 'sql:9'],
  ['python:0', 'python:1', 'python:3', 'python:2', 'python:4', 'python:5', 'python:8', 'python:6'],
  ['automation:0', 'automation:1', 'automation:2', 'automation:3', 'automation:4', 'automation:5', 'automation:6', 'automation:8'],
  ['infra:0', 'infra:1', 'infra:1', 'infra:2', 'infra:4', 'infra:5', 'infra:6'],
  ['brokers:0', 'brokers:1', 'brokers:2', 'brokers:3', 'brokers:4', 'brokers:7', 'infra:8'],
  ['automation:9', 'automation:9', 'automation:10', 'automation:9', 'automation:11'],
  ['evals:2', 'evals:0', 'evals:1', 'evals:2', 'evals:3', 'evals:3'],
];

function convertLegacy(file: Record<string, unknown>) {
  const entries: Entries = {};
  if (!object(file.done) || !object(file.notes) || !Array.isArray(file.scores) || !object(file.projects)) return null;
  const flags: Record<string, boolean[]> = {};
  legacySkills.forEach((group, module) => group.forEach((key, index) => {
    (flags[key] ??= []).push(file.done && object(file.done) && file.done[module + '-' + index] === true ? true : false);
  }));
  for (const [key, statuses] of Object.entries(flags)) {
    if (statuses.every(Boolean)) entries['skill:' + key] = true;
  }
  for (const [index, id] of legacyModules.entries()) {
    const note = file.notes[index];
    if (typeof note === 'string' && note.trim()) {
      const key = 'note:' + id;
      entries[key] = [entries[key], note].filter(Boolean).join('\n\n').slice(0, 12000);
    }
  }
  for (const [index, project] of projects.entries()) {
    const saved = file.projects[index];
    if (!object(saved)) continue;
    entries['project:' + project.id] = {
      url: typeof saved.url === 'string' && validUrl(saved.url) ? saved.url : '',
      checks: project.criteria.map(() => saved.done === true),
    };
  }
  file.scores.slice(-200).forEach((item, index) => {
    if (!object(item) || typeof item.date !== 'string' || typeof item.score !== 'number') return;
    const match = item.date.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if (!match) return;
    const [, day, month, year, hour = '0', minute = '0', second = '0'] = match;
    const date = new Date(Date.UTC(+year, +month - 1, +day, +hour, +minute, +second));
    entries['attempt:legacy-' + date.getTime() + '-' + index] = {
      exam: 'legacy', date: date.toISOString(), answers: {}, legacyScore: item.score,
    };
  });
  return entries;
}

export function backupEntries(file: unknown): Entries | null {
  if (!object(file)) return null;
  const candidate = file.version === 2 ? file.entries : convertLegacy(file);
  if (!object(candidate) || Object.keys(candidate).length > 1000) return null;
  if (!Object.entries(candidate).every(([key, value]) => isEntry(key, value))) return null;
  return candidate as Entries;
}
