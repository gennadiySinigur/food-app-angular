import { mealImageLoader } from './meal-image-loader';

const photo = 'https://www.themealdb.com/images/media/meals/abc123.jpg';

describe('mealImageLoader', () => {
  it('picks the smallest TheMealDB size that is wide enough', () => {
    expect(mealImageLoader({ src: photo, width: 100 })).toBe(photo + '/small');
    expect(mealImageLoader({ src: photo, width: 150 })).toBe(photo + '/small');
    expect(mealImageLoader({ src: photo, width: 300 })).toBe(photo + '/medium');
    expect(mealImageLoader({ src: photo, width: 500 })).toBe(photo + '/large');
    expect(mealImageLoader({ src: photo, width: 700 })).toBe(photo);
    expect(mealImageLoader({ src: photo, width: 1400 })).toBe(photo);
  });

  it('leaves the original without a width and other addresses untouched', () => {
    expect(mealImageLoader({ src: photo })).toBe(photo);
    const other = 'https://example.com/pie.jpg';
    expect(mealImageLoader({ src: other, width: 150 })).toBe(other);
  });
});
