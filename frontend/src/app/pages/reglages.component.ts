import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, messageErreur } from '../core/api.service';
import { ConfirmationService } from '../core/confirmation.service';
import { AuthService } from '../core/auth.service';
import { Abonnement, Consommation, Membre } from '../core/models';

const FORMULES: Partial<Record<string, string>> = { ESSAI: 'Essai gratuit', SOLO: 'Solo', PRO: 'Pro', AGENCE: 'Agence' };
const ROLES: Partial<Record<string, string>> = { SUPER_ADMIN: 'Propriétaire', ADMIN: 'Admin', CM: 'Community manager' };

/** Réglages de l'espace : abonnement, équipe et consommation d'IA. Les réglages de la plateforme sont dans Administration. */
@Component({
  selector: 'app-reglages',
  imports: [FormsModule, DatePipe, DecimalPipe, RouterLink],
  template: `
    <div class="page page-etroite">
      <div class="entete-page">
        <div>
          <h1>Réglages</h1>
          <p class="sous-titre">Ton abonnement et ton équipe.</p>
        </div>
      </div>
      @if (erreur()) { <div class="erreur" role="alert">{{ erreur() }}</div> }

      <a class="carte lien-profil" routerLink="/profil">
        <span class="avatar" aria-hidden="true">{{ (auth.session()?.nom || '?').trim().charAt(0).toUpperCase() }}</span>
        <span class="espace"><strong>{{ auth.session()?.nom }}</strong><br /><span class="aide">{{ auth.session()?.email }}</span></span>
        <span class="aide">Mon profil et mot de passe</span>
        <span class="fleche" aria-hidden="true">›</span>
      </a>

      @if (abonnement(); as a) {
        <section class="carte" aria-labelledby="t-abo">
          <div class="ligne tete-section">
            <h2 id="t-abo">Abonnement</h2>
            <span class="pastille statut-{{ a.statut === 'ACTIF' || a.statut === 'ESSAI' ? 'VALIDEE' : 'A_MODIFIER' }}">{{ statut(a.statut) }}</span>
          </div>
          <p class="formule"><strong>{{ formules[a.formule] ?? a.formule }}</strong>
            @if (a.prixMensuelXaf) { <span class="aide"> · {{ a.prixMensuelXaf | number: '1.0-0' }} FCFA par mois</span> }</p>
          <p class="aide">Valable jusqu'au {{ a.fin | date: 'd MMMM y' }}.</p>
          <dl class="limites">
            <div><dt>Clients</dt><dd>{{ a.maxClients }}</dd></div>
            <div><dt>Membres</dt><dd>{{ a.maxMembres }}</dd></div>
            <div><dt>Calendriers IA / mois</dt><dd>{{ a.calendriersParMois }}</dd></div>
            <div><dt>Images IA / mois</dt><dd>{{ a.imagesParMois }}</dd></div>
          </dl>
          <p class="aide">Pour changer de formule ou renouveler : paiement Mobile Money, carte ou espèces auprès d'OkPost.</p>
        </section>
      }

      <section class="carte" aria-labelledby="t-equipe">
        <h2 id="t-equipe">Équipe</h2>
        @for (m of membres(); track m.id) {
          <div class="membre">
            <span class="avatar petit" aria-hidden="true">{{ m.nom.charAt(0).toUpperCase() }}</span>
            <div class="espace">
              <strong>{{ m.nom }}</strong>@if (m.id === auth.session()?.userId) { <span class="aide"> (toi)</span> }<br />
              <span class="aide">{{ m.email }}</span>
            </div>
            <span class="pastille">{{ roles[m.role] ?? m.role }}</span>
            @if (!m.actif) { <span class="pastille">Retiré</span> }
            @else if (auth.estAdmin() && m.id !== auth.session()?.userId) {
              <button type="button" class="bouton danger petit" (click)="retirer(m)">Retirer</button>
            }
          </div>
        }
        @if (auth.estAdmin()) {
          <details class="ajout">
            <summary>Ajouter un community manager</summary>
            <form (ngSubmit)="inviter()">
              <div class="ligne-champs">
                <div class="champ"><label for="m-nom">Nom</label><input id="m-nom" type="text" name="nom" [(ngModel)]="nouveau.nom" required /></div>
                <div class="champ"><label for="m-email">E-mail</label><input id="m-email" type="email" name="email" [(ngModel)]="nouveau.email" required /></div>
              </div>
              <div class="champ"><label for="m-mdp">Mot de passe provisoire</label>
                <input id="m-mdp" type="text" name="mdp" [(ngModel)]="nouveau.motDePasseProvisoire" required minlength="8" />
                <span class="aide">À lui transmettre, 8 caractères minimum. Il pourra le changer dans son profil.</span></div>
              <button class="bouton">Ajouter à l'équipe</button>
            </form>
          </details>
        }
      </section>

      @if (consommation().length) {
        <section class="carte" aria-labelledby="t-ia">
          <h2 id="t-ia">Intelligence artificielle ce mois-ci</h2>
          <p class="resume-ia"><strong>{{ totalAppels() | number }}</strong> appel(s)
            @if (totalEchecs()) { <span class="aide"> · {{ totalEchecs() }} en échec</span> }</p>
          <div class="defile">
            <table>
              <thead><tr><th>Modèle</th><th>Appels</th><th>Échecs</th><th>Jetons envoyés</th><th>Jetons reçus</th></tr></thead>
              <tbody>
                @for (c of consommation(); track c.modele) {
                  <tr><td>{{ c.modele }}</td><td>{{ c.appels }}</td><td>{{ c.echecs }}</td>
                    <td>{{ c.jetonsEntree | number }}</td><td>{{ c.jetonsSortie | number }}</td></tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    .carte { margin-bottom: 16px; }
    .carte + .carte { margin-top: 0; }
    .lien-profil { display: flex; align-items: center; gap: 14px; color: inherit; flex-wrap: wrap; }
    .lien-profil:hover { text-decoration: none; border-color: #b9c5c0; }
    .fleche { font-size: 1.6rem; color: var(--gris); line-height: 1; }
    .avatar { flex: none; width: 44px; height: 44px; border-radius: 50%; background: var(--vert); color: var(--or); display: grid; place-items: center; font-family: var(--serif); font-weight: 700; }
    .avatar.petit { width: 36px; height: 36px; font-size: .9rem; background: var(--vert-clair); color: var(--vert); }
    .tete-section { justify-content: space-between; margin-bottom: 4px; }
    .tete-section h2 { margin: 0; }
    .formule { font-family: var(--serif); font-size: 1.5rem; margin: 6px 0 2px; }
    .limites { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1px; background: var(--gris-clair); border: 1px solid var(--gris-clair); border-radius: 12px; overflow: hidden; margin: 14px 0; }
    .limites div { background: #fff; padding: 12px 14px; }
    .limites dt { color: var(--gris); font-size: .78rem; }
    .limites dd { margin: 2px 0 0; font-family: var(--serif); font-size: 1.3rem; font-weight: 600; }
    .membre { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--gris-clair); flex-wrap: wrap; }
    .membre:first-of-type { border-top: 0; }
    .membre .espace { min-width: 140px; overflow-wrap: anywhere; }
    .ajout { margin-top: 12px; border-top: 1px solid var(--gris-clair); padding-top: 14px; }
    .ajout summary { cursor: pointer; font-weight: 600; margin-bottom: 14px; }
    .resume-ia { font-family: var(--serif); font-size: 1.5rem; margin: 0 0 10px; }
    .defile { overflow-x: auto; }
    table { font-size: .85rem; }
    @media (min-width: 640px) { .limites { grid-template-columns: repeat(4, 1fr); } }
  `,
})
export class ReglagesComponent {
  private api = inject(ApiService);
  private confirmation = inject(ConfirmationService);
  auth = inject(AuthService);

  membres = signal<Membre[]>([]);
  abonnement = signal<Abonnement | null>(null);
  consommation = signal<Consommation[]>([]);
  erreur = signal('');
  nouveau = { nom: '', email: '', motDePasseProvisoire: '' };
  formules = FORMULES;
  roles = ROLES;
  totalAppels = computed(() => this.consommation().reduce((n, c) => n + c.appels, 0));
  totalEchecs = computed(() => this.consommation().reduce((n, c) => n + c.echecs, 0));

  constructor() {
    this.api.membres().subscribe({ next: m => this.membres.set(m), error: e => this.erreur.set(messageErreur(e)) });
    this.api.abonnement().subscribe({ next: a => this.abonnement.set(a), error: () => {} });
    if (this.auth.estAdmin()) {
      this.api.consommation().subscribe({ next: c => this.consommation.set(c), error: () => {} });
    }
  }

  statut(s: string) {
    return ({ ESSAI: 'Essai', ACTIF: 'Actif', GRACE: 'Paiement attendu', LECTURE_SEULE: 'Lecture seule' } as Record<string, string>)[s] ?? s;
  }

  inviter() {
    this.erreur.set('');
    this.api.inviter(this.nouveau).subscribe({
      next: m => { this.membres.update(l => [...l, m]); this.nouveau = { nom: '', email: '', motDePasseProvisoire: '' }; },
      error: e => this.erreur.set(messageErreur(e)),
    });
  }

  async retirer(m: Membre) {
    if (!(await this.confirmation.demander({ titre: `Retirer ${m.nom} ?`, message: 'Cette personne ne pourra plus se connecter à OkPost.', confirmer: 'Retirer', danger: true }))) return;
    this.api.retirerMembre(m.id).subscribe({
      next: () => this.membres.update(l => l.map(x => (x.id === m.id ? { ...x, actif: false } : x))),
      error: e => this.erreur.set(messageErreur(e)),
    });
  }
}
