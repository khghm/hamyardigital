import { slugify } from "@/lib/slug";

type SlugDelegate = {
  findUnique(args: { where: { slug: string }; select: { id: true } }): Promise<{ id: string } | null>;
};

/** Build a unique, readable slug for any model with a unique `slug` column. */
export async function uniqueSlugFor(
  delegate: SlugDelegate,
  desired: string | null | undefined,
  title: string,
  excludeId?: string,
): Promise<string> {
  const base = (desired && desired.trim()) || slugify(title);
  let slug = base;
  let i = 2;
  for (;;) {
    const existing = await delegate.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === excludeId) return slug;
    slug = `${base}-${i++}`;
    if (i > 500) throw new Error("Could not build a unique slug");
  }
}

export function parseOptionalDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
