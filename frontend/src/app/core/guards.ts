import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const connecteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.connecte()) return true;
  return auth.rafraichir().pipe(map(ok => (ok ? true : router.parseUrl('/connexion'))));
};

export const inviteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.connecte()) return router.parseUrl('/');
  return auth.rafraichir().pipe(map(ok => (ok ? router.parseUrl('/') : true)));
};

/** Espace réservé au super-admin : les autres sont renvoyés à l'accueil (le serveur refuse de toute façon). */
export const superAdminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.estSuperAdmin() ? true : router.parseUrl('/');
};

/** Écrans de l'espace (création de client, réglages) : fermés à un invité sur un seul client. */
export const proprietaireGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.estCollaborateur() ? router.parseUrl('/') : true;
};

/** Page d'accueil publique : réservée aux visiteurs, un utilisateur connecté tombe sur le tableau de bord de la route suivante. */
export const visiteurMatch: CanMatchFn = () => {
  const auth = inject(AuthService);
  if (auth.connecte()) return false;
  return auth.rafraichir().pipe(map(ok => !ok));
};
