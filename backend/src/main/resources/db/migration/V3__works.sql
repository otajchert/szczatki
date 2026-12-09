CREATE TABLE work_type (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name_pl VARCHAR(200) NULL,
    name_en VARCHAR(200) NULL
);

CREATE TABLE author (
    id CHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    CONSTRAINT uq_author_name UNIQUE (name)
);

CREATE TABLE media (
    id CHAR(36) NOT NULL PRIMARY KEY,
    type VARCHAR(20) NOT NULL,
    original_file VARCHAR(100) NOT NULL,
    width INT NOT NULL,
    height INT NOT NULL,
    alt_pl VARCHAR(300) NULL,
    alt_en VARCHAR(300) NULL,
    owner_type VARCHAR(20) NOT NULL,
    owner_id CHAR(36) NOT NULL,
    sort_order INT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    INDEX ix_media_owner (owner_type, owner_id)
);

CREATE TABLE work (
    id CHAR(36) NOT NULL PRIMARY KEY,
    slug VARCHAR(120) NOT NULL,
    title_pl VARCHAR(200) NULL,
    title_en VARCHAR(200) NULL,
    description_pl MEDIUMTEXT NULL,
    description_en MEDIUMTEXT NULL,
    year INT NOT NULL,
    type_id BIGINT NOT NULL,
    technique_pl VARCHAR(200) NULL,
    technique_en VARCHAR(200) NULL,
    dimensions VARCHAR(100) NULL,
    main_media_id CHAR(36) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uq_work_slug UNIQUE (slug),
    CONSTRAINT fk_work_type FOREIGN KEY (type_id) REFERENCES work_type (id),
    CONSTRAINT fk_work_main_media FOREIGN KEY (main_media_id) REFERENCES media (id) ON DELETE SET NULL
);

CREATE TABLE work_author (
    work_id CHAR(36) NOT NULL,
    author_id CHAR(36) NOT NULL,
    sort_order INT NOT NULL,
    PRIMARY KEY (work_id, sort_order),
    CONSTRAINT fk_work_author_work FOREIGN KEY (work_id) REFERENCES work (id) ON DELETE CASCADE,
    CONSTRAINT fk_work_author_author FOREIGN KEY (author_id) REFERENCES author (id)
);
