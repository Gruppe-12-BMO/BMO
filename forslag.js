const forslagForm = document.querySelector("#forslag-form");
const navnFelt = document.querySelector("#forslag-navn");
const omraadeFelt = document.querySelector("#forslag-omraade");
const beskedFelt = document.querySelector("#forslag-besked");
const statusTekst = document.querySelector("#forslag-status");
const forslagListe = document.querySelector("#forslag-liste");

async function hentForslag() {
    const svar = await fetch("/api/forslag");
    const forslag = await svar.json();

    forslagListe.innerHTML = "";

    if (forslag.length === 0) {
        forslagListe.textContent = "Der er ingen forslag endnu.";
        return;
    }

    for (let i = 0; i < forslag.length; i++) {
        const punkt = document.createElement("li");
        let tekst = forslag[i].navn + ", " + forslag[i].omraade;

        if (forslag[i].besked) {
            tekst = tekst + " – " + forslag[i].besked;
        }

        punkt.textContent = tekst;
        forslagListe.appendChild(punkt);
    }
}

forslagForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nytForslag = {
        navn: navnFelt.value,
        omraade: omraadeFelt.value,
        besked: beskedFelt.value
    };

    const svar = await fetch("/api/forslag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nytForslag)
    });

    const data = await svar.json();

    if (svar.ok) {
        statusTekst.textContent = "Tak for dit forslag!";
        forslagForm.reset();
        hentForslag();
    } else {
        statusTekst.textContent = data.fejl;
    }
});

hentForslag();
