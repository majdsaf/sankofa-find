import "./load-env";
import { getDb } from "./index";
import { seedDatabase } from "./seed-data";

async function main(): Promise<void> {
  const summary = await seedDatabase(getDb());
  console.log(`Seeded ${summary.categories} categories and ${summary.businesses} sample businesses.`);
  console.log("These listings are fictional placeholders tagged 'sample-listing'. Remove them before launch:");
  console.log("  DELETE FROM businesses WHERE 'sample-listing' = ANY(tags);");
}

main().catch((error: unknown) => {
  console.error("Seeding failed:", error);
  process.exit(1);
});
