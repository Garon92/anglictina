/** Backup of everything the app remembers: download, restore, delete. */
import { clearAllData, exportAllData, getSettings, importData } from '../db';
import { toast } from '../kit';
import type { UserSettings } from '../types';
import { downloadFile, formatDate } from '../utils';
import { safeConfirm } from './confirm';
import { dayKey } from './dates';
import { resetAppLocalData } from './reset';

export async function saveBackup() {
  downloadFile(await exportAllData(), `anglictina-zaloha-${dayKey()}.json`);
  toast('Záloha je stažená', { variant: 'success' });
}

/** Restore from a file chosen by the learner; resolves to the settings from the backup. */
export async function restoreBackup(file: File, ask = true): Promise<UserSettings | null> {
  try {
    const text = await file.text();
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== 'object' || !('stats' in data || 'srsStates' in data || 'settings' in data)) throw new Error('not a backup');
    const made = 'exportedAt' in data && data.exportedAt ? new Date(data.exportedAt as string | number) : null;
    const ok =
      !ask ||
      (await safeConfirm({
        title: 'Obnovit ze zálohy?',
        message: `${made && !Number.isNaN(made.getTime()) ? `Záloha je z ${formatDate(made)}. ` : ''}Doplní se k tomu, co už v tomhle zařízení je. Kde se liší, platí záloha.`,
        confirmLabel: 'Obnovit',
      }));
    if (!ok) return null;
    await importData(text);
    toast('Záloha je obnovená', { variant: 'success' });
    return await getSettings();
  } catch {
    toast('Tenhle soubor není záloha Angličtiny.', { variant: 'danger' });
    return null;
  }
}

export async function deleteEverything() {
  const ok = await safeConfirm({
    title: 'Smazat všechna data?',
    message: 'Zmizí pokrok, chyby, výsledky testů i vlastní slovíčka. Vrátit to nejde, takže si radši nejdřív stáhni zálohu.',
    confirmLabel: 'Smazat všechno',
    danger: true,
  });
  if (!ok) return;
  await clearAllData();
  resetAppLocalData();
  location.reload();
}
