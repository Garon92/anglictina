import { Lookup } from '../ui/Lookup';

const paragraphs = (text: string) => text.split(/\n+/).map((p) => p.trim()).filter(Boolean);

/** English text to read; tapping a word shows what it means. */
export function Readable({ text }: { text: string }) {
  return (
    <Lookup className="readable">
      <div lang="en">
        {paragraphs(text).map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </Lookup>
  );
}
