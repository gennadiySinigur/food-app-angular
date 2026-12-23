/**
 * TheMealDB's cuisine data is uneven: list.php?a=list returns ~190 demonyms, most
 * with no recipes, and recipes name their cuisine either as a demonym ("Italian")
 * or as a country ("France"). filter.php only finds recipes under one of the two.
 *
 * CUISINES holds the value filter.php actually answers to for each cuisine that has
 * recipes. These values are also the keys of the `areas` dictionaries.
 */
export const CUISINES = [
  'Algerian',
  'Argentina',
  'Australian',
  'British',
  'Canadian',
  'Chinese',
  'Croatian',
  'Egyptian',
  'Filipino',
  'France',
  'Greek',
  'India',
  'Irish',
  'Italian',
  'Jamaican',
  'Japanese',
  'Kenyan',
  'Malaysian',
  'Mexican',
  'Moroccan',
  'Netherlands',
  'Norway',
  'Polish',
  'Portuguese',
  'Russian',
  'Saudi Arabian',
  'Slovakia',
  'Spanish',
  'Syrian',
  'Thai',
  'Tunisian',
  'Turkish',
  'Ukrainian',
  'United States',
  'Uruguayan',
  'Venezuela',
  'Vietnamese',
] as const;

export type Cuisine = (typeof CUISINES)[number];

/** Other spellings recipes use for a cuisine in CUISINES. */
const ALIASES: Record<string, Cuisine> = {
  american: 'United States',
  argentine: 'Argentina',
  argentinian: 'Argentina',
  dutch: 'Netherlands',
  french: 'France',
  indian: 'India',
  italy: 'Italian',
  norwegian: 'Norway',
  slovak: 'Slovakia',
  slovakian: 'Slovakia',
  'united kingdom': 'British',
  venezuelan: 'Venezuela',
  venezulan: 'Venezuela',
};

const BY_LOWER = new Map<string, Cuisine>(
  CUISINES.map((c) => [c.toLowerCase(), c]),
);

/**
 * The CUISINES key for a strArea value or an area URL parameter. A value we
 * don't know is kept as it is; an empty one, or "Unknown", becomes null.
 */
export function canonicalArea(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.toLowerCase() === 'unknown') {
    return null;
  }
  const lower = trimmed.toLowerCase();
  return BY_LOWER.get(lower) ?? ALIASES[lower] ?? trimmed;
}
