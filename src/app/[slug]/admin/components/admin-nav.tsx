"use client";

import { ClipboardListIcon, SettingsIcon, UtensilsIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const AdminNav = ({ slug }: { slug: string }) => {
  const pathname = usePathname();
  const links = [
    { href: `/${slug}/admin`, label: "Pedidos", icon: ClipboardListIcon },
    { href: `/${slug}/admin/cardapio`, label: "Cardápio", icon: UtensilsIcon },
    {
      href: `/${slug}/admin/configuracoes`,
      label: "Configurações",
      icon: SettingsIcon,
    },
  ];

  return (
    <nav
      aria-label="Painel"
      className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0"
    >
      {links.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              // On phones the three tabs share the width (no icons) so none is cut off.
              "flex shrink-0 items-center justify-center gap-3 rounded-full px-2 py-2.5 text-sm font-medium transition-colors max-sm:flex-1 min-[360px]:px-3 sm:px-4 lg:justify-start",
              isActive
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Icon className="hidden h-4 w-4 sm:block" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
};

export default AdminNav;
