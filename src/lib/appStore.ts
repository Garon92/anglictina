import { createStore } from '../kit';
import type { VocabMode } from '../vocab/ask';

/** Small per-device preferences for this app (localStorage `g92:anglictina:*`). */
export const appStore = createStore('anglictina', {
  version: 1,
  defaults: {
    /** Old in-app theme/sound preferences were copied into the global g92 settings. */
    appearanceMigrated: false,
    /** The old "read words aloud" switch was copied into the shared g92 "Předčítání" (voice). */
    voiceMigrated: false,
    /** Recordings replaced the voices of the browser as the usual choice. */
    recordingsPreferred: false,
    /** How word cards are asked. */
    vocabDirection: 'en-cs' as VocabMode,
    /** Last choice on each practice page (topic, level, kind of exercise, number of tasks). */
    drills: {} as Record<string, { level?: string; topic?: string; mode?: string; count?: number }>,
    /** Exam: allow unlimited replays of recordings in practice mode. */
    examPracticeReplays: true,
  },
});
