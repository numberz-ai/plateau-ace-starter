import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Api, Schedule as ScheduleData, ScheduleItem, Session, errorMessage } from '../api';

@Component({
  selector: 'app-schedule',
  imports: [DatePipe],
  template: `
    @for (n of notices(); track $index) {
      <p class="banner" data-testid="notice">{{ n.text }} <span class="muted">({{ n.atUtc | date: 'short' }})</span></p>
    }
    @if (isRegistrar()) {
      <label for="sid">Student ID</label>
      <input id="sid" [value]="studentId()" (change)="open($any($event.target).value)" />
    }
    @if (error(); as e) { <p class="banner error" data-testid="message">{{ e }}</p> }
    @if (data(); as d) {
      <h1>{{ d.name }} · {{ d.studentId }}</h1>
      <p>Enrolled credits: <strong data-testid="total-credits">{{ d.totalCredits }}</strong> of 18 · Drop deadline: {{ deadline() }}</p>
      <table>
        <thead><tr><th>Section</th><th>Course</th><th>Credits</th><th>Meets</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (i of d.items; track i.sectionId) {
            <tr [attr.data-testid]="'item-' + i.sectionId">
              <td>{{ i.sectionId }}</td>
              <td>{{ i.title }}</td>
              <td>{{ i.credits }}</td>
              <td>{{ i.days }} {{ i.start }}–{{ i.end }}</td>
              <td>{{ i.status }}@if (i.waitlistPosition) { (#{{ i.waitlistPosition }}) }</td>
              <td>
                @if (isOwn()) {
                  <button class="secondary" (click)="drop(i)" [attr.data-testid]="'drop-' + i.sectionId">Drop</button>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="muted">No sections yet.</td></tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class Schedule {
  private api = inject(Api);
  private session = inject(Session);
  private route = inject(ActivatedRoute);
  protected data = signal<ScheduleData | null>(null);
  protected error = signal<string | null>(null);
  protected notices = signal<{ text: string; atUtc: string }[]>([]);
  protected deadline = signal('');
  protected studentId = signal('');
  protected isRegistrar = computed(() => this.session.user()?.role === 'Registrar');
  protected isOwn = computed(() => this.session.user()?.id === this.studentId());

  constructor() {
    this.api.term().subscribe(t => this.deadline.set(t.dropDeadline));
    if (this.session.user()?.role === 'Student') this.api.notices().subscribe(n => this.notices.set(n));
    this.route.paramMap.subscribe(p => this.open(p.get('id') ?? this.session.user()?.id ?? ''));
  }

  open(id: string) {
    this.studentId.set(id);
    if (!id) return;
    this.api.schedule(id).subscribe({
      next: d => { this.data.set(d); this.error.set(null); },
      error: e => { this.data.set(null); this.error.set(errorMessage(e)); },
    });
  }

  drop(i: ScheduleItem) {
    this.api.drop(i.sectionId).subscribe({
      next: r => { this.error.set(null); this.open(this.studentId()); },
      error: e => this.error.set(errorMessage(e)),
    });
  }
}
