import { en } from '../i18n/dictionaries/en';
import { CUISINES, canonicalArea } from './areas';

describe('canonicalArea', () => {
  it('maps the spellings recipes use to the value filter.php answers to', () => {
    expect(canonicalArea('French')).toBe('France');
    expect(canonicalArea('American')).toBe('United States');
    expect(canonicalArea('Venezulan')).toBe('Venezuela');
    expect(canonicalArea('Italy')).toBe('Italian');
    expect(canonicalArea('united kingdom')).toBe('British');
    expect(canonicalArea('british')).toBe('British');
  });

  it('turns an empty or unknown cuisine into null and keeps others as they are', () => {
    expect(canonicalArea(null)).toBeNull();
    expect(canonicalArea('')).toBeNull();
    expect(canonicalArea('Unknown')).toBeNull();
    expect(canonicalArea('Martian')).toBe('Martian');
  });

  it('has a dictionary entry for every cuisine', () => {
    expect(Object.keys(en.areas).sort()).toEqual([...CUISINES].sort());
  });
});
