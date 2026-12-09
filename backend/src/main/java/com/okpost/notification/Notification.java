package com.okpost.notification;

import com.okpost.commun.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.util.UUID;

/** Une notification du CM : ce qui vient de se passer et où aller pour le régler. */
@Entity
@Table(name = "notification")
public class Notification extends BaseEntity {

    @Column(name = "workspace_id", nullable = false)
    private UUID workspaceId;

    @Column(name = "client_id")
    private UUID clientId;

    @Column(name = "cm_id")
    private UUID cmId;

    @Column(nullable = false)
    private String type;

    @Column(nullable = false)
    private String titre;

    private String message;

    private String lien;

    private boolean lue;

    public UUID getWorkspaceId() { return workspaceId; }
    public void setWorkspaceId(UUID workspaceId) { this.workspaceId = workspaceId; }
    public UUID getClientId() { return clientId; }
    public void setClientId(UUID clientId) { this.clientId = clientId; }
    public UUID getCmId() { return cmId; }
    public void setCmId(UUID cmId) { this.cmId = cmId; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getTitre() { return titre; }
    public void setTitre(String titre) { this.titre = titre; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getLien() { return lien; }
    public void setLien(String lien) { this.lien = lien; }
    public boolean isLue() { return lue; }
    public void setLue(boolean lue) { this.lue = lue; }
}
