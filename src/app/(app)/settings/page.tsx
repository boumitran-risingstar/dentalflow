'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { User, Palette, Loader2, Link as LinkIcon, Sparkles, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTheme } from 'next-themes';
import { useEffect, useState, useTransition } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { updateProfile, updateEmail } from 'firebase/auth';
import { importGoogleBusinessProfile } from '@/ai/flows/import-google-business-profile';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isImporting, startImportTransition] = useTransition();
  const [gmbUrl, setGmbUrl] = useState('');

  useEffect(() => {
    setMounted(true);
    if (user) {
      const userDocRef = doc(firestore, 'users', user.uid);
      getDoc(userDocRef).then((docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setName(data.displayName || '');
          setEmail(data.email || '');
          setPhoneNumber(data.phoneNumber || '');
        }
      });
    }
  }, [user, firestore]);

  const handleProfileSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      // Update Firestore
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        displayName: name,
        displayName_lowercase: name.toLowerCase(),
        phoneNumber: phoneNumber,
        email: email,
      });

      // Update Auth profile
      if (user.displayName !== name) {
        await updateProfile(user, { displayName: name });
      }
      if (user.email !== email) {
        await updateEmail(user, email);
      }

      toast({
        title: 'Success',
        description: 'Your profile has been updated.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to update profile.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleImport = () => {
    if (!gmbUrl) {
        toast({
            variant: 'destructive',
            title: 'URL Required',
            description: 'Please enter a Google Business Profile URL.',
        });
        return;
    }
    if (!user) return;

    startImportTransition(async () => {
        try {
            const result = await importGoogleBusinessProfile({ url: gmbUrl });
            
            const newName = result.name || name;
            const newPhoneNumber = result.phoneNumber || phoneNumber;
            const newEmail = result.email || email;

            // Update state to reflect in UI
            setName(newName);
            setPhoneNumber(newPhoneNumber);
            setEmail(newEmail);

            // Save to database
            const userDocRef = doc(firestore, 'users', user.uid);
            await updateDoc(userDocRef, {
              displayName: newName,
              displayName_lowercase: newName.toLowerCase(),
              phoneNumber: newPhoneNumber,
              email: newEmail,
            });

            // Update auth profile if name or email changed
             if (user.displayName !== newName) {
                await updateProfile(user, { displayName: newName });
            }
             if (user.email !== newEmail) {
                await updateEmail(user, newEmail);
            }

            toast({
                title: 'Import Successful',
                description: 'Your business profile has been imported and saved.',
            });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Import Failed',
                description: error.message || 'Could not import from the provided URL.',
            });
        }
    });
  }


  if (!mounted) {
    return null;
  }
  
  return (
    <div className="grid gap-6">
      <CardTitle className="text-3xl">Settings</CardTitle>
      <Tabs defaultValue="user-profile" className="grid gap-6">
        <TabsList className="grid w-full grid-cols-3 md:w-[450px]">
          <TabsTrigger value="user-profile">
            <User className="mr-2 h-4 w-4" />
            User Profile
          </TabsTrigger>
           <TabsTrigger value="business-profile">
            <Building2 className="mr-2 h-4 w-4" />
            Business Profile
          </TabsTrigger>
          <TabsTrigger value="appearance">
            <Palette className="mr-2 h-4 w-4" />
            Appearance
          </TabsTrigger>
        </TabsList>
        <TabsContent value="user-profile" className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>User Profile</CardTitle>
              <CardDescription>
                Update your personal information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} disabled={isSaving} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isSaving} />
              </div>
               <div className="grid gap-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} disabled={isSaving}/>
              </div>
              <Button onClick={handleProfileSave} disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
         <TabsContent value="business-profile">
          <Card>
            <CardHeader>
              <CardTitle>Google Business Profile</CardTitle>
              <CardDescription>
                Import your business name, email and phone number from your Google Business Profile.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                    <LinkIcon className="h-5 w-5 text-muted-foreground" />
                    <Input id="gmb-url" placeholder="Paste your Google Business Profile link here" value={gmbUrl} onChange={(e) => setGmbUrl(e.target.value)} disabled={isImporting} />
                </div>
                <Button onClick={handleImport} disabled={isImporting}>
                    {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    Import & Save
                </Button>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Customize the look and feel of the app.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="dark-mode" className="text-base">Dark Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable dark mode for a different look.
                  </p>
                </div>
                <Switch
                  id="dark-mode"
                  checked={theme === 'dark'}
                  onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
