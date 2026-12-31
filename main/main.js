const currentWorker = localStorage.getItem("currentWorker");
const now = new Date();

if (currentWorker) {

    const hour = now.getHours();
    const partOfDay = hour < 12 ? "Morning" : hour < 18 ? "Afternoon" : "Evening";

    document.querySelector(".title").textContent = `Good ${partOfDay}, ${currentWorker}`;

} else goToLogin();

document.querySelector(".today").textContent = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long"
});

document.querySelector(".sign-out").addEventListener("click", async function () {
    await db.auth.signOut({ scope: "local" });
    goToLogin();
});

// Asks Supabase how many rows there are, without loading the rows
function countRows(table) {
    return db.from(table).select("*", { count: "exact", head: true });
}

// Shows "3 machines", or a dash if the number couldn't be loaded
async function showCount(selector, query, makeText) {

    const { count, error } = await query;

    if (error) {
        console.error("Error loading a number for the home page:", error);
    }

    document.querySelector(selector).textContent = error ? "–" : makeText(count);

    return error ? null : count;
}

// Today in the phone's own time zone, written like 2026-12-31
const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
].join("-");

showCount(".workload-value", countRows("jobs").eq("job_date", today).in("status", ["AVAILABLE", "IN_PROGRESS"]),
    count => count === 0 ? "No jobs scheduled" : `${countLabel(count, "job")} scheduled`);

showCount(".running-count", countRows("jobs").eq("status", "IN_PROGRESS"), count => `${count} in progress`)
    .then(count => {
        document.querySelector(".running-count").hidden = !count;
    });

showCount(".jobs-count", countRows("jobs").in("status", ["AVAILABLE", "IN_PROGRESS"]), count => countLabel(count, "open job"));
showCount(".available-count", countRows("jobs").eq("status", "AVAILABLE"), count => `${count} ready to start`);
showCount(".customers-count", countRows("customers"), count => countLabel(count, "customer"));
showCount(".machines-count", countRows("machines"), count => countLabel(count, "machine"));
showCount(".parts-count", countRows("parts"), count => countLabel(count, "part"));
