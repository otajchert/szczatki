CREATE TABLE page (
    id CHAR(36) NOT NULL PRIMARY KEY,
    page_key VARCHAR(50) NOT NULL,
    content_pl MEDIUMTEXT NULL,
    content_en MEDIUMTEXT NULL,
    photo_media_id CHAR(36) NULL,
    CONSTRAINT uq_page_key UNIQUE (page_key),
    CONSTRAINT fk_page_photo FOREIGN KEY (photo_media_id) REFERENCES media (id) ON DELETE SET NULL
);

-- one settings row; both exist (empty) from the start, so the site never 404s on them
CREATE TABLE site_settings (
    id INT NOT NULL PRIMARY KEY,
    address VARCHAR(500) NULL,
    email VARCHAR(200) NULL,
    privacy_note_pl VARCHAR(1000) NULL,
    privacy_note_en VARCHAR(1000) NULL
);

CREATE TABLE site_social (
    settings_id INT NOT NULL,
    sort_order INT NOT NULL,
    label VARCHAR(50) NULL,
    url VARCHAR(500) NOT NULL,
    PRIMARY KEY (settings_id, sort_order),
    CONSTRAINT fk_site_social_settings FOREIGN KEY (settings_id) REFERENCES site_settings (id) ON DELETE CASCADE
);

INSERT INTO page (id, page_key) VALUES (UUID(), 'about');
INSERT INTO site_settings (id) VALUES (1);
