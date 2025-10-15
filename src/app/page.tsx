import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ToothIcon } from '@/components/icons';
import { ArrowRight } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground">
      <div className="text-center p-8 max-w-2xl">
        <div className="flex justify-center items-center gap-4 mb-6">
          <ToothIcon className="h-16 w-16 text-primary" />
          <h1 className="text-6xl font-bold font-headline text-primary">
            DentalFlow
          </h1>
        </div>
        <p className="text-xl text-muted-foreground mb-8">
          The all-in-one solution for modern dental workflow and practice management.
        </p>
        <Button asChild size="lg">
          <Link href="/dashboard">
            Go to Dashboard <ArrowRight className="ml-2 h-5 w-5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
