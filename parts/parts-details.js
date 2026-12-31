const params = new URLSearchParams(window.location.search);
const partId = Number(params.get("id"));
const machineId = params.get("machineId");

const partResults = document.querySelector(".part-results");

// Opened from a machine: go back to that machine
if (machineId) {
    document.querySelector("#backButton").href =
        `../machines/machine-details.html?id=${Number(machineId)}`;
}

async function loadPart() {

    const { data: part, error } = await db
        .from("parts")
        .select("*")
        .eq("id", partId)
        .single();

    if (error) {
        console.error("Error loading part:", error);
        showMessage(partResults, "Couldn't load this part. Check your connection and try again.");
        return;
    }

    displayPart(part);
}

function displayPart(part) {

    const card = makeElement("div", "card");

    const rows = [
        ["Name", part.name],
        ["Type", part.category],
        ["Enviro", part.enviro_code],
        ["Shumbala", part.shumbala_code],
        ["Local Code", part.local_code],
        ["Manufacturer Part Number", part.manufacturer_part_number],
        ["Filrec", part.filrec],
        ["Description", part.description],
        ["Notes", part.notes]
    ];

    rows.forEach(([label, value]) => {

        const row = makeElement("div", "spec");

        row.append(
            makeElement("div", "spec-label", label),
            makeElement("div", "spec-value", value || "Not provided")
        );

        card.append(row);
    });

    partResults.replaceChildren(card);
}

showMessage(partResults, "Loading…");
loadPart();

document.querySelector("#editButton").addEventListener("click", function () {
    window.location.href = `part-form.html?id=${partId}`;
});

document.querySelector("#deleteButton").addEventListener("click", async function () {

    if (!confirm("Are you sure you want to delete this part?")) {
        return;
    }

    const { error } = await db
        .from("parts")
        .delete()
        .eq("id", partId);

    if (error) {
        console.error("Error deleting part:", error);
        alert("Could not delete part.");
        return;
    }

    window.location.href = "parts.html";
});
