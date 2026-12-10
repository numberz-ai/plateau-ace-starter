import { Component, computed, inject, signal } from '@angular/core';
import { QaApi, QaCase, QaStatus, saveName, savedName } from '../qa-api';
import { errorMessage } from '../api';

@Component({
  selector: 'app-qa',
  template: `
    <h1>QA: run the regression cases</h1>
    <p class="hint">In the other tab: sign in as <strong>S1007</strong>, then <strong>Workshop tools &rsaquo; Reset</strong> once, and stay signed in.
      Do the cases in order, top to bottom. After each one, write what you saw and click <strong>Pass</strong> or <strong>Fail</strong>.</p>

    <div class="qa-bar">
      <label for="tester">Your name</label>
      <input id="tester" data-testid="qa-name" [value]="name()" (input)="setName($any($event.target).value)" placeholder="for example Priya" />
      @if (status(); as s) {
        <span class="pill" [class.wait]="s.mode !== 'ado'" data-testid="qa-mode">
          {{ s.mode === 'ado' ? 'Azure DevOps: connected (' + s.project + ' / ' + s.repository + ')' : 'Azure DevOps: not connected, bugs are saved as files' }}
        </span>
      } @else { <span class="pill wait">QA helper not running: start the app with run.ps1 or run.sh</span> }
    </div>

    <div class="stats">
      <div><strong>{{ cases().length }}</strong><span>cases</span></div>
      <div><strong>{{ count('Pass') }}</strong><span>passed</span></div>
      <div><strong>{{ count('Fail') }}</strong><span>failed</span></div>
      <div><strong>{{ bugs() }}</strong><span>bugs raised</span></div>
      <div><strong>{{ agree() }}</strong><span>plugin agrees with you</span></div>
    </div>

    @if (message(); as m) {
      <div class="result" [class.error]="m.error" role="status"><span class="icon">{{ m.error ? '✕' : '✓' }}</span><div><p data-testid="qa-message">{{ m.text }}</p></div></div>
    }

    <details class="addcase" data-testid="add-case">
      <summary>+ Add a case you tested by hand</summary>
      <div class="case-body">
        <div>
          <label for="nc-story">Requirement (REG id)</label><input id="nc-story" [value]="nc.story" (input)="nc.story = $any($event.target).value" placeholder="REG-104" />
          <label for="nc-title">What you are checking</label><input id="nc-title" [value]="nc.title" (input)="nc.title = $any($event.target).value" placeholder="Overlapping times are refused" />
          <label for="nc-data">Test data</label><input id="nc-data" [value]="nc.testData" (input)="nc.testData = $any($event.target).value" placeholder="S1001; HIST110-01" />
        </div>
        <div>
          <label for="nc-steps">Steps, one per line</label><textarea id="nc-steps" rows="3" [value]="nc.steps" (input)="nc.steps = $any($event.target).value"></textarea>
          <label for="nc-exp">Expected (from the requirement)</label><input id="nc-exp" [value]="nc.expected" (input)="nc.expected = $any($event.target).value" />
          <button (click)="addCase()" data-testid="add-case-save">Add case</button>
        </div>
      </div>
    </details>

    @for (k of cases(); track k.id) {
      <section class="case" [class.failed]="k.result?.status === 'Fail'" [class.passed]="k.result?.status === 'Pass'" [attr.data-testid]="'case-' + k.id">
        <div class="case-head">
          <strong>{{ k.id }}</strong>&nbsp; <span class="muted">{{ k.story }}</span> · {{ k.title }}
          @if (k.result?.status; as st) { <span class="pill" [class.bad]="st === 'Fail'">{{ st }}</span> }
          @if (k.plugin; as pl) { <span class="pill plugin" [class.bad]="pl.status === 'Fail'" [title]="pl.note ?? ''">Plugin: {{ pl.status }}</span> }
        </div>
        <div class="case-body">
          <div>
            <p class="small"><b>Test data:</b> {{ k.testData }}</p>
            <ol class="small">@for (s of k.steps; track $index) { <li>{{ s }}</li> }</ol>
            <p class="small"><b>Expected:</b> {{ k.expected }}</p>
          </div>
          <div>
            <label [for]="'c-' + k.id">Comment: what did you see?</label>
            <textarea [id]="'c-' + k.id" rows="3" [value]="draft(k)" (input)="drafts[k.id] = $any($event.target).value"></textarea>
            <button class="ok" (click)="mark(k, 'Pass')" [attr.data-testid]="'pass-' + k.id">Pass</button>
            <button class="secondary" (click)="mark(k, 'Fail')" [attr.data-testid]="'fail-' + k.id">Fail</button>
            @if (k.result?.status === 'Fail' && !k.result?.bug) {
              <button class="danger" (click)="bug(k)" [disabled]="busy() === k.id" [attr.data-testid]="'bug-' + k.id">
                {{ busy() === k.id ? 'Creating…' : (status()?.mode === 'ado' ? 'Create bug, branch and PR' : 'Save as bug') }}
              </button>
            }
            @if (k.result?.bug; as b) {
              <div class="bugbox" [attr.data-testid]="'buginfo-' + k.id">
                @if (b.mode === 'ado') {
                  Bug <a [href]="b.bugUrl" target="_blank">{{ b.bugId }}</a> · branch <code>{{ b.branch }}</code> · draft PR <a [href]="b.prUrl" target="_blank">{{ b.prId }}</a>
                } @else { Saved as <code>{{ b.file }}</code> }
              </div>
            }
          </div>
        </div>
      </section>
    } @empty {
      <p class="muted">No cases yet. The QA plugin writes them to <code>qa/regression-cases.json</code>.</p>
    }
  `,
})
export class Qa {
  private api = inject(QaApi);
  protected cases = signal<QaCase[]>([]);
  protected status = signal<QaStatus | null>(null);
  protected name = signal(savedName());
  protected busy = signal<string | null>(null);
  protected message = signal<{ text: string; error: boolean } | null>(null);
  protected drafts: Record<string, string> = {};
  protected count = (s: 'Pass' | 'Fail') => this.cases().filter(k => k.result?.status === s).length;
  protected bugs = computed(() => this.cases().filter(k => k.result?.bug).length);
  protected agree = computed(() => {
    const both = this.cases().filter(k => k.plugin && k.result?.status);
    return both.length ? `${both.filter(k => k.plugin!.status === k.result!.status).length} of ${both.length}` : '—';
  });

  protected nc = { story: '', title: '', testData: '', steps: '', expected: '' };

  constructor() { this.load(); }

  addCase() {
    if (!this.name()) { this.message.set({ text: 'Type your name first.', error: true }); return; }
    this.api.addCase({ ...this.nc, tester: this.name() }).subscribe({
      next: k => { this.message.set({ text: `Added ${k.id}. Now run it and mark Pass or Fail.`, error: false }); this.nc = { story: '', title: '', testData: '', steps: '', expected: '' }; this.load(); },
      error: e => this.message.set({ text: errorMessage(e), error: true }),
    });
  }

  load() {
    this.api.status().subscribe({ next: s => this.status.set(s), error: () => this.status.set(null) });
    this.api.cases().subscribe({ next: c => this.cases.set(c), error: () => this.cases.set([]) });
  }

  setName(n: string) { this.name.set(n); saveName(n); }
  draft(k: QaCase) { return this.drafts[k.id] ?? k.result?.comment ?? ''; }

  mark(k: QaCase, status: 'Pass' | 'Fail') {
    if (!this.name()) { this.message.set({ text: 'Type your name first.', error: true }); return; }
    this.api.record(k.id, status, this.draft(k), this.name()).subscribe({
      next: () => { this.message.set({ text: `${k.id} marked ${status}.`, error: false }); this.load(); },
      error: e => this.message.set({ text: errorMessage(e), error: true }),
    });
  }

  bug(k: QaCase) {
    this.busy.set(k.id);
    this.api.createBug(k.id, this.draft(k), this.name()).subscribe({
      next: b => {
        this.busy.set(null);
        this.message.set({ text: b.mode === 'ado' ? `Bug ${b.bugId} created, with branch ${b.branch} and draft PR ${b.prId}.` : `Saved ${b.file}.`, error: false });
        this.load();
      },
      error: e => { this.busy.set(null); this.message.set({ text: errorMessage(e), error: true }); },
    });
  }
}
