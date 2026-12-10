import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Api, AuditRow, errorMessage } from '../api';

@Component({
  selector: 'app-audit',
  imports: [DatePipe],
  template: `
    <h1>Audit trail</h1>
    <button class="secondary" (click)="load()">Refresh</button>
    @if (error(); as e) { <p class="banner error">{{ e }}</p> }
    <table>
      <thead><tr><th>When (UTC)</th><th>Who</th><th>Action</th><th>Section</th><th>Outcome</th></tr></thead>
      <tbody>
        @for (a of rows(); track a.id) {
          <tr data-testid="audit-row">
            <td>{{ a.atUtc | date: 'yyyy-MM-dd HH:mm' : 'UTC' }}</td>
            <td>{{ a.actorId }}</td><td>{{ a.action }}</td><td>{{ a.sectionId }}</td><td>{{ a.outcome }}</td>
          </tr>
        } @empty {
          <tr><td colspan="5" class="muted">No audit records yet.</td></tr>
        }
      </tbody>
    </table>
  `,
})
export class Audit {
  private api = inject(Api);
  protected rows = signal<AuditRow[]>([]);
  protected error = signal<string | null>(null);

  constructor() { this.load(); }

  load() {
    this.api.audit().subscribe({ next: r => this.rows.set(r), error: e => this.error.set(errorMessage(e)) });
  }
}
