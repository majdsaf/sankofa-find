import { ArrowLeftRight } from "lucide-react";
import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { buttonStyles } from "./ui";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-ink text-paper">
            <ArrowLeftRight className="h-4 w-4" aria-hidden />
          </span>
          {SITE_NAME}
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/explore?type=product" className="hidden rounded-md px-3 py-2 text-sm font-medium hover:bg-ink/5 sm:block">
            Goods
          </Link>
          <Link href="/explore?type=service" className="hidden rounded-md px-3 py-2 text-sm font-medium hover:bg-ink/5 sm:block">
            Services
          </Link>
          <Link href="/explore" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-ink/5">
            Explore
          </Link>
          <Link href="/submit" className={buttonStyles("secondary", "sm")}>
            Add a business
          </Link>
        </div>
      </nav>
    </header>
  );
}
