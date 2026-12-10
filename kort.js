const kortStatus = document.querySelector("#bmo-kort-status");

const kort = L.map("bmo-kort").setView([55.68, 12.57], 12);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(kort);

function farveForScore(score) {
    if (score === null) {
        return "#9c8f85";
    }
    if (score >= 4.5) {
        return "#2e8b57";
    }
    if (score >= 3) {
        return "#f2a541";
    }
    return "#d64933";
}

function lavPopup(anmeldelse) {
    const boks = document.createElement("div");

    const navn = document.createElement("strong");
    navn.textContent = anmeldelse.navn;

    const by = document.createElement("p");
    by.textContent = anmeldelse.by;

    const score = document.createElement("p");
    if (anmeldelse.bmo === null) {
        score.textContent = "BMO-score: Ikke oplyst";
    } else {
        score.textContent = "BMO-score: " + anmeldelse.bmo.toLocaleString("da-DK");
    }

    boks.append(navn, by, score);

    if (anmeldelse.link) {
        const link = document.createElement("a");
        link.href = anmeldelse.link;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "Se anmeldelsen ↗";
        boks.append(link);
    }

    return boks;
}

async function hentSteder() {
    try {
        const svar = await fetch("http://127.0.0.1:3000/api/anmeldelser");

        if (!svar.ok) {
            throw new Error("Anmeldelserne kunne ikke hentes");
        }

        const anmeldelser = await svar.json();
        let antal = 0;

        for (const anmeldelse of anmeldelser) {
            if (anmeldelse.lat === null || anmeldelse.lng === null) {
                continue;
            }

            L.circleMarker([anmeldelse.lat, anmeldelse.lng], {
                radius: 9,
                color: "#2b1c15",
                weight: 1,
                fillColor: farveForScore(anmeldelse.bmo),
                fillOpacity: 0.9
            })
                .bindPopup(lavPopup(anmeldelse))
                .addTo(kort);

            antal++;
        }

        kortStatus.textContent = antal + " steder på kortet";
    } catch (fejl) {
        console.error(fejl);
        kortStatus.textContent = "Kunne ikke hente stederne. Kører serveren (npm start)?";
    }
}

hentSteder();
