import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const site = read("src/lib/site-data.ts");
const detail = read("src/app/(institutional)/passeios/[slug]/page.tsx");
const reservations = read("src/lib/reservations/create-reservation.ts");
const region = (s, start, end) => s.slice(s.indexOf(start), end ? s.indexOf(end, s.indexOf(start) + start.length) : undefined);

test("package card mapper and list do not run capacity or reservation expiry", () => {
  const section = region(site, "function toPackagePublicListItem", "const findPublicPackageBySlug");
  assert.match(section, /prisma\.package\.findMany/);
  assert.match(section, /rows\.map\(toPackagePublicListItem\)/);
  assert.doesNotMatch(section, /getPackageRemainingCapacity\(|expireStalePendingReservations\(|prisma\.reservation/);
  assert.match(section, /isActive: true/);
});

test("metadata uses the read-only package lookup, not capacity calculation", () => {
  const section = region(site, "export async function getPackageMetadataBySlugForPublic", "export async function getPackageBySlugForPublic");
  assert.match(section, /findPublicPackageBySlug\(slug\)/);
  assert.doesNotMatch(section, /getPackageRemainingCapacity|expireStalePendingReservations/);
  const metadata = region(detail, "export async function generateMetadata", "export default async function");
  assert.match(metadata, /getPackageMetadataBySlugForPublic\(slug\)/);
  assert.doesNotMatch(metadata, /getPackageBySlugForPublic\(slug\)/);
});

test("reservation form still receives live capacity; checkout and expiry guards remain unchanged", () => {
  const section = region(site, "export async function getPackageBySlugForPublic");
  assert.match(section, /await getPackageRemainingCapacity\(p\.id\)/);
  assert.match(section, /remainingPlaces/);
  assert.match(detail, /remainingPlaces=\{pkg\.remainingPlaces\}/);
  assert.match(reservations, /await expireStalePendingReservations\(tx, \{ packageId \}\)/);
  assert.match(reservations, /tx\.reservation\.aggregate/);
});

test("settings, menu and package lookup use request-scoped React cache only", () => {
  assert.match(site, /import \{ cache \} from "react"/);
  assert.match(site, /getMenuItems = cache\(/);
  assert.match(site, /getSiteSettings = cache\(/);
  assert.match(site, /findPublicPackageBySlug = cache\(/);
  assert.doesNotMatch(site, /unstable_cache|revalidate\s*=/);
});
