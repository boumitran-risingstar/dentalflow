import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground p-4 md:p-8">
      <main className="flex-1 flex flex-col items-center">
        <div className="w-full max-w-4xl">
            <Button asChild variant="ghost" className="mb-4">
                <Link href="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Home
                </Link>
            </Button>
            <Card>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">Terms & Conditions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
                <p>
                Welcome to DentalFlow. By accessing or using our application, you agree to be bound by these terms and conditions. If you disagree with any part of the terms, you may not access the service.
                </p>
                <h3 className="font-semibold text-lg text-foreground">1. Use of Service</h3>
                <p>
                Our service is provided for dental practice management. You are responsible for maintaining the confidentiality of your account and password.
                </p>
                <h3 className="font-semibold text-lg text-foreground">2. Content</h3>
                <p>
                Our service allows you to post, link, store, share and otherwise make available certain information, text, graphics, or other material. You are responsible for the content that you post on or through the service.
                </p>
                <h3 className="font-semibold text-lg text-foreground">3. Changes</h3>
                <p>
                We reserve the right, at our sole discretion, to modify or replace these Terms at any time. We will try to provide at least 30 days' notice prior to any new terms taking effect.
                </p>
                <p className="pt-4">
                This is a placeholder document. Please replace this with your full Terms & Conditions.
                </p>
            </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}
