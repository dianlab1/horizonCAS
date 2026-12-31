let refreshing = false;

// The folder that holds pwa.js, so this works at any address
const appRoot = new URL("./", document.currentScript.src).href;

// Updating reloads the page, so don't ask while someone is filling in a form
const isFormPage = /-form\.html$/.test(window.location.pathname);

if ("serviceWorker" in navigator) {

    window.addEventListener("load", async () => {

        try {

            // False on the very first visit, when there is no old version
            const hadOldVersion =
                Boolean(navigator.serviceWorker.controller);


            const registration =
                await navigator.serviceWorker.register(
                    appRoot + "serviceworker.js",
                    {
                        scope: appRoot
                    }
                );


            console.log("Horizon service worker registered.");


            // Check for a new version immediately
            registration.update().catch(() => { });


            // Check for updates every 15 minutes
            setInterval(() => {
                registration.update().catch(() => { });
            }, 15 * 60 * 1000);


            function promptForUpdate(worker) {

                if (!worker || isFormPage) {
                    return;
                }

                // "Not now" lasts until the app is opened again
                if (sessionStorage.getItem("updateDeclined")) {
                    return;
                }

                const updateNow = window.confirm(
                    "A new version of the Horizon app is available.\n\n" +
                    "Update now?"
                );

                if (updateNow) {

                    worker.postMessage({
                        type: "SKIP_WAITING"
                    });

                } else {

                    sessionStorage.setItem("updateDeclined", "yes");

                }

            }


            // A new version is already waiting
            if (registration.waiting) {

                promptForUpdate(
                    registration.waiting
                );

            }


            // Detect new service worker
            registration.addEventListener(
                "updatefound",
                () => {

                    const newWorker =
                        registration.installing;

                    if (!newWorker) {
                        return;
                    }


                    newWorker.addEventListener(
                        "statechange",
                        () => {

                            if (
                                newWorker.state === "installed" &&
                                navigator.serviceWorker.controller
                            ) {

                                promptForUpdate(
                                    newWorker
                                );

                            }

                        }
                    );

                }
            );


            // Reload after update
            navigator.serviceWorker.addEventListener(
                "controllerchange",
                () => {

                    if (refreshing || !hadOldVersion || isFormPage) {
                        return;
                    }

                    refreshing = true;

                    window.location.reload();

                }
            );


        } catch (error) {

            console.error(
                "Horizon service worker registration failed:",
                error
            );

        }

    });

}


// Tell the user when there is no connection
const offlineBar = document.createElement("div");

offlineBar.setAttribute("role", "status");
offlineBar.style.cssText =
    "position:fixed;left:0;right:0;bottom:0;z-index:1000;" +
    "background:#7a2e0e;color:#fff;font:600 14px/1.4 sans-serif;text-align:center;";

document.body.appendChild(offlineBar);

function showConnection() {

    const offline = !navigator.onLine;

    offlineBar.style.padding =
        offline ? "12px 16px calc(12px + env(safe-area-inset-bottom))" : "0";

    offlineBar.textContent = offline
        ? "You're offline. Jobs, customers, machines and parts need a connection."
        : "";

}

window.addEventListener("online", showConnection);
window.addEventListener("offline", showConnection);

showConnection();
