import { Component, inject, signal } from '@angular/core';
import { QaApi, Quiz, QuizMark, QuizScore, saveName, savedName } from '../qa-api';
import { errorMessage } from '../api';

@Component({
  selector: 'app-quiz',
  template: `
    <h1>Quiz: do you know what Claude wrote?</h1>
    <p class="hint">Before you complete a bug's PR, answer the two questions about your fix. They were written from your own change,
      so read your diff first. Your lead sees the scores below.</p>
    <label for="dev">Your name</label>
    <input id="dev" data-testid="quiz-name" [value]="name()" (input)="setName($any($event.target).value)" placeholder="for example Arun" />

    @for (z of quizzes(); track z.bugId) {
      <section class="case" [attr.data-testid]="'quiz-' + z.bugId">
        <div class="case-head"><strong>Bug {{ z.bugId }}</strong> · {{ z.title }} <span class="muted">· fix by {{ z.author || 'unknown' }}</span></div>
        @for (q of z.questions; track $index; let qi = $index) {
          <p><b>{{ qi + 1 }}. {{ q.q }}</b></p>
          @for (o of q.options; track $index; let oi = $index) {
            <label class="opt"><input type="radio" [name]="'q-' + z.bugId + '-' + qi" (change)="pick(z, qi, oi)" /> {{ o }}</label>
          }
          @if (marks()[z.bugId]?.[qi]; as m) {
            <p class="small" [class.okline]="m.ok" [class.badline]="!m.ok">{{ m.ok ? 'Right.' : 'Not quite.' }} {{ m.why }}</p>
          }
        }
        <button (click)="submit(z)" [attr.data-testid]="'quiz-submit-' + z.bugId">Submit answers</button>
      </section>
    } @empty {
      <p class="muted">No quizzes yet. The developer plugin writes one to <code>qa/quiz/BUG-&lt;id&gt;.json</code> after each fix.</p>
    }

    @if (message(); as m) { <div class="result" [class.error]="m.error"><span class="icon">{{ m.error ? '✕' : '✓' }}</span><div><p>{{ m.text }}</p></div></div> }

    <h2>Scores</h2>
    <table class="compact">
      <thead><tr><th>Bug</th><th>Developer</th><th>Score</th><th>When</th></tr></thead>
      <tbody>
        @for (r of results(); track $index) { <tr><td>{{ r.bugId }}</td><td>{{ r.developer }}</td><td>{{ r.score }} / {{ r.of }}</td><td class="muted">{{ r.at.slice(11, 16) }}</td></tr> }
        @empty { <tr><td colspan="4" class="muted">No answers yet.</td></tr> }
      </tbody>
    </table>
  `,
})
export class QuizPage {
  private api = inject(QaApi);
  protected quizzes = signal<Quiz[]>([]);
  protected results = signal<QuizScore[]>([]);
  protected marks = signal<Record<string, QuizMark[]>>({});
  protected name = signal(savedName());
  protected message = signal<{ text: string; error: boolean } | null>(null);
  private chosen: Record<string, number[]> = {};

  constructor() { this.load(); }
  load() {
    this.api.quizzes().subscribe({ next: q => this.quizzes.set(q), error: () => this.quizzes.set([]) });
    this.api.quizResults().subscribe({ next: r => this.results.set(r), error: () => this.results.set([]) });
  }
  setName(n: string) { this.name.set(n); saveName(n); }
  pick(z: Quiz, qi: number, oi: number) { (this.chosen[z.bugId] ??= [])[qi] = oi; }

  submit(z: Quiz) {
    if (!this.name()) { this.message.set({ text: 'Type your name first.', error: true }); return; }
    const answers = this.chosen[z.bugId] ?? [];
    if (z.questions.some((_, i) => answers[i] === undefined)) { this.message.set({ text: 'Answer every question first.', error: true }); return; }
    this.api.answer(z.bugId, this.name(), answers).subscribe({
      next: r => {
        this.marks.update(m => ({ ...m, [z.bugId]: r.marks }));
        this.message.set({ text: `Bug ${z.bugId}: ${r.score} of ${r.of}. ${r.score === r.of ? 'Complete the PR with a clear comment.' : 'Read your diff again before you complete the PR.'}`, error: r.score !== r.of });
        this.load();
      },
      error: e => this.message.set({ text: errorMessage(e), error: true }),
    });
  }
}
