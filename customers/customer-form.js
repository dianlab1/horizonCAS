// Creates a customer, or edits one when the address has an id

const customerName = document.querySelector(".name-input");
const customerContact = document.querySelector(".person-input");
const customerPhone = document.querySelector(".phone-input");
const customerLocation = document.querySelector(".location-input");

const params = new URLSearchParams(window.location.search);
const customerId = params.get("id");

const previousPage = customerId
    ? `customer-details.html?id=${customerId}`
    : "customers.html";

async function loadCustomer() {

    if (!customerId) {
        return true;
    }

    setFormTitle("Edit Customer");

    const { data: customer, error } = await db
        .from("customers")
        .select("*")
        .eq("id", customerId)
        .single();

    if (error) {
        console.error("Error loading customer:", error);
        return false;
    }

    customerName.value = customer.name || "";
    customerContact.value = customer.contact_person || "";
    customerPhone.value = customer.phone_number || "";
    customerLocation.value = customer.location || "";

    return true;
}

async function saveCustomer() {

    const customerData = {
        name: customerName.value.trim(),
        contact_person: customerContact.value.trim(),
        phone_number: customerPhone.value.trim(),
        location: customerLocation.value.trim()
    };

    if (customerData.name === "") {
        alert("Please enter customer name");
        return;
    }

    const { error } = customerId
        ? await db.from("customers").update(customerData).eq("id", customerId)
        : await db.from("customers").insert(customerData);

    if (error) {
        console.error("Error saving customer:", error);
        alert("Could not save customer.");
        return;
    }

    return previousPage;
}

setUpForm({ load: loadCustomer, save: saveCustomer, cancelTo: previousPage });
