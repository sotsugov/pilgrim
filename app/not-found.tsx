import Link from 'next/link';
import { Arrow } from '@/components/icons';

export default function NotFound() {
  return (
    <div className="game">
      <div className="scene">
        <h1>No such room</h1>
        <p>The corridor ends at a bare wall. The paint on it is still wet.</p>
        <Link className="action" href="/">
          Go back <Arrow />
        </Link>
      </div>
    </div>
  );
}
