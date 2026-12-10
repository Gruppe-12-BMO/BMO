require("dotenv").config();

const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");

const app = express();

app.use(cors({
    origin: [
        "http://localhost:63342",
        "http://127.0.0.1:63342"
    ]
}));

const db = mysql.createPool({
    ...(process.env.DB_SOCKET
        ? { socketPath: process.env.DB_SOCKET }
        : { host: process.env.DB_HOST || "127.0.0.1", port: Number(process.env.DB_PORT) || 3306 }),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    decimalNumbers: true,
    dateStrings: true
});

app.get("/api/anmeldelser", async function (req, res) {
    try {
        const [anmeldelser] = await db.query(`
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
        `);

        res.json(anmeldelser);
    } catch (fejl) {
        console.error(fejl);
        res.status(500).json({
            fejl: "Kunne ikke hente anmeldelser fra MySQL."
        });
    }
});

app.listen(3000, "127.0.0.1", function () {
    console.log("API: http://127.0.0.1:3000/api/anmeldelser");
});