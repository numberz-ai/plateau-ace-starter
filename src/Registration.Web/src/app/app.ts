import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Session } from './api';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header>
      <span class="brand">Plateau University · Registration</span>
      @if (user(); as u) {
        <nav>
          <a routerLink="/sections" routerLinkActive="active">Sections</a>
          @if (u.role === 'Student') { <a routerLink="/schedule" routerLinkActive="active">My schedule</a> }
          @if (u.role === 'Registrar') {
            <a routerLink="/students/S1001" routerLinkActive="active">Student schedules</a>
            <a routerLink="/audit" routerLinkActive="active">Audit</a>
          }
          <a routerLink="/tools" routerLinkActive="active">Workshop tools</a>
        </nav>
        <span class="who" data-testid="who">{{ u.id }} · {{ u.name }} <span class="role">{{ u.role }}</span> <button class="link" (click)="signOut()">Sign out</button></span>
      }
      <nav class="qa-nav">
        <a routerLink="/qa" routerLinkActive="active">QA</a>
        <a routerLink="/quiz" routerLinkActive="active">Quiz</a>
      </nav>
    </header>
    <main><router-outlet /></main>
  `,
})
export class App {
  private session = inject(Session);
  private router = inject(Router);
  protected user = computed(() => this.session.user());

  signOut() {
    this.session.signOut();
    this.router.navigateByUrl('/signin');
  }
}
