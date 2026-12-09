const soegefelt = document.querySelector("#bollebase-soeg");
const sortering = document.querySelector("#bollebase-sortering");
const liste = document.querySelector("#bollebase-liste");
const statusTekst = document.querySelector("#bollebase-status");
const skabelon = document.querySelector("#bollebase-kort");

let anmeldelser = [];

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
    // Kopiér skabelonen fra HTML og udfyld den med én anmeldelse.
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
    try {
        const svar = await fetch("http://127.0.0.1:3000/api/anmeldelser");

        if (!svar.ok) {
            throw new Error("Anmeldelserne kunne ikke hentes");
        }

        anmeldelser = await svar.json();

        soegefelt.addEventListener("input", visAnmeldelser);
        sortering.addEventListener("change", visAnmeldelser);

        visAnmeldelser();
    } catch (fejl) {
        statusTekst.textContent = "Anmeldelserne kunne ikke indlæses.";
        console.error(fejl);
    }
}

hentAnmeldelser();