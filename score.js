const form = document.querySelector("#score-form");

const bolleFelt = document.querySelector("#score-bolle");
const ostFelt = document.querySelector("#score-ost");
const smoerFelt = document.querySelector("#score-smoer");
const soedtFelt = document.querySelector("#score-soedt");
const kaffeFelt = document.querySelector("#score-kaffe");

const bmoResultat = document.querySelector("#bmo-resultat");
const kitResultat = document.querySelector("#kit-resultat");

// Tilføj karaktererne 1 til 6, og vælg Harts karakter fra start.
function fyldDropdown(felt, startKarakter) {
    for (let karakter = 1; karakter <= 6; karakter++) {
        const valg = document.createElement("option");
        valg.value = karakter;
        valg.textContent = karakter;
        felt.appendChild(valg);
    }

    felt.value = startKarakter;
}

fyldDropdown(bolleFelt, 2);
fyldDropdown(ostFelt, 5);
fyldDropdown(smoerFelt, 4);
fyldDropdown(soedtFelt, 6);
fyldDropdown(kaffeFelt, 2);

form.addEventListener("submit", function (event) {
    event.preventDefault();

    // Dropdowns giver tekst. Number gør værdierne til tal.
    const bolle = Number(bolleFelt.value);
    const ost = Number(ostFelt.value);
    const smoer = Number(smoerFelt.value);
    const soedt = Number(soedtFelt.value);
    const kaffe = Number(kaffeFelt.value);

    const bmoForskel = Math.max(bolle, ost, smoer) -
        Math.min(bolle, ost, smoer);

    const kitForskel = Math.max(bolle, ost, smoer, soedt, kaffe) -
        Math.min(bolle, ost, smoer, soedt, kaffe);

    const bmoScore = (3 * bolle + 2 * ost + smoer) / 6 -
        bmoForskel / 12;

    const kitScore = (3 * bolle + 2 * ost + 2 * soedt + smoer + kaffe) / 9 -
        kitForskel / 18;

    bmoResultat.textContent = "Din BMO-score: " +
        bmoScore.toFixed(1).replace(".", ",");

    kitResultat.textContent = "Din KIT-score: " +
        kitScore.toFixed(1).replace(".", ",");
});