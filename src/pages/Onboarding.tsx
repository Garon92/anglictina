import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { saveSettings } from '../db';
import { setSettingsSection } from '../kit';
import { restoreBackup } from '../lib/backup';
import { registerHelp } from '../lib/help';
import { useThemeColor } from '../lib/useThemeColor';
import { DEFAULT_SETTINGS, type UserSettings } from '../types';
import { FormRow, Seg } from '../ui/ui';

/** The tests are held at the beginning of May; the exact day can be set later. */
const examDay = (year: number | string) => `${year}-05-04`;

/** Spring of the nearest exam that is still ahead. */
function nextExamYear(now = new Date()): number {
  return now.getMonth() >= 5 ? now.getFullYear() + 1 : now.getFullYear();
}

const UNKNOWN = '?';
/** More time a day = more new words. */
const PLANS: Record<string, number> = { 10: 5, 15: 6, 25: 8, 40: 12 };

/** The only screen before the first lesson. */
export default function Onboarding({ onComplete }: { onComplete: (s: UserSettings) => void }) {
  const navigate = useNavigate();
  const [first] = useState(nextExamYear);
  const [year, setYear] = useState(String(first));
  const [minutes, setMinutes] = useState('15');
  const file = useRef<HTMLInputElement>(null);

  useThemeColor();
  // The buttons in the app bar work from the first screen.
  useEffect(() => registerHelp(), []);
  useEffect(() => setSettingsSection({ nameMode: 'hidden', showVoice: true }), []);

  async function finish(goTo: string) {
    const settings: UserSettings = {
      ...DEFAULT_SETTINGS,
      examDate: examDay(year === UNKNOWN ? first + 1 : year),
      showCountdown: year !== UNKNOWN,
      minutesPerDay: Number(minutes),
      newCardsPerDay: PLANS[minutes],
      onboardingDone: true,
    };
    await saveSettings(settings);
    void navigate(goTo, { replace: true });
    onComplete(settings);
  }
  async function restore(f: File | undefined) {
    const settings = f && (await restoreBackup(f, false));
    if (settings) onComplete({ ...settings, onboardingDone: true });
  }

  return (
    <div className="g92-app shell">
      <g92-appbar app="anglictina" keys no-accent no-theme-color>
        <div slot="title" className="appbar"><span className="appbar__name">Angličtina</span></div>
      </g92-appbar>
      <main className="main">
        <div className="page welcome">
          <h1 className="welcome__title">Angličtina k maturitě</h1>
          <p className="welcome__lead">Každý den jedna krátká lekce. Poskládá se sama z toho, co ještě neumíš, a chyby ti vrátí, dokud je nezvládneš.</p>
          <div className="sheet form mt-5">
            <FormRow label="Maturuješ v roce" wide>
              <Seg
                label="Rok maturity"
                value={year}
                onChange={setYear}
                options={[...Array.from({ length: 4 }, (_, i) => ({ value: String(first + i), label: String(first + i) })), { value: UNKNOWN, label: 'Nevím' }]}
              />
            </FormRow>
            <FormRow label="Kolik minut denně" wide>
              <Seg label="Minut denně" value={minutes} onChange={setMinutes} options={Object.keys(PLANS).map((m) => ({ value: m, label: m }))} />
            </FormRow>
          </div>
          <div className="mt-4 grid gap-2">
            <button type="button" className="btn btn--go btn--big w-full" onClick={() => void finish('/')}>Začít</button>
            <button type="button" className="btn w-full" onClick={() => void finish('/diagnostic')}>Nejdřív zjistit, co už umím</button>
          </div>
          <p className="note mt-3 text-center">Test úrovně trvá asi 10 minut. Udělat ho můžeš i kdykoli později.</p>
          <p className="note mt-8 text-center">
            Přecházíš z jiného zařízení? <button type="button" className="linkbtn" onClick={() => file.current?.click()}>Obnovit ze zálohy</button>
          </p>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label="Soubor se zálohou"
            onChange={(e) => {
              void restore(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </main>
    </div>
  );
}
