import { Component, inject, signal } from '@angular/core';
import { Api, errorMessage } from '../api';
import { QaApi } from '../qa-api';

@Component({
  selector: 'app-tools',
  template: `
    <h1>Workshop tools</h1>
    <p class="muted">For testing only. These change the app for everyone on this laptop.</p>
    <h2>Clock</h2>
    <p>The app thinks it is now: <strong data-testid="clock">{{ now() }}</strong></p>
    <label for="now">Set the clock (ISO date and time with offset, for example 2026-09-18T20:00:00-04:00)</label>
    <input id="now" data-testid="clock-input" [value]="now()" (change)="draft.set($any($event.target).value)" />
    <button (click)="setClock()" data-testid="clock-set">Set clock</button>
    <h2>Data</h2>
    <button class="secondary" (click)="reset()" data-testid="reset">Reset all data to the seed</button>
    @if (message(); as m) { <p class="banner">{{ m }}</p> }
  `,
})
export class Tools {
  private api = inject(Api);
  private qa = inject(QaApi);
  protected now = signal('');
  protected draft = signal('');
  protected message = signal<string | null>(null);

  constructor() { this.api.clock().subscribe(c => this.now.set(c.now)); }

  setClock() {
    this.api.setClock(this.draft() || this.now()).subscribe({
      next: c => { this.now.set(c.now); this.message.set('Clock set'); },
      error: e => this.message.set(errorMessage(e)),
    });
  }

  reset() {
    this.api.reset().subscribe(r => {
      this.message.set(r.message);
      this.api.clock().subscribe(c => this.now.set(c.now));
      // Also clear the QA page's results and saved bug files. The QA helper may not be running: that is fine.
      this.qa.reset().subscribe({ next: q => this.message.set(`${r.message} ${q.message}.`), error: () => {} });
    });
  }
}
