/** Lists of words to play with: what is being learned, favourites, own words, the most common ones. */
import { useEffect, useMemo, useState } from 'react';
import { VOCABULARY } from '../data/vocabulary';
import { getAllSRSStates } from '../db';
import { useFavorites, type FavoriteItem } from '../favorites';
import { deckPair, type Pair } from '../tasks/build/pairs';
import { uniqueBy } from '../utils';
import { LEARNING_ORDER, VOCAB_DECK, wordById } from './deck';
import { useOwnWords } from './ownWords';

export interface Pool {
  id: 'learning' | 'stars' | 'own' | 'common' | 'more';
  label: string;
  pairs: Pair[];
}

/** A favourite saved from the deck is a deck word again. */
export function favoritePair(f: FavoriteItem): Pair {
  const word = f.type === 'vocab' ? wordById(f.id.replace(/^vocab_/, '')) : undefined;
  return word ? deckPair(word) : { id: f.id, en: f.text, cs: f.translation, module: 'favorites_quiz' };
}

/** Short enough to be read at a glance. */
const short = (p: Pair) => p.en.length <= 22 && p.cs.length <= 34;

export function usePools(min: number): Pool[] | null {
  const favorites = useFavorites();
  const own = useOwnWords();
  const [seen, setSeen] = useState<Pair[] | null>(null);

  useEffect(() => {
    let alive = true;
    void getAllSRSStates(VOCAB_DECK)
      .catch(() => [])
      .then((states) => {
        const words = states.filter((s) => s.totalReviews > 0).map((s) => wordById(s.cardId));
        if (alive) setSeen(words.filter((w) => !!w).map(deckPair));
      });
    return () => {
      alive = false;
    };
  }, []);

  return useMemo(() => {
    if (!seen) return null;
    const all: Pool[] = [
      { id: 'learning', label: 'Co se učím', pairs: seen },
      { id: 'common', label: 'Nejčastější', pairs: LEARNING_ORDER.slice(0, 700).map(deckPair) },
      { id: 'more', label: 'Těžší', pairs: VOCABULARY.filter((w) => w.band >= 2).map(deckPair) },
      { id: 'stars', label: 'Oblíbené', pairs: favorites.map(favoritePair) },
      { id: 'own', label: 'Vlastní', pairs: own.map((w) => ({ id: w.id, en: w.en, cs: w.cs, module: 'custom_words' })) },
    ];
    return all
      .map((p) => ({ ...p, pairs: uniqueBy(p.pairs.filter(short), (x) => x.en.toLowerCase()) }))
      .filter((p) => p.pairs.length >= min);
  }, [seen, favorites, own, min]);
}
