'use client';

import Header from '@/components/layout/header';
import SidebarNav from '@/components/layout/sidebar-nav';
import { Sidebar, SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { useFirebase } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading, isLoggingOut } = useFirebase();
  const router = useRouter();

  useEffect(() => {
    // This check is now more specific. It only redirects if loading is finished,
    // there is no user, AND we are not in the process of logging out.
    if (!isUserLoading && !user && !isLoggingOut) {
      router.push('/login');
    }
  }, [user, isUserLoading, isLoggingOut, router]);

  if (isUserLoading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarNav />
      </Sidebar>
      <SidebarInset className="flex flex-col">
        <Header />
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-auto">
            {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}


export default function AppLayout({ children }: { children: React.ReactNode }) {
    return <AppLayoutContent>{children}</AppLayoutContent>
}
