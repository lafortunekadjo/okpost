package com.okpost.notification;

import com.okpost.client.Client;
import com.okpost.commun.ApiException;
import com.okpost.securite.Role;
import com.okpost.securite.Session;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Notifications du CM. Elles sont enregistrées au moment de l'événement, quel que soit l'état du client (archivé compris) :
 * un retour client ou un compte perdu ne doit jamais passer inaperçu parce que l'e-mail n'est pas configuré ou n'a pas de destinataire.
 */
@Service
public class NotificationService {

    public record NotificationVue(UUID id, UUID clientId, String type, String titre, String message, String lien,
                                  boolean lue, Instant date) {}

    private final NotificationRepository depot;
    private final JdbcTemplate jdbc;

    public NotificationService(NotificationRepository depot, JdbcTemplate jdbc) {
        this.depot = depot;
        this.jdbc = jdbc;
    }

    @Transactional
    public void creer(Client c, String type, String titre, String message, String lien) {
        Notification n = new Notification();
        n.setWorkspaceId(c.getWorkspaceId());
        n.setClientId(c.getId());
        n.setCmId(c.getCmId());
        n.setType(type);
        n.setTitre(titre.length() > 200 ? titre.substring(0, 200) : titre);
        n.setMessage(message);
        n.setLien(lien != null && lien.length() > 300 ? lien.substring(0, 300) : lien);
        depot.save(n);
    }

    @Transactional(readOnly = true)
    public List<NotificationVue> lister(Session s) {
        return depot.findTop100ByWorkspaceIdOrderByCreatedAtDesc(s.workspaceId()).stream()
                .filter(n -> visible(s, n))
                .map(n -> new NotificationVue(n.getId(), n.getClientId(), n.getType(), n.getTitre(), n.getMessage(), n.getLien(),
                        n.isLue(), n.getCreatedAt()))
                .toList();
    }

    @Transactional
    public void marquerLues(Session s) {
        depot.findTop100ByWorkspaceIdOrderByCreatedAtDesc(s.workspaceId()).stream()
                .filter(n -> !n.isLue() && visible(s, n)).forEach(n -> n.setLue(true));
    }

    @Transactional
    public void supprimer(Session s, UUID id) {
        Notification n = depot.findById(id).filter(x -> x.getWorkspaceId().equals(s.workspaceId()) && visible(s, x))
                .orElseThrow(() -> ApiException.introuvable("Notification"));
        depot.delete(n);
    }

    @Transactional
    public void toutSupprimer(Session s) {
        depot.deleteAll(depot.findTop100ByWorkspaceIdOrderByCreatedAtDesc(s.workspaceId()).stream().filter(n -> visible(s, n)).toList());
    }

    /** Un CM ne voit que les notifications de ses clients ; un collaborateur invité, que celles de son client. */
    private static boolean visible(Session s, Notification n) {
        if (s.estCollaborateur()) return s.clientRestreint().equals(n.getClientId());
        return s.role() != Role.CM || n.getCmId() == null || n.getCmId().equals(s.userId());
    }

    // --- Alertes calculées du tableau de bord que l'on masque ---

    @Transactional(readOnly = true)
    public Set<String> alertesMasquees(UUID workspaceId) {
        return new HashSet<>(jdbc.queryForList("SELECT cle FROM alerte_masquee WHERE workspace_id = ?", String.class, workspaceId));
    }

    @Transactional
    public void masquerAlerte(UUID workspaceId, String cle) {
        if (cle == null || cle.isBlank() || cle.length() > 200) throw ApiException.requeteInvalide("Alerte inconnue");
        jdbc.update("INSERT INTO alerte_masquee (workspace_id, cle) VALUES (?, ?) ON CONFLICT DO NOTHING", workspaceId, cle);
    }
}
