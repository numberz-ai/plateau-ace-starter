import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';

export interface User { id: string; name: string; role: 'Student' | 'Advisor' | 'Registrar'; }

export interface SectionRow {
  id: string; courseCode: string; title: string; credits: number; instructor: string; days: string;
  start: string; end: string; capacity: number; enrolled: number; seatsLeft: number; waitlisted: number;
  prerequisite: string | null;
}

export interface ScheduleItem {
  sectionId: string; courseCode: string; title: string; credits: number; days: string;
  start: string; end: string; status: 'Enrolled' | 'Waitlisted'; waitlistPosition: number | null;
}

export interface Schedule { studentId: string; name: string; totalCredits: number; items: ScheduleItem[]; }

export interface AuditRow { id: number; atUtc: string; actorId: string; action: string; sectionId: string; outcome: string; }

/** A course the signed-in student has already finished, with the grade. Read-only. */
export interface TranscriptRow { courseCode: string; title: string; grade: string; }

const USER_KEY = 'ace.userId';

/** Adds the signed-in workshop user to every API call. */
export const userInterceptor: HttpInterceptorFn = (req, next) => {
  const id = localStorage.getItem(USER_KEY);
  return next(id ? req.clone({ setHeaders: { 'X-User-Id': id } }) : req);
};

@Injectable({ providedIn: 'root' })
export class Session {
  readonly user = signal<User | null>(null);

  constructor() {
    const raw = localStorage.getItem(USER_KEY + '.user');
    if (raw) this.user.set(JSON.parse(raw));
  }

  signIn(user: User) {
    localStorage.setItem(USER_KEY, user.id);
    localStorage.setItem(USER_KEY + '.user', JSON.stringify(user));
    this.user.set(user);
  }

  signOut() {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(USER_KEY + '.user');
    this.user.set(null);
  }
}

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);

  users(): Observable<User[]> { return this.http.get<User[]>('/api/users'); }
  sections(): Observable<SectionRow[]> { return this.http.get<SectionRow[]>('/api/sections'); }
  term(): Observable<{ id: string; name: string; dropDeadline: string }> { return this.http.get<any>('/api/terms/current'); }
  enroll(sectionId: string) { return this.http.post<{ status: string; message: string }>('/api/enrollments', { sectionId }); }
  waitlist(sectionId: string) { return this.http.post<{ status: string; position: number; message: string }>('/api/waitlist', { sectionId }); }
  drop(sectionId: string) { return this.http.post<{ message: string }>(`/api/enrollments/${sectionId}/drop`, {}); }
  schedule(studentId: string): Observable<Schedule> { return this.http.get<Schedule>(`/api/students/${studentId}/schedule`); }
  notices(): Observable<{ text: string; atUtc: string }[]> { return this.http.get<any>('/api/me/notices'); }
  audit(): Observable<AuditRow[]> { return this.http.get<AuditRow[]>('/api/audit'); }
  clock(): Observable<{ now: string }> { return this.http.get<{ now: string }>('/api/admin/clock'); }
  setClock(now: string) { return this.http.put<{ now: string }>('/api/admin/clock', { now }); }
  transcript(): Observable<TranscriptRow[]> { return this.http.get<TranscriptRow[]>('/api/me/transcript'); }
  reset() { return this.http.post<{ message: string }>('/api/admin/reset', {}); }
}

/** Pulls the API's { message } out of an error response. */
export function errorMessage(err: any): string {
  return err?.error?.message ?? (err?.status === 404 ? 'Not found' : `Request failed (${err?.status ?? 'network'})`);
}
