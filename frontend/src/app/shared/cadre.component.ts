import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { NotificationsService } from '../core/notifications.service';
import { LogoComponent } from './logo.component';

/**
 * Coquille de l'application. Mobile d'abord : une barre fine en haut (logo, cloche) et la navigation en barre d'onglets en bas,
 * à portée du pouce. Dès 768 px, la navigation passe dans la barre du haut.
 */
@Component({
  selector: 'app-cadre',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LogoComponent],
  template: `
    <header class="barre-haut">
      <div class="contenu">
        <a routerLink="/" class="marque" aria-label="OkPost, accueil"><app-logo [taille]="19" /></a>
        <nav class="nav-haut" aria-label="Navigation principale">
          <a routerLink="/" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }">Clients</a>
          @if (!auth.estCollaborateur()) { <a routerLink="/reglages" routerLinkActive="actif">Réglages</a> }
          @if (auth.estSuperAdmin()) { <a routerLink="/admin" routerLinkActive="actif">Administration</a> }
        </nav>
        <span class="espace"></span>
        <a routerLink="/notifications" class="cloche" [attr.aria-label]="'Notifications' + (notifs.nonLues() ? ', ' + notifs.nonLues() + ' non lue(s)' : '')">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" />
          </svg>
          @if (notifs.nonLues()) { <span class="badge">{{ notifs.nonLues() > 9 ? '9+' : notifs.nonLues() }}</span> }
        </a>
        @if (auth.estCollaborateur()) {
          <button class="deconnexion" (click)="auth.deconnexion()">Déconnexion</button>
        } @else {
          <a routerLink="/profil" routerLinkActive="actif" class="profil" aria-label="Mon profil">
            <span class="avatar" aria-hidden="true">{{ (auth.session()?.nom || '?').trim().charAt(0).toUpperCase() }}</span>
            <span class="nom">{{ auth.session()?.nom }}</span>
          </a>
        }
      </div>
    </header>
    @if (auth.estCollaborateur()) {
      <div class="bandeau-collab" role="status">
        <span>Collaboration : tu travailles sur <strong>{{ auth.contexteNom() || 'un client partagé' }}</strong>. Tu n'as accès qu'à ce client.</span>
        <button type="button" class="bouton secondaire petit" (click)="revenir()">Revenir à mon espace</button>
      </div>
    }
    <main><router-outlet /></main>

    <nav class="nav-bas" aria-label="Navigation principale">
      <a routerLink="/" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" /><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.3c1.7.6 2.7 2.2 3 4.7" /></svg>
        <span>Clients</span>
      </a>
      <a routerLink="/notifications" routerLinkActive="actif">
        <span class="icone-badge">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
          @if (notifs.nonLues()) { <span class="point"></span> }
        </span>
        <span>Notifications</span>
      </a>
      @if (!auth.estCollaborateur()) {
        <a routerLink="/reglages" routerLinkActive="actif">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>
          <span>Réglages</span>
        </a>
      }
      @if (auth.estSuperAdmin()) {
        <a routerLink="/admin" routerLinkActive="actif">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" /></svg>
          <span>Admin</span>
        </a>
      }
    </nav>
  `,
  styles: `
    .barre-haut { background: rgba(250, 248, 244, .86); backdrop-filter: saturate(1.4) blur(14px); border-bottom: 1px solid var(--gris-clair); position: sticky; top: 0; z-index: 10; padding-top: env(safe-area-inset-top); }
    .contenu { max-width: 1120px; margin: 0 auto; padding: 12px 20px; display: flex; align-items: center; gap: 14px; }
    .marque:hover { text-decoration: none; }
    .nav-haut { display: none; gap: 2px; margin-left: 12px; }
    .nav-haut a { color: var(--gris); font-weight: 500; font-size: .88rem; padding: 7px 14px; border-radius: 999px; }
    .nav-haut a:hover { color: var(--encre); text-decoration: none; background: #e3e9e6; }
    .nav-haut a.actif { color: var(--encre); background: #d9e1dd; }
    .profil { display: inline-flex; align-items: center; gap: 10px; color: var(--encre); padding: 3px 12px 3px 3px; border-radius: 999px; }
    .profil:hover, .profil.actif { background: #d9e1dd; text-decoration: none; }
    .avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--vert); color: var(--or); display: grid; place-items: center; font-family: var(--serif); font-weight: 700; font-size: .95rem; }
    .nom { display: none; font-size: .85rem; font-weight: 500; }
    @media (max-width: 767px) { .profil { padding: 0; } }
    .deconnexion { display: none; font: inherit; font-size: .82rem; color: var(--gris); background: none; border: 0; cursor: pointer; padding: 6px 4px; }
    .deconnexion:hover { color: var(--encre); text-decoration: underline; text-underline-offset: 3px; }
    .cloche { position: relative; display: none; color: var(--encre); width: 40px; height: 40px; place-items: center; border-radius: 50%; }
    .cloche:hover { background: #e3e9e6; }
    .badge { position: absolute; top: 2px; right: 0; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: var(--or); color: var(--encre); font-size: .65rem; font-weight: 600; display: grid; place-items: center; }
    .bandeau-collab { background: #f6ecd2; border-bottom: 1px solid #e6d6a3; padding: 10px 16px; display: flex; gap: 12px; align-items: center; justify-content: center; flex-wrap: wrap; font-size: .88rem; }

    .nav-bas { position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; display: flex; justify-content: space-around; background: rgba(255, 255, 255, .92); backdrop-filter: blur(14px); border-top: 1px solid var(--gris-clair); padding: 6px 8px calc(6px + env(safe-area-inset-bottom)); }
    .nav-bas a { flex: 1; max-width: 120px; display: grid; justify-items: center; gap: 2px; padding: 6px 4px; color: var(--gris); font-size: .68rem; font-weight: 500; letter-spacing: .02em; border-radius: 12px; }
    .nav-bas a:hover { text-decoration: none; }
    .nav-bas a.actif { color: var(--encre); }
    .nav-bas a.actif svg { stroke-width: 2; }
    .icone-badge { position: relative; display: inline-flex; }
    .point { position: absolute; top: 0; right: -2px; width: 8px; height: 8px; border-radius: 50%; background: var(--or); border: 2px solid #fff; box-sizing: content-box; }

    @media (min-width: 768px) {
      .nav-haut, .nom { display: flex; }
      .deconnexion { display: inline; }
      .cloche { display: grid; }
      .nav-bas { display: none; }
    }
    @media (max-width: 767px) {
      .deconnexion { display: inline; margin-left: auto; }
    }
  `,
})
export class CadreComponent {
  auth = inject(AuthService);
  notifs = inject(NotificationsService);
  private router = inject(Router);

  revenir() {
    this.auth.quitterContexte().subscribe(() => this.router.navigateByUrl('/'));
  }
}
