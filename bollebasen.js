const soegefelt = document.querySelector("#bollebase-soeg");
const sortering = document.querySelector("#bollebase-sortering");
const liste = document.querySelector("#bollebase-liste");
const statusTekst = document.querySelector("#bollebase-status");
const skabelon = document.querySelector("#bollebase-kort");

let anmeldelser = [];
const valgtSted = new URLSearchParams(location.search).get("sted");

function visTal(tal) {
    if (tal === null) {
        return "Ikke oplyst";
    }

    return tal.toLocaleString("da-DK");
}

function visPris(pris) {
    if (pris === null) {
        return "Ikke oplyst";
    }

    return visTal(pris) + " kr.";
}

function visKort(anmeldelse) {
    const kort = skabelon.content.cloneNode(true);

    kort.querySelector(".kort-navn").textContent = anmeldelse.navn;
    kort.querySelector(".kort-by").textContent = anmeldelse.by;
    kort.querySelector(".kort-score").textContent =
        "BMO-score " + visTal(anmeldelse.bmo);

    kort.querySelector(".kort-karakterer").textContent =
        "Bolle " + visTal(anmeldelse.bolle) +
        " · Smør " + visTal(anmeldelse.smoer) +
        " · Ost " + visTal(anmeldelse.ost) +
        " · Kaffe " + visTal(anmeldelse.kaffe) +
        " · Sødt " + visTal(anmeldelse.soedt) +
        " · KIT-score " + visTal(anmeldelse.kit);

    kort.querySelector(".kort-ost").textContent =
        "Ostetype: " + anmeldelse.ostetype;

    kort.querySelector(".kort-priser").textContent =
        "BMO-pris: " + visPris(anmeldelse.prisBmo) +
        " · KIT-pris: " + visPris(anmeldelse.prisKit);

    kort.querySelector(".kort-dato").textContent =
        "Besøgt: " + anmeldelse.dato;

    kort.querySelector(".kort-link").href = anmeldelse.link;

    if (valgtSted !== null) {
        kort.querySelector("details").open = true;
    }

    liste.appendChild(kort);
}

function visAnmeldelser() {
    const soegning = soegefelt.value.trim().toLocaleLowerCase("da");
    const sorteringValg = sortering.value;

    const fundne = anmeldelser.filter(function (anmeldelse) {
        const tekst = anmeldelse.navn + " " + anmeldelse.by;
        return tekst.toLocaleLowerCase("da").includes(soegning);
    });

    fundne.sort(function (a, b) {
        if (sorteringValg === "navn") {
            return a.navn.localeCompare(b.navn, "da");
        }

        return b[sorteringValg] - a[sorteringValg];
    });

    liste.replaceChildren();

    if (fundne.length === 0) {
        statusTekst.textContent = "Ingen anmeldelser matcher din søgning.";
        return;
    }

    statusTekst.textContent =
        "Viser " + fundne.length + " af " + anmeldelser.length + " anmeldelser.";

    for (const anmeldelse of fundne) {
        visKort(anmeldelse);
    }
}

async function hentAnmeldelser() {
    let url = "/api/anmeldelser";

    if (valgtSted !== null) {
        const soegeparametre = new URLSearchParams({ sted: valgtSted });
        url = "/api/anmeldelser?" + soegeparametre;

        soegefelt.closest(".bollebase-filtre").style.display = "none";

        const tilbageLink = document.createElement("a");
        tilbageLink.href = "bollebasen.html";
        tilbageLink.textContent = "Se alle steder i Bollebasen";
        statusTekst.after(tilbageLink);
    }

    try {
        const svar = await fetch(url);

        if (!svar.ok) {
            statusTekst.textContent = "Anmeldelserne kunne ikke indlæses.";
            return;
        }

        anmeldelser = await svar.json();

        if (valgtSted !== null) {
            if (anmeldelser.length === 0) {
                statusTekst.textContent = "Anmeldelsen kunne ikke findes.";
                return;
            }

            statusTekst.textContent = "";
            visKort(anmeldelser[0]);
            return;
        }

        soegefelt.addEventListener("input", visAnmeldelser);
        sortering.addEventListener("change", visAnmeldelser);

        visAnmeldelser();
    } catch (fejl) {
        statusTekst.textContent = "Anmeldelserne kunne ikke indlæses.";
        console.error(fejl);
    }
}

hentAnmeldelser();