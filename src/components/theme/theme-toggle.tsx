"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "~/components/ui/button";

const cycle = ["light", "dark", "system"] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const current = (theme ?? "system") as (typeof cycle)[number];
  const next = cycle[(cycle.indexOf(current) + 1) % cycle.length] ?? "system";

  if (!mounted) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-9"
        aria-label="Toggle theme"
        disabled
      />
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-9"
      aria-label={`Switch to ${next} theme`}
      onClick={() => setTheme(next)}
    >
      {current === "light" ? (
        <SunIcon />
      ) : current === "dark" ? (
        <MoonIcon />
      ) : (
        <MonitorIcon />
      )}
    </Button>
  );
}
