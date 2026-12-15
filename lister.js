const api = "/api/lister";

const formular = document.querySelector(".liste-form");
const soegefelt = document.querySelector(".liste-soeg");
const stedvalg = document.querySelector(".liste-stedvalg");
const stedstatus = document.querySelector(".liste-stedstatus");
const formstatus = document.querySelector(".liste-formstatus");
const oversigt = document.querySelector(".liste-oversigt");
const oversigtstatus = document.querySelector(".liste-oversigtstatus");
const skabelon = document.querySelector(".liste-skabelon");
const opretKnap = formular.querySelector("button");

let steder = [];
let senesteHentning = 0;

async function kaldApi(sti, indstillinger = {}) {
    const svar = await fetch(api + sti, indstillinger);

    if (svar.status === 204) {
        return;
    }

    const data = await svar.json();

    if (!svar.ok) {
        throw new Error(data.fejl || "Der opstod en fejl.");
    }

    return data;
}

function stednavn(sted) {
    if (sted.by) {
        return sted.navn + " · " + sted.by;
    }

    return sted.navn;
}

function filtrerSteder() {
    const soegeord = soegefelt.value.trim().toLocaleLowerCase("da");
    let antalFundne = 0;

    for (const label of stedvalg.children) {
        const tekst = label.textContent.toLocaleLowerCase("da");
        label.hidden = !tekst.includes(soegeord);

        if (!label.hidden) {
            antalFundne++;
        }
    }

    const antalValgte = stedvalg.querySelectorAll("input:checked").length;
    stedstatus.textContent = antalValgte + " valgt";

    if (antalFundne === 0) {
        stedstatus.textContent += ". Ingen steder matcher søgningen.";
    }
}

async function hentSteder() {
    try {
        steder = await kaldApi("/steder");

        for (const sted of steder) {
            const label = document.createElement("label");
            const felt = document.createElement("input");

            felt.type = "checkbox";
            felt.name = "sted";
            felt.value = sted.id;

            label.append(felt, stednavn(sted));
            stedvalg.appendChild(label);
        }

        if (steder.length === 0) {
            stedstatus.textContent = "Der er ingen steder at vælge endnu.";
            return;
        }

        soegefelt.disabled = false;
        filtrerSteder();
    } catch (fejl) {
        stedstatus.textContent = "Stederne kunne ikke hentes.";
    }
}

function klargoerTilfoejelse(kort, liste) {
    const omraade = kort.querySelector(".liste-tilfoej");
    const lilleFormular = omraade.querySelector("form");
    const felt = omraade.querySelector("select");
    const knap = omraade.querySelector("button");
    const status = omraade.querySelector(".liste-tilfoejstatus");

    for (const sted of steder) {
        const findesAllerede = liste.steder.some(function (valgtSted) {
            return valgtSted.id === sted.id;
        });

        if (!findesAllerede) {
            felt.add(new Option(stednavn(sted), sted.id));
        }
    }

    omraade.hidden = felt.options.length === 1;

    lilleFormular.addEventListener("submit", async function (event) {
        event.preventDefault();
        knap.disabled = true;

        try {
            await kaldApi("/" + liste.id + "/steder/" + felt.value, {
                method: "PUT"
            });

            await hentLister("Stedet er tilføjet.");
        } catch (fejl) {
            status.textContent = fejl.message;
        } finally {
            knap.disabled = false;
        }
    });
}

function lavKort(liste) {
    const kort = skabelon.content.cloneNode(true);

    kort.querySelector(".liste-titel").textContent = liste.titel;
    kort.querySelector(".liste-beskrivelse").textContent = liste.beskrivelse;
    kort.querySelector(".liste-stemmeantal").textContent =
        liste.stemmer + (liste.stemmer === 1 ? " stemme" : " stemmer");

    const kortsteder = kort.querySelector(".liste-kortsteder");

    for (const sted of liste.steder) {
        const punkt = document.createElement("li");
        const link = document.createElement("a");

        link.href = api + "/" + liste.id + "/steder/" + sted.id + "/aabn";
        link.textContent = stednavn(sted);

        punkt.appendChild(link);
        kortsteder.appendChild(punkt);
    }

    const knap = kort.querySelector(".liste-stemme");

    if (liste.erEjer) {
        knap.textContent = "Din liste";
        knap.disabled = true;
        klargoerTilfoejelse(kort, liste);
    } else if (liste.harStemt) {
        knap.textContent = "Du har stemt";
        knap.disabled = true;
    } else {
        knap.setAttribute("aria-label", "Stem på " + liste.titel);

        knap.addEventListener("click", async function () {
            knap.disabled = true;

            try {
                await kaldApi("/" + liste.id + "/stemme", {
                    method: "PUT"
                });

                knap.textContent = "Du har stemt";
                knap.removeAttribute("aria-label");
                await hentLister("Din stemme er gemt.");
            } catch (fejl) {
                oversigtstatus.textContent = fejl.message;
                knap.disabled = false;
            }
        });
    }

    return kort;
}

async function hentLister(besked = "") {
    const hentning = ++senesteHentning;

    try {
        const lister = await kaldApi("/");

        if (hentning !== senesteHentning) {
            return;
        }

        oversigt.replaceChildren();

        for (const liste of lister) {
            oversigt.appendChild(lavKort(liste));
        }

        oversigtstatus.textContent = lister.length ? besked : "Der er endnu ingen lister.";
    } catch (fejl) {
        if (hentning === senesteHentning) {
            oversigtstatus.textContent = "Listerne kunne ikke hentes.";
        }
    }
}

formular.addEventListener("submit", async function (event) {
    event.preventDefault();

    const data = new FormData(formular);
    const stedIds = data.getAll("sted").map(Number);

    if (stedIds.length === 0) {
        formstatus.textContent = "Vælg mindst ét sted fra Bollebasen.";
        soegefelt.focus();
        return;
    }

    opretKnap.disabled = true;
    formstatus.textContent = "Gemmer liste…";

    try {
        await kaldApi("/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                titel: data.get("titel"),
                beskrivelse: data.get("beskrivelse"),
                stedIds: stedIds
            })
        });

        formular.reset();
        filtrerSteder();
        formstatus.textContent = "Din liste er oprettet.";
        await hentLister();
    } catch (fejl) {
        formstatus.textContent = fejl.message;
    } finally {
        opretKnap.disabled = false;
    }
});

soegefelt.addEventListener("input", filtrerSteder);
stedvalg.addEventListener("change", filtrerSteder);

async function startLister() {
    await hentSteder();
    await hentLister();
    opretKnap.disabled = steder.length === 0;
}

startLister();