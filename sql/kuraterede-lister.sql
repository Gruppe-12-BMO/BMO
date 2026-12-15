USE bmo_import;

ALTER TABLE Rating
    ADD COLUMN bmo_sted_id INT UNSIGNED NOT NULL AUTO_INCREMENT UNIQUE;

CREATE TABLE bmo_lister (
                            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                            titel VARCHAR(80) NOT NULL,
                            beskrivelse VARCHAR(500) NOT NULL,
                            ejer CHAR(36) NOT NULL,
                            oprettet TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bmo_liste_steder (
                                  liste_id INT UNSIGNED,
                                  sted_id INT UNSIGNED,

                                  PRIMARY KEY (liste_id, sted_id),
                                  FOREIGN KEY (liste_id) REFERENCES bmo_lister(id) ON DELETE CASCADE,
                                  FOREIGN KEY (sted_id) REFERENCES Rating(bmo_sted_id) ON DELETE CASCADE
);

CREATE TABLE bmo_liste_stemmer (
                                   liste_id INT UNSIGNED,
                                   stemmegiver CHAR(36),
                                   oprettet TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                                   PRIMARY KEY (liste_id, stemmegiver),
                                   FOREIGN KEY (liste_id) REFERENCES bmo_lister(id) ON DELETE CASCADE
);