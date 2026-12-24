import { IMAGE_CONFIG, IMAGE_LOADER, ImageLoaderConfig } from '@angular/common';
import { Provider } from '@angular/core';

/**
 * TheMealDB serves each photo in four sizes: add /small (150px), /medium
 * (350px) or /large (500px) to the address, or leave it as is for 700px.
 */
const MEAL_DB_SIZES = [
  { width: 150, suffix: '/small' },
  { width: 350, suffix: '/medium' },
  { width: 500, suffix: '/large' },
  { width: 700, suffix: '' },
] as const;

const MEAL_DB_PHOTO =
  /^https:\/\/www\.themealdb\.com\/images\/media\/meals\/[^/]+\.(jpe?g|png)$/i;

/** The smallest TheMealDB size at least as wide as asked; other addresses stay as they are. */
export function mealImageLoader({ src, width }: ImageLoaderConfig): string {
  if (!width || !MEAL_DB_PHOTO.test(src)) {
    return src;
  }
  const size =
    MEAL_DB_SIZES.find((s) => s.width >= width) ??
    MEAL_DB_SIZES[MEAL_DB_SIZES.length - 1];
  return src + size.suffix;
}

/**
 * Lets NgOptimizedImage build a srcset from TheMealDB's sizes, so a phone
 * downloads a 350px card photo instead of the 700px original.
 */
export function provideMealImages(): Provider[] {
  return [
    { provide: IMAGE_LOADER, useValue: mealImageLoader },
    {
      provide: IMAGE_CONFIG,
      useValue: { breakpoints: MEAL_DB_SIZES.map((s) => s.width) },
    },
  ];
}
