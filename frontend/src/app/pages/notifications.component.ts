import { Component, OnDestroy, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NotificationsService } from '../core/notifications.service';
import { ConfirmationService } from '../core/confirmation.service';

const ICONES: Record<string, string> = {
  RETOUR_CLIENT: '✎',
  VALIDATION_TERMINEE: '✓',
  COMPTE_A_RECONNECTER: '⚠',
  PUBLICATION_ECHEC: '!',
};

@Component({
  selector: 'app-notifications',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="page page-etroite">
      <div class="entete-page">
        <div>
          <h1>Notifications</h1>
          <p class="sous-titre">Retours de tes clients et incidents de publication.</p>
        </div>
        @if (service.liste()?.length) {
          <button type="button" class="bouton secondaire petit" (click)="toutSupprimer()">Tout effacer</button>
        }
      </div>

      @if (service.liste() === null) {
        <p class="chargement">Chargement…</p>
      } @else if (service.liste()!.length === 0) {
        <div class="vide">
          <p class="titre-vide">Rien de nouveau</p>
          <p>Quand un client répond à un lien de validation ou qu'un compte doit être reconnecté, tu le verras ici.</p>
        </div>
      } @else {
        <ul class="liste">
          @for (n of service.liste(); track n.id) {
            <li class="notif" [class.non-lue]="!n.lue">
              <span class="icone type-{{ n.type }}" aria-hidden="true">{{ icone(n.type) }}</span>
              <div class="corps">
                @if (n.lien) {
                  <a [routerLink]="n.lien" class="titre">{{ n.titre }}</a>
                } @else {
                  <span class="titre">{{ n.titre }}</span>
                }
                @if (n.message) { <p class="message">{{ n.message }}</p> }
                <span class="aide">{{ n.date | date: 'd MMM · HH:mm' }}</span>
              </div>
              <button type="button" class="effacer" (click)="service.supprimer(n.id)" [attr.aria-label]="'Supprimer la notification ' + n.titre">×</button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .liste { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
    .notif { display: flex; gap: 14px; align-items: flex-start; background: var(--carte); border: 1px solid var(--gris-clair); border-radius: var(--rayon); padding: 16px; }
    .notif.non-lue { border-color: var(--vert); box-shadow: inset 3px 0 0 var(--vert); }
    .icone { flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: var(--vert-clair); color: var(--vert-fonce); font-weight: 700; }
    .type-COMPTE_A_RECONNECTER, .type-PUBLICATION_ECHEC { background: var(--rouge-clair); color: var(--rouge); }
    .type-RETOUR_CLIENT { background: var(--orange-clair); color: var(--orange); }
    .corps { flex: 1; min-width: 0; }
    .titre { font-weight: 600; color: var(--encre); display: block; }
    a.titre:hover { text-decoration: underline; }
    .message { margin: 4px 0 6px; color: var(--gris); font-size: .9rem; overflow-wrap: anywhere; }
    .effacer { flex: none; border: 0; background: none; color: var(--gris); font-size: 1.4rem; line-height: 1; cursor: pointer; width: 36px; height: 36px; border-radius: 50%; }
    .effacer:hover { background: var(--gris-clair); color: var(--encre); }
    .titre-vide { font-family: var(--serif); font-size: 1.4rem; color: var(--encre); margin-bottom: 4px; }
  `,
})
export class NotificationsComponent implements OnDestroy {
  service = inject(NotificationsService);
  private confirmation = inject(ConfirmationService);

  icone = (t: string) => ICONES[t] ?? '•';

  constructor() {
    this.service.recharger();
  }

  /** Les nouvelles notifications restent mises en avant tant que la page est ouverte, puis passent en « lues ». */
  ngOnDestroy() {
    if (this.service.nonLues()) this.service.toutLu();
  }

  async toutSupprimer() {
    if (await this.confirmation.demander({
      titre: 'Effacer toutes les notifications ?',
      message: 'Elles disparaîtront de la liste. Les publications et les clients ne sont pas touchés.',
      confirmer: 'Tout effacer',
      danger: true,
    })) this.service.toutSupprimer();
  }
}
