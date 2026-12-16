'use client';

import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/store/session-store';

export default function Home() {
  const router = useRouter();
  const clearSession = useSessionStore((state) => state.clearSession);

  const handleNewGame = () => {
    clearSession();
    router.push('/game');
  };

  return (
    <div className="flex flex-col gap-8 items-center justify-center text-center">
      <div className="bg-linear-to-br from-muted-foreground to-foreground bg-clip-text text-7xl font-bold tracking-[-0.02em] text-transparent drop-shadow-xs">
        Pilgrim
      </div>
      <div className="text-xl text-muted-foreground">
        You wake in a cell with the water rising. Somebody is watching.
      </div>
      <Button size="lg" variant={'outline'} onClick={handleNewGame}>
        Begin
      </Button>
    </div>
  );
}
