import { Component, computed, inject, signal } from '@angular/core';
import { Api, Schedule, SectionRow, Session, TranscriptRow, errorMessage } from '../api';

@Component({
  selector: 'app-sections',
  template: `
    <h1>Sections · Fall 2026</h1>
    @if (isStudent()) {
      <p class="hint">Press <strong>Enroll</strong> on a row. The box below the title tells you what happened,
        and <strong>Your record</strong> on the right updates straight away.</p>
    }

    @if (message(); as m) {
      <div class="result" [class.error]="m.error" role="status">
        <span class="icon" aria-hidden="true">{{ m.error ? '✕' : '✓' }}</span>
        <div>
          <div class="result-head">{{ m.error ? 'Not done' : 'Done' }} · {{ m.sectionId }} <span class="muted">at {{ m.at }}</span></div>
          <p data-testid="message">{{ m.text }}</p>
        </div>
      </div>
    }

    <div class="layout" [class.with-panel]="isStudent()">
      <section>
        <label for="filter">Filter</label>
        <input id="filter" placeholder="Course code or title, for example CS101" (input)="filter.set($any($event.target).value)" />
        <span class="muted count">{{ visible().length }} of {{ rows().length }} sections</span>
        <button class="link-dark small" (click)="showAll.set(!showAll())" data-testid="show-all">{{ showAll() ? 'Show the 5 workshop sections' : 'Show all sections' }}</button>
        <table>
          <thead>
            <tr>
              <th>Section</th><th>Course</th><th>Credits</th><th>Instructor</th><th>Meets</th><th>Seats left</th><th>Waitlist</th><th>Prerequisite</th>
              @if (isStudent()) { <th>You</th> }
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (s of visible(); track s.id) {
              <tr [attr.data-testid]="'row-' + s.id" [class.mine]="mine(s.id)" [class.full]="s.seatsLeft <= 0">
                <td><strong>{{ s.id }}</strong></td>
                <td>{{ s.title }}</td>
                <td>{{ s.credits }}</td>
                <td>{{ s.instructor }}</td>
                <td>{{ s.days }} {{ s.start }}–{{ s.end }}</td>
                <td data-testid="seats">{{ s.seatsLeft }} / {{ s.capacity }}<span class="bar" [class.full]="s.seatsLeft <= 0" [class.warn]="fill(s) >= 90"><i [style.width.%]="fill(s)"></i></span></td>
                <td>{{ s.waitlisted }}</td>
                <td>
                  @if (s.prerequisite; as p) {
                    {{ p }}
                    @if (isStudent()) {
                      <div class="small muted" [attr.data-testid]="'prereq-' + s.id">your grade: {{ gradeFor(p) ?? 'none on file' }}</div>
                    }
                  } @else { — }
                </td>
                @if (isStudent()) {
                  <td [attr.data-testid]="'you-' + s.id">
                    @if (mine(s.id); as m) {
                      <span class="pill" [class.wait]="m.status === 'Waitlisted'">{{ m.status }}@if (m.waitlistPosition) { #{{ m.waitlistPosition }} }</span>
                    } @else { <span class="muted">—</span> }
                  </td>
                }
                <td>
                  @if (isStudent() && !mine(s.id)) {
                    <button (click)="enroll(s)" [attr.data-testid]="'enroll-' + s.id">Enroll</button>
                    @if (s.seatsLeft <= 0) {
                      <button class="secondary" (click)="waitlist(s)" [attr.data-testid]="'waitlist-' + s.id">Join waitlist</button>
                    }
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="10" class="muted">No section matches "{{ filter() }}".</td></tr>
            }
          </tbody>
        </table>
      </section>

      @if (isStudent()) {
        <aside class="panel" data-testid="my-record">
          <h2>Your record</h2>
          <p class="small muted">Signed in as <strong>{{ me()?.id }}</strong> · {{ me()?.name }}</p>

          <h3>This term</h3>
          <p class="small">Enrolled credits: <strong data-testid="panel-credits">{{ schedule()?.totalCredits ?? 0 }}</strong> of 18</p>
          <ul class="plain">
            @for (i of schedule()?.items ?? []; track i.sectionId) {
              <li [attr.data-testid]="'panel-item-' + i.sectionId">
                <strong>{{ i.sectionId }}</strong> {{ i.title }}
                <span class="pill" [class.wait]="i.status === 'Waitlisted'">{{ i.status }}@if (i.waitlistPosition) { #{{ i.waitlistPosition }} }</span>
              </li>
            } @empty { <li class="muted">Nothing yet this term.</li> }
          </ul>

          <h3>Courses already completed</h3>
          <ul class="plain">
            @for (t of transcript(); track t.courseCode) {
              <li [attr.data-testid]="'grade-' + t.courseCode"><strong>{{ t.courseCode }}</strong> {{ t.title }} <span class="grade">{{ t.grade }}</span></li>
            } @empty { <li class="muted">No completed courses on file.</li> }
          </ul>
          <p class="small muted">Read-only. Grades come from the seed data in docs/test-data.md.</p>
        </aside>
      }
    </div>
  `,
})
export class Sections {
  private api = inject(Api);
  private session = inject(Session);
  protected rows = signal<SectionRow[]>([]);
  protected filter = signal('');
  protected message = signal<{ text: string; error: boolean; sectionId: string; at: string } | null>(null);
  protected schedule = signal<Schedule | null>(null);
  protected transcript = signal<TranscriptRow[]>([]);
  protected me = computed(() => this.session.user());
  protected isStudent = computed(() => this.session.user()?.role === 'Student');
  // The five sections the workshop uses. "Show all sections" or typing a filter shows the rest.
  protected static readonly WORKSHOP = ['CS101-01', 'ART105-01', 'CS201-01', 'HIST110-01', 'MUS100-01'];
  protected showAll = signal(false);
  protected visible = computed(() => {
    const f = this.filter().toLowerCase();
    if (f) return this.rows().filter(r => r.id.toLowerCase().includes(f) || r.title.toLowerCase().includes(f));
    return this.showAll() ? this.rows() : this.rows().filter(r => Sections.WORKSHOP.includes(r.id));
  });

  // ponytail: display only; the rules themselves live in the API
  protected fill(s: SectionRow) { return Math.max(0, Math.min(100, ((s.capacity - s.seatsLeft) / s.capacity) * 100)); }

  constructor() { this.load(); }

  load() {
    this.api.sections().subscribe(r => this.rows.set(r));
    const u = this.session.user();
    if (u?.role === 'Student') {
      this.api.schedule(u.id).subscribe({ next: s => this.schedule.set(s), error: () => this.schedule.set(null) });
      this.api.transcript().subscribe({ next: t => this.transcript.set(t), error: () => this.transcript.set([]) });
    }
  }

  mine(sectionId: string) {
    return this.schedule()?.items.find(i => i.sectionId === sectionId) ?? null;
  }

  gradeFor(courseCode: string) {
    return this.transcript().find(t => t.courseCode === courseCode)?.grade ?? null;
  }

  private show(sectionId: string, text: string, error: boolean) {
    const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    this.message.set({ text, error, sectionId, at });
  }

  enroll(s: SectionRow) {
    this.api.enroll(s.id).subscribe({
      next: r => { this.show(s.id, r.message, false); this.load(); },
      error: e => {
        const text = errorMessage(e);
        this.show(s.id, text === 'Section is full' ? 'Section is full. You can join the waitlist.' : text, true);
        this.load();
      },
    });
  }

  waitlist(s: SectionRow) {
    this.api.waitlist(s.id).subscribe({
      next: r => { this.show(s.id, `${r.message}. Your position: ${r.position}`, false); this.load(); },
      error: e => this.show(s.id, errorMessage(e), true),
    });
  }
}
