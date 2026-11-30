import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { storeSettings } from "@/db/schema";
import { parseSettings, type StoreSettings } from "@/lib/settings";

/** Store settings for the shop. Cached; saving in Admin → Settings refreshes it (tag "settings"). */
export async function getSettings(): Promise<StoreSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("days");
  return loadSettings();
}

/** Uncached read (checkout charges with this). */
export async function loadSettings(): Promise<StoreSettings> {
  const [row] = await db.select().from(storeSettings).where(eq(storeSettings.id, 1)).limit(1);
  return parseSettings(row?.data);
}
