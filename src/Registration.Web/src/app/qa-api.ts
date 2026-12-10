import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

// Talks to the QA helper (tools/qa-server, port 5090), reached through /qa-api.
export interface QaBug { mode: 'ado' | 'local'; bugId: number | string; bugUrl?: string; branch?: string; prId?: number; prUrl?: string; file?: string; note?: string; }
export interface QaResult { status?: 'Pass' | 'Fail'; comment?: string; tester?: string; at?: string; bug?: QaBug; }
export interface QaCase {
  id: string; story: string; title: string; testData: string; steps: string[]; expected: string;
  result: QaResult | null; plugin: { status: 'Pass' | 'Fail'; note?: string } | null;
}
export interface QaStatus { mode: 'ado' | 'local'; orgUrl: string; project: string; repository: string; baseBranch: string; }
export interface QuizQ { q: string; options: string[]; }
export interface Quiz { bugId: number | string; title: string; author: string; questions: QuizQ[]; }
export interface QuizMark { q: string; chosen: number; correct: number; ok: boolean; why: string; }
export interface QuizScore { bugId: number | string; developer: string; score: number; of: number; at: string; }

const NAME_KEY = 'ace.qaName';
export function savedName(): string { try { return localStorage.getItem(NAME_KEY) ?? ''; } catch { return ''; } }
export function saveName(n: string) { try { localStorage.setItem(NAME_KEY, n); } catch { /* private window */ } }

@Injectable({ providedIn: 'root' })
export class QaApi {
  private http = inject(HttpClient);
  status() { return this.http.get<QaStatus>('/qa-api/status'); }
  cases() { return this.http.get<QaCase[]>('/qa-api/cases'); }
  record(caseId: string, status: 'Pass' | 'Fail', comment: string, tester: string) {
    return this.http.post<QaResult>('/qa-api/results', { caseId, status, comment, tester });
  }
  addCase(c: { story: string; title: string; testData: string; steps: string; expected: string; tester: string }) { return this.http.post<QaCase>('/qa-api/cases', c); }
  reset() { return this.http.post<{ message: string }>('/qa-api/reset', {}); }
  createBug(caseId: string, comment: string, tester: string) { return this.http.post<QaBug>('/qa-api/bugs', { caseId, comment, tester }); }
  quizzes() { return this.http.get<Quiz[]>('/qa-api/quiz'); }
  answer(bugId: number | string, developer: string, answers: number[]) {
    return this.http.post<{ score: number; of: number; marks: QuizMark[] }>('/qa-api/quiz/answer', { bugId, developer, answers });
  }
  quizResults() { return this.http.get<QuizScore[]>('/qa-api/quiz/results'); }
}
