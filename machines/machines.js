const machinesResults = document.querySelector(".machines-results");
const searchInput = document.querySelector(".search");

let machines = [];

async function loadMachines() {

    const { data, error } = await db
        .from("machines")
        .select("*")
        .order("name");

    if (error) {
        console.error("Error loading machines:", error);
        showMessage(machinesResults, "Couldn't load the machines. Check your connection and try again.");
        return;
    }

    machines = data;

    setSubtitle(countLabel(machines.length, "machine"));
    displayMachines();
}

// Shows the machines that match the search box
function displayMachines() {

    const machinesToDisplay = machines.filter(machine => {
        return matchesSearch(searchInput.value, [
            machine.name,
            machine.make,
            machine.model,
            machine.serial_number
        ]);
    });

    if (machinesToDisplay.length === 0) {
        showMessage(machinesResults, "No machines found.");
        return;
    }

    machinesResults.replaceChildren(...machinesToDisplay.map(makeMachineCard));
}

function makeMachineCard(machine) {

    const card = makeElement("a", "card");
    card.href = `machine-details.html?id=${machine.id}`;

    const machineIcon = makeElement("div", "tile-icon tile-green");
    machineIcon.append(makeIcon("anvil"));

    const heading = makeElement("div", "card-heading");
    heading.append(
        makeElement("div", "card-title", machine.name),
        makeElement("div", "card-subtitle", `Serial: ${machine.serial_number || "No serial number"}`)
    );

    const header = makeElement("div", "card-header");
    header.append(machineIcon, heading);
    card.append(header);

    return card;
}

searchInput.addEventListener("input", displayMachines);

showMessage(machinesResults, "Loading…");
loadMachines();
