import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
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
                <CardTitle className="text-3xl font-headline">Privacy Policy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
                <p>
                Your privacy is important to us. It is DentalFlow's policy to respect your privacy regarding any information we may collect from you across our application.
                </p>
                <h3 className="font-semibold text-lg text-foreground">1. Information We Collect</h3>
                <p>
                We only ask for personal information when we truly need it to provide a service to you. We collect it by fair and lawful means, with your knowledge and consent. We also let you know why we’re collecting it and how it will be used.
                </p>
                <h3 className="font-semibold text-lg text-foreground">2. Data Security</h3>
                <p>
                We are committed to protecting the security of your personal information. We use a variety of security technologies and procedures to help protect your personal information from unauthorized access, use, or disclosure.
                </p>
                <h3 className="font-semibold text-lg text-foreground">3. Your Rights</h3>
                <p>
                You are free to refuse our request for your personal information, with the understanding that we may be unable to provide you with some of your desired services.
                </p>
                 <p className="pt-4">
                This is a placeholder document. Please replace this with your full Privacy Policy.
                </p>
            </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}
