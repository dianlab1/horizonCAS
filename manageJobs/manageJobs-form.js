// Creates a job, or edits one when the address has an id: manageJobs-form.html?id=5

const customerInput = document.querySelector(".customer-input");
const machineInput = document.querySelector(".machine-input");
const serviceInput = document.querySelector(".service-input");
const dateInput = document.querySelector(".date-input");
const timeInput = document.querySelector(".time-input");
const notesInput = document.querySelector(".notes-input");
const jobNameInput = document.querySelector(".name-input");
const technicianOptions = document.querySelector(".technicians");

const params = new URLSearchParams(window.location.search);
let jobId = params.get("id");

// One checkbox for each technician in jobs.js
Object.entries(technicians).forEach(([id, name]) => {

    const option = makeElement("label", "technician-option");

    const checkbox = makeElement("input");
    checkbox.type = "checkbox";
    checkbox.value = id;

    option.append(checkbox, name);
    technicianOptions.append(option);
});

async function loadCustomers() {

    const { data: customers, error } = await db
        .from("customers")
        .select("id, name")
        .order("name");

    if (error) {
        console.error("Error loading customers:", error);
        return false;
    }

    customerInput.replaceChildren();
    addOption(customerInput, "", "Select Customer");
    customers.forEach(customer => addOption(customerInput, customer.id, customer.name));

    return true;
}

async function loadMachines(customerId) {

    machineInput.replaceChildren();
    machineInput.disabled = true;

    if (!customerId) {
        addOption(machineInput, "", "Select Customer First");
        return true;
    }

    addOption(machineInput, "", "Loading…");

    const { data: machines, error } = await db
        .from("machines")
        .select("id, name")
        .eq("customer_id", customerId)
        .order("name");

    // Another customer was picked while this one was loading
    if (customerInput.value !== String(customerId)) {
        return true;
    }

    machineInput.replaceChildren();

    if (error) {
        console.error("Error loading machines:", error);
        addOption(machineInput, "", "Could not load machines");
        return false;
    }

    addOption(machineInput, "", machines.length > 0 ? "Select Machine" : "No machines for this customer");
    machines.forEach(machine => addOption(machineInput, machine.id, machine.name));
    machineInput.disabled = false;

    return true;
}

customerInput.addEventListener("change", () => loadMachines(customerInput.value));

async function loadJob() {

    const { data: job, error } = await db
        .from("jobs")
        .select("*")
        .eq("id", jobId)
        .single();

    if (error) {
        console.error("Error loading job:", error);
        return false;
    }

    const { data: assignments, error: technicianError } = await db
        .from("job_technicians")
        .select("technician_id")
        .eq("job_id", jobId);

    if (technicianError) {
        console.error("Error loading technicians:", technicianError);
        return false;
    }

    jobNameInput.value = job.name || "";
    serviceInput.value = job.service_type || "";
    dateInput.value = job.job_date || "";
    timeInput.value = (job.job_time || "").substring(0, 5);
    notesInput.value = job.notes || "";
    customerInput.value = job.customer_id || "";

    if (!await loadMachines(job.customer_id)) {
        return false;
    }

    machineInput.value = job.machine_id || "";

    technicianOptions.querySelectorAll("input").forEach(checkbox => {
        checkbox.checked = assignments.some(assignment => {
            return assignment.technician_id === Number(checkbox.value);
        });
    });

    return true;
}

async function loadForm() {

    if (jobId) {
        setFormTitle("Edit Job");
    }

    machineInput.replaceChildren();
    addOption(machineInput, "", "Select Customer First");

    return await loadCustomers() && (!jobId || await loadJob());
}

async function saveTechnicians() {

    const { error: deleteError } = await db
        .from("job_technicians")
        .delete()
        .eq("job_id", jobId);

    if (deleteError) {
        return deleteError;
    }

    const rows = Array.from(technicianOptions.querySelectorAll("input:checked"))
        .map(checkbox => ({
            job_id: Number(jobId),
            technician_id: Number(checkbox.value)
        }));

    if (rows.length === 0) {
        return null;
    }

    const { error } = await db
        .from("job_technicians")
        .insert(rows);

    return error;
}

async function saveJob() {

    const name = jobNameInput.value.trim();

    if (name === "") {
        alert("Please enter a job name.");
        return;
    }

    // The database only accepts "nothing" as null here, not as empty text
    const jobData = {
        name,
        customer_id: customerInput.value || null,
        machine_id: machineInput.value || null,
        service_type: serviceInput.value,
        job_date: dateInput.value || null,
        job_time: timeInput.value || null,
        notes: notesInput.value
    };

    const { data: job, error } = jobId
        ? await db.from("jobs").update(jobData).eq("id", jobId).select().single()
        : await db.from("jobs").insert(jobData).select().single();

    if (error) {
        console.error("Error saving job:", error);
        alert("Could not save job.");
        return;
    }

    // If the technicians fail, the next tap on Save updates this same job
    jobId = job.id;

    const technicianError = await saveTechnicians();

    if (technicianError) {
        console.error("Error saving technicians:", technicianError);
        alert("The job is saved, but its technicians are not. Tap Save to try again.");
        return;
    }

    return "manageJobs.html";
}

setUpForm({ load: loadForm, save: saveJob, cancelTo: "manageJobs.html" });
