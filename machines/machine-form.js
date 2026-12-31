// Creates a machine, or edits one when the address has an id

const customerInput = document.querySelector(".customer-input");
const makeInput = document.querySelector(".make-input");
const modelInput = document.querySelector(".model-input");
const serialInput = document.querySelector(".serial-input");
const oilInput = document.querySelector(".oil-input");
const notesInput = document.querySelector(".notes-input");
const machineNameInput = document.querySelector(".machine-input");

const params = new URLSearchParams(window.location.search);
const machineId = params.get("id");

const previousPage = machineId
    ? `machine-details.html?id=${machineId}`
    : "machines.html";

async function loadCustomers() {

    const { data: customers, error } = await db
        .from("customers")
        .select("id, name")
        .order("name");

    if (error) {
        console.error("Error loading customers:", error);
        return false;
    }

    addOption(customerInput, "", "Select a Customer");
    customers.forEach(customer => addOption(customerInput, customer.id, customer.name));

    return true;
}

async function loadMachine() {

    const { data: machine, error } = await db
        .from("machines")
        .select("*")
        .eq("id", machineId)
        .single();

    if (error) {
        console.error("Error loading machine:", error);
        return false;
    }

    machineNameInput.value = machine.name;
    customerInput.value = machine.customer_id || "";
    makeInput.value = machine.make || "";
    modelInput.value = machine.model || "";
    serialInput.value = machine.serial_number || "";
    oilInput.value = machine.oil_amount || "";
    notesInput.value = machine.notes || "";

    return true;
}

async function loadForm() {

    if (machineId) {
        setFormTitle("Edit Machine");
    }

    return await loadCustomers() && (!machineId || await loadMachine());
}

async function saveMachine() {

    const machineData = {
        name: machineNameInput.value.trim(),
        customer_id: customerInput.value,
        make: makeInput.value.trim(),
        model: modelInput.value.trim(),
        serial_number: serialInput.value.trim(),
        oil_amount: oilInput.value.trim(),
        notes: notesInput.value.trim()
    };

    if (machineData.name === "") {
        alert("Please enter a machine name.");
        return;
    }

    if (machineData.customer_id === "") {
        alert("Please select a customer.");
        return;
    }

    const { error } = machineId
        ? await db.from("machines").update(machineData).eq("id", machineId)
        : await db.from("machines").insert(machineData);

    if (error) {
        console.error("Error saving machine:", error);
        alert("Could not save machine.");
        return;
    }

    return previousPage;
}

setUpForm({ load: loadForm, save: saveMachine, cancelTo: previousPage });
