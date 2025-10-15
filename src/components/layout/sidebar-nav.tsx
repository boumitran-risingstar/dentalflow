'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Beaker, Calendar, LayoutDashboard, Settings, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarContent,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { ToothIcon } from '../icons';

const links = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/appointments', label: 'Appointments', icon: Calendar },
  { href: '/patients', label: 'Patients', icon: Users },
  { href: '/tools/xray-analyzer', label: 'X-Ray Analyzer', icon: Beaker },
];

const bottomLinks = [
    { href: '/settings', label: 'Settings', icon: Settings },
]

export default function SidebarNav({ isMobile = false }) {
  const pathname = usePathname();

  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="rounded-full bg-primary/10 hover:bg-primary/20">
                <ToothIcon className="h-6 w-6 text-primary" />
            </Button>
          <h1 className="text-lg font-headline font-semibold text-primary">DentalFlow</h1>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {links.map((link) => (
            <SidebarMenuItem key={link.href}>
              <Link href={link.href} legacyBehavior passHref>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith(link.href)}
                  tooltip={{ children: link.label }}
                >
                  <a>
                    <link.icon className="h-4 w-4" />
                    <span>{link.label}</span>
                  </a>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
            {bottomLinks.map((link) => (
                <SidebarMenuItem key={link.href}>
                <Link href={link.href} legacyBehavior passHref>
                    <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith(link.href)}
                    tooltip={{ children: link.label }}
                    >
                    <a>
                        <link.icon className="h-4 w-4" />
                        <span>{link.label}</span>
                    </a>
                    </SidebarMenuButton>
                </Link>
                </SidebarMenuItem>
            ))}
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}
