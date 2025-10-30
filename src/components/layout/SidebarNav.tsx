"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Sparkles } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";

import {
  Sidebar,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

const links = [
  {
    href: "/",
    label: "Chat Analysis",
    icon: Sparkles,
  },
  {
    href: "/history",
    label: "History",
    icon: History,
  },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <Sidebar className="fixed left-0 top-0 h-screen w-64 border-r border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 z-40 shadow-sm">
      <SidebarHeader className="border-b border-gray-300 dark:border-gray-700 px-6 py-4 bg-gray-50 dark:bg-gray-900">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 shadow-sm">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">ClaimFlow</h1>
        </div>
      </SidebarHeader>
      <SidebarMenu className="px-3 py-4 space-y-1">
        {links.map((link) => {
          const isActive = pathname === link.href;
          return (
            <SidebarMenuItem key={link.href}>
              <SidebarMenuButton
                asChild
                isActive={isActive}
                className={cn(
                  "w-full justify-start rounded-lg px-3 py-2.5 transition-all duration-200",
                  "hover:bg-gray-200 dark:hover:bg-gray-800",
                  isActive
                    ? "bg-gradient-to-r from-indigo-100 to-purple-100 dark:from-indigo-950/50 dark:to-purple-950/50 text-indigo-700 dark:text-indigo-400 font-medium shadow-sm border-l-2 border-indigo-500"
                    : "text-gray-700 dark:text-gray-300"
                )}
              >
                <Link href={link.href} className="flex items-center gap-3 w-full">
                  <link.icon className={cn(
                    "w-4 h-4 transition-colors",
                    isActive ? "text-indigo-600 dark:text-indigo-400" : "text-gray-500 dark:text-gray-400"
                  )} />
                  <span className="text-sm">{link.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </Sidebar>
  );
}
