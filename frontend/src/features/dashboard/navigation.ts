import {
  BanknoteIcon,
  CalendarDaysIcon,
  CalendarOffIcon,
  CalendarPlusIcon,
  ChartColumnIcon,
  ClockIcon,
  HouseIcon,
  SettingsIcon,
  ShieldCheckIcon,
  TagIcon,
  Undo2Icon,
  UsersIcon,
  VolleyballIcon,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/features/auth/types";

type Page = { title: string; href: string; icon: LucideIcon; roles: UserRole[] };
type Section = { title: string; pages: Page[] };

const staff: UserRole[] = ["Staff", "Admin"];

// The one list of dashboard pages and who can open them. The sidebar and the access check both read it.
// The API enforces the same roles, so this list only decides what people see.
const sections: Section[] = [
  {
    title: "Bookings",
    pages: [
      { title: "Overview", href: "/dashboard", icon: HouseIcon, roles: ["Player"] },
      { title: "Today", href: "/dashboard", icon: HouseIcon, roles: staff },
      { title: "My bookings", href: "/dashboard/bookings", icon: CalendarDaysIcon, roles: ["Player"] },
      { title: "All bookings", href: "/dashboard/bookings", icon: CalendarDaysIcon, roles: staff },
      { title: "New booking", href: "/dashboard/bookings/new", icon: CalendarPlusIcon, roles: staff },
    ],
  },
  {
    title: "Money",
    pages: [
      { title: "Payments to check", href: "/dashboard/payments/pending", icon: ShieldCheckIcon, roles: staff },
      { title: "Payments", href: "/dashboard/payments", icon: BanknoteIcon, roles: ["Admin"] },
      { title: "Refunds", href: "/dashboard/refunds", icon: Undo2Icon, roles: ["Admin"] },
      { title: "Reports", href: "/dashboard/reports", icon: ChartColumnIcon, roles: ["Admin"] },
    ],
  },
  {
    title: "Turf",
    pages: [
      { title: "Slots", href: "/dashboard/slots", icon: ClockIcon, roles: staff },
      { title: "Sports", href: "/dashboard/sports", icon: VolleyballIcon, roles: staff },
      { title: "Closed times", href: "/dashboard/closed-times", icon: CalendarOffIcon, roles: staff },
      { title: "Special prices", href: "/dashboard/prices", icon: TagIcon, roles: ["Admin"] },
      { title: "Settings", href: "/dashboard/settings", icon: SettingsIcon, roles: ["Admin"] },
    ],
  },
  {
    title: "People",
    pages: [{ title: "Users", href: "/dashboard/users", icon: UsersIcon, roles: ["Admin"] }],
  },
];

function isInside(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
}

function findPages(pathname: string): Page[] {
  const matches = sections.flatMap((section) => section.pages).filter((page) => isInside(pathname, page.href));
  const longest = Math.max(0, ...matches.map((page) => page.href.length));
  return matches.filter((page) => page.href.length === longest);
}

export function getMenu(role: UserRole): Section[] {
  return sections
    .map((section) => ({ ...section, pages: section.pages.filter((page) => page.roles.includes(role)) }))
    .filter((section) => section.pages.length > 0);
}

export function isCurrentPage(pathname: string, href: string): boolean {
  return findPages(pathname).some((page) => page.href === href);
}

// Pages outside the menu, such as the profile, are open to everyone who is signed in.
export function canOpen(pathname: string, role: UserRole): boolean {
  const pages = findPages(pathname);
  return pages.length === 0 || pages.some((page) => page.roles.includes(role));
}
