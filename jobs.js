// Loading and showing jobs, shared by Available Jobs and Create / Manage Jobs.

const technicians = {
    1: "Andre",
    2: "Callie",
    3: "Dian",
    4: "Jaco",
    5: "Wiseman"
};

// Gives the jobs with these statuses, or null if they couldn't be loaded
async function fetchJobs(statuses) {

    const { data: jobs, error } = await db
        .from("jobs")
        .select("*, customers(name), machines(name)")
        .in("status", statuses)
        .order("job_date")
        .order("job_time");

    if (error) {
        console.error("Error loading jobs:", error);
        return null;
    }

    const { data: assignments, error: technicianError } = await db
        .from("job_technicians")
        .select("job_id, technician_id");

    if (technicianError) {
        console.error("Error loading technicians:", technicianError);
        return null;
    }

    jobs.forEach(job => {
        job.technicians = assignments
            .filter(assignment => assignment.job_id === job.id)
            .map(assignment => technicians[assignment.technician_id]);
    });

    return jobs;
}

function jobTechnicians(job) {
    return job.technicians.length > 0
        ? job.technicians.join(", ")
        : "Unassigned";
}

function jobDateTime(job) {

    let date = "Date not set";
    let time = "Time not set";

    if (job.job_date) {
        date = new Date(job.job_date + "T00:00:00").toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    if (job.job_time) {
        time = job.job_time.substring(0, 5);
    }

    return `${date} · ${time}`;
}

function finishedDateTime(job) {

    const finished = new Date(job.finished_at);

    const date = finished.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

    const time = finished.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit"
    });

    return `${date} · ${time}`;
}

function makeJobDetails(job) {

    const rows = [
        ["Customer", job.customers?.name || "Not assigned"],
        ["Machine", job.machines?.name || "Not assigned"],
        ["Service", job.service_type || "Not specified"],
        ["When", jobDateTime(job)]
    ];

    if (job.name) {
        rows.unshift(["Job", job.name]);
    }

    if (job.finished_at) {
        rows.push(["Finished", finishedDateTime(job)]);
    }

    return rows.map(([label, value]) => {

        const row = makeElement("div", "detail");

        row.append(
            makeElement("span", "detail-label", label),
            makeElement("span", "", value)
        );

        return row;
    });
}

function makeJobHeader(job, title) {

    const header = makeElement("div", "card-header");
    header.append(title);

    if (job.status === "IN_PROGRESS") {
        header.append(makeElement("span", "badge badge-amber", "In progress"));
    }

    if (job.status === "COMPLETED") {
        header.append(makeElement("span", "badge badge-green", "Complete"));
    }

    return header;
}

function jobMatchesSearch(job, searchText) {
    return matchesSearch(searchText, [
        job.name,
        job.customers?.name,
        job.machines?.name,
        job.service_type,
        job.notes,
        jobTechnicians(job),
        jobDateTime(job)
    ]);
}
