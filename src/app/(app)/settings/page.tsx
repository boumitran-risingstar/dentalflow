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
import { User, Palette, Loader2, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, getDoc, collection, query, where, getDocs, setDoc, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { updateProfile, updateEmail } from 'firebase/auth';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSavingUser, setIsSavingUser] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [businessPhoneNumber, setBusinessPhoneNumber] = useState('');
  const [isSavingBusiness, setIsSavingBusiness] = useState(false);
  const [businessProfileId, setBusinessProfileId] = useState<string | null>(null);

  const businessQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, 'businesses'), where('ownerUid', '==', user.uid));
  }, [user, firestore]);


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

    if (businessQuery) {
        getDocs(businessQuery).then((snapshot) => {
            if (!snapshot.empty) {
                const businessDoc = snapshot.docs[0];
                const data = businessDoc.data();
                setBusinessProfileId(businessDoc.id);
                setBusinessName(data.name || '');
                setBusinessEmail(data.email || '');
                setBusinessPhoneNumber(data.phoneNumber || '');
            }
        })
    }

  }, [user, firestore, businessQuery]);

  const handleProfileSave = async () => {
    if (!user) return;
    setIsSavingUser(true);
    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        displayName: name,
        displayName_lowercase: name.toLowerCase(),
        phoneNumber: phoneNumber,
        email: email,
      });

      if (user.displayName !== name) {
        await updateProfile(user, { displayName: name });
      }
      if (user.email !== email) {
        await updateEmail(user, email);
      }

      toast({
        title: 'Success',
        description: 'Your user profile has been updated.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to update user profile.',
      });
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleBusinessProfileSave = async () => {
    if (!user) return;
    setIsSavingBusiness(true);

    const businessData = {
      name: businessName,
      email: businessEmail,
      phoneNumber: businessPhoneNumber,
      ownerUid: user.uid,
    };

    try {
        if (businessProfileId) {
            // Update existing document
            const businessDocRef = doc(firestore, 'businesses', businessProfileId);
            await updateDoc(businessDocRef, businessData);
            toast({
                title: 'Success',
                description: 'Your business profile has been updated.',
            });
        } else {
            // Create new document
            const newBusinessDocRef = await addDoc(collection(firestore, 'businesses'), businessData);
            setBusinessProfileId(newBusinessDocRef.id);
            toast({
                title: 'Success',
                description: 'Your business profile has been created.',
            });
        }

    } catch (error: any) {
         toast({
            variant: 'destructive',
            title: 'Error',
            description: error.message || 'Failed to save business profile.',
        });
    } finally {
        setIsSavingBusiness(false);
    }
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
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} disabled={isSavingUser} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isSavingUser} />
              </div>
               <div className="grid gap-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} disabled={isSavingUser}/>
              </div>
              <Button onClick={handleProfileSave} disabled={isSavingUser}>
                {isSavingUser && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
         <TabsContent value="business-profile">
          <Card>
            <CardHeader>
              <CardTitle>Business Profile</CardTitle>
              <CardDescription>
                Manage your public-facing business information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="business-name">Business Name</Label>
                <Input id="business-name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} disabled={isSavingBusiness} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="business-email">Business Email</Label>
                <Input id="business-email" type="email" value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} disabled={isSavingBusiness} />
              </div>
               <div className="grid gap-2">
                <Label htmlFor="business-phone">Business Phone Number</Label>
                <Input id="business-phone" type="tel" value={businessPhoneNumber} onChange={(e) => setBusinessPhoneNumber(e.target.value)} disabled={isSavingBusiness}/>
              </div>
              <Button onClick={handleBusinessProfileSave} disabled={isSavingBusiness}>
                {isSavingBusiness && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {businessProfileId ? 'Save Changes' : 'Create Profile'}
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
