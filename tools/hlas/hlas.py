"""Společné pro nahrávání: co je hotové, obsazení hlasů, výslovnost, dělení textů na úseky a model."""
import hashlib, json, os, re
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(f'{HERE}/../..')
CACHE = os.path.expanduser('~/.cache/anglictina-hlas')
MODEL = f'{CACHE}/kokoro'
PLAN = f'{CACHE}/plan.json'
RAW = f'{CACHE}/zvuk'
AUDIO = f'{ROOT}/public/audio'
# Z čeho která nahrávka vznikla. Je v repu, aby se na jiném počítači nemuselo nahrávat všechno znovu.
MADE = f'{HERE}/hotovo.txt'
# Zvýšit, když se změní zpracování zvuku v sestav.py: všechny nahrávky se pak složí znovu.
RECIPE = 1
RATE = 24000


def digest(*parts):
    return hashlib.sha1('|'.join(map(str, parts)).encode()).hexdigest()


# ─── Plán a hotové nahrávky ─────────────────────────────────────────────────────

def name(part):
    """Úsek je zápis výslovnosti, hlas, rychlost a pomlka za ním; na zvuk pomlka nemá vliv."""
    sounds, voice, speed, _ = part
    return digest(in_speech(sounds), voice, speed)[:20]


def path(key):
    return f'{AUDIO}/{key[0]}/{key}.mp3'


def recipe(recording):
    return digest(RECIPE, *(f'{name(part)} {part[3]}' for part in recording['parts']))[:8]


def made():
    """{název: (z čeho vznikla, délka v sekundách)}"""
    if not os.path.exists(MADE):
        return {}
    return {key: (source, float(seconds)) for key, source, seconds in map(str.split, open(MADE))}


def waiting(groups=()):
    """Nahrávky, které chybí, nebo se od minula změnilo, jak mají znít."""
    done = made()
    return [r for r in json.load(open(PLAN)) if (not groups or r['group'] in groups)
            and (done.get(r['key'], [None])[0] != recipe(r) or not os.path.exists(path(r['key'])))]


# ─── Obsazení ──────────────────────────────────────────────────────────────────

# Slova za minutu při rychlosti 1 (naměřeno na souvislých větách).
TEMPO = {'bf_emma': 207, 'bf_isabella': 202, 'bm_george': 165, 'bm_daniel': 203, 'bm_lewis': 175}
# Kolik slov za minutu má mít věta podle úrovně. Pomlky mezi větami to ještě zvolní asi o desetinu.
WANTED = {'A1': 142, 'A2': 152, 'B1': 163}
WOMEN = ['bf_emma', 'bf_isabella']
MEN = ['bm_george', 'bm_daniel', 'bm_lewis']
WORDS = 'bf_emma'
# Otázku před nahrávkou čte vždycky stejný hlas, v samotné nahrávce proto ženu mluví jiný.
TELLER = 'bf_isabella'


def pick(voices, key, salt=''):
    return voices[int(digest(key, salt)[:8], 16) % len(voices)]


def pace(voice, level=None, single=False):
    # Pod tři čtvrtiny už řeč zní roztaženě.
    return 0.8 if single else round(max(0.75, min(1.0, WANTED.get(level, 157) / TEMPO[voice])), 2)


def cast(item):
    """Kdo čte: {'N': vypravěč, 'W': žena, 'M': muž, '?': otázka před nahrávkou}."""
    key, group, text = item['key'], item['group'], item['text']
    if group in ('word', 'forms'):
        return {'N': WORDS}
    if group == 'example':
        return {'N': pick(['bf_emma', 'bm_george'], key)}
    woman = 'bf_emma' if item.get('intro') else pick(WOMEN, key)
    teller = woman if re.search(r'My name is Anna|my husband|my boyfriend', text) else pick(['bf_emma', 'bm_george', 'bf_isabella', 'bm_daniel'], key)
    return {'N': teller, 'W': woman, 'M': pick(MEN, key, 'M'), '?': TELLER}


# ─── Text, jak se má vyslovit ──────────────────────────────────────────────────

MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
FIXES = json.load(open(f'{HERE}/vyslovnost.json'))


def ordinal(n):
    return f"{n}{'th' if 10 < n % 100 < 14 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def clock(m):
    minutes = int(m[2])
    return m[1] + (" o'clock" if not minutes else f' oh {minutes}' if minutes < 10 else f' {minutes}')


def spelled(text):
    """Čísla, data a značky slovy, tak jak by je člověk přečetl."""
    t = re.sub(r'\s*\(([^)]*)\)', r', \1,', text)
    t = re.sub(r'\b(\d{1,2}):(\d\d)\b', clock, t)
    t = re.sub(rf'(\bthe )?\b(\d{{1,2}})(?:st|nd|rd|th)? ({MONTHS})\b', lambda m: f'the {ordinal(int(m[2]))} of {m[3]}', t)
    t = re.sub(r'\b(\d{4})s\b', lambda m: {'1990': 'nineteen nineties'}.get(m[1], m[0]), t)
    t = re.sub(r'\s*°C\b', ' degrees Celsius', t)
    for short, word in {'ml': 'millilitres', 'km': 'kilometres', 'GB': 'gigabytes', 'kg': 'kilograms'}.items():
        t = re.sub(rf'\b{short}\b', word, t)
    t = re.sub(r'\b(\d)–(\d)\b', r'\1 \2', t)
    t = re.sub(r'\bnumber is (\d{4})\b', lambda m: 'number is ' + ' '.join(m[1]), t)
    t = t.replace('Charles IV', 'Charles the Fourth').replace('110 00 Praha 1', 'one one zero, zero zero, Praha one').replace('OX1 2AB', 'O X one, two A B')
    t = re.sub(r'\b(COOK|TASKS|NOTES|SHIFTS)\b', lambda m: m[0].lower(), t)
    t = re.sub(r'\s*[,;:](?=\s*[,;:.!?])|,\s*$', '', t)
    return re.sub(r'\s{2,}', ' ', t).strip()


class Sounds:
    """Text → zápis výslovnosti, kterému model rozumí."""

    def __init__(self):
        from misaki import en, espeak
        guessed = self.guessed = {}

        class Guess(espeak.EspeakFallback):
            def __call__(self, token):
                got = super().__call__(token)
                guessed[token.text] = got[0]
                return got

        self.g2p = en.G2P(trf=False, british=True, fallback=Guess(british=True))
        self.words = self.g2p.lexicon.golds
        self.kinds = {w: v for w, v in self.words.items() if isinstance(v, dict)}
        self.words.update(FIXES['slova'])
        self.symbols = json.load(open(f'{MODEL}/tokenizer.json'))['model']['vocab']

    # Na konci věty mají pomocná slovesa plnou výslovnost a přízvuk: Yes, she is.
    STRONG = {
        'am': 'ˈam', 'is': 'ˈɪz', 'are': 'ˈɑː', 'was': 'wˈɒz', 'were': 'wˈɜː', 'do': 'dˈuː', 'does': 'dˈʌz', 'have': 'hˈav', 'has': 'hˈaz', 'had': 'hˈad',
        'can': 'kˈan', 'will': 'wˈɪl', 'would': 'wˈʊd', 'could': 'kˈʊd', 'should': 'ʃˈʊd', 'must': 'mˈʌst',
    }

    def of(self, text):
        for pattern, instead in FIXES['ve vetach']:
            text = re.sub(pattern, instead, text)
        text = re.sub(rf"(?<=[a-zI] )(?:{'|'.join(self.STRONG)})(?=[.!?])", lambda m: f'[{m[0]}](/{self.STRONG[m[0]]}/)', text)
        return re.sub(r'[^.!?]+', lambda m: self.stressed(m[0]), self.ended(self.g2p(text)[0]))

    def stressed(self, sentence):
        """Krátká věta bez hlavního přízvuku ho dostane: How ARE you, And YOU, Where would you GO."""
        if 'ˈ' in sentence:
            return sentence
        for weak in (r'(?<= )(?:ɪz|ɑː|wɒz|wɜː)(?= (?:ɪt|juː|hiː|ʃiː|ðA|wiː)$)', r'(?<=and )juː$', r'(?<=wɜː )juː$'):
            sentence, changed = re.subn(weak, lambda m: re.sub('(?=[ɪɑɒɜu])', 'ˈ', m[0], count=1), sentence)
            if changed:
                return sentence
        # Zájmeno I přízvuk nenese.
        marks = [m.start() for m in re.finditer(r'(?<!\w)ˌI(?!\w)|(ˌ)', sentence) if m[1]]
        return sentence[:marks[-1]] + 'ˈ' + sentence[marks[-1] + 1:] if marks else sentence

    def ended(self, sounds):
        sounds = re.sub(r'\.{2,}', '.', sounds.strip().rstrip(',;:—').strip())
        return sounds if re.search(r'[.!?][”"]?$', sounds) else sounds + '.'

    TAGS = {'noun': 'NOUN', 'verb': 'VERB', 'adjective': 'ADJ', 'adverb': 'ADV', 'VB': 'VERB', 'VBD': 'VBD', 'VBN': 'VBN'}

    def word(self, word, kind=None):
        """Samostatné slovo: podle slovního druhu a vždycky s přízvukem."""
        if (kinds := self.kinds.get(word)) and word not in FIXES['slova'] and (kind or word not in FIXES['samostatne']):
            sounds = kinds['DEFAULT'] if kind in ('verb', 'VB') and word in ('read', 'wound') else kinds.get(self.TAGS.get(kind)) or kinds.get('None') or kinds['DEFAULT']
        else:
            sounds = FIXES['samostatne'].get(word) or self.g2p(word)[0]
        if 'ˈ' not in sounds and word != 'the':
            sounds = sounds.replace('ˌ', 'ˈ', 1) if 'ˌ' in sounds else re.sub(r'(?=[AIOQWYaɑɐɒɔəɛɜɪʊʌiuᵊ])', 'ˈ', sounds, count=1)
        return sounds

    def listed(self, text, kinds):
        """Slovíčko, spojení nebo tvary oddělené čárkou: každý kus podle svého slovního druhu."""
        parts = [p.strip() for p in text.split(',')]
        verb_first = kinds == ['verb']
        out = []
        for i, part in enumerate(parts):
            kind = kinds[i] if len(kinds) == len(parts) else kinds[0] if len(kinds) == 1 else None
            alternatives = [self.word(w, kind) if ' ' not in w else self.phrase(w, verb_first) for w in part.split(' or ')]
            out.append(' ɔː '.join(alternatives))
        return self.ended(', '.join(out))

    def phrase(self, text, verb_first):
        first, _, rest = text.partition(' ')
        if verb_first and first in self.kinds and first not in FIXES['slova'] and not re.match(r'used to\b', text):
            text = f'[{first}](/{self.word(first, "verb")}/) {rest}'
        return self.of(text).rstrip('.')


# ─── Úseky ─────────────────────────────────────────────────────────────────────

FULL = 230


def pieces(sounds):
    """Delší řeč po větách, aby jeden úsek nebyl moc krátký ani moc dlouhý."""
    out = []
    for sentence in re.split(r'(?<=[.!?])[”"]? (?=\S)|(?<=[.!?][”"]) (?=\S)', sounds):
        if out and len(out[-1]) + len(sentence) < FULL:
            out[-1] += ' ' + sentence
        else:
            out.append(sentence)
    return [x for s in out for x in halves(s)]


def halves(sentence):
    if len(sentence) <= 400:
        return [sentence]
    middle = min((m.end() for m in re.finditer(r'[,;:—] ', sentence)), key=lambda i: abs(i - len(sentence) / 2), default=None)
    return [sentence] if middle is None else [*halves(sentence[:middle].strip()), *halves(sentence[middle:])]


# ─── Model ─────────────────────────────────────────────────────────────────────

# Samotnému slovu model přidá na začátek „ə“ (z cat je a cat) a na konec dozvuk. Krátké texty proto čte uprostřed
# delší řeči a z nahrávky se pak vyříznou v pomlkách, které kolem nich udělá.
SHORT = 40
LEAD, TRAIL = 'ðə nˈɛkst wˈɜːd ɪn ðə lˈɪst ɪz ðˈɪs wˌʌn. ', ' ɡˈʊd, nˈW wiː kan ɡˌQ ˈɒn.'
# Vnitřní výsledek modelu: kde která hláska končí, v krocích po 25 ms.
ENDS, STEP = '/encoder/CumSum_output_0', RATE // 40


def in_speech(sounds):
    return LEAD + sounds + TRAIL if len(sounds) < SHORT else sounds


def cut(wave, ends, sounds):
    """Z nahrávky in_speech(sounds) jen samotný text."""
    if len(sounds) >= SHORT:
        return wave
    before, after = len(LEAD), len(LEAD) + len(sounds)
    return wave[quietest(wave, ends[before - 2], ends[before]):quietest(wave, ends[after - 1], ends[after + 1])]


def quietest(wave, start, end):
    """Nejtišší setina vteřiny mezi dvěma hláskami."""
    start, n = (start - 1) * STEP, RATE // 100
    power = np.convolve(wave[start:(end + 1) * STEP].astype(np.float64) ** 2, np.ones(n), 'valid')
    return start + int(np.argmin(power)) + n // 2


def with_output(file, name):
    """Model, který vrátí i vnitřní výsledek. Ve formátu ONNX stačí další výstup připsat na konec souboru."""
    def field(number, data):
        return bytes([number << 3 | 2, len(data)]) + data

    return open(file, 'rb').read() + field(7, field(12, field(1, name.encode())))


class Kokoro:
    """Kokoro-82M (Apache 2.0): zápis výslovnosti → zvuk."""

    def __init__(self, threads=1):
        import onnxruntime as ort
        o = ort.SessionOptions()
        o.intra_op_num_threads = threads
        o.inter_op_num_threads = 1
        o.add_session_config_entry('session.intra_op.allow_spinning', '0')
        self.model = ort.InferenceSession(with_output(f'{MODEL}/model.onnx', ENDS), o, providers=['CPUExecutionProvider'])
        self.symbols = json.load(open(f'{MODEL}/tokenizer.json'))['model']['vocab']
        self.styles = {}

    def say(self, sounds, voice, speed):
        ids = [self.symbols[c] for c in in_speech(sounds)]
        assert 0 < len(ids) <= 510, (len(ids), sounds)
        if voice not in self.styles:
            self.styles[voice] = np.fromfile(f'{MODEL}/voices/{voice}.bin', dtype=np.float32).reshape(-1, 1, 256)
        wave, ends = self.model.run(None, {
            'input_ids': np.array([[0, *ids, 0]], dtype=np.int64),
            'style': self.styles[voice][len(ids)],
            'speed': np.array([speed], dtype=np.float32),
        })
        return cut(wave.reshape(-1), ends.reshape(-1).astype(int), sounds)
