import { useRef } from 'react';
import { useSettings } from '../App';
import { VOCABULARY } from '../data/vocabulary';
import { useVoices } from '../hooks/useSound';
import { openSettingsDialog, setSettings as setKitSettings } from '../kit';
import { deleteEverything, restoreBackup, saveBackup } from '../lib/backup';
import { dayKey } from '../lib/dates';
import { useInstall } from '../lib/install';
import { useSettings as useKitSettings } from '../lib/useKitSettings';
import type { UserSettings } from '../types';
import { FormRow, Label, PageHead, Row, Seg, Select } from '../ui/ui';
import { downloadFile } from '../utils';
import { chooseVoice, HELLO, speak } from '../voice';
import { voiceLabel } from '../voice/system';
import { KeepRecordings } from './KeepRecordings';

/** Options of a numeric setting; a value from an older version stays available. */
function numbers(list: number[], value: number, unit = ''): { value: string; label: string }[] {
  const all = list.includes(value) ? list : [...list, value].sort((a, b) => a - b);
  return all.map((n) => ({ value: String(n), label: `${n}${unit}` }));
}

const SPEEDS = [
  { value: '0.75', label: 'Pomalu' },
  { value: '0.9', label: 'Normálně' },
  { value: '1.05', label: 'Rychle' },
];
const nearestSpeed = (rate: number) => [...SPEEDS].sort((a, b) => Math.abs(+a.value - rate) - Math.abs(+b.value - rate))[0].value;

function exportForAnki() {
  const lines = VOCABULARY.map((w) => `${w.en}\t${w.cs}${w.example ? `<br><i>${w.example}</i>` : ''}`);
  downloadFile(lines.join('\n'), `anglictina-anki-${dayKey()}.txt`, 'text/tab-separated-values');
}

export default function Settings() {
  const { settings, updateSettings } = useSettings();
  const { voice } = useKitSettings();
  const { voices } = useVoices();
  const { canInstall, install } = useInstall();
  const file = useRef<HTMLInputElement>(null);
  const update = (patch: Partial<UserSettings>) => updateSettings({ ...settings, ...patch });

  function hear(rate = settings.ttsRate) {
    void speak(HELLO, { rate });
  }

  return (
    <div className="page">
      <PageHead back="/" title="Nastavení" />
      <Label>Cíl</Label>
      <div className="sheet form">
        <FormRow label="Den testu">
          <input type="date" className="field !w-auto" value={settings.examDate} aria-label="Den didaktického testu" onChange={(e) => e.target.value && update({ examDate: e.target.value })} />
        </FormRow>
        <FormRow label="Odpočítávat dny">
          <input type="checkbox" role="switch" className="g92-toggle" checked={settings.showCountdown} aria-label="Odpočítávat dny do testu" onChange={(e) => update({ showCountdown: e.target.checked })} />
        </FormRow>
        <FormRow label="Kolik bodů chceš">
          <Select label="Cílový počet bodů" value={String(settings.goalScore)} options={numbers([44, 50, 60, 70, 80, 90], settings.goalScore, ' ze 100')} onChange={(v) => update({ goalScore: Number(v) })} />
        </FormRow>
      </div>
      <p className="note mt-1.5 px-1">Přesné dny testů zveřejňuje CERMAT, angličtina bývá začátkem května. K úspěchu stačí 44 bodů.</p>

      <Label>Lekce</Label>
      <div className="sheet form">
        <FormRow label="Délka">
          <Select label="Kolik minut denně" value={String(settings.minutesPerDay)} options={numbers([10, 15, 20, 25, 30, 40, 60], settings.minutesPerDay, ' minut denně')} onChange={(v) => update({ minutesPerDay: Number(v) })} />
        </FormRow>
        <FormRow label="Nová slova">
          <Select label="Nová slova denně" value={String(settings.newCardsPerDay)} options={numbers([0, 5, 8, 10, 12, 15, 20, 30], settings.newCardsPerDay, ' denně')} onChange={(v) => update({ newCardsPerDay: Number(v) })} />
        </FormRow>
        <FormRow label="Opakování slov">
          <Select label="Nejvíc opakování denně" value={String(settings.maxReviewsPerDay)} options={numbers([20, 40, 60, 100, 200], settings.maxReviewsPerDay).map((o) => ({ ...o, label: `nejvíc ${o.label} denně` }))} onChange={(v) => update({ maxReviewsPerDay: Number(v) })} />
        </FormRow>
      </div>

      <Label>Výslovnost</Label>
      <div className="sheet form">
        <FormRow label="Číst nahlas samo">
          <input type="checkbox" role="switch" className="g92-toggle" checked={voice} aria-label="Po odpovědi přečíst větu nahlas" onChange={(e) => setKitSettings({ voice: e.target.checked })} />
        </FormRow>
        {voices.length > 0 && (
          <FormRow label="Hlas">
            <Select
              label="Hlas"
              value={voices.some((v) => v.name === settings.ttsVoice) ? settings.ttsVoice : ''}
              options={[{ value: '', label: 'nahrávky' }, ...voices.map((v) => ({ value: v.name, label: voiceLabel(v) }))]}
              onChange={(name) => {
                chooseVoice(name);
                update({ ttsVoice: name });
                hear();
              }}
            />
          </FormRow>
        )}
        <FormRow label="Rychlost">
          <Seg
            label="Rychlost řeči"
            value={nearestSpeed(settings.ttsRate)}
            options={SPEEDS}
            onChange={(v) => {
              update({ ttsRate: Number(v) });
              hear(Number(v));
            }}
          />
        </FormRow>
      </div>
      <KeepRecordings />

      <Label>Aplikace a data</Label>
      <ul className="sheet rows">
        <li><Row onClick={() => openSettingsDialog({ appId: 'anglictina' })} mark={{ icon: 'settings' }} name="Vzhled a zvuk" desc="tmavý režim, velikost písma, hlasitost, jméno" /></li>
        {canInstall && <li><Row onClick={() => void install()} mark={{ icon: 'plus' }} name="Přidat na plochu" desc="funguje i bez internetu" /></li>}
        <li><Row onClick={() => void saveBackup()} mark={{ icon: 'own' }} name="Stáhnout zálohu" desc="celý pokrok v jednom souboru" /></li>
        <li><Row onClick={() => file.current?.click()} mark={{ icon: 'undo' }} name="Obnovit ze zálohy" desc="načte soubor stažený dřív" /></li>
        <li><Row onClick={exportForAnki} mark={{ icon: 'cards' }} name="Slovíčka pro Anki" desc="celý slovník jako soubor k importu" /></li>
        <li><Row onClick={() => void deleteEverything()} mark={{ icon: 'trash' }} name={<span className="bad">Smazat všechna data</span>} desc="začít úplně od začátku" /></li>
      </ul>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        className="hidden"
        aria-label="Soubor se zálohou"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void restoreBackup(f).then((s) => s && updateSettings({ ...s, onboardingDone: true }));
        }}
      />
      <p className="note mt-1.5 px-1">Všechno zůstává jen v tomhle zařízení, nic se nikam neposílá.</p>

      <p className="note mt-6 px-1">
        Cvičné testy jsou vlastní, jen stavbou podobné skutečným. Ty najdeš na{' '}
        <a href="https://maturita.cermat.cz/menu/testy-a-zadani-z-predchozich-obdobi" target="_blank" rel="noopener noreferrer">stránkách CERMATu</a>. Výběr slov vychází z{' '}
        <a href="https://www.newgeneralservicelist.com/" target="_blank" rel="noopener noreferrer">New General Service List</a> (CC BY-SA 4.0). Na nahrávkách mluví počítačový hlas{' '}
        <a href="https://huggingface.co/hexgrad/Kokoro-82M" target="_blank" rel="noopener noreferrer">Kokoro</a> (Apache 2.0).
      </p>
    </div>
  );
}
