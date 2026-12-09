package com.okpost.reseaux;

import com.okpost.reseaux.SurveillanceService.Alerte;
import com.okpost.securite.Session;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/surveillance")
public class SurveillanceController {

    private final SurveillanceService surveillance;
    private final com.okpost.notification.NotificationService notifications;

    public SurveillanceController(SurveillanceService surveillance, com.okpost.notification.NotificationService notifications) {
        this.surveillance = surveillance;
        this.notifications = notifications;
    }

    /** Alertes du tableau de bord : ce qui ne partira pas ou a échoué. */
    @GetMapping
    public List<Alerte> alertes() {
        Session s = Session.courante();
        List<Alerte> alertes = surveillance.alertes(s.workspaceId());
        // Une session limitée à un client ne voit que les alertes de ce client
        return s.estCollaborateur() ? alertes.stream().filter(a -> a.clientId().equals(s.clientRestreint())).toList() : alertes;
    }

    /** Masque une alerte du tableau de bord (elle ne réapparaît pas, sauf nouvelle alerte du même genre). */
    @PostMapping("/masquer")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void masquer(@RequestBody Map<String, String> corps) {
        notifications.masquerAlerte(Session.courante().workspaceId(), corps.get("cle"));
    }
}
