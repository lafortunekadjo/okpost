import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '../shared/logo.component';
import { INFOS_LEGALES } from '../shared/infos-legales';

/** Page d'accueil publique : présente OkPost aux visiteurs et donne accès aux pages légales. */
@Component({
  selector: 'app-accueil',
  imports: [RouterLink, LogoComponent],
  template: `
    <div class="accueil">
      <header class="haut">
        <app-logo [taille]="22" />
        <nav>
          <a routerLink="/connexion" class="lien">Connexion</a>
          <a routerLink="/inscription" class="bouton">Essai gratuit</a>
        </nav>
      </header>

      <section class="hero">
        <p class="etiquette">Pour les community managers</p>
        <h1>Ton mois de contenu, <em>validé.</em></h1>
        <p class="intro">OkPost prépare le calendrier éditorial de tes clients avec l'aide de l'IA, le fait valider par un simple lien,
          puis le publie sur leurs réseaux sociaux.</p>
        <div class="actions">
          <a routerLink="/inscription" class="bouton plein">Commencer l'essai de 14 jours</a>
          <a routerLink="/connexion" class="bouton">Se connecter</a>
        </div>
      </section>

      <section class="bloc">
        <h2>Tout le parcours, au même endroit</h2>
        <div class="cartes">
          @for (f of fonctions; track f.titre) {
            <article class="carte">
              <h3>{{ f.titre }}</h3>
              <p>{{ f.texte }}</p>
            </article>
          }
        </div>
      </section>

      <section class="bloc">
        <h2>Comment ça marche</h2>
        <ol class="etapes">
          @for (e of etapes; track e) { <li>{{ e }}</li> }
        </ol>
      </section>

      <section class="bloc final">
        <h2>Prêt à gagner du temps&nbsp;?</h2>
        <p>Crée ton espace en quelques minutes, sans carte bancaire.</p>
        <a routerLink="/inscription" class="bouton plein">Créer mon compte</a>
      </section>

      <footer class="bas">
        <div class="liens">
          <a routerLink="/confidentialite">Politique de confidentialité</a>
          <a routerLink="/conditions">Conditions d'utilisation</a>
          <a routerLink="/suppression-donnees">Suppression des données</a>
          <a [href]="'mailto:' + i.email">Contact</a>
        </div>
        <p>© {{ annee }} OkPost · édité par {{ i.editeur }}</p>
      </footer>
    </div>
  `,
  styles: [`
    .accueil { max-width: 1000px; margin: 0 auto; padding: 20px 20px 32px; }
    .haut { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .haut nav { display: flex; align-items: center; gap: 16px; }
    .lien { color: var(--encre); font-weight: 500; }
    .hero { padding: 64px 0 48px; max-width: 720px; }
    .etiquette { display: inline-block; background: var(--or); color: var(--vert); font-weight: 600; font-size: .78rem;
      padding: 4px 10px; border-radius: 999px; margin-bottom: 18px; }
    .hero h1 { font-size: clamp(2.2rem, 7vw, 3.8rem); line-height: 1.05; margin-bottom: 18px; }
    .hero em { font-style: normal; color: var(--or-fonce); }
    .intro { font-size: 1.1rem; color: var(--gris); max-width: 600px; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
    .bloc { padding: 32px 0; }
    .cartes { display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
    .cartes .carte { margin: 0; }
    .cartes p { color: var(--gris); margin: 0; }
    .etapes { counter-reset: e; list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
    .etapes li { counter-increment: e; display: flex; gap: 14px; align-items: flex-start; }
    .etapes li::before { content: counter(e); flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--vert);
      color: var(--or); display: grid; place-items: center; font-weight: 600; font-size: .9rem; }
    .final { text-align: center; background: var(--vert); color: #fff; border-radius: 24px; padding: 40px 20px; margin: 24px 0; }
    .final h2 { color: #fff; }
    .final p { color: #cfe0d8; }
    .bas { margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--gris-clair); font-size: .88rem; color: var(--gris); }
    .liens { display: flex; flex-wrap: wrap; gap: 8px 20px; margin-bottom: 10px; }
    .liens a { color: var(--encre); }
  `],
})
export class AccueilComponent {
  i = INFOS_LEGALES;
  annee = new Date().getFullYear();

  fonctions = [
    { titre: 'Calendrier généré par IA', texte: 'Une grille de publications adaptée à l\'activité, au ton et aux offres de chaque client, à ajuster par glisser-déposer.' },
    { titre: 'Légendes et visuels', texte: 'Légende, hashtags, appel à l\'action, brief visuel, textes de carrousel et scénarios vidéo prêts à relire.' },
    { titre: 'Validation par lien', texte: 'Ton client valide ou demande une modification depuis un lien, sans créer de compte, par WhatsApp ou e-mail.' },
    { titre: 'Publication programmée', texte: 'Connecte la Page Facebook et le compte Instagram de ton client : seuls les contenus validés sont publiés.' },
    { titre: 'Bilan de performance', texte: 'Réactions, commentaires, partages et vues de la Page, avec des recommandations pour le mois suivant.' },
    { titre: 'Équipe et clients', texte: 'Une fiche par client, des collaborateurs invités sur un seul client et des espaces bien séparés.' },
  ];

  etapes = [
    'Renseigne la fiche de ton client : activité, ton, offres, logos et photos.',
    'Génère le calendrier du mois et retouche chaque publication.',
    'Envoie le lien de validation à ton client.',
    'OkPost publie à la date prévue et te présente le bilan.',
  ];
}
