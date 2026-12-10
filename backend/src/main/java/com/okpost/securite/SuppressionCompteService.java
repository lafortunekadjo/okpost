package com.okpost.securite;

import com.okpost.client.FichiersApresCommit;
import com.okpost.client.StockageFichiers;
import com.okpost.commun.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Suppression du compte, à la demande de la personne (droit à l'effacement).
 * L'administrateur efface tout son espace : clients, calendriers, publications, fichiers, jetons des Pages, membres, abonnement et journaux.
 * Un membre (CM) n'efface que son propre compte : les clients qu'il suivait restent dans l'espace, sans responsable.
 * Le mot de passe est redemandé : un jeton volé ne doit pas suffire à tout détruire.
 */
@Service
public class SuppressionCompteService {

    private static final Logger log = LoggerFactory.getLogger(SuppressionCompteService.class);

    private final UtilisateurRepository utilisateurs;
    private final PasswordEncoder encodeur;
    private final JdbcTemplate jdbc;
    private final StockageFichiers stockage;

    public SuppressionCompteService(UtilisateurRepository utilisateurs, PasswordEncoder encodeur, JdbcTemplate jdbc, StockageFichiers stockage) {
        this.utilisateurs = utilisateurs;
        this.encodeur = encodeur;
        this.jdbc = jdbc;
        this.stockage = stockage;
    }

    @Transactional
    public void supprimer(Session s, String motDePasse) {
        s.exigerProprietaire();
        if (s.role() == Role.SUPER_ADMIN) {
            throw ApiException.interdit("Le compte propriétaire de la plateforme ne peut pas être supprimé ici");
        }
        Utilisateur u = utilisateurs.findByIdAndWorkspaceId(s.userId(), s.workspaceId()).orElseThrow(() -> ApiException.introuvable("Profil"));
        if (motDePasse == null || !encodeur.matches(motDePasse, u.getMotDePasseHash())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Mot de passe incorrect");
        }
        if (s.role() == Role.ADMIN) {
            supprimerEspace(s.workspaceId());
        } else {
            supprimerMembre(s.workspaceId(), s.userId());
        }
    }

    private void supprimerMembre(UUID espace, UUID utilisateur) {
        jdbc.update("UPDATE client SET cm_id = NULL WHERE cm_id = ?", utilisateur);
        jdbc.update("UPDATE notification SET cm_id = NULL WHERE cm_id = ?", utilisateur);
        jdbc.update("UPDATE paiement SET saisi_par = NULL WHERE saisi_par = ?", utilisateur);
        jdbc.update("UPDATE journal_activite SET utilisateur_id = NULL, auteur = NULL WHERE utilisateur_id = ?", utilisateur);
        jdbc.update("DELETE FROM app_user WHERE id = ?", utilisateur); // sessions et accès invités partent en cascade
        log.info("Compte membre supprimé (espace {})", espace);
    }

    private void supprimerEspace(UUID espace) {
        List<String> fichiers = jdbc.queryForList("""
                SELECT chemin FROM visuel_genere WHERE workspace_id = ?
                UNION
                SELECT a.chemin FROM client_asset a JOIN client c ON c.id = a.client_id WHERE c.workspace_id = ?
                """, String.class, espace, espace);
        // Les calendriers référencent le client sans cascade : ils partent d'abord, avec leurs publications, visuels et retours
        jdbc.update("DELETE FROM calendrier WHERE workspace_id = ?", espace);
        jdbc.update("DELETE FROM client WHERE workspace_id = ?", espace); // fichiers, comptes sociaux (jetons), contacts et accès invités en cascade
        jdbc.update("DELETE FROM paiement WHERE abonnement_id IN (SELECT id FROM abonnement WHERE workspace_id = ?)", espace);
        jdbc.update("DELETE FROM abonnement WHERE workspace_id = ?", espace);
        jdbc.update("DELETE FROM journal_ia WHERE workspace_id = ?", espace);
        jdbc.update("DELETE FROM journal_activite WHERE workspace_id = ?", espace);
        jdbc.update("DELETE FROM notification WHERE workspace_id = ?", espace);
        jdbc.update("DELETE FROM alerte_masquee WHERE workspace_id = ?", espace);
        jdbc.update("DELETE FROM acces_client WHERE workspace_id = ?", espace);
        jdbc.update("DELETE FROM app_user WHERE workspace_id = ?", espace);
        jdbc.update("DELETE FROM workspace WHERE id = ?", espace);
        FichiersApresCommit.supprimer(stockage, fichiers);
        log.info("Espace {} supprimé à la demande de son administrateur ({} fichier(s))", espace, fichiers.size());
    }
}
