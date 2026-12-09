-- Centre de notifications du CM : retours des clients, comptes à reconnecter, publications échouées.
-- Elles existent en base (et pas seulement par e-mail) pour être lues et supprimées, même pour un client archivé.
CREATE TABLE notification (
    id           UUID PRIMARY KEY,
    workspace_id UUID NOT NULL,
    client_id    UUID,
    cm_id        UUID,
    type         VARCHAR(30) NOT NULL,
    titre        VARCHAR(200) NOT NULL,
    message      TEXT,
    lien         VARCHAR(300),
    lue          BOOLEAN NOT NULL DEFAULT false,
    created_at   TIMESTAMPTZ NOT NULL,
    updated_at   TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_notification_workspace ON notification (workspace_id, created_at DESC);

-- Alertes calculées du tableau de bord que le CM a choisi de masquer.
CREATE TABLE alerte_masquee (
    workspace_id UUID NOT NULL,
    cle          VARCHAR(200) NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace_id, cle)
);
