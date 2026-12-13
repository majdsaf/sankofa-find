import { initials } from "@/lib/format";
import { cn } from "./ui";

interface Props {
  name: string;
  logoUrl: string | null;
  size?: "md" | "lg";
}

export function BusinessAvatar({ name, logoUrl, size = "md" }: Props) {
  const box = size === "lg" ? "h-20 w-20 text-2xl" : "h-12 w-12 text-base";
  if (logoUrl) {
    // Plain <img>: logos come from arbitrary hosts and next/image needs paid image resizing on Cloudflare.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt="" loading="lazy" className={cn(box, "shrink-0 rounded-md border border-ink/10 bg-white object-cover")} />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(box, "flex shrink-0 items-center justify-center rounded-md bg-accent/10 font-display font-bold text-accent")}
    >
      {initials(name)}
    </span>
  );
}
