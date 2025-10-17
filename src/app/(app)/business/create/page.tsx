
'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useStorage } from '@/firebase';
import { addDoc, collection, serverTimestamp, updateDoc, query, where, getDocs } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2, Camera, Loader2, ArrowLeft } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import ImageCropperDialog from '@/components/image-cropper-dialog';
import Link from 'next/link';

const businessProfileSchema = z.object({
  businessName: z.string().min(2, { message: "Business name must be at least 2 characters." }),
  businessSlug: z.string()
    .min(3, { message: "Slug must be at least 3 characters."})
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: "Slug can only contain lowercase letters, numbers, and hyphens, and cannot start or end with a hyphen."}),
  businessCategory: z.enum(["Dental Clinic", "Dental Lab"], { required_error: "You must select a business category." }),
  businessAddress1: z.string().min(1, { message: "Address is required." }),
  businessAddress2: z.string().optional(),
  businessCity: z.string().min(1, { message: "City is required." }),
  businessPostalCode: z.string().min(1, { message: "Postal code is required." }),
  businessPhone: z.string().optional(),
  businessEmail: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
});

type BusinessProfileFormValues = z.infer<typeof businessProfileSchema>;

export default function CreateBusinessPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = useStorage();
  const router = useRouter();
  const { toast } = useToast();
  const logoFileInputRef = useRef<HTMLInputElement>(null);

  const [logoToCrop, setLogoToCrop] = useState<string | null>(null);
  const [croppedLogoBlob, setCroppedLogoBlob] = useState<Blob | null>(null);
  const [croppedLogoPreview, setCroppedLogoPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const form = useForm<BusinessProfileFormValues>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues: {
      businessName: '',
      businessSlug: '',
      businessAddress1: '',
      businessAddress2: '',
      businessCity: '',
      businessPostalCode: '',
      businessPhone: '',
      businessEmail: '',
    },
  });

  const businessName = form.watch('businessName');

  useEffect(() => {
    if (businessName) {
      const slug = businessName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '') // remove special characters
        .trim()
        .replace(/\s+/g, '-') // replace spaces with hyphens
        .replace(/-+/g, '-'); // replace multiple hyphens with a single one
      form.setValue('businessSlug', slug, { shouldValidate: true });
    }
  }, [businessName, form]);

  const isFormSubmitting = form.formState.isSubmitting;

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

  const handleLogoCropped = (croppedImageBlob: Blob) => {
    setCroppedLogoBlob(croppedImageBlob);
    setCroppedLogoPreview(URL.createObjectURL(croppedImageBlob));
    setLogoToCrop(null); // Close cropper
  };

  const handleCreateBusiness = async (values: BusinessProfileFormValues) => {
    if (!user || !firestore) return;

    // Check for slug uniqueness
    const businessesRef = collection(firestore, 'businesses');
    const q = query(businessesRef, where('slug', '==', values.businessSlug));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      form.setError('businessSlug', {
        type: 'manual',
        message: 'This slug is already taken. Please choose a different one.',
      });
      return;
    }

    const fullAddress = [values.businessAddress1, values.businessAddress2, values.businessCity, values.businessPostalCode].filter(Boolean).join(', ');

    try {
      // Step 1: Create the business document (without logoUrl)
      const newBusinessDocRef = await addDoc(collection(firestore, 'businesses'), {
        userId: user.uid,
        name: values.businessName,
        slug: values.businessSlug,
        address: fullAddress,
        phoneNumber: values.businessPhone,
        email: values.businessEmail,
        category: values.businessCategory,
        createdAt: serverTimestamp(),
        logoUrl: null, // Initially null
      });

      const newBusinessId = newBusinessDocRef.id;
      let logoUrl: string | null = null;

      // Step 2: If there's a logo, upload it and get the URL.
      if (croppedLogoBlob && storage) {
        setIsUploading(true);
        try {
          const logoPath = `business-logos/${newBusinessId}/logo.jpg`;
          const logoFileRef = storageRef(storage, logoPath);
          const snapshot = await uploadBytes(logoFileRef, croppedLogoBlob);
          logoUrl = await getDownloadURL(snapshot.ref);
          
          // Step 3: If we got a logo URL, update the business document.
          if (logoUrl) {
            await updateDoc(newBusinessDocRef, { logoUrl: logoUrl });
          }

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

      toast({
        title: 'Business Profile Created',
        description: `${values.businessName} has been added to your profiles.`,
      });

      // Reset states
      form.reset();
      setCroppedLogoBlob(null);
      setCroppedLogoPreview(null);
      if (logoFileInputRef.current) {
        logoFileInputRef.current.value = "";
      }

      router.push(`/business/${newBusinessId}/dashboard`);

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error Creating Profile',
        description: error.message || 'Could not create business profile.',
      });
    }
  };

  return (
    <div className="grid gap-6">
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
      <div className="flex items-center gap-4">
        <Button asChild variant="outline" size="icon">
          <Link href="/settings?tab=business-profile">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create Business Profile</h1>
          <p className="text-muted-foreground">
            Enter the details for your new business profile.
          </p>
        </div>
      </div>

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleCreateBusiness)}>
            <CardHeader>
                <CardTitle>Business Details</CardTitle>
                <CardDescription>Fill out the form below to create a new business profile.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col items-center gap-4">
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
                name="businessSlug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business Slug</FormLabel>
                    <FormControl>
                       <Input {...field} />
                    </FormControl>
                     <FormDescription>
                        This will be the unique URL for your public business page.
                    </FormDescription>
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
                        className="flex space-x-4"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Dental Clinic" />
                          </FormControl>
                          <FormLabel className="font-normal">Dental Clinic</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Dental Lab" />
                          </FormControl>
                          <FormLabel className="font-normal">Dental Lab</FormLabel>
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
            </CardContent>
            <CardFooter>
                <Button type="submit" disabled={isFormSubmitting || isUploading}>
                    {(isFormSubmitting || isUploading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create Profile
                </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
