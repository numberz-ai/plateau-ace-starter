import { Routes } from '@angular/router';
import { SignIn } from './pages/signin';
import { Sections } from './pages/sections';
import { Schedule } from './pages/schedule';
import { Audit } from './pages/audit';
import { Tools } from './pages/tools';
import { Qa } from './pages/qa';
import { QuizPage } from './pages/quiz';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'signin' },
  { path: 'signin', component: SignIn },
  { path: 'sections', component: Sections },
  { path: 'schedule', component: Schedule },
  { path: 'students/:id', component: Schedule },
  { path: 'audit', component: Audit },
  { path: 'tools', component: Tools },
  { path: 'qa', component: Qa },
  { path: 'quiz', component: QuizPage },
  { path: '**', redirectTo: 'signin' },
];
