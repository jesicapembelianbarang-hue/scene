"use client";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Bell, User } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Header() {
  return (
    <header className="flex items-center justify-between h-14 px-6 border-b bg-card">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold">Video Text Remover</h1>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm">
          <Bell size={16} />
        </Button>
        <Button variant="ghost" size="sm">
          <User size={16} />
        </Button>
        <ThemeToggle />
      </div>
    </header>
  );
}
