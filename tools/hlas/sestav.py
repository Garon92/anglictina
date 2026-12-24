"""Ze zvuku úseků složí nahrávky: ořízne ticho, srovná hlasitost, přidá pomlky a uloží MP3."""
import json, os, subprocess, tempfile, wave
from multiprocessing import Pool

import numpy as np

from hlas import AUDIO, MADE, PLAN, RATE, RAW, ROOT, digest, made, name, path, recipe, waiting

LIST = f'{ROOT}/src/voice/recorded.txt'

LOUDNESS, CEILING = -20.0, -1.5
BEFORE, AFTER = 0.09, 0.22
FRAME = RATE // 100


def db(x):
    return 20 * np.log10(np.maximum(x, 1e-9))


def loudness_by_frame(a):
    n = len(a) // FRAME
    return db(np.sqrt(np.mean(a[:n * FRAME].reshape(n, FRAME) ** 2, axis=1)))


def trimmed(a):
    """Jen řeč: bez ticha na krajích a bez krátkého lupnutí, které model občas přidá na konec."""
    level = loudness_by_frame(a)
    assert level.max() > -40, 'úsek je tichý'
    loud = np.flatnonzero(level > level.max() - 48)
    runs = np.split(loud, np.flatnonzero(np.diff(loud) > 11) + 1)
    while len(runs) > 1 and len(runs[-1]) < 9 and level[runs[-1]].max() < level.max() - 15:
        runs.pop()
    start, end = max(0, runs[0][0] - 3) * FRAME, min(len(level), runs[-1][-1] + 6) * FRAME
    a = a[start:end].copy()
    fade_in, fade_out = FRAME // 2, FRAME * 3
    a[:fade_in] *= np.linspace(0, 1, fade_in)
    a[-fade_out:] *= np.linspace(1, 0, fade_out) ** 2
    return a


def highpass(a, cut=65):
    """Pod hlasem je jen dunění."""
    spectrum = np.fft.rfft(a)
    f = np.fft.rfftfreq(len(a), 1 / RATE)
    return np.fft.irfft(spectrum / (1 + (cut / np.maximum(f, 1e-3)) ** 4) ** 0.5, len(a))


def leveled(a):
    """Stejně hlasitá řeč u všech hlasů; špičky nad stropem se plynule stáhnou."""
    level = loudness_by_frame(a)
    speech = level[level > level.max() - 30]
    a = a * 10 ** ((LOUDNESS - 10 * np.log10(np.mean(10 ** (speech / 10)))) / 20)
    top = 10 ** (CEILING / 20)
    over = np.maximum(np.abs(a) / top, 1)
    if over.max() == 1:
        return a
    # Zesílení klesá 3 ms před špičkou a vrací se 60 ms za ní.
    reach = RATE * 3 // 1000
    need = np.lib.stride_tricks.sliding_window_view(np.pad(over, reach, constant_values=1), 2 * reach + 1).max(axis=1)
    smooth, keep = np.empty_like(need), np.exp(-1 / (RATE * 0.06))
    held = 1.0
    for i, n in enumerate(need):
        held = max(n, 1 + (held - 1) * keep)
        smooth[i] = held
    soft = np.convolve(np.pad(smooth, reach // 2, mode='edge'), np.ones(reach) / reach, mode='same')[reach // 2:][:len(a)]
    return np.clip(a / soft, -top, top)


def assembled(parts):
    out = [np.zeros(int(BEFORE * RATE))]
    for part in parts:
        raw = np.load(f'{RAW}/{name(part)}.npy').astype(np.float64) / 32767 * 2
        out += [leveled(highpass(trimmed(raw))), np.zeros(int(part[3] / 1000 * RATE))]
    return np.concatenate([*out, np.zeros(int(AFTER * RATE))])


def make(recording):
    sound = assembled(recording['parts'])
    os.makedirs(os.path.dirname(path(recording['key'])), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        with wave.open(f.name, 'wb') as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(RATE)
            w.writeframes((np.clip(sound, -1, 1) * 32767).astype(np.int16).tobytes())
        subprocess.run(['lame', '--quiet', '-m', 'm', '-q', '2', '--abr', '48', '--noreplaygain', f.name, path(recording['key'])], check=True)
    return recording['key'], round(len(sound) / RATE, 1)


def build():
    plan = {r['key']: r for r in json.load(open(PLAN))}
    done = {k: v for k, v in made().items() if k in plan}
    todo = [r for r in waiting() if all(os.path.exists(f'{RAW}/{name(p)}.npy') for p in r['parts'])]
    changed = any(r['key'] in done for r in todo)
    with Pool(3) as pool:
        for i, (key, seconds) in enumerate(pool.imap_unordered(make, todo, chunksize=8), 1):
            done[key] = recipe(plan[key]), seconds
            if i % 500 == 0:
                print(i, 'z', len(todo), flush=True)
    for folder, _, files in os.walk(AUDIO):
        for f in files:
            if f[:-4] not in done:
                os.remove(f'{folder}/{f}')
    keys = sorted(done)
    open(MADE, 'w').write(''.join(f'{k} {done[k][0]} {done[k][1]}\n' for k in keys))
    # Seznam pro appku. Nové věty staré nahrávky neruší; jiná verze znamená, že prohlížeče zahodí všechny, které už mají.
    version = open(LIST).readline().strip()
    if changed or len(version) != 8:
        version = digest(*(done[k][0] for k in keys))[:8]
    long = [k for k in keys if plan[k]['group'] in ('exam', 'listening')]
    open(LIST, 'w').write('\n'.join([version, ''.join(keys), ' '.join(f'{k}:{done[k][1]}' for k in long)]) + '\n')
    size = sum(os.path.getsize(path(k)) for k in keys)
    print(f'{len(todo)} složeno, celkem {len(keys)} z {len(plan)} nahrávek, {sum(s for _, s in done.values()) / 3600:.2f} h, {size / 1e6:.1f} MB')
