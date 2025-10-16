'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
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
import Link from 'next/link';

function ResetPasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, verifying, verified, error
  const [errorMessage, setErrorMessage] = useState('');

  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const oobCode = searchParams.get('oobCode');

  useEffect(() => {
    const verifyCode = async () => {
      if (!auth || !oobCode) {
        setStatus('error');
        setErrorMessage('Invalid or missing password reset code.');
        return;
      }
      setStatus('verifying');
      try {
        await verifyPasswordResetCode(auth, oobCode);
        setStatus('verified');
      } catch (error: any) {
        setStatus('error');
        setErrorMessage(error.message || 'The reset link is invalid or has expired. Please try again.');
      }
    };
    verifyCode();
  }, [auth, oobCode]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Passwords do not match',
      });
      return;
    }
    if (!auth || !oobCode) return;

    setIsLoading(true);
    try {
      await confirmPasswordReset(auth, oobCode, password);
      toast({
        title: 'Password successfully reset!',
        description: 'You can now log in with your new password.',
      });
      router.push('/login');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to reset password. The link may be invalid or expired.',
      });
      setIsLoading(false);
    }
  };
  
  if (status === 'verifying') {
    return (
        <CardContent className="flex flex-col items-center justify-center gap-4 h-48">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-muted-foreground">Verifying your link...</p>
        </CardContent>
    );
  }

  if (status === 'error') {
     return (
        <CardContent className="text-center p-4">
            <CardTitle className="text-xl text-destructive mb-2">Link Invalid</CardTitle>
            <p className="text-muted-foreground mt-2">{errorMessage}</p>
            <Button asChild className="mt-4">
                <Link href="/forgot-password">Request a new link</Link>
            </Button>
        </CardContent>
    );
  }

  return (
    <form onSubmit={handleResetPassword}>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password">New Password</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-password">Confirm New Password</Label>
          <Input
            id="confirm-password"
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={isLoading}
          />
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-4">
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Reset Password
        </Button>
      </CardFooter>
    </form>
  );
}


export default function ResetPasswordPage() {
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
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-2xl">Reset Your Password</CardTitle>
            <CardDescription>
                Enter a new password for your account below.
            </CardDescription>
          </CardHeader>
           <Suspense fallback={
                <CardContent className="flex flex-col items-center justify-center gap-4 h-48">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </CardContent>
            }>
                <ResetPasswordForm />
            </Suspense>
        </Card>
      </div>
    </div>
  );
}
