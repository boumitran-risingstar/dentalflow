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
import { User, Palette, Loader2, Building2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, getDoc, collection, query, where, serverTimestamp, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { updateProfile, updateEmail } from 'firebase/auth';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';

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
  
  const [businessName, setBusinessName] = useState('');
  const [businessAddress1, setBusinessAddress1] = useState('');
  const [businessAddress2, setBusinessAddress2] = useState('');
  const [businessCity, setBusinessCity] = useState('');
  const [businessPostalCode, setBusinessPostalCode] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [isCreatingBusiness, setIsCreatingBusiness] = useState(false);
  const [isBusinessDialogOpen, setIsBusinessDialogOpen] = useState(false);


  const businessesQuery = useMemoFirebase(
    () =>
      user ? query(collection(firestore, 'businesses'), where('userId', '==', user.uid)) : null,
    [user, firestore]
  );
  const { data: businesses, isLoading: isLoadingBusinesses } = useCollection(businessesQuery);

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
      setIsSaving(false);
    }
  };
  
  const resetBusinessForm = () => {
    setBusinessName('');
    setBusinessAddress1('');
    setBusinessAddress2('');
    setBusinessCity('');
    setBusinessPostalCode('');
    setBusinessPhone('');
    setBusinessEmail('');
  };

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsCreatingBusiness(true);
    
    const fullAddress = [businessAddress1, businessAddress2, businessCity, businessPostalCode].filter(Boolean).join(', ');

    try {
        await addDoc(collection(firestore, 'businesses'), {
            userId: user.uid,
            name: businessName,
            address: fullAddress,
            phoneNumber: businessPhone,
            email: businessEmail,
            createdAt: serverTimestamp(),
        });
        toast({
            title: 'Business Profile Created',
            description: `${businessName} has been added to your profiles.`,
        });
        // Reset form and close dialog
        resetBusinessForm();
        setIsBusinessDialogOpen(false);
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Error Creating Profile',
            description: error.message || 'Could not create business profile.',
        });
    } finally {
        setIsCreatingBusiness(false);
    }
  };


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
        <TabsContent value="business-profile" className="relative">
            <Card>
                <CardHeader>
                    <CardTitle>Your Businesses</CardTitle>
                    <CardDescription>
                        A list of business profiles you have created.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoadingBusinesses ? (
                        <div className="flex justify-center items-center h-24">
                            <Loader2 className="h-6 w-6 animate-spin" />
                        </div>
                    ) : businesses && businesses.length > 0 ? (
                        <div className="space-y-4">
                            {businesses.map((business) => (
                                <div key={business.id} className="p-4 border rounded-lg">
                                    <h3 className="font-semibold">{business.name}</h3>
                                    <p className="text-sm text-muted-foreground">{business.address}</p>
                                    <p className="text-sm text-muted-foreground">{business.phoneNumber}</p>
                                    <p className="text-sm text-muted-foreground">{business.email}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-10">
                            You haven&apos;t created any business profiles yet. Use the button below to add one.
                        </p>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isBusinessDialogOpen} onOpenChange={setIsBusinessDialogOpen}>
              <DialogTrigger asChild>
                <Button className="fixed bottom-16 right-16 h-16 w-16 rounded-full shadow-lg">
                    <Plus className="h-8 w-8" />
                    <span className="sr-only">Add Business</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Create Business Profile</DialogTitle>
                  <DialogDescription>
                    Enter the details for your new business profile.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateBusiness}>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                          <Label htmlFor="business-name">Business Name</Label>
                          <Input id="business-name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required/>
                      </div>
                       <div className="grid gap-2">
                          <Label htmlFor="business-address1">Address Line 1</Label>
                          <Input id="business-address1" value={businessAddress1} onChange={(e) => setBusinessAddress1(e.target.value)} />
                      </div>
                      <div className="grid gap-2">
                          <Label htmlFor="business-address2">Address Line 2</Label>
                          <Input id="business-address2" value={businessAddress2} onChange={(e) => setBusinessAddress2(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="business-city">City</Label>
                            <Input id="business-city" value={businessCity} onChange={(e) => setBusinessCity(e.target.value)} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="business-postal-code">Postal Code</Label>
                            <Input id="business-postal-code" value={businessPostalCode} onChange={(e) => setBusinessPostalCode(e.target.value)} />
                        </div>
                      </div>
                      <div className="grid gap-2">
                          <Label htmlFor="business-phone">Business Phone</Label>
                          <Input id="business-phone" type="tel" value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} />
                      </div>
                      <div className="grid gap-2">
                          <Label htmlFor="business-email">Business Email</Label>
                          <Input id="business-email" type="email" value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} />
                      </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="secondary" onClick={resetBusinessForm}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={isCreatingBusiness}>
                            {isCreatingBusiness && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Profile
                        </Button>
                    </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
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
