import { TestBed } from '@angular/core/testing';

import { ConfirmService } from './dialog';

function buttons(): HTMLButtonElement[] {
  return Array.from(
    document.querySelectorAll<HTMLButtonElement>('zk-confirm-dialog button'),
  );
}

async function flush(): Promise<void> {
  TestBed.tick();
  await new Promise((resolve) => setTimeout(resolve));
}

describe('ConfirmService', () => {
  afterEach(() =>
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((el) => (el.innerHTML = '')),
  );

  it('resolves true on confirm and false on cancel', async () => {
    const service = TestBed.inject(ConfirmService);

    const first = service.confirm({
      title: 'Delete A?',
      confirmLabel: 'Delete',
      danger: true,
    });
    await flush();
    expect(
      document.querySelector('zk-confirm-dialog h2')?.textContent,
    ).toContain('Delete A?');
    buttons()[0].click(); // Cancel
    expect(await first).toBe(false);

    const second = service.confirm({
      title: 'Delete B?',
      confirmLabel: 'Delete',
      danger: true,
    });
    await flush();
    buttons()[1].click(); // Delete
    expect(await second).toBe(true);
  });

  it('labels the dialog with its title', async () => {
    const service = TestBed.inject(ConfirmService);
    const answer = service.confirm({
      title: 'Remove?',
      confirmLabel: 'Remove',
    });
    await flush();
    const dialog = document.querySelector('[role="alertdialog"]');
    const title = document.querySelector('zk-confirm-dialog h2');
    expect(dialog?.getAttribute('aria-labelledby')).toBe(title?.id);
    buttons()[0].click();
    expect(await answer).toBe(false);
  });
});
