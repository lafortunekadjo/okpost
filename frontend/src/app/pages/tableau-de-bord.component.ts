import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, messageErreur } from '../core/api.service';
import { Abonnement, Alerte, ClientPartage, ClientResume, LIBELLES_RESEAU } from '../core/models';
import { AuthService } from '../core/auth.service';
import { ConfirmationService } from '../core/confirmation.service';
import { DatePipe } from '@angular/common';
import { ClientsArchivesComponent } from '../shared/clients-archives.component';
import { AlerteActionsComponent } from '../shared/alerte-actions.component';

@Component({
  selector: 'app-tableau-de-bord',
  imports: [RouterLink, DatePipe, ClientsArchivesComponent, AlerteActionsComponent],
  template: `
    <div class="page">
      <section class="accueil" aria-label="Résumé du mois">
        <svg class="tampon" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="3 4" /><path d="M19 33l9 9 17-19" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" /></svg>
        <div class="texte-accueil">
          <h1>Clients</h1>
          <p>
            @if (clients() === null) { Publications du mois en cours }
            @else if (totalAValider() > 0) { <strong>{{ totalAValider() }}</strong> publication{{ totalAValider() > 1 ? 's attendent' : ' attend' }} la validation de tes clients ce mois-ci. }
            @else { Rien n'attend de validation ce mois-ci. }
          </p>
        </div>
        @if (!auth.estCollaborateur()) { <a class="bouton ajout" routerLink="/clients/nouveau">Nouveau client</a> }
      </section>

      @if (abonnement(); as a) {
        @if (a.statut === 'ESSAI') {
          <div class="info">Essai gratuit jusqu'au {{ a.fin | date: 'd MMMM' }} : {{ a.maxClients }} client, {{ a.calendriersParMois }} calendrier IA.</div>
        } @else if (a.statut === 'GRACE') {
          <div class="erreur">Ton abonnement a expiré le {{ a.fin | date: 'd MMMM' }}. Renouvelle-le pour éviter le passage en lecture seule.</div>
        } @else if (a.statut === 'LECTURE_SEULE') {
          <div class="erreur">Abonnement expiré : ton espace est en lecture seule.</div>
        }
      }
      @if (erreur()) { <div class="erreur">{{ erreur() }}</div> }
      @if (erreurReseaux) { <div class="erreur">Connexion Facebook impossible : {{ erreurReseaux }}</div> }

      @if (alertes().length) {
        <section class="carte surveillance" aria-label="À surveiller">
          <h2>À surveiller <span class="pastille statut-A_MODIFIER">{{ alertes().length }}</span></h2>
          @for (a of alertes(); track (a.publicationId ?? a.clientId) + a.type + a.reseau) {
            <div class="alerte niveau-{{ a.niveau }}">
              <button type="button" class="masquer" (click)="masquer(a)" [attr.aria-label]="'Masquer l’alerte de ' + a.clientNom" title="Masquer cette alerte">×</button>
              <a class="lien-alerte" [routerLink]="a.publicationId ? ['/publications', a.publicationId] : ['/clients', a.clientId]">
                <strong>{{ a.clientNom }}</strong>
                <span class="aide">{{ libelleReseau(a.reseau) }} · {{ a.date | date: 'd MMM' }}</span>
                <span class="texte">{{ a.message }}</span>
              </a>
              <app-alerte-actions [alerte]="a" [compteAReconnecter]="compteAReconnecter(a)" (termine)="rechargerAlertes()" />
            </div>
          }
        </section>
      }

      @if (partages().length && !auth.estCollaborateur()) {
        <section class="carte partages" aria-label="Clients partagés avec moi">
          <h2>Clients partagés avec moi</h2>
          <p class="aide">Tu as été invité(e) à travailler sur ces clients. Tu n'y vois que le client, pas le reste de l'espace de son propriétaire.</p>
          @for (p of partages(); track p.clientId) {
            <div class="ligne-partage">
              <div class="espace"><strong>{{ p.clientNom }}</strong> <span class="aide">espace « {{ p.espace }} »</span></div>
              <button type="button" class="bouton petit" [disabled]="ouverture()" (click)="ouvrirPartage(p)">Ouvrir</button>
              <button type="button" class="bouton secondaire petit" [disabled]="ouverture()" (click)="quitterPartage(p)">Quitter</button>
            </div>
          }
        </section>
      }

      @if (clients() === null) {
        <p class="chargement">Chargement…</p>
      } @else if (clients()!.length === 0) {
        <div class="carte vide">
          <h2>Ajoute ton premier client</h2>
          <p>Sa fiche (description, offres, ton, couleurs, logos) sert de base à tous les contenus générés.</p>
          <a class="bouton" routerLink="/clients/nouveau">Créer une fiche client</a>
        </div>
      } @else {
        <div class="grille">
          @for (c of clients(); track c.id) {
            <a class="carte client" [routerLink]="['/clients', c.id]">
              <div class="ligne">
                @if (c.logoUrl) { <img [src]="c.logoUrl" alt="" class="logo" /> }
                @else { <span class="logo initiale">{{ c.nom.charAt(0) }}</span> }
                <div>
                  <h3>{{ c.nom }}</h3>
                  <p class="sous-titre">{{ c.secteur }}{{ c.secteur && c.ville ? ' · ' : '' }}{{ c.ville }}</p>
                </div>
              </div>
              <div class="compteurs">
                <span class="aide">Ce mois :</span>
                <span class="pastille statut-A_VALIDER">{{ c.aValider }} à valider</span>
                <span class="pastille statut-VALIDEE">{{ c.validees }} validées</span>
                @if (c.aModifier) { <span class="pastille statut-A_MODIFIER">{{ c.aModifier }} à modifier</span> }
              </div>
              <p class="aide infos-carte">
                @if (c.prochaine) { Prochaine publication : {{ c.prochaine | date: 'EEE d MMM' }} } @else { Rien de prévu pour l'instant }
                @if (c.derniere) { <br />Dernière publiée le {{ c.derniere | date: 'd MMM' }} }
              </p>
            </a>
          }
        </div>
      }
      @if (!auth.estCollaborateur()) { <app-clients-archives (restaure)="recharger()" /> }
    </div>
  `,
  styles: `
    .accueil { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; background: var(--vert); color: #fff; border-radius: 24px; padding: 26px 26px; margin-bottom: 24px; position: relative; overflow: hidden; }
    .accueil::after { content: ''; position: absolute; right: -60px; top: -60px; width: 220px; height: 220px; border-radius: 50%; background: radial-gradient(circle, rgba(242, 182, 50, .22), transparent 68%); pointer-events: none; }
    .tampon { flex: none; width: 52px; height: 52px; color: var(--or); transform: rotate(-8deg); }
    .texte-accueil { flex: 1; min-width: 200px; position: relative; z-index: 1; }
    .accueil h1 { color: #fff; font-size: 2rem; margin: 0 0 4px; }
    .accueil p { margin: 0; color: rgba(255, 255, 255, .78); max-width: 46ch; }
    .accueil strong { color: var(--or); font-weight: 600; }
    .accueil .ajout { background: var(--or); color: var(--encre); font-weight: 600; position: relative; z-index: 1; }
    .accueil .ajout:hover { background: #fff; }
    @media (max-width: 640px) { .accueil { padding: 22px 20px; border-radius: 20px; } .accueil .ajout { width: 100%; } .accueil h1 { font-size: 1.7rem; } }
    .infos-carte { margin: 8px 0 0; }
    .partages { margin-bottom: 16px; }
    .ligne-partage { display: flex; gap: 8px; align-items: center; padding: 8px 0; border-top: 1px solid var(--gris-clair); flex-wrap: wrap; }
    .surveillance { margin-bottom: 28px; background: #ffffff; }
    .surveillance h2 { display: flex; align-items: center; gap: 10px; }
    .alerte { position: relative; padding: 14px 40px 14px 14px; margin-top: 8px; border: 1px solid var(--gris-clair); border-radius: 12px; background: #fff; }
    .lien-alerte { display: grid; gap: 2px; color: inherit; text-decoration: none; }
    .lien-alerte:hover { text-decoration: none; }
    .lien-alerte:hover .texte { text-decoration: underline; text-underline-offset: 3px; }
    .alerte.niveau-ATTENTION { box-shadow: inset 3px 0 0 var(--or); }
    .alerte.niveau-ERREUR { box-shadow: inset 3px 0 0 var(--rouge); }
    .masquer { position: absolute; top: 6px; right: 6px; width: 32px; height: 32px; min-height: 0; border: 0; border-radius: 50%; background: none; color: var(--gris); font-size: 1.3rem; line-height: 1; cursor: pointer; }
    .masquer:hover { background: var(--gris-clair); color: var(--encre); }
    .client { display: block; color: inherit; padding: 20px; transition: transform .15s, box-shadow .2s, border-color .2s; }
    .client:hover { text-decoration: none; transform: translateY(-2px); border-color: #b9c5c0; box-shadow: 0 14px 30px -16px rgba(23, 20, 15, .22); }
    .client h3 { margin: 0; font-family: var(--serif); font-weight: 500; font-size: 1.15rem; letter-spacing: -.01em; }
    .logo { width: 48px; height: 48px; border-radius: 14px; object-fit: contain; background: #f1f4f2; border: 1px solid var(--gris-clair); }
    .initiale { display: inline-flex; align-items: center; justify-content: center; font-family: var(--serif); font-weight: 500; font-size: 1.3rem; color: var(--vert-fonce); background: var(--vert-clair); border-color: transparent; }
    .compteurs { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--gris-clair); }
  `,
})
export class TableauDeBordComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  private confirmation = inject(ConfirmationService);
  auth = inject(AuthService);
  partages = signal<ClientPartage[]>([]);
  ouverture = signal(false);
  clients = signal<ClientResume[] | null>(null);
  abonnement = signal<Abonnement | null>(null);
  erreur = signal('');
  alertes = signal<Alerte[]>([]);
  libelleReseau = (r: string) => LIBELLES_RESEAU[r] ?? r;
  erreurReseaux = new URLSearchParams(window.location.search).get('reseaux') === 'erreur'
    ? new URLSearchParams(window.location.search).get('message') ?? 'erreur inconnue' : '';

  /** Un compte du même client et du même réseau est à reconnecter : réessayer serait inutile tant qu'il ne l'est pas. */
  compteAReconnecter(a: Alerte) {
    return a.type !== 'JETON' && this.alertes().some(x => x.type === 'JETON' && x.clientId === a.clientId && x.reseau === a.reseau);
  }

  totalAValider = computed(() => (this.clients() ?? []).reduce((n, c) => n + c.aValider, 0));

  masquer(a: Alerte) {
    const avant = this.alertes();
    this.alertes.update(l => l.filter(x => x.cle !== a.cle));
    this.api.masquerAlerte(a.cle).subscribe({ error: () => this.alertes.set(avant) });
  }

  rechargerAlertes() {
    this.api.surveillance().subscribe({ next: a => this.alertes.set(a), error: () => {} });
    this.recharger();
  }

  ouvrirPartage(p: ClientPartage) {
    this.ouverture.set(true);
    this.auth.entrerContexte(p.clientId, p.clientNom).subscribe({
      next: () => { this.ouverture.set(false); this.router.navigate(['/clients', p.clientId]); },
      error: e => { this.ouverture.set(false); this.erreur.set(messageErreur(e)); },
    });
  }

  async quitterPartage(p: ClientPartage) {
    if (!(await this.confirmation.demander({
      titre: `Quitter « ${p.clientNom} » ?`,
      message: 'Tu n\'auras plus accès à ce client. Son propriétaire pourra t\'inviter de nouveau.',
      confirmer: 'Quitter',
      danger: true,
    }))) return;
    this.api.quitterClientPartage(p.clientId).subscribe({
      next: () => this.partages.update(l => l.filter(x => x.clientId !== p.clientId)),
      error: e => this.erreur.set(messageErreur(e)),
    });
  }

  recharger() {
    this.api.clients().subscribe({ next: c => this.clients.set(c), error: e => { this.erreur.set(messageErreur(e)); this.clients.set([]); } });
  }

  constructor() {
    this.recharger();
    this.api.abonnement().subscribe({ next: a => this.abonnement.set(a), error: () => {} });
    this.api.surveillance().subscribe({ next: a => this.alertes.set(a), error: () => {} });
    if (!this.auth.estCollaborateur()) this.api.clientsPartages().subscribe({ next: l => this.partages.set(l), error: () => {} });
  }
}
