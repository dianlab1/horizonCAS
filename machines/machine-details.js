const params = new URLSearchParams(window.location.search);
const machineId = Number(params.get("id"));

const machineName = document.querySelector(".machine-name");
const machineSerial = document.querySelector(".machine-serial");
const machineCustomer = document.querySelector(".machine-customer");
const partResults = document.querySelector(".part-results");

const addPartModal = document.querySelector("#addPartModal");
const partSearch = document.querySelector("#partSearch");
const availableParts = document.querySelector("#availableParts");

const removePartModal = document.querySelector("#removePartModal");
const assignedParts = document.querySelector("#assignedParts");

let availablePartList = [];

async function loadMachine() {

    const { data: machine, error } = await db
        .from("machines")
        .select("*, customers!machines_customer_id_fkey(name)")
        .eq("id", machineId)
        .single();

    if (error) {
        console.error("Error loading machine:", error);
        machineName.textContent = "Couldn't load this machine";
        return;
    }

    machineName.textContent = machine.name;
    machineSerial.textContent = `Serial: ${machine.serial_number || "No serial number"}`;
    machineCustomer.textContent = `Customer: ${machine.customers?.name || "Not assigned"}`;
}

// The ids of this machine's parts, or null if they couldn't be loaded
async function fetchAssignedPartIds() {

    const { data, error } = await db
        .from("machine_parts")
        .select("part_id")
        .eq("machine_id", machineId);

    if (error) {
        console.error("Error loading assigned parts:", error);
        return null;
    }

    return data.map(row => row.part_id);
}

// This machine's parts, or null if they couldn't be loaded
async function fetchAssignedParts() {

    const partIds = await fetchAssignedPartIds();

    if (!partIds || partIds.length === 0) {
        return partIds;
    }

    const { data: parts, error } = await db
        .from("parts")
        .select("*")
        .in("id", partIds)
        .order("name");

    if (error) {
        console.error("Error loading parts:", error);
        return null;
    }

    return parts;
}

async function loadParts() {

    const parts = await fetchAssignedParts();

    if (!parts) {
        showMessage(partResults, "Couldn't load the parts. Check your connection and try again.");
        return;
    }

    if (parts.length === 0) {
        showMessage(partResults, "No parts assigned");
        return;
    }

    partResults.replaceChildren(...parts.map(part => {

        const card = makeElement("a", "card");
        card.href = `../parts/parts-details.html?id=${part.id}&machineId=${machineId}`;

        const heading = makeElement("div", "card-heading");
        heading.append(
            makeElement("div", "card-title", part.name),
            makeElement("div", "card-subtitle", part.category || "No type")
        );
        card.append(heading);

        return card;
    }));
}

showMessage(partResults, "Loading…");
loadMachine();
loadParts();


// ---------- Edit and delete ----------

document.querySelector("#editButton").addEventListener("click", function () {
    window.location.href = `machine-form.html?id=${machineId}`;
});

document.querySelector("#deleteButton").addEventListener("click", async function () {

    if (!confirm("Are you sure you want to delete this machine?")) {
        return;
    }

    const { error } = await db
        .from("machines")
        .delete()
        .eq("id", machineId);

    if (error) {
        console.error("Error deleting machine:", error);
        alert("Could not delete machine.");
        return;
    }

    window.location.href = "machines.html";
});


// ---------- Add and remove parts ----------

// Fills one of the two dialogs with parts to tap
function displayPartOptions(container, parts, emptyText, onChoose) {

    if (parts.length === 0) {
        showMessage(container, emptyText);
        return;
    }

    container.replaceChildren(...parts.map(part => {

        const code =
            part.enviro_code ||
            part.shumbala_code ||
            part.manufacturer_part_number ||
            "No part code";

        const option = makeElement("button", "part-option");
        option.type = "button";
        option.append(
            makeElement("div", "card-title", part.name),
            makeElement("div", "card-subtitle", part.category || "No type"),
            makeElement("div", "card-code", code)
        );
        option.addEventListener("click", () => onChoose(part.id));

        return option;
    }));
}

function displayAvailableParts() {

    const partsToDisplay = availablePartList.filter(part => {
        return matchesSearch(partSearch.value, [
            part.name,
            part.category,
            part.enviro_code,
            part.shumbala_code,
            part.manufacturer_part_number,
            part.local_code
        ]);
    });

    displayPartOptions(availableParts, partsToDisplay, "No available parts found.", assignPart);
}

partSearch.addEventListener("input", displayAvailableParts);

document.querySelector("#addPartButton").addEventListener("click", async function () {

    partSearch.value = "";
    showMessage(availableParts, "Loading…");
    addPartModal.showModal();

    const assignedPartIds = await fetchAssignedPartIds();

    const { data: allParts, error } = await db
        .from("parts")
        .select("*")
        .order("name");

    if (error || !assignedPartIds) {
        console.error("Error loading parts:", error);
        showMessage(availableParts, "Couldn't load the parts. Check your connection and try again.");
        return;
    }

    availablePartList = allParts.filter(part => !assignedPartIds.includes(part.id));
    displayAvailableParts();
});

async function assignPart(partId) {

    const { error } = await db
        .from("machine_parts")
        .insert({
            machine_id: machineId,
            part_id: partId
        });

    if (error) {
        console.error("Error assigning part:", error);
        alert("Could not assign part.");
        return;
    }

    addPartModal.close();
    loadParts();
}

document.querySelector("#removePartButton").addEventListener("click", async function () {

    showMessage(assignedParts, "Loading…");
    removePartModal.showModal();

    const parts = await fetchAssignedParts();

    if (!parts) {
        showMessage(assignedParts, "Couldn't load the parts. Check your connection and try again.");
        return;
    }

    displayPartOptions(assignedParts, parts, "No parts assigned to this machine.", removePart);
});

async function removePart(partId) {

    if (!confirm("Are you sure you want to remove this part from the machine?")) {
        return;
    }

    const { error } = await db
        .from("machine_parts")
        .delete()
        .eq("machine_id", machineId)
        .eq("part_id", partId);

    if (error) {
        console.error("Error removing part:", error);
        alert("Could not remove part.");
        return;
    }

    removePartModal.close();
    loadParts();
}

document.querySelector("#closePartModal").addEventListener("click", () => addPartModal.close());
document.querySelector("#closeRemovePartModal").addEventListener("click", () => removePartModal.close());

// Tapping outside a dialog closes it
[addPartModal, removePartModal].forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.close();
        }
    });
});
