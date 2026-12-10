package com.okpost.securite;

import com.okpost.admin.Actions;
import com.okpost.admin.JournalService;
import com.okpost.commun.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.UUID;

/** Profil de la personne connectée : son nom, son e-mail et, pour l'administrateur, le nom de l'espace. Le mot de passe est dans /auth. */
@RestController
@RequestMapping("/api/v1/profil")
public class ProfilController {

    public record Profil(UUID id, String nom, String email, String role, String espace) {}

    public record Modification(@NotBlank @Size(max = 150) String nom, @NotBlank @Email String email,
                               @Size(max = 150) String nomEspace, String motDePasseActuel) {}

    private final UtilisateurRepository utilisateurs;
    private final WorkspaceRepository espaces;
    private final PasswordEncoder encodeur;
    private final JournalService journal;
    private final SuppressionCompteService suppression;

    public ProfilController(UtilisateurRepository utilisateurs, WorkspaceRepository espaces, PasswordEncoder encodeur, JournalService journal,
                           SuppressionCompteService suppression) {
        this.utilisateurs = utilisateurs;
        this.espaces = espaces;
        this.encodeur = encodeur;
        this.journal = journal;
        this.suppression = suppression;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Profil lire() {
        Session s = Session.courante();
        s.exigerProprietaire();
        return vue(charger(s));
    }

    /** Changer d'e-mail demande le mot de passe actuel : c'est l'identifiant de connexion. */
    @PatchMapping
    @Transactional
    public Profil modifier(@Valid @RequestBody Modification m) {
        Session s = Session.courante();
        s.exigerProprietaire();
        Utilisateur u = charger(s);
        String email = m.email().trim().toLowerCase();
        if (!email.equalsIgnoreCase(u.getEmail())) {
            if (m.motDePasseActuel() == null || !encodeur.matches(m.motDePasseActuel(), u.getMotDePasseHash())) {
                throw ApiException.requeteInvalide("Pour changer d'e-mail, saisis ton mot de passe actuel");
            }
            if (utilisateurs.existsByEmailIgnoreCase(email)) {
                throw new ApiException(org.springframework.http.HttpStatus.CONFLICT, "Un compte existe déjà avec cet e-mail");
            }
            u.setEmail(email);
        }
        u.setNom(m.nom().trim());
        utilisateurs.save(u);
        if (m.nomEspace() != null && !m.nomEspace().isBlank()) {
            s.exigerAdmin();
            Workspace w = espaces.findById(s.workspaceId()).orElseThrow(() -> ApiException.introuvable("Espace"));
            w.setNom(m.nomEspace().trim());
            espaces.save(w);
        }
        journal.enregistrer(s, Actions.PROFIL_MODIFIE, u.getEmail(), null);
        return vue(u);
    }

    public record DemandeSuppression(@NotBlank String motDePasse) {}

    /** Suppression définitive du compte (de tout l'espace pour l'administrateur) ; le mot de passe est redemandé. */
    @PostMapping("/suppression")
    public void supprimer(@Valid @RequestBody DemandeSuppression d, HttpServletResponse rep) {
        suppression.supprimer(Session.courante(), d.motDePasse());
        rep.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from(AuthController.COOKIE, "").httpOnly(true).path("/api/v1/auth").maxAge(Duration.ZERO).build().toString());
    }

    private Utilisateur charger(Session s) {
        return utilisateurs.findByIdAndWorkspaceId(s.userId(), s.workspaceId()).orElseThrow(() -> ApiException.introuvable("Profil"));
    }

    private Profil vue(Utilisateur u) {
        String espace = espaces.findById(u.getWorkspaceId()).map(Workspace::getNom).orElse("");
        return new Profil(u.getId(), u.getNom(), u.getEmail(), u.getRole().name(), espace);
    }
}
