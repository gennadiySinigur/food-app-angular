import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';

import { I18nService } from './i18n.service';
import { TranslatedTitleStrategy, pageTitle } from './title-strategy';

@Component({ template: '' })
class NamedPage {
  readonly name = signal<string | null>(null);
  private readonly tabTitle = pageTitle(() => this.name());
}

describe('pageTitle', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.inject(I18nService).setLanguage('en');
  });

  it('uses the page name once it is known, and drops it when the page goes', () => {
    const strategy = TestBed.inject(TranslatedTitleStrategy);
    const title = TestBed.inject(Title);
    strategy.updateTitle({
      root: { data: {}, children: [] },
    } as never);
    const fixture = TestBed.createComponent(NamedPage);
    TestBed.tick();
    expect(title.getTitle()).toBe('Zest Kitchen');

    fixture.componentInstance.name.set('Shakshuka');
    TestBed.tick();
    expect(title.getTitle()).toBe('Shakshuka · Zest Kitchen');

    fixture.destroy();
    TestBed.tick();
    expect(title.getTitle()).toBe('Zest Kitchen');
  });
});
