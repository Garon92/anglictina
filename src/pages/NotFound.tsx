import { Link } from 'react-router';
import { Empty } from '../ui/ui';

export default function NotFound() {
  return (
    <div className="page">
      <Empty heading title="Tahle stránka tu není" action={<Link to="/" className="btn btn--go">Na dnešní lekci</Link>}>
        Odkaz je nejspíš starý.
      </Empty>
    </div>
  );
}
