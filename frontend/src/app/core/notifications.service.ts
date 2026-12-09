import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { Notification } from './models';

/** Notifications du CM, rafraîchies toutes les minutes tant que la session est ouverte (alimente la cloche et la page Notifications). */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  readonly liste = signal<Notification[] | null>(null);
  readonly nonLues = computed(() => (this.liste() ?? []).filter(n => !n.lue).length);

  constructor() {
    let minuteur: ReturnType<typeof setInterval> | undefined;
    effect(() => {
      clearInterval(minuteur);
      if (!this.auth.connecte()) { this.liste.set(null); return; }
      this.recharger();
      minuteur = setInterval(() => this.recharger(), 60_000);
    });
  }

  recharger() {
    this.api.notifications().subscribe({ next: l => this.liste.set(l), error: () => {} });
  }

  toutLu() {
    this.liste.update(l => l && l.map(n => ({ ...n, lue: true })));
    this.api.notificationsLues().subscribe({ error: () => this.recharger() });
  }

  supprimer(id: string) {
    const avant = this.liste();
    this.liste.update(l => l && l.filter(n => n.id !== id));
    this.api.supprimerNotification(id).subscribe({ error: () => this.liste.set(avant) });
  }

  toutSupprimer() {
    const avant = this.liste();
    this.liste.set([]);
    this.api.supprimerNotifications().subscribe({ error: () => this.liste.set(avant) });
  }
}
