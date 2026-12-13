import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-ink/10 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-md space-y-3">
          <p className="font-display text-lg font-extrabold">{SITE_NAME}</p>
          <p className="font-serif text-[15px] leading-relaxed text-ink/70">
            A free directory that points everyday purchases toward Black-owned goods and services. Every listing is
            reviewed by a person before it appears, and links are checked regularly. Found something out of date? Every
            listing has a report button.
          </p>
        </div>
        <nav aria-label="Browse" className="space-y-2 text-sm">
          <p className="font-semibold">Browse</p>
          <ul className="space-y-1.5 text-ink/70">
            <li><Link href="/explore" className="hover:text-ink hover:underline">All listings</Link></li>
            <li><Link href="/explore?type=product" className="hover:text-ink hover:underline">Products &amp; goods</Link></li>
            <li><Link href="/explore?type=service" className="hover:text-ink hover:underline">Services &amp; pros</Link></li>
          </ul>
        </nav>
        <nav aria-label="Contribute" className="space-y-2 text-sm">
          <p className="font-semibold">Contribute</p>
          <ul className="space-y-1.5 text-ink/70">
            <li><Link href="/submit" className="hover:text-ink hover:underline">Add a business</Link></li>
            <li><Link href="/explore?q=Sephora" className="hover:text-ink hover:underline">Try a swap</Link></li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-ink/10 py-5 text-center text-xs text-ink/60">
        &copy; {new Date().getFullYear()} {SITE_NAME}. Brand names are used only to describe what a listing can replace.
      </p>
    </footer>
  );
}
