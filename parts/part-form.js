// Creates a part, or edits one when the address has an id

// Each column in the parts table, and the input that fills it
const inputs = {
    name: document.querySelector(".name-input"),
    category: document.querySelector(".type-input"),
    enviro_code: document.querySelector(".enviro-input"),
    shumbala_code: document.querySelector(".shumbala-input"),
    local_code: document.querySelector(".local-input"),
    manufacturer_part_number: document.querySelector(".man-input"),
    filrec: document.querySelector(".filrec-input"),
    description: document.querySelector(".description-input"),
    notes: document.querySelector(".notes-input")
};

const params = new URLSearchParams(window.location.search);
const partId = params.get("id");

const previousPage = partId
    ? `parts-details.html?id=${partId}`
    : "parts.html";

async function loadPart() {

    if (!partId) {
        return true;
    }

    setFormTitle("Edit Part");

    const { data: part, error } = await db
        .from("parts")
        .select("*")
        .eq("id", partId)
        .single();

    if (error) {
        console.error("Error loading part:", error);
        return false;
    }

    Object.entries(inputs).forEach(([column, input]) => {
        input.value = part[column] || "";
    });

    return true;
}

async function savePart() {

    const partData = {};

    Object.entries(inputs).forEach(([column, input]) => {
        partData[column] = input.value.trim();
    });

    if (partData.name === "") {
        alert("Please enter a part name.");
        return;
    }

    if (partData.category === "") {
        alert("Please enter a part type.");
        return;
    }

    const { error } = partId
        ? await db.from("parts").update(partData).eq("id", partId)
        : await db.from("parts").insert(partData);

    if (error) {
        console.error("Error saving part:", error);
        alert("Could not save part.");
        return;
    }

    return previousPage;
}

setUpForm({ load: loadPart, save: savePart, cancelTo: previousPage });
