import { safeConfirm } from '../lib/confirm';
import { clearRun, loadRun, runParts, type ExamRun } from './run';
import { answeredCount } from './scoring';
import { partInfo } from './structure';

/** Filled in and all tasks of a run. */
export function filled(run: ExamRun): { done: number; total: number } {
  return runParts(run).reduce((s, p) => ({ done: s.done + answeredCount(p, run.answers), total: s.total + partInfo(p).items }), { done: 0, total: 0 });
}

/** Only one test can be open. Before another one starts, ask what to do with the unfinished one. */
export async function makeRoom(): Promise<boolean> {
  const run = await loadRun();
  if (!run) return true;
  if (filled(run).done > 0) {
    const ok = await safeConfirm({
      title: 'Zahodit rozdělaný test?',
      message: 'Jeden test už máš rozdělaný. Když začneš jiný, jeho odpovědi se smažou.',
      confirmLabel: 'Začít jiný',
      cancelLabel: 'Zpět',
      danger: true,
    });
    if (!ok) return false;
  }
  await clearRun();
  return true;
}
