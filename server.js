require("dotenv").config();

const path = require("node:path");
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const lavListeRouter = require("./liste-api");

const app = express();

app.use(cors({
    origin: [
        "http://localhost:63342",
        "http://127.0.0.1:63342"
    ],
    credentials: true
}));

const db = mysql.createPool({
    ...(process.env.DB_SOCKET
        ? { socketPath: process.env.DB_SOCKET }
        : {
            host: process.env.DB_HOST || "127.0.0.1",
            port: Number(process.env.DB_PORT) || 3306
        }),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    decimalNumbers: true,
    dateStrings: true
});

app.use("/api/lister", lavListeRouter(db));

app.use(express.json());

const filer = [
    "index.html",
    "bollebasen.html",
    "detNørdedeHjørne.html",
    "lister.html",
    "style.css",
    "bollebasen.css",
    "detNørdedeHjørne.css",
    "lister.css",
    "bollebasen.js",
    "kort.js",
    "score.js",
    "lister.js",
    "bmoData.json",
    "statistik.html",
    "statistik.css",
    "statistik.js",
    "forslag.html",
    "forslag.css",
    "forslag.js"
];

app.get("/", function (req, res) {
    res.sendFile("index.html", { root: __dirname });
});

for (const fil of filer) {
    app.get("/" + encodeURI(fil), function (req, res) {
        res.sendFile(fil, { root: __dirname });
    });
}

app.use("/images", express.static(path.join(__dirname, "images")));

app.get("/api/anmeldelser", async function (req, res) {
    const sted = req.query.sted;
    let filter = "";
    let vaerdier = [];

    if (sted !== undefined) {
        if (typeof sted !== "string" || !/^\d+$/.test(sted)) {
            return res.status(400).json({ fejl: "Ugyldigt stednummer." });
        }

        const stedId = Number(sted);

        if (stedId < 1 || stedId > 4294967295) {
            return res.status(400).json({ fejl: "Ugyldigt stednummer." });
        }

        filter = "WHERE bmo_sted_id = ?";
        vaerdier = [stedId];
    }

    try {
        const [anmeldelser] = await db.execute(`
            SELECT
                Navn AS navn,
                \`By\` AS \`by\`,
                Bolle_rating AS bolle,
                Smor_rating AS smoer,
                Ost_rating AS ost,
                Kaffe_rating AS kaffe,
                Sodt_rating AS soedt,
                OsteType AS ostetype,
                Pris_BMO AS prisBmo,
                Pris_kit AS prisKit,
                \`Besøgt den\` AS dato,
                Link AS link,
                Lat AS lat,
                Lng AS lng,

                ROUND(
                        (3 * Bolle_rating + 2 * Ost_rating + Smor_rating) / 6.0
                            - (GREATEST(Bolle_rating, Ost_rating, Smor_rating)
                            - LEAST(Bolle_rating, Ost_rating, Smor_rating)) / 12.0,
                        1
                ) AS bmo,

                ROUND(
                        (3 * Bolle_rating + 2 * Ost_rating + 2 * Sodt_rating
                            + Smor_rating + Kaffe_rating) / 9.0
                            - (GREATEST(Bolle_rating, Ost_rating, Smor_rating, Sodt_rating, Kaffe_rating)
                            - LEAST(Bolle_rating, Ost_rating, Smor_rating, Sodt_rating, Kaffe_rating)) / 18.0,
                        1
                ) AS kit

            FROM Rating
                     ${filter}
        `, vaerdier);

        res.json(anmeldelser);
    } catch (fejl) {
        console.error(fejl);
        res.status(500).json({
            fejl: "Kunne ikke hente anmeldelser fra MySQL."
        });
    }
});

app.get("/api/forslag", async function (req, res) {
    try {
        const [forslag] = await db.execute(
            "SELECT navn, omraade, besked FROM bmo_forslag ORDER BY oprettet DESC"
        );

        res.json(forslag);
    } catch (fejl) {
        console.error(fejl);
        res.status(500).json({ fejl: "Kunne ikke hente forslag." });
    }
});

app.post("/api/forslag", async function (req, res) {
    const navn = req.body.navn;
    const omraade = req.body.omraade;
    const besked = req.body.besked;

    if (!navn || !omraade) {
        return res.status(400).json({ fejl: "Skriv både navn og by." });
    }

    try {
        await db.execute(
            "INSERT INTO bmo_forslag (navn, omraade, besked) VALUES (?, ?, ?)",
            [navn, omraade, besked]
        );

        res.status(201).json({ besked: "Tak for dit forslag!" });
    } catch (fejl) {
        console.error(fejl);
        res.status(500).json({ fejl: "Kunne ikke gemme forslaget." });
    }
});

app.listen(3000, "127.0.0.1", function () {
    console.log("BMO: http://127.0.0.1:3000");
});