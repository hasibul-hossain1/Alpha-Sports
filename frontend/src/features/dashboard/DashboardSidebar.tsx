"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useUser } from "@/features/auth/UserContext";
import { getMenu, isCurrentPage } from "./navigation";
import { UserMenu } from "./UserMenu";

export function DashboardSidebar() {
  const user = useUser();
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader role="banner" className="h-14 justify-center">
        <Link
          href="/"
          aria-label="Alpha Sports website"
          className="flex overflow-hidden rounded-md px-0.5 whitespace-nowrap text-chalk outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <Logo />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Dashboard">
          {getMenu(user.role).map((section) => (
            <SidebarGroup key={section.title}>
              <SidebarGroupLabel>{section.title}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {section.pages.map(({ title, href, icon: Icon }) => {
                    const isCurrent = isCurrentPage(pathname, href);
                    return (
                      <SidebarMenuItem key={title}>
                        <SidebarMenuButton asChild isActive={isCurrent} tooltip={title} className="h-10 md:h-9">
                          <Link
                            href={href}
                            aria-current={isCurrent ? "page" : undefined}
                            onClick={() => setOpenMobile(false)}
                          >
                            <Icon className={isCurrent ? "text-lit" : undefined} />
                            <span>{title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <UserMenu />
      </SidebarFooter>
    </Sidebar>
  );
}
