/** English sentence where *…* marks the important part. */
export function Marked({ text }: { text: string }) {
  return (
    <span lang="en">
      {text.split('*').map((t, i) => (i % 2 ? <strong key={i} className="marked">{t}</strong> : t))}
    </span>
  );
}

export const unmarked = (text: string) => text.replace(/\*/g, '');
