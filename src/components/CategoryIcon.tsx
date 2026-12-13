import { Armchair, Coffee, HeartPulse, Palette, Scale, Shirt, Sparkles, Tag, Wrench, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { Armchair, Coffee, HeartPulse, Palette, Scale, Shirt, Sparkles, Wrench };

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Tag;
  return <Icon className={className} aria-hidden />;
}
