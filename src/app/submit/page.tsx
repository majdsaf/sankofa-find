import type { Metadata } from "next";
import { SubmitForm } from "@/components/SubmitForm";
import { getDb } from "@/db";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Add a Black-owned business",
  description: "Founders and customers can submit a Black-owned product brand or service provider to the Sankofa Find directory.",
};

export default async function SubmitPage() {
  const categories = await getCategories(getDb());

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-12 sm:px-6">
      <header className="space-y-4">
        <h1 className="text-4xl font-extrabold sm:text-5xl">Add a Black-owned business</h1>
        <p className="max-w-prose font-serif text-xl leading-relaxed text-ink/75">
          Founders and customers are both welcome to submit. A moderator reviews every listing, confirms the ownership,
          and checks that the links work before it appears in search.
        </p>
      </header>
      <SubmitForm categories={categories.map((category) => ({ id: category.id, name: category.name, type: category.type }))} />
    </div>
  );
}
