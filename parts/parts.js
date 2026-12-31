const partsResults = document.querySelector(".parts-results");
const searchInput = document.querySelector(".search");

let parts = [];

async function loadParts() {

    const { data, error } = await db
        .from("parts")
        .select("*")
        .order("name");

    if (error) {
        console.error("Error loading parts:", error);
        showMessage(partsResults, "Couldn't load the parts. Check your connection and try again.");
        return;
    }

    parts = data;

    setSubtitle(countLabel(parts.length, "part"));
    displayParts();
}

// Shows the parts that match the search box
function displayParts() {

    const partsToDisplay = parts.filter(part => {
        return matchesSearch(searchInput.value, [
            part.name,
            part.category,
            part.enviro_code,
            part.shumbala_code,
            part.local_code,
            part.manufacturer_part_number,
            part.filrec
        ]);
    });

    if (partsToDisplay.length === 0) {
        showMessage(partsResults, "No parts found.");
        return;
    }

    partsResults.replaceChildren(...partsToDisplay.map(makePartCard));
}

function makePartCard(part) {

    const card = makeElement("a", "card");
    card.href = `parts-details.html?id=${part.id}`;

    const partIcon = makeElement("div", "tile-icon tile-red");
    partIcon.append(makeIcon("package"));

    const heading = makeElement("div", "card-heading");
    heading.append(
        makeElement("div", "card-title", part.name),
        makeElement("div", "card-subtitle", part.category || "No type")
    );

    const header = makeElement("div", "card-header");
    header.append(partIcon, heading);
    card.append(header);

    if (part.enviro_code) {
        card.append(makeCode("Enviro", part.enviro_code));
    }

    if (part.shumbala_code) {
        card.append(makeCode("Shumbala", part.shumbala_code));
    }

    return card;
}

function makeCode(label, code) {

    const detail = makeElement("div", "detail");
    detail.append(
        makeElement("span", "detail-label", label),
        makeElement("span", "", code)
    );

    return detail;
}

searchInput.addEventListener("input", displayParts);

showMessage(partsResults, "Loading…");
loadParts();
