"use client";

import { ChevronsUpDownIcon, GlobeIcon, LogOutIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useSignOutMutation } from "@/features/auth/authApi";
import { useUser } from "@/features/auth/UserContext";
import { toApiError } from "@/store/api";

export function UserMenu() {
  const user = useUser();
  const { isMobile, setOpenMobile } = useSidebar();
  const [signOut] = useSignOutMutation();
  const closeDrawer = () => setOpenMobile(false);

  const leave = async () => {
    try {
      await signOut().unwrap();
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- A full page load forgets everything that was on screen for this user.
      window.location.assign("/");
    } catch (error) {
      toast.error(toApiError(error).message);
    }
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg">
              <span className="sr-only">Account of</span>
              <Avatar className="size-8 rounded-md after:hidden" aria-hidden="true">
                <AvatarImage src={user.avatarUrl ?? undefined} alt="" className="rounded-md" />
                <AvatarFallback className="rounded-md bg-lit font-semibold text-wall">
                  {user.name.slice(0, 1).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="grid flex-1 text-left leading-tight">
                <span className="truncate font-medium text-chalk">{user.name}</span>
                <span className="truncate text-xs">{user.role}</span>
              </span>
              <ChevronsUpDownIcon />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" className="min-w-52">
            <DropdownMenuItem asChild>
              <Link href="/dashboard/profile" onClick={closeDrawer}>
                <UserIcon /> Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/" onClick={closeDrawer}>
                <GlobeIcon /> Website
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={leave}>
              <LogOutIcon /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
