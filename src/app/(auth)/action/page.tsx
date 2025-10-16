
'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from 'firebase/auth';
import { useAuth } from '@/firebase';
import { useEffect, useState } from 'react';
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
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { ToothIcon } from '@/components/icons';

function AuthActionHandler() {
  const auth = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const mode = searchParams.get('mode');
  const actionCode = searchParams.get('oobCode') || '';
  const continueUrl = searchParams.get('continueUrl');

  const [status, setStatus] = useState('verifying'); // verifying, success, error, form
  const [message, setMessage] = useState('Verifying your request...');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!mode || !actionCode || !auth) {
      setStatus('error');
      setMessage('Invalid request. Please try again.');
      return;
    }

    const handleAction = async () => {
      try {
        switch (mode) {
          case 'resetPassword':
            await verifyPasswordResetCode(auth, actionCode);
            setStatus('form');
            setMessage('Please enter your new password.');
            break;
          case 'recoverEmail':
            const info = await checkActionCode(auth, actionCode);
            await applyActionCode(auth, actionCode);
            setStatus('success');
            setMessage(`Your email has been restored to ${info.data.email}. You can now sign in.`);
            break;
          case 'verifyEmail':
            await applyActionCode(auth, actionCode);
            setStatus('success');
            setMessage('Your email has been verified. You can now sign in.');
            break;
          default:
            setStatus('error');
            setMessage('Invalid action. Please try again.');
        }
      } catch (error: any) {
        setStatus('error');
        setMessage(error.message || 'The link is invalid or has expired. Please try again.');
      }
    };

    handleAction();
  }, [mode, actionCode, auth]);

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !actionCode) return;
    setIsLoading(true);
    try {
      await confirmPasswordReset(auth, actionCode, newPassword);
      toast({
        title: 'Password Reset Successful',
        description: 'You can now log in with your new password.',
      });
      router.push('/login');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error Resetting Password',
        description: error.message || 'The link may be invalid or has expired.',
      });
      setIsLoading(false);
    }
  };

  const renderContent = () => {
    switch (status) {
      case 'verifying':
        return (
          <div className="flex flex-col items-center justify-center gap-4 h-48">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-muted-foreground">{message}</p>
          </div>
        );
      case 'success':
        return (
          <div className="text-center p-6">
            <CardTitle className="text-xl text-primary mb-2">Success!</CardTitle>
            <p className="text-muted-foreground mt-2">{message}</p>
            <Button asChild className="mt-4">
              <Link href={continueUrl || '/login'}>Continue</Link>
            </Button>
          </div>
        );
      case 'error':
        return (
          <div className="text-center p-6">
            <CardTitle className="text-xl text-destructive mb-2">Error</CardTitle>
            <p className="text-muted-foreground mt-2">{message}</p>
            <Button asChild className="mt-4">
              <Link href="/">Back to Home</Link>
            </Button>
          </div>
        );
      case 'form':
        if (mode === 'resetPassword') {
          return (
            <form onSubmit={handlePasswordReset}>
                <CardHeader>
                    <CardTitle className="text-2xl">Reset Your Password</CardTitle>
                    <CardDescription>
                        Enter a new password for your account below.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                    <Label htmlFor="password">New Password</Label>
                    <Input
                        id="password"
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        disabled={isLoading}
                    />
                    </div>
                </CardContent>
                <CardFooter>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Reset Password
                    </Button>
                </CardFooter>
            </form>
          );
        }
        return null;
      default:
        return null;
    }
  };

  return <Card>{renderContent()}</Card>;
}

export default function AuthActionPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center items-center gap-4 mb-6">
          <ToothIcon className="h-10 w-10 text-primary" />
          <h1 className="text-4xl font-bold font-headline text-primary">
            DentalFlow
          </h1>
        </div>
        <Suspense fallback={
            <Card>
                <CardContent className="flex flex-col items-center justify-center gap-4 h-48">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </CardContent>
            </Card>
        }>
            <AuthActionHandler />
        </Suspense>
      </div>
    </div>
  );
}
