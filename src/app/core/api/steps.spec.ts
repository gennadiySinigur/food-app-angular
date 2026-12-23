import { splitSteps } from './steps';

describe('splitSteps', () => {
  it('splits lines and drops STEP headings and number prefixes', () => {
    const text =
      'STEP 1\r\nPreheat the oven.\r\n\r\nSTEP 2\r\n2. Mix the flour.\n3) Bake for 30 minutes.';
    expect(splitSteps(text)).toEqual([
      'Preheat the oven.',
      'Mix the flour.',
      'Bake for 30 minutes.',
    ]);
  });

  it('splits one long paragraph into sentences', () => {
    const sentence =
      'Cook the onions slowly until soft and golden, stirring now and then. ';
    const text = sentence.repeat(8).trim();
    const steps = splitSteps(text);
    expect(steps.length).toBe(8);
    expect(steps[0]).toBe(sentence.trim());
  });

  it('keeps short paragraphs whole', () => {
    expect(splitSteps('Boil water. Add pasta.')).toEqual([
      'Boil water. Add pasta.',
    ]);
  });

  it('handles missing instructions', () => {
    expect(splitSteps(null)).toEqual([]);
    expect(splitSteps('')).toEqual([]);
  });
});
