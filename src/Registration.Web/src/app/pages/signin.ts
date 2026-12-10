import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api, Session, User } from '../api';

@Component({
  selector: 'app-signin',
  template: `
    <div class="card">
    <h1>Sign in</h1>
    <p class="muted">Workshop sign-in: pick a test user. There are no passwords, and all data is made up.</p>
    <label for="user">User</label>
    <select id="user" data-testid="user-select" (change)="pick($any($event.target).value)">
      <option value="">Choose a user…</option>
      @for (group of groups(); track group.role) {
        <optgroup [label]="group.role">
          @for (u of group.users; track u.id) {
            <option [value]="u.id">{{ u.id }} · {{ u.name }}</option>
          }
        </optgroup>
      }
    </select>
    <button data-testid="signin" [disabled]="!chosen()" (click)="go()">Sign in</button>
    @if (chosen(); as c) {
      <p class="hint">You will sign in as <strong>{{ c.id }} · {{ c.name }}</strong> ({{ c.role }}).</p>
    }
    </div>

    <h2>Students worth knowing</h2>
    <p class="muted">The same list as docs/test-data.md. After you sign in, the Sections page shows your own record on the right.</p>
    <table class="compact">
      <thead><tr><th>Student</th><th>Holds at the start (Enrolled unless marked)</th><th>Completed courses</th></tr></thead>
      <tbody>
        @for (r of known; track r[0]) {
          <tr><td><button class="link-dark" (click)="pickAndShow(r[0])">{{ r[0] }}</button></td><td>{{ r[1] }}</td><td>{{ r[2] }}</td></tr>
        }
      </tbody>
    </table>
    <p class="muted small">Advisors: A01 (odd student numbers), A02 (even). Registrar: R01. Workshop tools → Reset puts all of this back.</p>
  `,
})
export class SignIn {
  private api = inject(Api);
  private session = inject(Session);
  private router = inject(Router);
  private users = signal<User[]>([]);
  protected chosen = signal<User | null>(null);
  protected groups = computed(() =>
    (['Student', 'Advisor', 'Registrar'] as const).map(role => ({ role, users: this.users().filter(u => u.role === role) })));

  constructor() {
    this.api.users().subscribe(u => this.users.set(u));
  }

  protected readonly known: [string, string, string][] = [
    ['S1001', 'ENG101-01, MATH101-01 (7 credits)', 'none'],
    ['S1002', 'waitlisted ART105-01', 'CS101 A, MATH101 B+'],
    ['S1003', 'BIO110-02; waitlisted ART105-01', 'none'],
    ['S1004', '5 sections, 15 credits; BIO110-01 Dropped', 'CS101 B-, MATH101 A-'],
    ['S1005', '5 sections, 16 credits', 'none'],
    ['S1007', 'none', 'CS101 C-, MATH101 B'],
    ['S1008', 'none', 'CS101 B, MATH101 C'],
    ['S1009', 'none', 'CS101 F'],
    ['S1040', 'waitlisted ART105-01', 'none'],
  ];

  pickAndShow(id: string) {
    this.pick(id);
    const sel = document.getElementById('user') as HTMLSelectElement | null;
    if (sel) sel.value = id;
  }

  pick(id: string) {
    this.chosen.set(this.users().find(u => u.id === id) ?? null);
  }

  go() {
    const u = this.chosen();
    if (!u) return;
    this.session.signIn(u);
    this.router.navigateByUrl(u.role === 'Registrar' ? '/audit' : u.role === 'Student' ? '/sections' : '/tools');
  }
}
