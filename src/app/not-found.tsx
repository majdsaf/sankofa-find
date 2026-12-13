import Link from "next/link";
import { buttonStyles } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-24 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold">We could not find that page.</h1>
      <p className="font-serif text-lg text-ink/75">
        The listing may have been renamed or removed after a review. Search the directory to find what you were after.
      </p>
      <Link href="/explore" className={buttonStyles("primary")}>
        Explore the directory
      </Link>
    </div>
  );
}
