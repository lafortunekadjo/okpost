import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, messageErreur } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmationService } from '../core/confirmation.service';
import { Profil } from '../core/models';

const ROLES: Record<string, string> = {
  SUPER_ADMIN: 'Propriétaire de la plateforme', ADMIN: 'Administrateur', CM: 'Community manager',
};

/** Profil de la personne connectée : identité, mot de passe et sessions ouvertes. */
@Component({
  selector: 'app-profil',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page page-etroite">
      <header class="identite">
        <span class="avatar" aria-hidden="true">{{ initiale() }}</span>
        <div>
          <h1>{{ profil()?.nom || auth.session()?.nom }}</h1>
          <p class="sous-titre">{{ role() }}@if (profil()?.espace) { · {{ profil()!.espace }} }</p>
        </div>
      </header>

      @if (chargement()) {
        <p class="chargement">Chargement…</p>
      } @else if (profil()) {
        <form class="carte" (ngSubmit)="enregistrer()">
          <h2>Mes informations</h2>
          @if (messageProfil()) { <div [class]="messageProfil()!.ok ? 'succes' : 'erreur'" role="status">{{ messageProfil()!.texte }}</div> }
          <div class="champ"><label for="nom">Nom</label>
            <input id="nom" type="text" name="nom" [(ngModel)]="nom" required maxlength="150" autocomplete="name" /></div>
          <div class="champ"><label for="email">E-mail de connexion</label>
            <input id="email" type="email" name="email" [(ngModel)]="email" required autocomplete="email" /></div>
          @if (emailChange()) {
            <div class="champ"><label for="mdp-actuel">Mot de passe actuel</label>
              <input id="mdp-actuel" type="password" name="mdpActuel" [(ngModel)]="mdpPourEmail" required autocomplete="current-password" />
              <span class="aide">Demandé pour changer d'e-mail, car c'est ton identifiant.</span></div>
          }
          @if (auth.estAdmin()) {
            <div class="champ"><label for="espace">Nom de l'espace</label>
              <input id="espace" type="text" name="espace" [(ngModel)]="nomEspace" required maxlength="150" />
              <span class="aide">Le nom de ton agence ou de ton activité.</span></div>
          }
          <button class="bouton" [disabled]="occupe() === 'profil' || !modifie()">{{ occupe() === 'profil' ? 'Enregistrement…' : 'Enregistrer' }}</button>
        </form>

        <form class="carte" (ngSubmit)="changerMotDePasse()">
          <h2>Mot de passe</h2>
          @if (messageMdp()) { <div [class]="messageMdp()!.ok ? 'succes' : 'erreur'" role="status">{{ messageMdp()!.texte }}</div> }
          <div class="champ"><label for="actuel">Mot de passe actuel</label>
            <input id="actuel" type="password" name="actuel" [(ngModel)]="actuel" required autocomplete="current-password" /></div>
          <div class="champ"><label for="nouveau">Nouveau mot de passe</label>
            <input id="nouveau" type="password" name="nouveau" [(ngModel)]="nouveau" required minlength="8" autocomplete="new-password" />
            <span class="aide">8 caractères minimum. Tes autres appareils seront déconnectés.</span></div>
          <button class="bouton" [disabled]="occupe() === 'mdp' || !actuel || nouveau.length < 8">{{ occupe() === 'mdp' ? 'Changement…' : 'Changer le mot de passe' }}</button>
        </form>
      }

      <div class="carte">
        <h2>Sessions</h2>
        <p class="aide">Tu es connecté sur cet appareil. Si tu as oublié de te déconnecter ailleurs, ferme toutes les sessions d'un coup.</p>
        <div class="ligne">
          <button type="button" class="bouton secondaire" (click)="auth.deconnexion()">Me déconnecter</button>
          <button type="button" class="bouton danger" (click)="toutDeconnecter()">Me déconnecter partout</button>
        </div>
      </div>

      <form class="carte zone-danger" (ngSubmit)="supprimerCompte()">
        <h2>Supprimer mon compte</h2>
        @if (messageSuppr()) { <div class="erreur" role="status">{{ messageSuppr() }}</div> }
        <p class="aide">
          @if (auth.estSuperAdmin()) {
            Le compte propriétaire de la plateforme ne peut pas être supprimé depuis cet écran.
          } @else if (auth.estAdmin()) {
            Toutes les données de ton espace seront effacées définitivement : clients, calendriers, publications, images, comptes sociaux reliés,
            membres de l'équipe et abonnement. Cette action est irréversible.
          } @else {
            Ton compte sera supprimé définitivement. Les clients que tu suivais restent dans l'espace, sans responsable.
          }
        </p>
        @if (!auth.estSuperAdmin()) {
          <div class="champ"><label for="mdp-suppr">Ton mot de passe</label>
            <input id="mdp-suppr" type="password" name="mdpSuppr" [(ngModel)]="mdpSuppression" autocomplete="current-password" /></div>
          <button class="bouton danger" [disabled]="occupe() === 'suppr' || !mdpSuppression">{{ occupe() === 'suppr' ? 'Suppression…' : 'Supprimer définitivement mon compte' }}</button>
        }
      </form>

      <p class="aide liens"><a routerLink="/reglages">Équipe, abonnement et réglages</a></p>
    </div>
  `,
  styles: `
    .identite { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
    .identite h1 { margin: 0; }
    .avatar { flex: none; width: 64px; height: 64px; border-radius: 50%; background: var(--vert); color: var(--or); display: grid; place-items: center; font-family: var(--serif); font-size: 1.7rem; font-weight: 700; }
    .liens { text-align: center; margin-top: 24px; }
    .zone-danger { border-color: #e7c3bf; }
  `,
})
export class ProfilComponent {
  private api = inject(ApiService);
  private confirmation = inject(ConfirmationService);
  auth = inject(AuthService);

  profil = signal<Profil | null>(null);
  chargement = signal(true);
  occupe = signal<'profil' | 'mdp' | 'suppr' | null>(null);
  messageSuppr = signal('');
  mdpSuppression = '';
  messageProfil = signal<{ texte: string; ok: boolean } | null>(null);
  messageMdp = signal<{ texte: string; ok: boolean } | null>(null);

  nom = '';
  email = '';
  nomEspace = '';
  mdpPourEmail = '';
  actuel = '';
  nouveau = '';

  initiale = computed(() => (this.profil()?.nom || this.auth.session()?.nom || '?').trim().charAt(0).toUpperCase());
  role = computed(() => ROLES[this.profil()?.role ?? this.auth.session()?.role ?? ''] ?? '');

  constructor() {
    this.api.profil().subscribe({
      next: p => { this.remplir(p); this.chargement.set(false); },
      error: e => { this.messageProfil.set({ texte: messageErreur(e), ok: false }); this.chargement.set(false); },
    });
  }

  private remplir(p: Profil) {
    this.profil.set(p);
    this.nom = p.nom;
    this.email = p.email;
    this.nomEspace = p.espace;
    this.mdpPourEmail = '';
  }

  emailChange() {
    return !!this.profil() && this.email.trim().toLowerCase() !== this.profil()!.email.toLowerCase();
  }

  modifie() {
    const p = this.profil();
    return !!p && (this.nom.trim() !== p.nom || this.emailChange() || (this.auth.estAdmin() && this.nomEspace.trim() !== p.espace));
  }

  enregistrer() {
    this.occupe.set('profil');
    this.messageProfil.set(null);
    this.api.modifierProfil({
      nom: this.nom, email: this.email,
      nomEspace: this.auth.estAdmin() ? this.nomEspace : undefined,
      motDePasseActuel: this.emailChange() ? this.mdpPourEmail : undefined,
    }).subscribe({
      next: p => {
        this.occupe.set(null);
        this.remplir(p);
        this.auth.majIdentite(p.nom, p.email);
        this.messageProfil.set({ texte: 'Profil enregistré.', ok: true });
      },
      error: e => { this.occupe.set(null); this.messageProfil.set({ texte: messageErreur(e), ok: false }); },
    });
  }

  changerMotDePasse() {
    this.occupe.set('mdp');
    this.messageMdp.set(null);
    this.auth.changerMotDePasse(this.actuel, this.nouveau).subscribe({
      next: () => {
        this.occupe.set(null);
        this.actuel = '';
        this.nouveau = '';
        this.messageMdp.set({ texte: 'Mot de passe changé. Tes autres appareils ont été déconnectés.', ok: true });
      },
      error: e => { this.occupe.set(null); this.messageMdp.set({ texte: messageErreur(e), ok: false }); },
    });
  }

  async supprimerCompte() {
    const admin = this.auth.estAdmin();
    if (!await this.confirmation.demander({
      titre: 'Supprimer définitivement ton compte ?',
      message: admin
        ? 'Tout ton espace sera effacé : clients, calendriers, publications, images, comptes sociaux et équipe. Impossible de revenir en arrière.'
        : 'Ton compte sera effacé. Impossible de revenir en arrière.',
      confirmer: 'Supprimer mon compte',
      danger: true,
    })) return;
    this.occupe.set('suppr');
    this.messageSuppr.set('');
    this.api.supprimerMonCompte(this.mdpSuppression).subscribe({
      next: () => this.auth.sessionSupprimee(),
      error: e => { this.occupe.set(null); this.messageSuppr.set(messageErreur(e)); },
    });
  }

  async toutDeconnecter() {
    if (await this.confirmation.demander({
      titre: 'Te déconnecter partout ?',
      message: 'Toutes tes sessions seront fermées, y compris celle-ci. Tu devras te reconnecter sur chaque appareil.',
      confirmer: 'Me déconnecter partout',
      danger: true,
    })) this.auth.deconnexionPartout();
  }
}
