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
    "bmoData.json"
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

app.listen(3000, "127.0.0.1", function () {
    console.log("BMO: http://127.0.0.1:3000");
});