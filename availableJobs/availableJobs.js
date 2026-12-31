const searchInput = document.querySelector(".search");
const jobResults = document.querySelector(".job-results");
const jobModal = document.getElementById("details-modal");
const closeBtn = document.getElementById("closeModalBtn");
const modalTitle = document.getElementById("job-modal-title");
const detailsInModal = document.querySelector(".job-details");
const jobTimer = document.getElementById("job-timer");
const startJobBtn = document.querySelector(".startJobBtn");
const stopJobBtn = document.querySelector(".stopJobBtn");

let jobs = [];
let selectedJobId = null;
let timerInterval = null;
let selectedJobStartTime = null;

// Only the button that can be used now is switched on
function setJobRunning(isRunning) {
    startJobBtn.disabled = isRunning;
    stopJobBtn.disabled = !isRunning;
}

async function loadAvailableJobs() {

    const loadedJobs = await fetchJobs(["AVAILABLE", "IN_PROGRESS"]);

    if (!loadedJobs) {
        showMessage(jobResults, "Couldn't load the jobs. Check your connection and try again.");
        return;
    }

    jobs = loadedJobs;

    setSubtitle(countLabel(jobs.length, "open job"));
    displayJobs();
}

// Shows the jobs that match the search box
function displayJobs() {

    const jobsToDisplay = jobs.filter(job => jobMatchesSearch(job, searchInput.value));

    if (jobsToDisplay.length === 0) {
        showMessage(jobResults, "No available jobs.");
        return;
    }

    jobResults.replaceChildren(...jobsToDisplay.map(job => {

        const title = makeElement("div", "card-title card-heading", jobTechnicians(job));

        const jobCard = makeElement("button", "card");
        jobCard.type = "button";
        jobCard.append(makeJobHeader(job, title), ...makeJobDetails(job));
        jobCard.addEventListener("click", () => openJob(job));

        return jobCard;
    }));
}

function openJob(job) {

    selectedJobId = job.id;

    // Both off until loadJobTimer knows if the job is running
    startJobBtn.disabled = true;
    stopJobBtn.disabled = true;
    stopTimer();
    loadJobTimer(job.id);

    modalTitle.textContent = jobTechnicians(job);
    detailsInModal.replaceChildren(...makeJobDetails(job));

    if (job.notes) {
        detailsInModal.append(makeElement("div", "job-notes", job.notes));
    }

    jobModal.showModal();
}

closeBtn.addEventListener("click", () => jobModal.close());
searchInput.addEventListener("input", displayJobs);

showMessage(jobResults, "Loading…");
loadAvailableJobs();

startJobBtn.addEventListener("click", async function () {
    if (!selectedJobId) {
        alert("Please select a job first.");
        return;
    }

    const { data, error } = await db
        .from("jobs")
        .update({
            status: "IN_PROGRESS",
            started_at: new Date().toISOString()
        })
        .eq("id", selectedJobId)
        .eq("status", "AVAILABLE")
        .select();

    if (error) {
        console.error("Error starting job:", error);
        alert("Could not start the job. Please try again.");
        return;
    }

    if (!data || data.length === 0) {
        alert("This job has already been started or is no longer available.");
        return;
    }

    setJobRunning(true);
    startJobTimer(data[0].started_at);

    // Show "In progress" on the card behind the dialog too
    loadAvailableJobs();

    console.log("Job started:", data[0]);
});

// Format elapsed seconds as HH:MM:SS
function formatDuration(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor((totalSeconds % 3600) / 60);

    const seconds = totalSeconds % 60;

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(seconds).padStart(2, "0")
    ].join(":");
}

function updateJobTimer() {
    if (!selectedJobStartTime) {
        jobTimer.textContent = "00:00:00";
        return;
    }

    const startTime = new Date(selectedJobStartTime).getTime();
    const currentTime = Date.now();

    const elapsedSeconds = Math.max(
        0,
        Math.floor((currentTime - startTime) / 1000)
    );

    jobTimer.textContent = formatDuration(elapsedSeconds);
}

function startJobTimer(startTime) {
    selectedJobStartTime = startTime;

    // Prevent multiple timers from running simultaneously
    if (timerInterval !== null) {
        clearInterval(timerInterval);
    }

    // Update immediately
    updateJobTimer();

    // Refresh the display every second
    timerInterval = setInterval(updateJobTimer, 1000);
}

function stopTimer() {

    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    selectedJobStartTime = null;
    updateJobTimer();
}

async function loadJobTimer(jobId) {
    const { data: job, error } = await db
        .from("jobs")
        .select("status, started_at, finished_at")
        .eq("id", jobId)
        .single();

    if (error) {
        console.error("Error loading job timer:", error);
        return;
    }

    if (selectedJobId !== jobId) {
        return;
    }

    const isRunning = job.status === "IN_PROGRESS" && Boolean(job.started_at);
    setJobRunning(isRunning);

    if (isRunning) {
        startJobTimer(job.started_at);
    }
}

stopJobBtn.addEventListener("click", async function () {
    if (!selectedJobId) {
        alert("Please select a job first.");
        return;
    }

    stopJobBtn.disabled = true;

    try {
        // 1. Retrieve the current job
        const { data: job, error: fetchError } = await db
            .from("jobs")
            .select("*")
            .eq("id", selectedJobId)
            .single();

        if (fetchError) {
            throw fetchError;
        }

        if (job.status !== "IN_PROGRESS" || !job.started_at) {
            alert("This job has not been started.");
            return;
        }

        // 2. Record the finish time
        const finishedAt = new Date().toISOString();

        // 3. Update the job in Supabase
        const { data: updatedJob, error: updateError } = await db
            .from("jobs")
            .update({
                status: "COMPLETED",
                finished_at: finishedAt
            })
            .eq("id", selectedJobId)
            .eq("status", "IN_PROGRESS")
            .select()
            .maybeSingle();

        if (updateError) {
            throw updateError;
        }

        if (!updatedJob) {
            alert("This job may already have been stopped. Please refresh and try again.");
            return;
        }

        // 4. Stop the timer
        stopTimer();

        // 5. Calculate the elapsed time
        const durationSeconds = Math.max(
            0,
            Math.floor(
                (
                    new Date(finishedAt).getTime() -
                    new Date(job.started_at).getTime()
                ) / 1000
            )
        );

        console.log(
            "Job completed. Duration:",
            formatDuration(durationSeconds)
        );

        // 6. Save the completed job to history
        const { error: historyError } = await db
            .from("job_history")
            .insert({
                job_id: job.id,
                customer_id: job.customer_id,
                machine_id: job.machine_id,
                service_type: job.service_type,
                started_at: job.started_at,
                finished_at: finishedAt,
                started_by: job.started_by,
                machine_notes: null,
                customer_notes: null
            });

        if (historyError) {
            console.error("Error saving job history:", historyError);

            alert(
                "The job was completed, but its history record could not be saved. Please check the console."
            );

            return;
        }

        // 7. Close the modal
        jobModal.close();

        // 8. Refresh the available jobs
        await loadAvailableJobs();

    } catch (error) {
        console.error("Error stopping job:", error);
        alert("Could not complete the job. Please try again.");
    } finally {
        stopJobBtn.disabled = false;
    }
});
