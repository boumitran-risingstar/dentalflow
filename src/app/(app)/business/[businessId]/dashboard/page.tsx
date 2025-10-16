'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDoc, useMemoFirebase, useUser, useCollection, WithId, errorEmitter, FirestorePermissionError, useAuth } from "@/firebase";
import { doc, collection, query, addDoc, serverTimestamp, Timestamp, where, getDocs, limit, updateDoc, arrayUnion, deleteDoc, writeBatch, getDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { Box, Calendar as CalendarIcon, Loader2, PlusCircle, Search, Sparkles, Tag, UserPlus, UserX, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useState, useTransition, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useParams } from "next/navigation";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { generateProductDescription } from "@/ai/flows/generate-product-description";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Appointment, StaffMember, UserProfile, Customer } from "@/lib/types";
import { sendPasswordResetEmail } from "firebase/auth";
import { createUser } from "@/firebase/auth/create-user";
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates";


const customerFormSchema = z.object({
    name: z.string().min(2, { message: "Name must be at least 2 characters." }),
    email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
    phoneNumber: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

const productFormSchema = z.object({
    name: z.string().min(2, { message: "Item name must be at least 2 characters." }),
    description: z.string().optional(),
    price: z.coerce.number().positive({ message: "Price must be a positive number." }),
    type: z.enum(["Product", "Service"], { required_error: "You must select an item type."}),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

const appointmentFormSchema = z.object({
  customerId: z.string({ required_error: "Please select a patient." }),
  patientName: z.string(), // To store the name for display, not for DB
  serviceId: z.string({ required_error: "Please select a service." }),
  serviceName: z.string(), // To store the name for display, not for DB
  date: z.date({ required_error: "A date is required." }),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Invalid time format (HH:MM)." }),
});

type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;

const staffFormSchema = z.object({
    email: z.string().email({ message: "Invalid email address." }),
    role: z.enum(["Dentist", "Receptionist", "Technician"], { required_error: "Please select a role." }),
});

type StaffFormValues = z.infer<typeof staffFormSchema>;


export default function BusinessDashboard() {
    const params = useParams();
    const businessId = params.businessId as string;
    const { user } = useUser();
    const auth = useAuth();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
    const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
    const [isAppointmentDialogOpen, setIsAppointmentDialogOpen] = useState(false);
    const [isStaffDialogOpen, setIsStaffDialogOpen] = useState(false);
    const [isGeneratingDesc, startGeneratingDesc] = useTransition();
    const [staffDetails, setStaffDetails] = useState<WithId<UserProfile>[]>([]);
    const [isLoadingStaffDetails, setIsLoadingStaffDetails] = useState(false);
    const [isRemovingStaff, setIsRemovingStaff] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState<WithId<Customer> | null>(null);


    const businessRef = useMemoFirebase(
        () => (firestore ? doc(firestore, 'businesses', businessId) : null),
        [firestore, businessId]
    );
    const { data: business, isLoading: isLoadingBusiness } = useDoc(businessRef);

    const customersQuery = useMemoFirebase(
        () => (firestore ? query(collection(firestore, `businesses/${businessId}/customers`)) : null),
        [firestore, businessId]
    );
    const { data: customers, isLoading: isLoadingCustomers } = useCollection<Customer>(customersQuery);
    
    const productsQuery = useMemoFirebase(
        () => (firestore ? query(collection(firestore, `businesses/${businessId}/products`)) : null),
        [firestore, businessId]
    );
    const { data: products, isLoading: isLoadingProducts } = useCollection(productsQuery);
    
    const services = products?.filter(p => p.type === 'Service');

    const appointmentsQuery = useMemoFirebase(
        () => (firestore ? query(collection(firestore, `businesses/${businessId}/appointments`)) : null),
        [firestore, businessId]
    );
    const { data: appointments, isLoading: isLoadingAppointments } = useCollection<Appointment>(appointmentsQuery);

    const staffQuery = useMemoFirebase(
        () => (firestore ? collection(firestore, `businesses/${businessId}/staff`) : null),
        [firestore, businessId]
    );
    const { data: staff, isLoading: isLoadingStaff } = useCollection<StaffMember>(staffQuery);

    const upcomingAppointments = appointments
        ?.map(appt => ({...appt, dateTime: (appt.dateTime as Timestamp).toDate()}))
        .filter(appt => appt.dateTime > new Date())
        .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime())
        .slice(0, 4);
    
    const isOwner = user && business && user.uid === business.userId;

    useEffect(() => {
        if (staff && staff.length > 0 && firestore) {
            setIsLoadingStaffDetails(true);
            const staffUserIds = staff.map(s => s.userId);
            if (staffUserIds.length === 0) {
                setStaffDetails([]);
                setIsLoadingStaffDetails(false);
                return;
            }

            const usersRef = collection(firestore, 'users');
            const q = query(usersRef, where('uid', 'in', staffUserIds));

            getDocs(q).then(userDocs => {
                const userProfiles = userDocs.docs.map(d => ({ id: d.id, ...(d.data() as UserProfile) }));
                
                const detailedStaff = staff.map(staffMember => {
                    const userProfile = userProfiles.find(up => up.uid === staffMember.userId);
                    return {
                        ...(userProfile || { id: staffMember.userId, displayName: 'Unknown User' }),
                        // The 'as any' is a bit of a hack to merge types for display purposes
                        role: staffMember.role,
                        staffDocId: staffMember.id, 
                    };
                });
                
                setStaffDetails(detailedStaff as any);
                setIsLoadingStaffDetails(false);
            }).catch(e => {
                console.error("Error fetching staff details:", e);
                setIsLoadingStaffDetails(false);
            });

        } else {
            setStaffDetails([]);
        }
    }, [staff, firestore]);

    const customerForm = useForm<CustomerFormValues>({
        resolver: zodResolver(customerFormSchema),
        defaultValues: {
            name: '',
            email: '',
            phoneNumber: '',
        },
    });

    useEffect(() => {
        if (editingCustomer) {
            customerForm.reset({
                name: editingCustomer.name,
                email: editingCustomer.email || '',
                phoneNumber: editingCustomer.phoneNumber || '',
            });
            setIsCustomerDialogOpen(true);
        } else {
            customerForm.reset({
                name: '',
                email: '',
                phoneNumber: '',
            });
        }
    }, [editingCustomer, customerForm]);

    const productForm = useForm<ProductFormValues>({
        resolver: zodResolver(productFormSchema),
        defaultValues: {
            name: '',
            description: '',
            price: 0,
        },
    });

    const appointmentForm = useForm<AppointmentFormValues>({
        resolver: zodResolver(appointmentFormSchema),
        defaultValues: {
            date: new Date(),
            time: format(new Date(), "HH:mm"),
        }
    });

    const staffForm = useForm<StaffFormValues>({
        resolver: zodResolver(staffFormSchema),
        defaultValues: {
            email: '',
        },
    });

    const isCustomerFormSubmitting = customerForm.formState.isSubmitting;
    const isCreatingProduct = productForm.formState.isSubmitting;
    const isCreatingAppointment = appointmentForm.formState.isSubmitting;
    const isCreatingStaff = staffForm.formState.isSubmitting;

    const closeCustomerDialog = () => {
        setIsCustomerDialogOpen(false);
        setEditingCustomer(null);
    };

    const handleAddCustomer = async (values: CustomerFormValues) => {
        if (!firestore || !user || !auth || !values.email) {
            toast({ variant: 'destructive', title: 'Email required', description: 'An email is required to invite a new user.' });
            return;
        }

        try {
            // Step 1: Check if a user with this email already exists in Firebase Auth
            const userQuery = query(collection(firestore, 'users'), where('email', '==', values.email), limit(1));
            const querySnapshot = await getDocs(userQuery);
            if (!querySnapshot.empty) {
                toast({ variant: 'destructive', title: 'User already exists', description: 'A user with this email address is already registered.' });
                return;
            }

            // Step 2: Create the user in Firebase Auth without a password
            const createdUser = await createUser({ email: values.email, displayName: values.name });
            if (!createdUser) {
                throw new Error("Failed to create user account.");
            }

            // Step 3: Create the user profile in Firestore
            const userProfileRef = doc(firestore, 'users', createdUser.uid);
            setDocumentNonBlocking(userProfileRef, {
                uid: createdUser.uid,
                email: values.email,
                displayName: values.name,
                displayName_lowercase: values.name.toLowerCase(),
                phoneNumber: values.phoneNumber || '',
                createdAt: serverTimestamp(),
            }, { merge: true });
            
            // Step 4: Add them to the business's customer list
            await addDoc(collection(firestore, `businesses/${businessId}/customers`), {
                ...values,
                userId: createdUser.uid, // Link to the auth user
                businessId: businessId,
                createdAt: serverTimestamp(),
                createdBy: user.uid,
            });

            // Step 5: Send password reset email to have them set their password
            await sendPasswordResetEmail(auth, values.email);

            toast({
                title: 'Customer Invited',
                description: `${values.name} has been added and an invitation email to set their password has been sent.`,
            });

            closeCustomerDialog();

        } catch (error: any) {
            console.error("Error adding and inviting customer:", error);
            const permissionError = new FirestorePermissionError({
                path: `businesses/${businessId}/customers or users`,
                operation: 'create',
                requestResourceData: values,
            });
            errorEmitter.emit('permission-error', permissionError);
            toast({
                variant: 'destructive',
                title: 'Error Inviting Customer',
                description: error.message || 'Could not invite customer. They may already have an account.',
            });
        }
    };


    const handleUpdateCustomer = async (values: CustomerFormValues) => {
        if (!firestore || !user || !editingCustomer) return;
        
        const customerDocRef = doc(firestore, `businesses/${businessId}/customers`, editingCustomer.id);

        try {
            await updateDoc(customerDocRef, {
                ...values,
            });
            toast({
                title: 'Customer Updated',
                description: `${values.name}'s information has been updated.`,
            });
            closeCustomerDialog();
        } catch (error: any) {
            console.error("Error updating customer:", error);
             const permissionError = new FirestorePermissionError({
                path: customerDocRef.path,
                operation: 'update',
                requestResourceData: values,
            });
            errorEmitter.emit('permission-error', permissionError);
            toast({
                variant: 'destructive',
                title: 'Error Updating Customer',
                description: error.message || 'Could not update customer.',
            });
        }
    };
    
    const handleDeleteCustomer = async (customer: WithId<Customer>) => {
        if (!firestore || !user) return;
        
        const customerDocRef = doc(firestore, `businesses/${businessId}/customers`, customer.id);

        try {
            await deleteDoc(customerDocRef);
            toast({
                title: 'Customer Deleted',
                description: `${customer.name} has been removed from your customer list.`,
            });
        } catch (error: any) {
            console.error("Error deleting customer:", error);
            const permissionError = new FirestorePermissionError({
                path: customerDocRef.path,
                operation: 'delete',
            });
            errorEmitter.emit('permission-error', permissionError);
            toast({
                variant: 'destructive',
                title: 'Error Deleting Customer',
                description: error.message || 'Could not delete customer.',
            });
        }
    };

    const customerDialogSubmitHandler = editingCustomer ? customerForm.handleSubmit(handleUpdateCustomer) : customerForm.handleSubmit(handleAddCustomer);
    
    const handleAddProduct = async (values: ProductFormValues) => {
        if (!firestore || !user) return;

        try {
            await addDoc(collection(firestore, `businesses/${businessId}/products`), {
                ...values,
                businessId: businessId,
                createdAt: serverTimestamp(),
                createdBy: user.uid,
            });
            toast({
                title: 'Item Added',
                description: `${values.name} has been added to your offerings.`,
            });
            productForm.reset();
            setIsProductDialogOpen(false);
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error Adding Item',
                description: error.message || 'Could not add item.',
            });
        }
    };

    const handleAddAppointment = async (values: AppointmentFormValues) => {
        if (!firestore || !user) return;

        const [hours, minutes] = values.time.split(':').map(Number);
        const appointmentDateTime = new Date(values.date);
        appointmentDateTime.setHours(hours, minutes, 0, 0);
        
        try {
             await addDoc(collection(firestore, `businesses/${businessId}/appointments`), {
                businessId,
                patientName: values.patientName,
                customerId: values.customerId,
                service: values.serviceName,
                serviceId: values.serviceId,
                dateTime: Timestamp.fromDate(appointmentDateTime),
                status: 'Scheduled',
                createdAt: serverTimestamp(),
                createdBy: user.uid,
            });
            toast({
                title: 'Appointment Scheduled',
                description: `Appointment for ${values.patientName} has been scheduled.`,
            });
            appointmentForm.reset();
            setIsAppointmentDialogOpen(false);
        } catch (error: any) {
             toast({
                variant: 'destructive',
                title: 'Error Scheduling Appointment',
                description: error.message || 'Could not schedule appointment.',
            });
        }
    };

    const handleAddStaff = async (values: StaffFormValues) => {
        if (!firestore || !business) return;
        
        const usersRef = collection(firestore, 'users');
        const userQuery = query(usersRef, where('email', '==', values.email), limit(1));
        
        try {
            const userSnapshot = await getDocs(userQuery);

            if (userSnapshot.empty) {
                toast({ variant: 'destructive', title: 'User not found', description: `No user with email ${values.email} exists in the system.` });
                return;
            }

            const staffUser = userSnapshot.docs[0].data() as UserProfile;
            const staffUserDocRef = userSnapshot.docs[0].ref;

            if (staff?.some(s => s.userId === staffUser.uid)) {
                toast({ variant: 'destructive', title: 'User is already a staff member', description: `${staffUser.displayName} is already on your staff.` });
                return;
            }
            
            const staffCollectionRef = collection(firestore, `businesses/${businessId}/staff`);
            const newStaffMemberData = {
                userId: staffUser.uid,
                businessId: businessId,
                role: values.role,
                createdAt: serverTimestamp(),
            };
            
            const employmentRecord = {
                businessId: businessId,
                businessName: business.name,
                role: values.role,
                startDate: new Date(),
            };

            const batch = writeBatch(firestore);
            batch.set(doc(staffCollectionRef), newStaffMemberData);
            batch.update(staffUserDocRef, {
                employmentHistory: arrayUnion(employmentRecord)
            });
            await batch.commit();

            toast({
                title: 'Staff Member Added',
                description: `${staffUser.displayName} has been added to your staff as a ${values.role}.`,
            });
            staffForm.reset();
            setIsStaffDialogOpen(false);
            
        } catch (serverError) {
             const permissionError = new FirestorePermissionError({
                path: `businesses/${businessId}/staff or users/${values.email}`,
                operation: 'write',
                requestResourceData: { 
                    role: values.role,
                    businessId: businessId,
                },
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    };

    const handleRemoveStaff = async (staffMember: WithId<UserProfile> & { staffDocId: string }) => {
        if (!firestore || !user) return;
        
        setIsRemovingStaff(true);
        const staffDocRef = doc(firestore, `businesses/${businessId}/staff`, staffMember.staffDocId);
        const userDocRef = doc(firestore, 'users', staffMember.uid);

        try {
            const userDoc = await getDoc(userDocRef);
            if (!userDoc.exists()) throw new Error("Staff user profile not found.");

            const userData = userDoc.data() as UserProfile;
            const updatedHistory = userData.employmentHistory?.map(record => {
                if (record.businessId === businessId && !record.endDate) {
                    return { ...record, endDate: new Date() };
                }
                return record;
            }) || [];
            
            const batch = writeBatch(firestore);
            batch.delete(staffDocRef);
            batch.update(userDocRef, { employmentHistory: updatedHistory });
            await batch.commit();

            toast({
                title: 'Staff Member Removed',
                description: `${staffMember.displayName} has been removed from your staff.`,
            });
        } catch (error: any) {
            console.error("Error removing staff:", error);
            const permissionError = new FirestorePermissionError({
                path: `businesses/${businessId}/staff/${staffMember.staffDocId} or users/${staffMember.uid}`,
                operation: 'write',
            });
            errorEmitter.emit('permission-error', permissionError);
            toast({
                variant: 'destructive',
                title: 'Error Removing Staff',
                description: error.message || 'Could not remove staff member.',
            });
        } finally {
            setIsRemovingStaff(false);
        }
    };


    const handleGenerateDescription = () => {
        const { name, type } = productForm.getValues();
        if (!name || !type) {
            toast({
                variant: 'destructive',
                title: 'Missing Information',
                description: 'Please provide a name and type for the item first.',
            });
            return;
        }

        startGeneratingDesc(async () => {
            try {
                const result = await generateProductDescription({ name, type });
                productForm.setValue('description', result.description, { shouldValidate: true });
                 toast({
                    title: 'Description Generated',
                    description: 'The AI-powered description has been added.',
                });
            } catch (error) {
                console.error(error);
                toast({
                    variant: 'destructive',
                    title: 'Generation Failed',
                    description: 'Could not generate a description. Please try again.',
                });
            }
        });
    };


    if (isLoadingBusiness || !user) {
        return (
             <div className="flex h-full w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
             </div>
        )
    }

    if (!business) {
        return <div>Business not found.</div>
    }

  return (
    <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight">Welcome, {business.name}!</h1>
            <p className="text-muted-foreground">
                Here&apos;s a summary of your business performance and activities.
            </p>
        </div>
        
        <main className="grid flex-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="grid auto-rows-max items-start gap-6 lg:col-span-2">
            <div className="grid gap-6 sm:grid-cols-2">
              <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Upcoming Appointments</CardDescription>
                    <CardTitle className="text-4xl">{isLoadingAppointments ? <Loader2 className="h-8 w-8 animate-spin" /> : appointments?.length || 0}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-muted-foreground">
                      &nbsp;
                    </div>
                  </CardContent>
              </Card>
               <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Active Staff</CardDescription>
                    <CardTitle className="text-4xl">{isLoadingStaff ? <Loader2 className="h-8 w-8 animate-spin" /> : staff?.length || 0}</CardTitle>
                  </CardHeader>
                  <CardContent>
                     <div className="text-xs text-muted-foreground">
                      {staffDetails.length > 0 ? staffDetails.map(s => s.displayName).join(', ') : 'No staff members yet.'}
                    </div>
                  </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Customers</CardTitle>
                <CardDescription>Search for existing customers or add new ones.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                          type="search"
                          placeholder="Search customers..."
                          className="pl-8"
                      />
                  </div>
                   <Dialog open={isCustomerDialogOpen} onOpenChange={(isOpen) => {
                        if (!isOpen) {
                            closeCustomerDialog();
                        } else {
                            setIsCustomerDialogOpen(true);
                        }
                   }}>
                        <DialogTrigger asChild>
                            <Button variant="default">
                                <UserPlus className="mr-2 h-4 w-4" />
                                Add Customer
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add & Invite Customer'}</DialogTitle>
                                <DialogDescription>
                                    {editingCustomer ? "Update the customer's details." : "Enter the details to invite a new customer. They will receive an email to set their password and log in."}
                                </DialogDescription>
                            </DialogHeader>
                             <Form {...customerForm}>
                                <form onSubmit={customerDialogSubmitHandler} className="grid gap-4">
                                    <FormField
                                        control={customerForm.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Full Name</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="John Doe" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={customerForm.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Email Address</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="john.doe@example.com" {...field} />
                                                </FormControl>
                                                {!editingCustomer && (
                                                    <FormDescription>
                                                        An invitation to set a password will be sent.
                                                    </FormDescription>
                                                )}
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                     <FormField
                                        control={customerForm.control}
                                        name="phoneNumber"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Phone Number</FormLabel>
                                                <FormControl>
                                                    <Input type="tel" placeholder="+1 (555) 123-4567" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <DialogFooter>
                                        <DialogClose asChild>
                                            <Button type="button" variant="secondary" onClick={closeCustomerDialog}>
                                                Cancel
                                            </Button>
                                        </DialogClose>
                                        <Button type="submit" disabled={isCustomerFormSubmitting}>
                                            {isCustomerFormSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            {editingCustomer ? 'Save Changes' : 'Add & Invite'}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </Form>
                        </DialogContent>
                    </Dialog>
                </div>
                 
                 <div className="space-y-4">
                    {isLoadingCustomers ? (
                        <div className="flex items-center justify-center h-24">
                            <Loader2 className="h-6 w-6 animate-spin" />
                        </div>
                    ) : customers && customers.length > 0 ? (
                        customers.map(customer => (
                             <div key={customer.id} className="flex items-center">
                                <Avatar className="h-9 w-9">
                                    <AvatarFallback>{customer.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="ml-4 space-y-1 flex-1">
                                    <p className="text-sm font-medium leading-none">{customer.name}</p>
                                    <p className="text-sm text-muted-foreground">{customer.email}</p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Button variant="ghost" size="icon" onClick={() => setEditingCustomer(customer)}>
                                        <Edit className="h-4 w-4" />
                                        <span className="sr-only">Edit</span>
                                    </Button>

                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon">
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                                <span className="sr-only">Delete</span>
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This will permanently delete {customer.name} from your customer list. This action cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteCustomer(customer)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                                    Delete
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        ))
                    ) : (
                         <div className="text-center text-sm text-muted-foreground py-4">
                            No customers found. Add your first customer!
                         </div>
                    )}
                 </div>
              </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="grid gap-2">
                        <CardTitle>Products & Services</CardTitle>
                        <CardDescription>Manage the offerings for your business.</CardDescription>
                    </div>
                     <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm" variant="default">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add New
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                             <DialogHeader>
                                <DialogTitle>Add Product or Service</DialogTitle>
                                <DialogDescription>
                                    Enter the details of the new item you are offering.
                                </DialogDescription>
                            </DialogHeader>
                             <Form {...productForm}>
                                <form onSubmit={productForm.handleSubmit(handleAddProduct)} className="grid gap-4">
                                     <FormField
                                        control={productForm.control}
                                        name="type"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Item Type</FormLabel>
                                                <FormControl>
                                                    <RadioGroup
                                                    onValueChange={field.onChange}
                                                    defaultValue={field.value}
                                                    className="flex space-x-4"
                                                    >
                                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                                        <FormControl>
                                                        <RadioGroupItem value="Product" />
                                                        </FormControl>
                                                        <FormLabel className="font-normal">Product</FormLabel>
                                                    </FormItem>
                                                    <FormItem className="flex items-center space-x-2 space-y-0">
                                                        <FormControl>
                                                        <RadioGroupItem value="Service" />
                                                        </FormControl>
                                                        <FormLabel className="font-normal">Service</FormLabel>
                                                    </FormItem>
                                                    </RadioGroup>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={productForm.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Name</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g., Teeth Whitening Kit" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={productForm.control}
                                        name="description"
                                        render={({ field }) => (
                                            <FormItem>
                                                <div className="flex justify-between items-center">
                                                    <FormLabel>Description</FormLabel>
                                                    <Button 
                                                        type="button" 
                                                        variant="link" 
                                                        size="sm" 
                                                        onClick={handleGenerateDescription} 
                                                        disabled={isGeneratingDesc}
                                                        className="p-0 h-auto"
                                                    >
                                                        {isGeneratingDesc ? (
                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                        ) : (
                                                            <Sparkles className="mr-2 h-4 w-4 text-primary" />
                                                        )}
                                                        Auto-generate
                                                    </Button>
                                                </div>
                                                <FormControl>
                                                    <Textarea placeholder="Describe the item..." {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                     <FormField
                                        control={productForm.control}
                                        name="price"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Price</FormLabel>
                                                <FormControl>
                                                    <Input type="number" placeholder="e.g., 49.99" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <DialogFooter>
                                        <DialogClose asChild>
                                            <Button type="button" variant="secondary" onClick={() => productForm.reset()}>
                                                Cancel
                                            </Button>
                                        </DialogClose>
                                        <Button type="submit" disabled={isCreatingProduct}>
                                            {isCreatingProduct && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Add Item
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </Form>
                        </DialogContent>
                    </Dialog>
                </CardHeader>
                <CardContent>
                   <div className="space-y-4">
                        {isLoadingProducts ? (
                             <div className="flex items-center justify-center h-24">
                                <Loader2 className="h-6 w-6 animate-spin" />
                            </div>
                        ) : products && products.length > 0 ? (
                            products.map((item) => (
                                <div key={item.id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={`p-2 rounded-lg ${item.type === 'Service' ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-green-100 dark:bg-green-900/50'}`}>
                                            {item.type === 'Service' ? <Tag className="h-5 w-5 text-blue-600 dark:text-blue-300" /> : <Box className="h-5 w-5 text-green-600 dark:text-green-300" />}
                                        </div>
                                        <div>
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-sm text-muted-foreground">{item.type}</p>
                                        </div>
                                    </div>
                                    <div className="font-semibold text-right font-sans">
                                        {item.price.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                                    </div>
                                </div>
                            ))
                        ) : (
                             <div className="text-center text-sm text-muted-foreground py-4">
                                No products or services found.
                             </div>
                        )}
                    </div>
                </CardContent>
            </Card>
          </div>
          <div className="grid auto-rows-max items-start gap-6 lg:col-span-1">
             <Card>
                <CardHeader>
                    <CardTitle>Upcoming Appointments</CardTitle>
                    <CardDescription>You have {upcomingAppointments?.length || 0} upcoming appointments.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  {isLoadingAppointments ? (
                       <div className="flex items-center justify-center h-24">
                            <Loader2 className="h-6 w-6 animate-spin" />
                        </div>
                  ) : upcomingAppointments && upcomingAppointments.length > 0 ? (
                    upcomingAppointments.map((appt) => (
                        <div key={appt.id} className="flex items-center gap-4">
                          <Avatar className="hidden h-9 w-9 sm:flex">
                              <AvatarFallback>{appt.patientName.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div className="grid gap-1">
                              <p className="text-sm font-medium leading-none">{appt.patientName}</p>
                              <p className="text-sm text-muted-foreground">{appt.service}</p>
                          </div>
                          <div className="ml-auto text-sm text-muted-foreground">{format(appt.dateTime, "h:mm a")}</div>
                        </div>
                    ))
                  ) : (
                    <div className="text-center text-sm text-muted-foreground py-4">
                        No upcoming appointments.
                    </div>
                  )}
                </CardContent>
                <CardContent>
                    <Dialog open={isAppointmentDialogOpen} onOpenChange={setIsAppointmentDialogOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm" className="w-full">
                                <PlusCircle className="mr-2" />
                                New Appointment
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Schedule New Appointment</DialogTitle>
                                <DialogDescription>
                                    Fill in the details to add a new appointment to the calendar.
                                </DialogDescription>
                            </DialogHeader>
                            <Form {...appointmentForm}>
                                <form onSubmit={appointmentForm.handleSubmit(handleAddAppointment)} className="grid gap-4">
                                    <FormField
                                        control={appointmentForm.control}
                                        name="customerId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Patient</FormLabel>
                                                <Select onValueChange={(value) => {
                                                    const selectedCustomer = customers?.find(c => c.id === value);
                                                    field.onChange(value);
                                                    appointmentForm.setValue('patientName', selectedCustomer?.name || '');
                                                }} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger disabled={isLoadingCustomers}>
                                                            <SelectValue placeholder="Select a patient" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {customers?.map(customer => (
                                                            <SelectItem key={customer.id} value={customer.id}>
                                                                {customer.name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={appointmentForm.control}
                                        name="serviceId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Service</FormLabel>
                                                <Select onValueChange={(value) => {
                                                    const selectedService = services?.find(s => s.id === value);
                                                    field.onChange(value);
                                                    appointmentForm.setValue('serviceName', selectedService?.name || '');
                                                }} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger disabled={!services}>
                                                            <SelectValue placeholder="Select a service" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {services?.map(service => (
                                                            <SelectItem key={service.id} value={service.id}>
                                                                {service.name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={appointmentForm.control}
                                        name="date"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-col">
                                            <FormLabel>Date</FormLabel>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                <FormControl>
                                                    <Button
                                                    variant={"outline"}
                                                    className={cn(
                                                        "pl-3 text-left font-normal",
                                                        !field.value && "text-muted-foreground"
                                                    )}
                                                    >
                                                    {field.value ? (
                                                        format(field.value, "PPP")
                                                    ) : (
                                                        <span>Pick a date</span>
                                                    )}
                                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                    </Button>
                                                </FormControl>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0" align="start">
                                                <Calendar
                                                    mode="single"
                                                    selected={field.value}
                                                    onSelect={field.onChange}
                                                    disabled={(date) =>
                                                        date < new Date(new Date().setHours(0,0,0,0))
                                                    }
                                                    initialFocus
                                                />
                                                </PopoverContent>
                                            </Popover>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={appointmentForm.control}
                                        name="time"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Time</FormLabel>
                                                <FormControl>
                                                    <Input type="time" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                     <DialogFooter>
                                        <DialogClose asChild>
                                            <Button type="button" variant="secondary" onClick={() => appointmentForm.reset()}>
                                                Cancel
                                            </Button>
                                        </DialogClose>
                                        <Button type="submit" disabled={isCreatingAppointment}>
                                            {isCreatingAppointment && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Schedule
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </Form>
                        </DialogContent>
                    </Dialog>
                </CardContent>
            </Card>
            {isOwner && (
             <Card>
                <CardHeader>
                    <CardTitle>Manage Staff</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-6">
                   {isLoadingStaff || isLoadingStaffDetails ? (
                       <div className="flex items-center justify-center h-24">
                           <Loader2 className="h-6 w-6 animate-spin" />
                       </div>
                   ) : staffDetails.length > 0 ? (
                         staffDetails.map((staffMember) => (
                         <div key={staffMember.id} className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <Avatar className="hidden h-9 w-9 sm:flex">
                                  <AvatarFallback>{staffMember.displayName?.charAt(0)}</AvatarFallback>
                              </Avatar>
                                <div className="grid gap-1">
                                    <p className="text-sm font-medium leading-none">{staffMember.displayName}</p>
                                    <p className="text-sm text-muted-foreground">{(staffMember as any).role}</p>
                                </div>
                            </div>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" disabled={isRemovingStaff}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                        <span className="sr-only">Remove Staff</span>
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will remove {staffMember.displayName} from your staff and update their employment history. This action cannot be undone.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={() => handleRemoveStaff(staffMember as any)}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                        {isRemovingStaff ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                        Remove
                                    </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                         </div>
                    ))) : (
                        <div className="text-center text-sm text-muted-foreground py-4">
                            No staff members found.
                        </div>
                    )}
                </CardContent>
                 <CardContent>
                    <Dialog open={isStaffDialogOpen} onOpenChange={setIsStaffDialogOpen}>
                        <DialogTrigger asChild>
                             <Button size="sm" className="w-full" variant="default">
                               <PlusCircle className="mr-2" />
                                Add Staff Member
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Add Staff Member</DialogTitle>
                                <DialogDescription>
                                    Enter the email of an existing user to add them to your staff.
                                </DialogDescription>
                            </DialogHeader>
                            <Form {...staffForm}>
                                <form onSubmit={staffForm.handleSubmit(handleAddStaff)} className="grid gap-4">
                                     <FormField
                                        control={staffForm.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>User Email</FormLabel>
                                                <FormControl>
                                                    <Input type="email" placeholder="staff@example.com" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={staffForm.control}
                                        name="role"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Role</FormLabel>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select a role" />
                                                    </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="Dentist">Dentist</SelectItem>
                                                        <SelectItem value="Receptionist">Receptionist</SelectItem>
                                                        <SelectItem value="Technician">Technician</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <DialogFooter>
                                        <DialogClose asChild>
                                            <Button type="button" variant="secondary" onClick={() => staffForm.reset()}>
                                                Cancel
                                            </Button>
                                        </DialogClose>
                                        <Button type="submit" disabled={isCreatingStaff}>
                                            {isCreatingStaff && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Add Staff
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </Form>
                        </DialogContent>
                    </Dialog>
                </CardContent>
            </Card>
            )}
          </div>
        </main>
    </div>
  );
}
    

    

    
