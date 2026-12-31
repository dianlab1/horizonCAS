// Small helpers that several pages use to build their cards.

// makeElement("div", "card-title", "RS11") gives <div class="card-title">RS11</div>
function makeElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

// name is the id of an icon in icons/icons.svg
function makeIcon(name) {

    const svgNamespace = "http://www.w3.org/2000/svg";

    const icon = document.createElementNS(svgNamespace, "svg");
    icon.setAttribute("class", "icon");
    icon.setAttribute("aria-hidden", "true");

    const use = document.createElementNS(svgNamespace, "use");
    use.setAttribute("href", `../icons/icons.svg#${name}`);

    icon.appendChild(use);

    return icon;
}

// Replaces everything in a list with one message
function showMessage(container, text) {

    const message = makeElement("div", "message", text);
    message.setAttribute("role", "status");

    container.replaceChildren(message);
}

function setSubtitle(text) {
    document.querySelector(".subtitle").textContent = text;
}

// countLabel(1, "machine") gives "1 machine", countLabel(2, "machine") "2 machines"
function countLabel(count, word) {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
}

// True if any of the values contains the search text
function matchesSearch(searchText, values) {

    const searchTerm = searchText.toLowerCase().trim();

    return values.some(value => {
        return (value || "").toLowerCase().includes(searchTerm);
    });
}

// Used by every form. load() fills the form in and gives false if that failed.
// Save stays off until then, so an empty form can't overwrite a saved record.
// save() gives the page to open next, or nothing if the form should stay open.
async function setUpForm({ load, save, cancelTo }) {

    const saveBtn = document.querySelector(".save");
    const cancelBtn = document.querySelector(".cancel");

    document.querySelector(".back-button").href = cancelTo;

    cancelBtn.addEventListener("click", () => {
        window.location.href = cancelTo;
    });

    saveBtn.addEventListener("click", async () => {

        // Off while saving, so a double tap can't save twice
        saveBtn.disabled = true;

        const nextPage = await save();

        if (nextPage) {
            window.location.href = nextPage;
        } else {
            saveBtn.disabled = false;
        }

    });

    saveBtn.disabled = true;

    if (await load() === false) {
        alert("Could not load this form. Check your connection and open it again.");
        return;
    }

    saveBtn.disabled = false;
}

function setFormTitle(text) {
    document.querySelector(".title").textContent = text;
}

function addOption(select, value, text) {

    const option = makeElement("option", "", text);
    option.value = value;

    select.append(option);
}
