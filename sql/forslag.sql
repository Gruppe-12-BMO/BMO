USE bmo_import;

CREATE TABLE bmo_forslag (
                             id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                             navn VARCHAR(100) NOT NULL,
                             omraade VARCHAR(100) NOT NULL,
                             besked VARCHAR(500),
                             oprettet TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
