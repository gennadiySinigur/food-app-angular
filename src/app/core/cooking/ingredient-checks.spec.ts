import { TestBed } from '@angular/core/testing';

import { IngredientChecks } from './ingredient-checks';

describe('IngredientChecks', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  it('ticks and unticks per recipe', () => {
    const checks = TestBed.inject(IngredientChecks);
    checks.toggle('meal:1', 2);
    checks.toggle('meal:1', 0);
    checks.toggle('meal:2', 5);
    checks.toggle('meal:1', 2);

    expect([...checks.checked('meal:1')]).toEqual([0]);
    expect([...checks.checked('meal:2')]).toEqual([5]);
    expect(checks.checked('mine:1').size).toBe(0);
  });

  it('keeps ticks for the tab and clears them on request', () => {
    TestBed.inject(IngredientChecks).toggle('meal:1', 3);

    TestBed.resetTestingModule();
    const again = TestBed.inject(IngredientChecks);
    expect([...again.checked('meal:1')]).toEqual([3]);

    again.clear('meal:1');
    expect(again.checked('meal:1').size).toBe(0);
    expect(sessionStorage.getItem('zk.checks')).toBe('{}');
  });

  it('ignores storage it cannot read', () => {
    sessionStorage.setItem('zk.checks', '{"meal:1":["x"]}');
    expect(TestBed.inject(IngredientChecks).checked('meal:1').size).toBe(0);
  });
});
