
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
import { User, Palette, Loader2, Building2, Plus, Camera, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTheme } from 'next-themes';
import { useEffect, useState, useRef, Suspense } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, useStorage } from '@/firebase';
import { doc, updateDoc, getDoc, collection, query, where, serverTimestamp, addDoc, setDoc } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useToast } from '@/hooks/use-toast';
import { updateProfile, updateEmail } from 'firebase/auth';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserProfile, BankDetails } from '@/lib/types';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ImageCropperDialog from '@/components/image-cropper-dialog';
import { useSearchParams } from 'next/navigation';
import { ScrollArea } from '@/components/ui/scroll-area';


const businessProfileSchema = z.object({
  businessName: z.string().min(2, { message: "Business name must be at least 2 characters." }),
  businessCategory: z.enum(["Dental Clinic", "Dental Lab"], { required_error: "You must select a business category."}),
  businessAddress1: z.string().min(1, { message: "Address is required." }),
  businessAddress2: z.string().optional(),
  businessCity: z.string().min(1, { message: "City is required." }),
  businessPostalCode: z.string().min(1, { message: "Postal code is required." }),
  businessPhone: z.string().optional(),
  businessEmail: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
});

type BusinessProfileFormValues = z.infer<typeof businessProfileSchema>;

const professions = [
    "General Dentist",
    "Oral Surgeon",
    "Prosthodontist",
    "Paedodontist",
    "Orthodontist",
    "Endodontist",
    "Periodontist",
    "Oral Medicine",
    "Dental Technician",
    "Other"
];

const qualificationsOptions = ["BDS", "MDS", "PhD"];

function SettingsPageContent() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const searchParams = useSearchParams();
  const action = searchParams.get('action');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [profession, setProfession] = useState('');
  const [qualifications, setQualifications] = useState<string[]>([]);
  const [dciRegistrationNumber, setDciRegistrationNumber] = useState('');
  const [bankDetails, setBankDetails] = useState<BankDetails>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [isBusinessDialogOpen, setIsBusinessDialogOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [logoToCrop, setLogoToCrop] = useState<string | null>(null);
  const [croppedLogoBlob, setCroppedLogoBlob] = useState<Blob | null>(null);
  const [croppedLogoPreview, setCroppedLogoPreview] = useState<string | null>(null);


  const businessesQuery = useMemoFirebase(
    () =>
      user ? query(collection(firestore, 'businesses'), where('userId', '==', user.uid)) : null,
    [user, firestore]
  );
  const { data: businesses, isLoading: isLoadingBusinesses } = useCollection(businessesQuery);
  
  const form = useForm<BusinessProfileFormValues>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues: {
      businessName: '',
      businessAddress1: '',
      businessAddress2: '',
      businessCity: '',
      businessPostalCode: '',
      businessPhone: '',
      businessEmail: '',
    },
  });

  const isCreatingBusiness = form.formState.isSubmitting;
  const canCreateBusiness = !businesses || businesses.length < 2;


  useEffect(() => {
    setMounted(true);
    if (user) {
      const userDocRef = doc(firestore, 'users', user.uid);
      getDoc(userDocRef).then((docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          setName(data.displayName || '');
          setEmail(data.email || '');
          setPhotoURL(data.photoURL || user.photoURL || '');
          setPhoneNumber(data.phoneNumber || '');
          setProfession(data.profession || '');
          setQualifications(data.qualification || []);
          setDciRegistrationNumber(data.dciRegistrationNumber || '');
          setBankDetails(data.bankDetails || {});
        } else {
            // Fallback to auth data if firestore doc doesn't exist yet
            setName(user.displayName || '');
            setEmail(user.email || '');
            setPhotoURL(user.photoURL || '');
        }
      });
    }
  }, [user, firestore]);
  
  useEffect(() => {
    if(action === 'create-business' && canCreateBusiness) {
        setIsBusinessDialogOpen(true);
    }
  }, [action, canCreateBusiness]);


  const handleProfileSave = async () => {
    if (!user) return;

    // Bank details validation
    const bankDetailValues = Object.values(bankDetails).filter(v => v);
    if (bankDetailValues.length > 0 && bankDetailValues.length < 4) {
        toast({
            variant: 'destructive',
            title: 'Incomplete Bank Details',
            description: 'Please fill out all bank account fields or leave them all empty.',
        });
        return;
    }
    
    setIsSaving(true);
    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, {
        displayName: name,
        displayName_lowercase: name.toLowerCase(),
        phoneNumber: phoneNumber,
        email: email,
        profession: profession,
        qualification: qualifications,
        dciRegistrationNumber: dciRegistrationNumber,
        bankDetails: bankDetails,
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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToCrop(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoToCrop(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleImageCropped = async (croppedImageBlob: Blob) => {
    if (!user) return;

    setIsUploading(true);
    setImageToCrop(null); // Close the dialog

    try {
        const filePath = `user-photos/${user.uid}/profile.jpg`;
        const fileRef = storageRef(storage, filePath);
        
        const snapshot = await uploadBytes(fileRef, croppedImageBlob);
        const downloadURL = await getDownloadURL(snapshot.ref);

        await updateProfile(user, { photoURL: downloadURL });
        const userDocRef = doc(firestore, 'users', user.uid);
        await updateDoc(userDocRef, { photoURL: downloadURL });

        setPhotoURL(downloadURL);
        toast({
            title: "Photo Updated",
            description: "Your profile photo has been successfully updated.",
        });
        
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    } catch (error: any) {
         toast({
            variant: 'destructive',
            title: 'Upload Failed',
            description: error.message || 'Could not upload profile photo.',
        });
    } finally {
        setIsUploading(false);
    }
  };

  const handleLogoCropped = (croppedImageBlob: Blob) => {
    setCroppedLogoBlob(croppedImageBlob);
    setCroppedLogoPreview(URL.createObjectURL(croppedImageBlob));
    setLogoToCrop(null); // Close cropper
  };

  const handleCreateBusiness = async (values: BusinessProfileFormValues) => {
    if (!user || !canCreateBusiness || !firestore) return;

    const fullAddress = [values.businessAddress1, values.businessAddress2, values.businessCity, values.businessPostalCode].filter(Boolean).join(', ');

    try {
        // Step 1: Create the business document (without logoUrl)
        const newBusinessDocRef = await addDoc(collection(firestore, 'businesses'), {
            userId: user.uid,
            name: values.businessName,
            address: fullAddress,
            phoneNumber: values.businessPhone,
            email: values.businessEmail,
            category: values.businessCategory,
            createdAt: serverTimestamp(),
            logoUrl: null, // Initially null
        });
        
        const newBusinessId = newBusinessDocRef.id;

        let logoUrl: string | null = null;
        
        // Step 2 & 3: If there's a logo, upload it using the new ID and get the URL.
        if (croppedLogoBlob && storage) {
            setIsUploading(true);
            try {
                const logoPath = `business-logos/${newBusinessId}/logo.jpg`;
                const logoFileRef = storageRef(storage, logoPath);
                const snapshot = await uploadBytes(logoFileRef, croppedLogoBlob);
                logoUrl = await getDownloadURL(snapshot.ref);
                toast({
                    title: "Logo Uploaded",
                    description: "Your business logo has been uploaded.",
                });
            } catch (error: any) {
                toast({
                    variant: 'destructive',
                    title: 'Logo Upload Failed',
                    description: `Business profile was created, but the logo upload failed. You can add it later. Error: ${error.message || 'Unknown error.'}`
                });
            } finally {
                setIsUploading(false);
            }
        }

        // Step 4: If we got a logo URL, update the business document.
        if (logoUrl) {
            await updateDoc(newBusinessDocRef, { logoUrl: logoUrl });
        }

        toast({
            title: 'Business Profile Created',
            description: `${values.businessName} has been added to your profiles.`,
        });

        form.reset();
        setCroppedLogoBlob(null);
        setCroppedLogoPreview(null);
        setIsBusinessDialogOpen(false);

    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Error Creating Profile',
            description: error.message || 'Could not create business profile.',
        });
    }
  };


  const handleQualificationChange = (qualification: string) => {
    setQualifications(prev => 
        prev.includes(qualification) 
            ? prev.filter(q => q !== qualification) 
            : [...prev, qualification]
    );
  };
  
  const handleBankDetailsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setBankDetails(prev => ({ ...prev, [name]: value }));
  };

  const resetBusinessDialog = () => {
    form.reset();
    setCroppedLogoBlob(null);
    setCroppedLogoPreview(null);
  };


  if (!mounted || !user) {
    return (
        <div className="flex h-full w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }
  
  return (
    <div className="grid gap-6">
      {imageToCrop && (
        <ImageCropperDialog
          image={imageToCrop}
          onCropComplete={handleImageCropped}
          onClose={() => {
            setImageToCrop(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
          }}
          aspect={1}
        />
      )}
       {logoToCrop && (
        <ImageCropperDialog
          image={logoToCrop}
          onCropComplete={handleLogoCropped}
          onClose={() => {
            setLogoToCrop(null);
            if (logoFileInputRef.current) logoFileInputRef.current.value = "";
          }}
          aspect={1}
          outputWidth={320}
        />
      )}

      <CardTitle className="text-3xl">Settings</CardTitle>
      <Tabs defaultValue={action === 'create-business' ? 'business-profile' : 'user-profile'} className="grid gap-6">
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
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                Update your personal details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="flex items-center gap-6">
                  <div className="relative">
                    <Avatar className="h-20 w-20">
                        <AvatarImage src={photoURL} alt={name} />
                        <AvatarFallback>{name?.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                     <Button 
                        size="icon" 
                        className="absolute bottom-0 right-0 rounded-full h-7 w-7"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                    >
                        {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                        <span className="sr-only">Change Photo</span>
                    </Button>
                    <Input 
                        type="file" 
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/png, image/jpeg"
                        onChange={handleFileChange}
                        disabled={isUploading}
                    />
                  </div>
                  <div className="grid gap-1">
                      <h3 className="text-xl font-semibold">{name}</h3>
                      <p className="text-sm text-muted-foreground">{email}</p>
                  </div>
               </div>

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
            </CardContent>
          </Card>
           <Card>
            <CardHeader>
              <CardTitle>Professional Information</CardTitle>
              <CardDescription>
                Update your professional details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="profession">Profession</Label>
                <Select value={profession} onValueChange={setProfession} disabled={isSaving}>
                    <SelectTrigger id="profession">
                        <SelectValue placeholder="Select your profession" />
                    </SelectTrigger>
                    <SelectContent>
                        {professions.map((prof) => (
                            <SelectItem key={prof} value={prof}>
                                {prof}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Qualification</Label>
                 <div className="flex flex-wrap gap-4">
                    {qualificationsOptions.map((qual) => (
                        <div key={qual} className="flex items-center space-x-2">
                            <Checkbox
                                id={`qual-${qual}`}
                                checked={qualifications.includes(qual)}
                                onCheckedChange={() => handleQualificationChange(qual)}
                                disabled={isSaving}
                            />
                            <label
                                htmlFor={`qual-${qual}`}
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                {qual}
                            </label>
                        </div>
                    ))}
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="dci-number">DCI Registration Number</Label>
                <Input id="dci-number" value={dciRegistrationNumber} onChange={(e) => setDciRegistrationNumber(e.target.value)} disabled={isSaving} />
              </div>
            </CardContent>
          </Card>
          <Card>
              <CardHeader>
                <CardTitle>Bank Account Details</CardTitle>
                <CardDescription>
                    Add your bank details for receiving payments. All fields are required if one is filled.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="bankName">Bank Name</Label>
                  <Input id="bankName" name="bankName" value={bankDetails.bankName || ''} onChange={handleBankDetailsChange} disabled={isSaving} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="accountHolderName">Account Holder's Name</Label>
                  <Input id="accountHolderName" name="accountHolderName" value={bankDetails.accountHolderName || ''} onChange={handleBankDetailsChange} disabled={isSaving} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="accountNumber">Account Number</Label>
                        <Input id="accountNumber" name="accountNumber" value={bankDetails.accountNumber || ''} onChange={handleBankDetailsChange} disabled={isSaving}/>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="ifscCode">IFSC Code</Label>
                        <Input id="ifscCode" name="ifscCode" value={bankDetails.ifscCode || ''} onChange={handleBankDetailsChange} disabled={isSaving} />
                    </div>
                </div>
              </CardContent>
          </Card>
           <div className="flex justify-start">
              <Button onClick={handleProfileSave} disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save All Changes
              </Button>
            </div>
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
                                <div key={business.id} className="p-4 border rounded-lg flex items-center gap-4">
                                    <Avatar>
                                        <AvatarImage src={(business as any).logoUrl} alt={(business as any).name} />
                                        <AvatarFallback><Building2 className="h-5 w-5" /></AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <h3 className="font-semibold">{business.name}</h3>
                                        <p className="text-sm text-muted-foreground">{business.address}</p>
                                    </div>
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

            <Dialog open={isBusinessDialogOpen} onOpenChange={(isOpen) => { if (!canCreateBusiness) return; setIsBusinessDialogOpen(isOpen); if (!isOpen) resetBusinessDialog(); }}>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                             <div className="fixed bottom-16 right-16">
                                <Button 
                                    size="lg"
                                    onClick={() => canCreateBusiness && setIsBusinessDialogOpen(true)}
                                    className="rounded-full shadow-lg p-4"
                                    disabled={!canCreateBusiness || isLoadingBusinesses}
                                >
                                    <Plus className="h-6 w-6" />
                                    <span className="sr-only">Add Business</span>
                                </Button>
                             </div>
                        </TooltipTrigger>
                        {!canCreateBusiness && (
                            <TooltipContent>
                                <p>You have reached the maximum number of businesses.</p>
                            </TooltipContent>
                        )}
                    </Tooltip>
                </TooltipProvider>

                <DialogContent className="sm:max-w-md flex flex-col max-h-[90vh]">
                    <DialogHeader className="flex-none">
                        <DialogTitle>Create Business Profile</DialogTitle>
                        <DialogDescription>
                            Enter the details for your new business profile.
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form
                            id="create-business-form"
                            onSubmit={form.handleSubmit(handleCreateBusiness)}
                            className="flex-auto overflow-hidden flex flex-col"
                        >
                            <ScrollArea className="flex-auto -mx-6">
                                <div className="space-y-4 px-6">
                                    <div className="flex flex-col items-center gap-4 pt-4">
                                        <div className="relative">
                                            <Avatar className="h-24 w-24">
                                                <AvatarImage src={croppedLogoPreview || undefined} />
                                                <AvatarFallback>
                                                    <Building2 className="h-10 w-10 text-muted-foreground" />
                                                </AvatarFallback>
                                            </Avatar>
                                            <Button 
                                                size="icon" 
                                                type="button"
                                                className="absolute bottom-0 right-0 rounded-full h-8 w-8"
                                                onClick={() => logoFileInputRef.current?.click()}
                                                disabled={isUploading}
                                            >
                                                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                                                <span className="sr-only">Change Logo</span>
                                            </Button>
                                            <Input 
                                                type="file" 
                                                ref={logoFileInputRef}
                                                className="hidden"
                                                accept="image/png, image/jpeg"
                                                onChange={handleLogoFileChange}
                                                disabled={isUploading}
                                            />
                                        </div>
                                        <p className="text-sm text-muted-foreground">Upload a 320x320 logo.</p>
                                    </div>
                                    <FormField
                                        control={form.control}
                                        name="businessName"
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>Business Name</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="businessCategory"
                                        render={({ field }) => (
                                            <FormItem className="space-y-3">
                                            <FormLabel>Business Category</FormLabel>
                                            <FormControl>
                                                <RadioGroup
                                                onValueChange={field.onChange}
                                                defaultValue={field.value}
                                                className="flex flex-col space-y-1"
                                                >
                                                <FormItem className="flex items-center space-x-3 space-y-0">
                                                    <FormControl>
                                                    <RadioGroupItem value="Dental Clinic" />
                                                    </FormControl>
                                                    <FormLabel className="font-normal">
                                                    Dental Clinic
                                                    </FormLabel>
                                                </FormItem>
                                                <FormItem className="flex items-center space-x-3 space-y-0">
                                                    <FormControl>
                                                    <RadioGroupItem value="Dental Lab" />
                                                    </FormControl>
                                                    <FormLabel className="font-normal">
                                                    Dental Lab
                                                    </FormLabel>
                                                </FormItem>
                                                </RadioGroup>
                                            </FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="businessAddress1"
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>Address Line 1</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="businessAddress2"
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>Address Line 2</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="businessCity"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>City</FormLabel>
                                            <FormControl>
                                            <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="businessPostalCode"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Postal Code</FormLabel>
                                            <FormControl>
                                            <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    </div>
                                    <FormField
                                        control={form.control}
                                        name="businessPhone"
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>Business Phone</FormLabel>
                                            <FormControl>
                                                <Input type="tel" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="businessEmail"
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>Business Email</FormLabel>
                                            <FormControl>
                                                <Input type="email" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </ScrollArea>
                        </form>
                    </Form>
                    <DialogFooter className="flex-none">
                        <DialogClose asChild>
                            <Button type="button" variant="secondary" onClick={resetBusinessDialog}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button type="submit" form="create-business-form" disabled={isCreatingBusiness || isUploading}>
                            {(isCreatingBusiness || isUploading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Profile
                        </Button>
                    </DialogFooter>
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


export default function SettingsPage() {
    return (
        <Suspense fallback={<div className="flex h-full w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
            <SettingsPageContent />
        </Suspense>
    )
}

    