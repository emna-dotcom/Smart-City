PRAGMA foreign_keys = ON;
DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS emergency_calls;

-- Suppression des anciennes tables (pour pouvoir relancer le script)
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS map_events;
DROP TABLE IF EXISTS alerts;
DROP TABLE IF EXISTS zones;
DROP TABLE IF EXISTS news;
DROP TABLE IF EXISTS report_media;
DROP TABLE IF EXISTS report_updates;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS report_categories;
DROP TABLE IF EXISTS otp_codes;
DROP TABLE IF EXISTS users;

-- ---------------------------------------------------------------------
-- 1. Utilisateurs (citoyens et administrateurs)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name           TEXT    NOT NULL,
  email               TEXT    UNIQUE,
  phone               TEXT,
  cin_last4           TEXT,                          -- seuls les 4 derniers chiffres sont affichés
  cin_hash            TEXT,                          -- CIN complet, haché
  birth_date          TEXT,                          -- citoyen
  establishment       TEXT,                          -- partie concernée
  address             TEXT,
  matricule           TEXT    UNIQUE,
  agent_name          TEXT,
  password_hash       TEXT,                          -- mot de passe haché
  role                TEXT    NOT NULL DEFAULT 'citoyen' CHECK (role IN ('citoyen', 'partie', 'admin')),
  is_verified         INTEGER NOT NULL DEFAULT 0,    -- 1 = identité vérifiée
  sms_alerts          INTEGER NOT NULL DEFAULT 1,    -- 1 = oui, 0 = non
  email_notifications INTEGER NOT NULL DEFAULT 1,
  push_notifications  INTEGER NOT NULL DEFAULT 0,
  preferred_zone      TEXT,
  language            TEXT    NOT NULL DEFAULT 'Français',
  created_at          TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 2. Codes de vérification par SMS (écran OTP)
-- ---------------------------------------------------------------------
CREATE TABLE otp_codes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash   TEXT    NOT NULL,                      -- code à 6 chiffres, haché
  expires_at  TEXT    NOT NULL,
  is_used     INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------
-- 3. Catégories de déclarations
-- ---------------------------------------------------------------------
CREATE TABLE report_categories (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name  TEXT NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- 4. Déclarations (signalements des citoyens)
-- ---------------------------------------------------------------------
CREATE TABLE reports (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  report_code  TEXT    NOT NULL UNIQUE,              -- ex. DEC-2025-0842
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id  INTEGER NOT NULL REFERENCES report_categories(id),
  title        TEXT    NOT NULL,
  description  TEXT,
  place        TEXT    NOT NULL,                     -- adresse ou lieu
  kind         TEXT    NOT NULL DEFAULT 'probleme' CHECK (kind IN ('probleme', 'reclamation')),
  receiver_id  INTEGER REFERENCES users(id),     -- récepteur (partie concernée)
  gravity      TEXT    NOT NULL DEFAULT 'Moyenne' CHECK (gravity IN ('Faible', 'Moyenne', 'Grave')),
  latitude     REAL,                                 -- à remplir plus tard (carte)
  longitude    REAL,
  urgency      TEXT    NOT NULL DEFAULT 'Normal' CHECK (urgency IN ('Faible', 'Normal', 'Urgent')),
  status       TEXT    NOT NULL DEFAULT 'En attente' CHECK (status IN ('En attente', 'En cours', 'Résolue')),
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Étapes du suivi d'une déclaration (la timeline de la page détail)
CREATE TABLE report_updates (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id   INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  step        TEXT    NOT NULL,                      -- ex. 'Déclaration reçue', 'Prise en charge'
  message     TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Photos ou vidéos jointes à une déclaration
CREATE TABLE report_media (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id   INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  file_path   TEXT    NOT NULL,
  media_type  TEXT    NOT NULL CHECK (media_type IN ('image', 'video')),
  size_mo     REAL    CHECK (size_mo <= 20)          -- limite de 20 Mo du formulaire
);

-- ---------------------------------------------------------------------
-- 5. Actualités
-- ---------------------------------------------------------------------
CREATE TABLE news (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  title             TEXT    NOT NULL,
  category          TEXT    NOT NULL CHECK (category IN ('Services publics', 'Urgences', 'Travaux', 'Événements')),
  excerpt           TEXT,                            -- court texte affiché sur la carte
  content           TEXT,                            -- texte complet de l'article
  image_url         TEXT,
  is_featured       INTEGER NOT NULL DEFAULT 0,      -- 1 = grande une
  status            TEXT    NOT NULL DEFAULT 'publié' CHECK (status IN ('brouillon', 'en attente', 'publié', 'refusé')),
  author_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
  published_at      TEXT    NOT NULL,
  reading_time_min  INTEGER
);

-- ---------------------------------------------------------------------
-- 6. Zones géographiques
-- ---------------------------------------------------------------------
CREATE TABLE zones (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE,
  radius_km   REAL,
  population  INTEGER
);

-- ---------------------------------------------------------------------
-- 7. Alertes d'urgence envoyées par les autorités
-- ---------------------------------------------------------------------
CREATE TABLE alerts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  alert_type  TEXT    NOT NULL,                     -- ex. Inondation, Incendie, Fortes pluies
  severity    TEXT    NOT NULL CHECK (severity IN ('Moyen', 'Élevé', 'Critique')),
  zone_id     INTEGER NOT NULL REFERENCES zones(id),
  message     TEXT,
  sms_sent    INTEGER NOT NULL DEFAULT 0,           -- nombre de SMS envoyés
  sent_by     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status      TEXT    NOT NULL DEFAULT 'validée' CHECK (status IN ('en attente', 'validée', 'refusée')),
  via_sms     INTEGER NOT NULL DEFAULT 1,
  on_site     INTEGER NOT NULL DEFAULT 1,
  party_id    INTEGER REFERENCES users(id),     -- urgence transférée à cette partie
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 8. Événements affichés sur la carte
-- ---------------------------------------------------------------------
CREATE TABLE map_events (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type     TEXT    NOT NULL CHECK (event_type IN ('accident', 'travaux', 'crime', 'emergency')),
  title          TEXT    NOT NULL,
  description    TEXT,
  location_name  TEXT,
  latitude       REAL,
  longitude      REAL,
  status         TEXT,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 9. Notifications (cloche et page Alertes du citoyen)
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT    NOT NULL,
  message     TEXT,
  is_read     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 10. Avis (anonymes ou nominatifs)
CREATE TABLE feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,   -- NULL = anonyme
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- 11. Appels d'urgence (via le site ou tactile)
CREATE TABLE emergency_calls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('site', 'tactile')),
  latitude REAL, longitude REAL,
  party_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- =====================================================================
-- DONNÉES DE DÉMONSTRATION
-- =====================================================================

-- Utilisateurs
-- Les comptes de démonstration n'ont pas de mot de passe : ajoutez-en
-- avec votre backend (ils doivent être hachés).
INSERT INTO users (id, full_name, email, phone, cin_last4, role, is_verified, sms_alerts, email_notifications, push_notifications, preferred_zone) VALUES
  (1, 'Sarra Ben Ali',   'sarra.benali@email.tn',      '+216 55 123 842', '6742', 'citoyen', 1, 1, 1, 0, 'Tunis Centre'),
  (2, 'Amine Jaziri',    'amine.jaziri@exemple.tn',    NULL,              NULL,   'citoyen', 1, 1, 1, 0, NULL),
  (3, 'Leïla Trabelsi',  'leila.trabelsi@exemple.tn',  NULL,              NULL,   'citoyen', 1, 1, 1, 0, NULL),
  (4, 'Mohamed Khalil',  'mohamed.khalil@exemple.tn',  NULL,              NULL,   'admin',   1, 1, 1, 0, NULL);

-- Catégories
INSERT INTO report_categories (name) VALUES
  ('Accident'), ('Travaux'), ('Crime'), ('Éclairage public'), ('Déchets'), ('Voirie'), ('Autre');

-- Déclarations
INSERT INTO reports (id, report_code, user_id, category_id, title, description, place, urgency, status, created_at) VALUES
  (1, 'DEC-2025-0842', 1,
   (SELECT id FROM report_categories WHERE name = 'Éclairage public'),
   'Lampadaire hors service',
   'Le lampadaire devant l''école primaire ne fonctionne plus depuis trois nuits. La zone est très sombre après 19h et présente un risque pour les piétons.',
   'Av. de l''Indépendance, Tunis', 'Normal', 'En cours', '2025-06-14 08:42'),
  (2, 'DEC-2025-0789', 2,
   (SELECT id FROM report_categories WHERE name = 'Déchets'),
   'Dépôt sauvage de déchets',
   NULL,
   'Quartier El Amal', 'Normal', 'En attente', '2025-06-12 17:20'),
  (3, 'DEC-2025-0712', 3,
   (SELECT id FROM report_categories WHERE name = 'Voirie'),
   'Nid-de-poule dangereux',
   NULL,
   'Route de l''Aéroport', 'Urgent', 'Résolue', '2025-06-08 10:05');

-- Suivi des déclarations
INSERT INTO report_updates (report_id, step, message, created_at) VALUES
  (1, 'Déclaration reçue', 'Votre demande a été enregistrée.', '2025-06-14 08:42'),
  (1, 'Prise en charge', 'L''équipe technique a été informée. Intervention prévue sous 48 heures.', '2025-06-14 10:15'),
  (2, 'Déclaration reçue', 'Votre demande a été enregistrée.', '2025-06-12 17:20'),
  (3, 'Déclaration reçue', 'Votre demande a été enregistrée.', '2025-06-08 10:05');

-- Actualités
INSERT INTO news (id, title, category, excerpt, content, image_url, is_featured, status, author_id, published_at, reading_time_min) VALUES
  (1,
   'Une mobilité plus fluide au cœur de la ville',
   'Services publics',
   'Le gouvernorat déploie un nouveau plan de circulation et renforce les lignes de transport public.',
   'Le gouvernorat présente un nouveau plan de circulation pour améliorer les déplacements quotidiens et renforcer les transports collectifs.

À partir de lundi, plusieurs mesures entreront progressivement en vigueur au centre-ville. Cette initiative résulte de six mois d''études et de consultations auprès des habitants, commerçants et associations locales.

Des déplacements plus simples

Le plan prévoit l''optimisation des feux de circulation, la création de nouvelles voies réservées et le renforcement de plusieurs lignes de transport public aux heures de pointe.

« Notre priorité est d''offrir une ville plus accessible, plus sûre et plus agréable pour toutes et tous. » — Direction de la mobilité urbaine

Les citoyens peuvent consulter la carte interactive pour suivre les changements et signaler toute difficulté directement depuis Smart City.',
   'https://images.unsplash.com/photo-1702725542848-ab2f0b29ffae?auto=format&fit=crop&w=1200&q=80',
   1, 'publié', 4, '2025-06-14', 4),
  (2,
   'Réaménagement de l''avenue Habib Bourguiba',
   'Travaux',
   'Les travaux débuteront lundi et se poursuivront pendant trois semaines.',
   NULL,
   'https://images.unsplash.com/photo-1793296321374-3e7f6dad2d31?auto=format&fit=crop&w=1200&q=80',
   0, 'publié', 4, '2025-06-13', NULL),
  (3,
   'La semaine citoyenne commence samedi',
   'Événements',
   'Ateliers, rencontres et consultations publiques dans plusieurs quartiers.',
   NULL,
   'https://images.unsplash.com/photo-1783815412573-fa748a0dcbab?auto=format&fit=crop&w=1200&q=80',
   0, 'publié', 4, '2025-06-11', NULL);

-- Zones
INSERT INTO zones (name, radius_km, population) VALUES
  ('Tunis Centre · Zone 3', 4.5, 18420),
  ('Tunis Centre',          NULL, NULL),
  ('El Menzah',             NULL, NULL),
  ('Grand Tunis',           NULL, NULL),
  ('Borj Cédria',           NULL, NULL),
  ('La Marsa',              NULL, NULL);

-- Alertes envoyées (historique)
INSERT INTO alerts (alert_type, severity, zone_id, message, sms_sent, sent_by, created_at) VALUES
  ('Fortes pluies', 'Élevé',
   (SELECT id FROM zones WHERE name = 'Grand Tunis'),
   'Fortes pluies attendues dès 18h — Évitez les routes inondables.',
   42681, 4, '2025-06-12 16:30'),
  ('Incendie', 'Critique',
   (SELECT id FROM zones WHERE name = 'Borj Cédria'),
   NULL, 8209, 4, '2025-05-28 11:15'),
  ('Vents violents', 'Moyen',
   (SELECT id FROM zones WHERE name = 'La Marsa'),
   NULL, 16430, 4, '2025-05-14 08:05');

-- Événements de la carte
-- La première ligne vient de la fenêtre détaillée du prototype.
-- Les quatre autres sont des exemples : le prototype ne contient pas leurs détails.
-- Remplacez latitude et longitude par de vraies coordonnées.
INSERT INTO map_events (event_type, title, description, location_name, status) VALUES
  ('travaux',   'Travaux de réfection de la chaussée',
   'Circulation alternée sur l''avenue Mohamed V jusqu''à 18h.',
   'Avenue Mohamed V', 'En cours'),
  ('accident',  'Accident signalé (exemple)',  NULL, NULL, NULL),
  ('travaux',   'Travaux signalés (exemple)',  NULL, NULL, NULL),
  ('crime',     'Incident signalé (exemple)',  NULL, NULL, NULL),
  ('emergency', 'Urgence signalée (exemple)',  NULL, NULL, NULL);

-- Notifications de Sarra (la cloche affiche 2)
INSERT INTO notifications (user_id, title, message, is_read, created_at) VALUES
  (1, 'Déclaration prise en charge',
   'Votre déclaration DEC-2025-0842 a été prise en charge par l''équipe technique.',
   0, '2025-06-14 10:15'),
  (1, 'Alerte météo',
   'Fortes pluies attendues dès 18h. Évitez les routes inondables.',
   0, '2025-06-14 10:15');

-- =====================================================================
-- EXEMPLES DE REQUÊTES POUR TESTER
-- =====================================================================

-- Déclarations de Sarra, avec leur catégorie
-- SELECT r.report_code, r.title, c.name AS categorie, r.status
-- FROM reports r
-- JOIN report_categories c ON c.id = r.category_id
-- JOIN users u ON u.id = r.user_id
-- WHERE u.full_name = 'Sarra Ben Ali';

-- Nombre de déclarations par statut
-- SELECT status, COUNT(*) AS total FROM reports GROUP BY status;

-- Suivi d'une déclaration, étape par étape
-- SELECT step, message, created_at FROM report_updates
-- WHERE report_id = (SELECT id FROM reports WHERE report_code = 'DEC-2025-0842')
-- ORDER BY created_at;

-- =====================================================================
-- DONNÉES AJOUTÉES POUR LES RÔLES (partie concernée) ET LA CARTE
-- =====================================================================
INSERT INTO users (id, full_name, email, phone, establishment, address, matricule, agent_name, role, is_verified) VALUES
  (5, 'Protection Civile', 'pc@exemple.tn', '+216 71 000 198', 'Protection Civile', 'Rue de la Liberté, Tunis', 'PC-001', 'Karim Mansour', 'partie', 1),
  (6, 'STEG – Éclairage public', 'steg@exemple.tn', '+216 71 000 200', 'STEG – Éclairage public', 'Bd du 7 Novembre, Tunis', 'ST-002', 'Nadia Gharbi', 'partie', 1);
UPDATE reports SET latitude = 36.8065, longitude = 10.1815, receiver_id = 6, kind = 'reclamation' WHERE id = 1;
UPDATE reports SET latitude = 36.7948, longitude = 10.1432 WHERE id = 2;
UPDATE reports SET latitude = 36.8510, longitude = 10.2272 WHERE id = 3;
UPDATE map_events SET latitude = 36.8002, longitude = 10.1858 WHERE id = 1;
UPDATE map_events SET latitude = 36.8190, longitude = 10.1650 WHERE id = 2;
UPDATE map_events SET latitude = 36.7870, longitude = 10.1700 WHERE id = 3;
UPDATE map_events SET latitude = 36.8300, longitude = 10.2000 WHERE id = 4;
UPDATE map_events SET latitude = 36.8100, longitude = 10.1500 WHERE id = 5;
INSERT INTO news (title, category, excerpt, content, status, author_id, published_at) VALUES
  ('Coupure d''eau programmée à El Menzah', 'Services publics', 'Intervention jeudi de 9h à 14h.', 'Intervention jeudi de 9h à 14h.', 'en attente', 6, '2026-12-19');
INSERT INTO alerts (alert_type, severity, zone_id, message, sms_sent, sent_by, status, on_site) VALUES
  ('Incendie', 'Élevé', (SELECT id FROM zones WHERE name = 'El Menzah'), 'Incendie signalé près du marché, évitez le secteur.', 0, 5, 'en attente', 0);
INSERT INTO feedback (user_id, content) VALUES (NULL, 'Merci pour cette plateforme, très utile.');
INSERT INTO emergency_calls (user_id, channel, latitude, longitude) VALUES (1, 'site', 36.8065, 10.1815);
