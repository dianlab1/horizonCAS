const params = new URLSearchParams(window.location.search);
const customerId = Number(params.get("id"));

const initialsValue = document.querySelector(".initials-value");
const customerName = document.querySelector(".name");
const customerContact = document.querySelector(".contact");
const phoneNumber = document.querySelector(".phone-number");
const customerLocation = document.querySelector(".location");
const machineResults = document.querySelector(".machine-results");

async function loadCustomer() {

    const { data: customer, error } = await db
        .from("customers")
        .select("*")
        .eq("id", customerId)
        .single();

    if (error) {
        console.error("Error loading customer:", error);
        customerName.textContent = "Couldn't load this customer";
        return;
    }

    initialsValue.textContent =
        (customer.contact_person || customer.name).charAt(0).toUpperCase();

    customerName.textContent = customer.name;
    customerContact.textContent = customer.contact_person || "No contact person";
    phoneNumber.textContent = customer.phone_number || "No phone number";
    customerLocation.textContent = customer.location || "No location";

    // Tapping the number calls it
    if (customer.phone_number) {
        phoneNumber.href = "tel:" + customer.phone_number.replace(/[^\d+]/g, "");
    }
}

async function loadMachines() {

    const { data: machines, error } = await db
        .from("machines")
        .select("*")
        .eq("customer_id", customerId)
        .order("name");

    if (error) {
        console.error("Error loading machines:", error);
        showMessage(machineResults, "Couldn't load the machines. Check your connection and try again.");
        return;
    }

    if (machines.length === 0) {
        showMessage(machineResults, "No machines for this customer.");
        return;
    }

    machineResults.replaceChildren(...machines.map(machine => {

        const card = makeElement("a", "card");
        card.href = `../machines/machine-details.html?id=${machine.id}`;

        const heading = makeElement("div", "card-heading");
        heading.append(
            makeElement("div", "card-title", machine.name),
            makeElement("div", "card-subtitle", `Serial: ${machine.serial_number || "No serial number"}`)
        );
        card.append(heading);

        return card;
    }));
}

showMessage(machineResults, "Loading…");
loadCustomer();
loadMachines();

document.querySelector("#editButton").addEventListener("click", function () {
    window.location.href = `customer-form.html?id=${customerId}`;
});

document.querySelector("#deleteButton").addEventListener("click", async function () {

    if (!confirm("Are you sure you want to delete this customer?")) {
        return;
    }

    const { error } = await db
        .from("customers")
        .delete()
        .eq("id", customerId);

    if (error) {
        console.error("Error deleting customer:", error);
        alert("Could not delete customer.");
        return;
    }

    window.location.href = "customers.html";
});
