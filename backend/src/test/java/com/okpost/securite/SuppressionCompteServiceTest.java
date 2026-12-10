package com.okpost.securite;

import com.okpost.client.StockageFichiers;
import com.okpost.commun.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SuppressionCompteServiceTest {

    private final UUID espace = UUID.randomUUID();
    private final UUID user = UUID.randomUUID();
    private final PasswordEncoder encodeur = new BCryptPasswordEncoder(4);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final SuppressionCompteService service = new SuppressionCompteService(utilisateurs, encodeur, jdbc, mock(StockageFichiers.class));

    private void utilisateurExistant() {
        Utilisateur u = new Utilisateur();
        u.setMotDePasseHash(encodeur.encode("secret-123"));
        when(utilisateurs.findByIdAndWorkspaceId(user, espace)).thenReturn(Optional.of(u));
    }

    @Test
    void unMauvaisMotDePasseNeSupprimeRien() {
        utilisateurExistant();
        assertThatThrownBy(() -> service.supprimer(new Session(user, espace, Role.ADMIN), "faux"))
                .isInstanceOf(ApiException.class).hasMessageContaining("Mot de passe incorrect");
        verify(jdbc, never()).update(anyString(), any(Object[].class));
    }

    @Test
    void leSuperAdminEtLInviteNePeuventPasSupprimerLeurCompteIci() {
        assertThatThrownBy(() -> service.supprimer(new Session(user, espace, Role.SUPER_ADMIN), "secret-123")).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> service.supprimer(new Session(user, espace, Role.COLLAB, UUID.randomUUID()), "secret-123")).isInstanceOf(ApiException.class);
        verify(jdbc, never()).update(anyString(), any(Object[].class));
    }

    @Test
    void l_administrateurEffaceTousLEspace() {
        utilisateurExistant();
        service.supprimer(new Session(user, espace, Role.ADMIN), "secret-123");
        verify(jdbc).update("DELETE FROM workspace WHERE id = ?", espace);
        verify(jdbc).update("DELETE FROM app_user WHERE workspace_id = ?", espace);
    }

    @Test
    void unMembreN_effaceQueSonCompte() {
        utilisateurExistant();
        service.supprimer(new Session(user, espace, Role.CM), "secret-123");
        verify(jdbc).update("DELETE FROM app_user WHERE id = ?", user);
        verify(jdbc, never()).update("DELETE FROM workspace WHERE id = ?", espace);
    }
}
