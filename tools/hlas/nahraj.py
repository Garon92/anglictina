"""Nahraje všechno, co appka čte nahlas. Postup je v README.md vedle.

    python nahraj.py pripravit            texty z appky → výslovnost a úseky
    python nahraj.py nahrat [skupina…]    co chybí → zvuk; dá se kdykoli přerušit a pustit znovu
    python nahraj.py sestavit             zvuk → public/audio a src/voice/recorded.txt
"""
import json, os, re, subprocess, sys, time
from multiprocessing import Pool

import numpy as np

from hlas import HERE, PLAN, RAW, Kokoro, Sounds, cast, name, pace, pieces, spelled, waiting

WORKERS = int(os.environ.get('PRACOVNIKU', 4))
ORDER = ['exam', 'listening', 'word', 'forms', 'example', 'exercise', 'rule', 'talk']

# Pomlky v milisekundách
AFTER_QUESTION, NEW_TURN, NEW_PARAGRAPH, NEW_LINE, NEW_SENTENCE = 1200, 420, 650, 380, 300


def prepare():
    os.makedirs(RAW, exist_ok=True)
    texts = json.loads(subprocess.run(['node', f'{HERE}/texty.mjs'], capture_output=True, check=True, text=True).stdout)
    with Pool(3) as pool:
        done = pool.map(planned, [texts[i::3] for i in range(3)])
    plan = sorted((r for part, _ in done for r in part), key=lambda r: ORDER.index(r['group']))
    json.dump(plan, open(PLAN, 'w'), ensure_ascii=False)
    print(len(plan), 'nahrávek, z toho', len(waiting()), 'nových nebo změněných')
    print('odhadnutá výslovnost:', '  '.join(f'{w} {p}' for w, p in sorted({w: p for _, g in done for w, p in g.items()}.items())))


def planned(texts):
    sounds = Sounds()
    return [{'key': t['key'], 'group': t['group'], 'text': t['text'], 'parts': parts_of(t, sounds)} for t in texts], sounds.guessed


def parts_of(item, sounds):
    who, level, group = cast(item), item.get('level'), item['group']
    parts = []

    def say(line, role, pause):
        voice = who[role]
        if group in ('word', 'forms'):
            parts.append([sounds.listed(line, item.get('pos') or [None]), voice, pace(voice, single=True), pause])
            return
        got = pieces(sounds.of(line))
        parts.extend([p, voice, pace(voice, level), pause if i + 1 == len(got) else NEW_SENTENCE] for i, p in enumerate(got))

    if item.get('intro'):
        say(spelled(item['say']['intro']), '?', AFTER_QUESTION)
    lines = item['say']['lines']
    for i, (role, line) in enumerate(lines):
        last = i + 1 == len(lines)
        pause = 0 if last else NEW_TURN if lines[i + 1][0] != role else NEW_PARAGRAPH if re.search(r'[.!?]["”]?$', line) else NEW_LINE
        say(spelled(line), role, pause)
    for part in parts:
        unknown = set(part[0]) - set(sounds.symbols)
        assert not unknown, (item, part, unknown)
    return parts


def wanted(groups):
    """Úseky, které jsou potřeba. Stejný úsek ve dvou nahrávkách stačí jednou."""
    return {name(part): part for r in waiting(groups) for part in r['parts']}


def record(groups):
    """Jeden pracovník: bere úseky po řadě a přeskakuje hotové i ty, na kterých dělá jiný."""
    model = Kokoro()
    for file, (sounds, voice, speed, _) in wanted(groups).items():
        done, lock = f'{RAW}/{file}.npy', f'{RAW}/{file}.lock'
        if os.path.exists(done):
            continue
        try:
            os.close(os.open(lock, os.O_CREAT | os.O_EXCL))
        except FileExistsError:
            continue
        # Špičky modelu přesahují 1, proto se ukládá poloviční hlasitost.
        wave = np.clip(model.say(sounds, voice, speed) * 0.5, -1, 1)
        np.save(f'{RAW}/{file}.tmp.npy', (wave * 32767).astype(np.int16))
        os.replace(f'{RAW}/{file}.tmp.npy', done)
        os.remove(lock)


def record_all(groups):
    for f in os.listdir(RAW):
        if f.endswith(('.lock', '.tmp.npy')):
            os.remove(f'{RAW}/{f}')
    todo = wanted(groups)
    start, before = time.time(), sum(os.path.exists(f'{RAW}/{f}.npy') for f in todo)
    print(f'{len(todo)} úseků, {before} už je', flush=True)
    workers = [subprocess.Popen([sys.executable, __file__, 'pracovnik', *groups]) for _ in range(WORKERS)]
    while any(w.poll() is None for w in workers):
        time.sleep(20)
        now = sum(os.path.exists(f'{RAW}/{f}.npy') for f in todo)
        rate = (now - before) / (time.time() - start)
        print(time.strftime('%H:%M:%S'), f'{now}/{len(todo)}', f'zbývá {(len(todo) - now) / rate / 60:.0f} min' if rate else '', flush=True)
    sys.exit(max(w.returncode for w in workers))


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or ['']
    if command == 'pripravit':
        prepare()
    elif command == 'nahrat':
        record_all(rest)
    elif command == 'pracovnik':
        record(rest)
    elif command == 'sestavit':
        from sestav import build
        build()
    else:
        sys.exit(__doc__)
