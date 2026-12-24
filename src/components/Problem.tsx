import type { ReactNode } from 'react';

/** Something went wrong: says what, that the progress is safe, and offers a way out. */
export function Problem({ title, children, detail }: { title: string; children: ReactNode; detail?: string }) {
  return (
    <div className="problem">
      <h1 className="page__title">{title}</h1>
      <p className="mt-2">{children}</p>
      {detail && <p className="note mt-2 break-words">{detail}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn--go" onClick={() => location.reload()}>Načíst znovu</button>
        <a href={import.meta.env.BASE_URL} className="btn">Na začátek</a>
      </div>
    </div>
  );
}
