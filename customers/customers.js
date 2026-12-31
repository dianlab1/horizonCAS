const customerResults = document.querySelector(".customer-results");
const searchInput = document.querySelector(".search");

let customers = [];

async function loadCustomers() {

    const { data, error } = await db
        .from("customers")
        .select("*")
        .order("name");

    if (error) {
        console.error("Error loading customers:", error);
        showMessage(customerResults, "Couldn't load the customers. Check your connection and try again.");
        return;
    }

    customers = data;

    setSubtitle(countLabel(customers.length, "customer"));
    displayCustomers();
}

// Shows the customers that match the search box
function displayCustomers() {

    const customersToDisplay = customers.filter(customer => {
        return matchesSearch(searchInput.value, [
            customer.name,
            customer.contact_person,
            customer.location
        ]);
    });

    if (customersToDisplay.length === 0) {
        showMessage(customerResults, "No customers found.");
        return;
    }

    customerResults.replaceChildren(...customersToDisplay.map(makeCustomerCard));
}

function makeCustomerCard(customer) {

    const card = makeElement("a", "card");
    card.href = `customer-details.html?id=${customer.id}`;

    const heading = makeElement("div", "card-heading");
    heading.append(makeElement("div", "card-title", customer.name));

    if (customer.contact_person) {
        heading.append(makeElement("div", "card-subtitle", customer.contact_person));
    }

    const initial = (customer.contact_person || customer.name).charAt(0).toUpperCase();

    const header = makeElement("div", "card-header");
    header.append(makeElement("div", "avatar", initial), heading);
    card.append(header);

    if (customer.phone_number) {
        card.append(makeDetail("phone", customer.phone_number));
    }

    if (customer.location) {
        card.append(makeDetail("map-pin", customer.location));
    }

    return card;
}

function makeDetail(iconName, text) {

    const detail = makeElement("div", "detail");
    detail.append(makeIcon(iconName), makeElement("span", "", text));

    return detail;
}

searchInput.addEventListener("input", displayCustomers);

showMessage(customerResults, "Loading…");
loadCustomers();
