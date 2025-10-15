'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ToothIcon } from '@/components/icons';
import {
  ArrowRight,
  BarChart,
  BrainCircuit,
  Calendar,
  Users,
  Loader2,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useUser } from '@/firebase';

const features = [
  {
    icon: Users,
    title: 'Streamlined Patient Management',
    description:
      'Keep all patient records, appointments, and treatment plans in one organized place for easy access.',
  },
  {
    icon: BrainCircuit,
    title: 'AI-Powered Insights',
    description:
      'Leverage AI to analyze dental X-rays and summarize patient histories, improving diagnostic accuracy.',
  },
  {
    icon: Calendar,
    title: 'Efficient Scheduling',
    description:
      "Easily manage your appointment calendar, reduce no-shows, and optimize your practice's schedule.",
  },
  {
    icon: BarChart,
    title: 'Financial Overview',
    description:
      "Track invoices and payments to get a clear, real-time view of your practice's financial health.",
  },
];

export default function Home() {
  const { user, isUserLoading } = useUser();

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <main className="flex-1">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="text-center p-8 max-w-4xl">
            <div className="flex justify-center items-center gap-4 mb-6">
              <ToothIcon className="h-16 w-16 text-primary" />
              <h1 className="text-6xl font-bold font-headline text-primary">
                DentalFlow
              </h1>
            </div>
            <p className="text-xl text-muted-foreground mb-8">
              The all-in-one solution for modern dental workflow and practice
              management.
            </p>
            <div className="flex items-center justify-center gap-4">
              {isUserLoading ? (
                <Button size="lg" disabled>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Loading...
                </Button>
              ) : user ? (
                <Button asChild size="lg">
                  <Link href="/dashboard">
                    Go to Dashboard <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/login">Login</Link>
                  </Button>
                  <Button asChild size="lg">
                    <Link href="/signup">
                      Sign Up Free <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>

          <section className="w-full max-w-5xl mt-16 px-4">
            <h2 className="text-3xl font-bold text-center mb-8 font-headline">
              Key Features
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature, index) => (
                <Card key={index} className="text-center">
                  <CardHeader>
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 mb-4">
                      <feature.icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="font-semibold">
                      {feature.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full mt-auto p-4 md:px-6 border-t bg-background">
        <div className="container mx-auto flex items-center justify-center gap-6 text-sm text-muted-foreground">
          <Link href="/terms" className="hover:text-primary">
            Terms & Conditions
          </Link>
          <Link href="/privacy" className="hover:text-primary">
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  );
}
