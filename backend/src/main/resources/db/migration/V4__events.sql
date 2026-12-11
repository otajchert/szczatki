CREATE TABLE event (
    id CHAR(36) NOT NULL PRIMARY KEY,
    slug VARCHAR(120) NOT NULL,
    title_pl VARCHAR(200) NULL,
    title_en VARCHAR(200) NULL,
    description_pl MEDIUMTEXT NULL,
    description_en MEDIUMTEXT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    time_info VARCHAR(100) NULL,
    venue_name VARCHAR(200) NULL,
    venue_address VARCHAR(300) NULL,
    external_url VARCHAR(500) NULL,
    poster_media_id CHAR(36) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uq_event_slug UNIQUE (slug),
    CONSTRAINT fk_event_poster FOREIGN KEY (poster_media_id) REFERENCES media (id) ON DELETE SET NULL
);

CREATE TABLE work_event (
    work_id CHAR(36) NOT NULL,
    event_id CHAR(36) NOT NULL,
    PRIMARY KEY (work_id, event_id),
    INDEX ix_work_event_event (event_id),
    CONSTRAINT fk_work_event_work FOREIGN KEY (work_id) REFERENCES work (id) ON DELETE CASCADE,
    CONSTRAINT fk_work_event_event FOREIGN KEY (event_id) REFERENCES event (id) ON DELETE CASCADE
);
