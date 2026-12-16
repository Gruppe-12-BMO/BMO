const bedstDiagram = document.querySelector("#bedst");
const billigstDiagram = document.querySelector("#billigst");
const ostDiagram = document.querySelector("#ost");

function tegnBar(diagram, navn, bredde, tekst) {
    diagram.innerHTML += "<div class='raekke'>" +
        "<span class='raekke-navn'>" + navn + "</span>" +
        "<div class='raekke-bar' style='width: " + bredde + "%'></div>" +
        "<span class='raekke-tal'>" + tekst + "</span>" +
        "</div>";
}

function visBedst(anmeldelser) {
    anmeldelser.sort(function (a, b) {
        return b.bmo - a.bmo;
    });

    for (let i = 0; i < 10; i++) {
        const sted = anmeldelser[i];
        const tekst = String(sted.bmo).replace(".", ",");

        tegnBar(bedstDiagram, sted.navn, sted.bmo * 8, tekst);
    }
}

function visBilligst(anmeldelser) {
    const medPris = [];

    for (let i = 0; i < anmeldelser.length; i++) {
        if (anmeldelser[i].prisBmo > 0) {
            medPris.push(anmeldelser[i]);
        }
    }

    medPris.sort(function (a, b) {
        return a.prisBmo - b.prisBmo;
    });

    for (let i = 0; i < 10; i++) {
        const sted = medPris[i];
        const tekst = String(sted.prisBmo).replace(".", ",") + " kr.";

        tegnBar(billigstDiagram, sted.navn, sted.prisBmo * 1.5, tekst);
    }
}

function visOst(anmeldelser) {
    const ostNavne = [];
    const ostPoint = [];
    const ostAntal = [];

    for (let i = 0; i < anmeldelser.length; i++) {
        const sted = anmeldelser[i];

        if (sted.ostetype !== "Ukendt") {
            const plads = ostNavne.indexOf(sted.ostetype);

            if (plads === -1) {
                ostNavne.push(sted.ostetype);
                ostPoint.push(sted.ost);
                ostAntal.push(1);
            } else {
                ostPoint[plads] = ostPoint[plads] + sted.ost;
                ostAntal[plads] = ostAntal[plads] + 1;
            }
        }
    }

    const oste = [];

    for (let i = 0; i < ostNavne.length; i++) {
        if (ostAntal[i] >= 2) {
            oste.push({
                navn: ostNavne[i],
                gennemsnit: ostPoint[i] / ostAntal[i],
                antal: ostAntal[i]
            });
        }
    }

    oste.sort(function (a, b) {
        return b.gennemsnit - a.gennemsnit;
    });

    for (let i = 0; i < oste.length; i++) {
        const ost = oste[i];
        const tekst = ost.gennemsnit.toFixed(1).replace(".", ",") + " (" + ost.antal + " anmeldelser)";

        tegnBar(ostDiagram, ost.navn, ost.gennemsnit * 8, tekst);
    }
}

async function hentData() {
    const svar = await fetch("/api/anmeldelser");
    const anmeldelser = await svar.json();

    visBedst(anmeldelser);
    visBilligst(anmeldelser);
    visOst(anmeldelser);
}

hentData();
