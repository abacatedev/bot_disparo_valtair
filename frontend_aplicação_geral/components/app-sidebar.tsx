"use client"

import { BarChart3, Phone, Send, Settings, Upload, Clock, Bell } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { ModeToggle } from "@/components/mode-toggle"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const menuItems = [
  {
    title: "Dashboard",
    icon: BarChart3,
    href: "/",
  },
  {
    title: "Conexões",
    icon: Phone,
    href: "/connections",
  },
  {
    title: "Enviar Mensagem",
    icon: Send,
    href: "/send-message",
  },
  {
    title: "Envio em Massa",
    icon: Upload,
    href: "/bulk-send",
  },
  {
    title: "Histórico",
    icon: Clock,
    href: "/history",
  },
  {
    title: "Eventos",
    icon: Bell,
    href: "/events",
  },
  {
    title: "Configurações",
    icon: Settings,
    href: "/settings",
  },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar variant="sidebar" collapsible="icon" className="z-20">
      <SidebarHeader className="border-b p-4 bg-background">
        <div className="flex items-center gap-2 overflow-hidden">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage src="/whatsapp-logo.png" alt="WhatsApp API" />
            <AvatarFallback>WA</AvatarFallback>
          </Avatar>
          <div className="font-semibold truncate">WhatsApp API</div>
        </div>
      </SidebarHeader>
      <SidebarContent className="bg-background">
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton asChild isActive={pathname === item.href} tooltip={item.title}>
                <Link href={item.href} className="flex items-center gap-2 w-full overflow-hidden">
                  <item.icon className="h-5 w-5 flex-shrink-0" />
                  <span className="truncate">{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="border-t p-4 bg-background">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="h-8 w-8 flex-shrink-0">
              <AvatarImage src="https://github.com/shadcn.png" alt="User" />
              <AvatarFallback>UN</AvatarFallback>
            </Avatar>
            <div className="text-sm min-w-0 overflow-hidden">
              <div className="font-medium truncate">Admin</div>
              <div className="text-xs text-muted-foreground truncate">admin@example.com</div>
            </div>
          </div>
          <ModeToggle className="flex-shrink-0" />
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
