'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth';
import { useAuth } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ToothIcon } from '@/components/icons';
import { Loader2 } from 'lucide-react';

export default function VerifyEmailPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState('verifying'); // verifying, requiresEmail, success, error
  const [errorMessage, setErrorMessage] = useState('');
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const processSignInLink = async () => {
      setIsLoading(true);
      if (isSignInWithEmailLink(auth, window.location.href)) {
        let storedEmail = window.localStorage.getItem('emailForSignIn');
        if (!storedEmail) {
          // If the email is not in local storage, we need to ask the user for it.
          // This is a security measure to prevent session fixation attacks.
          setVerificationStatus('requiresEmail');
          setIsLoading(false);
          return;
        }

        try {
          await signInWithEmailLink(auth, storedEmail, window.location.href);
          window.localStorage.removeItem('emailForSignIn');
          setVerificationStatus('success');
          toast({
            title: 'Successfully signed in!',
            description: 'You will be redirected to your dashboard.',
          });
          router.push('/dashboard');
        } catch (error: any) {
          setVerificationStatus('error');
          setErrorMessage(error.message || 'Failed to sign in. The link may be invalid or expired.');
          toast({
            variant: 'destructive',
            title: 'Sign-in failed.',
            description: error.message,
          });
        }
      } else {
        setVerificationStatus('error');
        setErrorMessage('This is not a valid sign-in link.');
      }
      setIsLoading(false);
    };

    processSignInLink();
  }, [auth, router, toast]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await signInWithEmailLink(auth, email, window.location.href);
      window.localStorage.removeItem('emailForSignIn');
      setVerificationStatus('success');
      toast({
        title: 'Successfully signed in!',
        description: 'You will be redirected to your dashboard.',
      });
      router.push('/dashboard');
    } catch (error: any) {
      setVerificationStatus('error');
      setErrorMessage(error.message || 'Failed to sign in. The link may be invalid or expired, or the email may be incorrect.');
      toast({
        variant: 'destructive',
        title: 'Sign-in failed.',
        description: error.message,
      });
    }
    setIsLoading(false);
  };

  const renderContent = () => {
    switch (verificationStatus) {
      case 'verifying':
      case 'success': // Show loader even on success as we redirect
        return (
          <div className="flex flex-col items-center justify-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-muted-foreground">
              {verificationStatus === 'verifying' ? 'Verifying your link...' : 'Redirecting...'}
            </p>
          </div>
        );
      case 'requiresEmail':
        return (
          <>
            <CardHeader className="space-y-1 text-center">
              <CardTitle className="text-2xl">Confirm Your Email</CardTitle>
              <CardDescription>
                Please provide your email address to complete the sign-in process.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleEmailSubmit}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign In
                </Button>
              </CardFooter>
            </form>
          </>
        );
      case 'error':
        return (
          <div className="text-center p-4">
            <CardTitle className="text-xl text-destructive">Sign-in Error</CardTitle>
            <p className="text-muted-foreground mt-2">{errorMessage}</p>
            <Button onClick={() => router.push('/login')} className="mt-4">
              Go to Login
            </Button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center items-center gap-4 mb-6">
            <ToothIcon className="h-10 w-10 text-primary" />
            <h1 className="text-4xl font-bold font-headline text-primary">
            DentalFlow
            </h1>
        </div>
        <Card>
            {renderContent()}
        </Card>
      </div>
    </div>
  );
}
