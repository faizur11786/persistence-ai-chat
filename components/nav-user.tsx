"use client";

import {
  MoreVertical,
  Timer,
  User,
  Activity,
  History,
  LogOut,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth, useUser } from "@clerk/clerk-react";
import { Authenticated } from "convex/react";
import { useState } from "react";
import { Loader2Icon } from "lucide-react";

export function NavUser() {
  const [isloading, setIsLoading] = useState(false);
  const { isMobile } = useSidebar();
  const { user } = useUser();
  const { signOut } = useAuth();

  return (
    <Authenticated>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <Avatar className="in-data-[state=expanded]:size-6 transition-[width,height] duration-200 ease-in-out">
                  {user?.imageUrl && (
                    <AvatarImage
                      src={user.imageUrl}
                      alt={user?.firstName || "user-profile"}
                    />
                  )}
                  <AvatarFallback>{user?.firstName?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight ms-1">
                  <span className="truncate font-medium">
                    {user?.firstName + " " + user?.lastName}
                  </span>
                </div>
                <div className="size-8 rounded-lg flex items-center justify-center bg-sidebar-accent/50 in-[[data-slot=dropdown-menu-trigger]:hover]:bg-transparent">
                  <MoreVertical className="size-5 opacity-40" size={20} />
                </div>
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
              side={isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={4}
            >
              <DropdownMenuItem className="gap-3 px-1">
                <Timer
                  size={20}
                  className="text-muted-foreground/70"
                  aria-hidden="true"
                />
                <span>Dashboard</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-3 px-1">
                <User
                  size={20}
                  className="text-muted-foreground/70"
                  aria-hidden="true"
                />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-3 px-1">
                <Activity
                  size={20}
                  className="text-muted-foreground/70"
                  aria-hidden="true"
                />
                <span>Changelog</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-3 px-1">
                <History
                  size={20}
                  className="text-muted-foreground/70"
                  aria-hidden="true"
                />
                <span>History</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                role="button"
                disabled={isloading}
                onClick={(e) => {
                  e.preventDefault();
                  setIsLoading(true);
                  signOut();
                }}
                className="gap-3 px-1"
              >
                {isloading ? (
                  <Loader2Icon
                    size={20}
                    className="text-muted-foreground/70 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <LogOut
                    size={20}
                    className="text-muted-foreground/70"
                    aria-hidden="true"
                  />
                )}

                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </Authenticated>
  );
}
