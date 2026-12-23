import { ChangeDetectionStrategy, Component } from '@angular/core';

import { AppShell } from './layout/app-shell';

@Component({
  selector: 'app-root',
  imports: [AppShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<zk-app-shell />',
})
export class App {}
