import { toggleFavorite, useFavorites, type FavoriteItem } from '../favorites';
import { Icon } from './icons';

const key = (type: string, text: string) => `${type}:${text.trim().toLowerCase()}`;

/** Star next to a word: keep it among favourites. */
export function Star({ item }: { item: Omit<FavoriteItem, 'addedAt'> }) {
  const favorites = useFavorites();
  const on = favorites.some((f) => f.id === item.id || key(f.type, f.text) === key(item.type, item.text));
  const label = on ? 'Odebrat z oblíbených' : 'Přidat do oblíbených';
  return (
    <button type="button" className="speak star" aria-pressed={on} aria-label={`${label}: ${item.text}`} title={label} onClick={() => toggleFavorite(item)}>
      <Icon name="star" />
    </button>
  );
}
