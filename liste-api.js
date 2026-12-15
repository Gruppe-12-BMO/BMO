const express = require("express");
const { randomUUID } = require("node:crypto");

function hentBruger(req, res) {
    const cookies = req.get("Cookie") || "";
    const gemtBruger = cookies.match(/(?:^|; *)bmo_listebruger=([a-f0-9-]{36})(?:;|$)/);

    if (gemtBruger) {
        return gemtBruger[1];
    }

    const id = randomUUID();

    res.cookie("bmo_listebruger", id, {
        httpOnly: true,
        sameSite: "strict",
        secure: req.secure,
        path: "/api/lister",
        maxAge: 365 * 24 * 60 * 60 * 1000
    });

    return id;
}

function gyldigtId(id) {
    return Number.isInteger(id) && id > 0 && id <= 4294967295;
}

function lavListeRouter(db) {
    const router = express.Router();
    router.use(express.json({ limit: "16kb" }));

    router.get("/steder", async function (req, res) {
        const [anmeldelser] = await db.query(`
            SELECT bmo_sted_id AS id, Navn AS navn, \`By\` AS \`by\`
            FROM Rating
            WHERE Navn IS NOT NULL AND TRIM(Navn) <> ''
            ORDER BY Navn, \`By\`, \`Besøgt den\` DESC, bmo_sted_id DESC
        `);

        const steder = [];

        for (const anmeldelse of anmeldelser) {
            const findesAllerede = steder.some(function (sted) {
                return sted.navn === anmeldelse.navn && sted.by === anmeldelse.by;
            });

            if (!findesAllerede) {
                steder.push(anmeldelse);
            }
        }

        res.json(steder);
    });

    router.get("/", async function (req, res) {
        const bruger = hentBruger(req, res);
        res.set("Cache-Control", "private, no-store");

        const [raekker] = await db.execute(`
            SELECT l.id, l.titel, l.beskrivelse,
                   l.ejer = ? AS erEjer,
                   COALESCE(s.antal, 0) AS stemmer,
                   egen.liste_id IS NOT NULL AS harStemt,
                   r.bmo_sted_id AS stedId,
                   r.Navn AS stedNavn,
                   r.\`By\` AS stedBy
            FROM bmo_lister AS l
                     LEFT JOIN (
                SELECT liste_id, COUNT(*) AS antal
                FROM bmo_liste_stemmer
                GROUP BY liste_id
            ) AS s ON s.liste_id = l.id
                     LEFT JOIN bmo_liste_stemmer AS egen
                               ON egen.liste_id = l.id AND egen.stemmegiver = ?
                     LEFT JOIN bmo_liste_steder AS ls ON ls.liste_id = l.id
                     LEFT JOIN Rating AS r ON r.bmo_sted_id = ls.sted_id
            ORDER BY stemmer DESC, l.id DESC, r.Navn, r.bmo_sted_id
        `, [bruger, bruger]);

        const lister = new Map();

        for (const raekke of raekker) {
            if (!lister.has(raekke.id)) {
                lister.set(raekke.id, {
                    id: raekke.id,
                    titel: raekke.titel,
                    beskrivelse: raekke.beskrivelse,
                    stemmer: Number(raekke.stemmer),
                    erEjer: Boolean(raekke.erEjer),
                    harStemt: Boolean(raekke.harStemt),
                    steder: []
                });
            }

            if (raekke.stedId !== null) {
                const liste = lister.get(raekke.id);

                liste.steder.push({
                    id: raekke.stedId,
                    navn: raekke.stedNavn,
                    by: raekke.stedBy
                });
            }
        }

        res.json(Array.from(lister.values()));
    });

    router.post("/", async function (req, res) {
        const { titel, beskrivelse, stedIds } = req.body || {};

        if (typeof titel !== "string" || typeof beskrivelse !== "string") {
            return res.status(400).json({ fejl: "Udfyld titel og beskrivelse." });
        }

        const listeTitel = titel.trim();
        const listeBeskrivelse = beskrivelse.trim();

        if (!listeTitel || listeTitel.length > 80 || !listeBeskrivelse || listeBeskrivelse.length > 500) {
            return res.status(400).json({ fejl: "Udfyld titel og beskrivelse." });
        }

        if (!Array.isArray(stedIds) || stedIds.length === 0 || !stedIds.every(gyldigtId)) {
            return res.status(400).json({ fejl: "Vælg mindst ét sted fra Bollebasen." });
        }

        const steder = Array.from(new Set(stedIds));
        const ejer = hentBruger(req, res);
        const forbindelse = await db.getConnection();

        try {
            await forbindelse.beginTransaction();

            const [nyListe] = await forbindelse.execute(`
                INSERT INTO bmo_lister (titel, beskrivelse, ejer)
                VALUES (?, ?, ?)
            `, [listeTitel, listeBeskrivelse, ejer]);

            const [resultat] = await forbindelse.query(`
                INSERT INTO bmo_liste_steder (liste_id, sted_id)
                SELECT ?, bmo_sted_id
                FROM Rating
                WHERE bmo_sted_id IN (?) AND NULLIF(TRIM(Navn), '') IS NOT NULL
            `, [nyListe.insertId, steder]);

            if (resultat.affectedRows !== steder.length) {
                await forbindelse.rollback();
                return res.status(400).json({ fejl: "Et af de valgte steder findes ikke længere." });
            }

            await forbindelse.commit();
            res.status(201).json({ id: nyListe.insertId });
        } catch (fejl) {
            await forbindelse.rollback();
            throw fejl;
        } finally {
            forbindelse.release();
        }
    });

    router.put("/:id/steder/:stedId", async function (req, res) {
        const listeId = Number(req.params.id);
        const stedId = Number(req.params.stedId);

        if (!gyldigtId(listeId) || !gyldigtId(stedId)) {
            return res.status(400).json({ fejl: "Ugyldigt sted eller liste." });
        }

        const bruger = hentBruger(req, res);
        const [lister] = await db.execute(
            "SELECT ejer FROM bmo_lister WHERE id = ?",
            [listeId]
        );
        const liste = lister[0];

        if (!liste || liste.ejer !== bruger) {
            return res.status(403).json({ fejl: "Du kan tilføje steder til dine egne lister." });
        }

        const [steder] = await db.execute(`
            SELECT bmo_sted_id
            FROM Rating
            WHERE bmo_sted_id = ? AND NULLIF(TRIM(Navn), '') IS NOT NULL
        `, [stedId]);

        if (steder.length === 0) {
            return res.status(404).json({ fejl: "Stedet findes ikke længere." });
        }

        await db.execute(`
            INSERT INTO bmo_liste_steder (liste_id, sted_id)
            VALUES (?, ?)
                ON DUPLICATE KEY UPDATE sted_id = bmo_liste_steder.sted_id
        `, [listeId, stedId]);

        res.sendStatus(204);
    });

    router.put("/:id/stemme", async function (req, res) {
        const listeId = Number(req.params.id);

        if (!gyldigtId(listeId)) {
            return res.status(400).json({ fejl: "Ugyldigt listenummer." });
        }

        const bruger = hentBruger(req, res);
        const [lister] = await db.execute(
            "SELECT ejer FROM bmo_lister WHERE id = ?",
            [listeId]
        );
        const liste = lister[0];

        if (!liste) {
            return res.status(404).json({ fejl: "Listen findes ikke længere." });
        }

        if (liste.ejer === bruger) {
            return res.status(403).json({ fejl: "Du kan stemme på andres lister." });
        }

        await db.execute(`
            INSERT INTO bmo_liste_stemmer (liste_id, stemmegiver)
            VALUES (?, ?)
                ON DUPLICATE KEY UPDATE stemmegiver = bmo_liste_stemmer.stemmegiver
        `, [listeId, bruger]);

        res.sendStatus(204);
    });

    router.get("/:id/steder/:stedId/aabn", async function (req, res) {
        const listeId = Number(req.params.id);
        const stedId = Number(req.params.stedId);

        if (!gyldigtId(listeId) || !gyldigtId(stedId)) {
            return res.status(400).send("Ugyldigt sted eller liste.");
        }

        const [steder] = await db.execute(`
            SELECT sted_id
            FROM bmo_liste_steder
            WHERE liste_id = ? AND sted_id = ?
        `, [listeId, stedId]);

        if (steder.length === 0) {
            return res.status(404).send("Stedet findes ikke på denne liste.");
        }

        res.redirect("/bollebasen.html?sted=" + stedId);
    });

    router.use(function (fejl, req, res, next) {
        if (res.headersSent) {
            return next(fejl);
        }

        if (fejl.status === 400 || fejl.status === 413) {
            return res.status(fejl.status).json({
                fejl: "Listen kunne ikke behandles."
            });
        }

        console.error(fejl);
        res.status(500).json({
            fejl: "Der opstod en fejl ved forbindelsen til databasen."
        });
    });

    return router;
}

module.exports = lavListeRouter;