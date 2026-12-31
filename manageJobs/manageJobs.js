const jobResults = document.querySelector(".job-results");
const searchInput = document.querySelector(".search");
const tabs = document.querySelectorAll(".tab");

const tabStatuses = {
    open: ["AVAILABLE", "IN_PROGRESS"],
    running: ["IN_PROGRESS"],
    complete: ["COMPLETED"]
};

let jobs = [];
let selectedTab = "open";

async function loadJobs() {

    const loadedJobs = await fetchJobs(["AVAILABLE", "IN_PROGRESS", "COMPLETED"]);

    if (!loadedJobs) {
        showMessage(jobResults, "Couldn't load the jobs. Check your connection and try again.");
        return;
    }

    jobs = loadedJobs;

    const openCount = jobsInTab("open").length;
    const runningCount = jobsInTab("running").length;

    setSubtitle(`${countLabel(openCount, "open job")} · ${runningCount} in progress`);

    displayJobs();
}

function jobsInTab(tab) {

    const tabJobs = jobs.filter(job => tabStatuses[tab].includes(job.status));

    // Open jobs stay in the order they are planned, completed ones start with the latest
    return tab === "complete"
        ? tabJobs.sort((a, b) => finishedTime(b) - finishedTime(a))
        : tabJobs;
}

// A completed job without a finish time goes to the bottom
function finishedTime(job) {
    return job.finished_at ? new Date(job.finished_at).getTime() : 0;
}

// Shows the jobs of the selected tab that match the search box
function displayJobs() {

    const jobsToDisplay = jobsInTab(selectedTab)
        .filter(job => jobMatchesSearch(job, searchInput.value));

    if (jobsToDisplay.length === 0) {
        showMessage(jobResults, "No jobs found.");
        return;
    }

    jobResults.replaceChildren(...jobsToDisplay.map(makeJobCard));
}

function makeJobCard(job) {

    const jobCard = makeElement("div", "card");

    // A completed job is a record, so it can't be opened or deleted here
    if (job.status === "COMPLETED") {

        const title = makeElement("div", "card-title card-heading", jobTechnicians(job));

        jobCard.append(makeJobHeader(job, title), ...makeJobDetails(job));

        return jobCard;
    }

    const heading = makeElement("div", "card-heading");
    const link = makeElement("a", "card-title card-link", jobTechnicians(job));
    link.href = `manageJobs-form.html?id=${job.id}`;
    heading.append(link);

    const deleteBtn = makeElement("button", "button button-danger", "Delete");
    deleteBtn.type = "button";
    deleteBtn.addEventListener("click", () => deleteJob(job));

    jobCard.append(makeJobHeader(job, heading), ...makeJobDetails(job), deleteBtn);

    return jobCard;
}

async function deleteJob(job) {

    if (!confirm("Are you sure you want to delete this job?")) {
        return;
    }

    const { error } = await db
        .from("jobs")
        .delete()
        .eq("id", job.id);

    if (error) {
        console.error("Error deleting job:", error);
        alert("Could not delete job.");
        return;
    }

    loadJobs();
}

searchInput.addEventListener("input", displayJobs);

tabs.forEach(tab => {

    tab.addEventListener("click", () => {

        selectedTab = tab.dataset.tab;

        tabs.forEach(otherTab => {
            otherTab.setAttribute("aria-pressed", String(otherTab === tab));
        });

        displayJobs();
    });

});

showMessage(jobResults, "Loading…");
loadJobs();
