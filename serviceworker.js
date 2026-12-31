const CACHE_NAME = "horizon-app-v0.17";

/*
    Every path is relative to this file, so a page in a folder needs its
    folder name: "./manageJobs/manageJobs.html".
*/
const APP_SHELL = [
    "./",
    "./index.html",
    "./manifest.json",
    "./pwa.js",
    "./supabase.js",
    "./data.js",
    "./vendor/supabase-js-2.121.0.js",

    // Login
    "./login/login.js",
    "./login/style.css",

    // Main
    "./main/main.html",
    "./main/main.css",
    "./main/main.js",

    // Customers
    "./customers/customers.html",
    "./customers/customers.css",
    "./customers/customers.js",
    "./customers/customer-details.html",
    "./customers/customer-details.css",
    "./customers/customer-details.js",
    "./customers/customer-form.html",
    "./customers/customer-form.css",
    "./customers/customer-form.js",

    // Machines
    "./machines/machines.html",
    "./machines/machines.css",
    "./machines/machines.js",
    "./machines/machine-details.html",
    "./machines/machine-details.css",
    "./machines/machine-details.js",
    "./machines/machine-form.html",
    "./machines/machine-form.css",
    "./machines/machine-form.js",

    // Parts
    "./parts/parts.html",
    "./parts/parts.css",
    "./parts/parts.js",
    "./parts/parts-details.html",
    "./parts/parts-details.css",
    "./parts/parts-details.js",
    "./parts/part-form.html",
    "./parts/part-form.css",
    "./parts/part-form.js",

    // Available Jobs
    "./availableJobs/availableJobs.html",
    "./availableJobs/availableJobs.css",
    "./availableJobs/availableJobs.js",

    // Manage Jobs
    "./manageJobs/manageJobs.html",
    "./manageJobs/manageJobs.css",
    "./manageJobs/manageJobs.js",
    "./manageJobs/manageJobs-form.html",
    "./manageJobs/manageJobs-form.css",
    "./manageJobs/manageJobs-form.js",
    "./manageJobs/manageJobs-details.html",
    "./manageJobs/manageJobs-details.css",
    "./manageJobs/manageJobs-details.js",

    // VSD
    "./vsd/vsd.html",
    "./vsd/vsd.css",

    // Icons
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./icons/anvil.png",
    "./icons/arrow_up_right.png",
    "./icons/bell.png",
    "./icons/boxes.png",
    "./icons/briefcase.png",
    "./icons/chevron_right.png",
    "./icons/clipboard.png",
    "./icons/left-arrow.png",
    "./icons/location_icon.png",
    "./icons/motorbike.png",
    "./icons/phone_icon.png",
    "./icons/users.png",
    "./icons/wrench.png"
];


// ==========================================
// INSTALL
// ==========================================

/*
    A wrong path in APP_SHELL is reported in the console and skipped, so one
    typo can't stop the whole app from working offline. A lost connection
    still fails the install, and the browser tries again later.
*/
async function saveFile(cache, path) {

    const response = await fetch(path, { cache: "reload" });

    if (!response.ok) {
        console.error("Not saved for offline use:", path, response.status);
        return;
    }

    await cache.put(path, response);
}

self.addEventListener("install", event => {

    console.log("Horizon service worker installing:", CACHE_NAME);

    event.waitUntil(

        caches.open(CACHE_NAME)
            .then(cache => {

                return Promise.all(
                    APP_SHELL.map(path => saveFile(cache, path))
                );

            })

    );

    /*
        IMPORTANT:

        We do NOT call skipWaiting() here.

        The new service worker will stay in the
        "waiting" state until pwa.js asks it to
        activate.

        This allows us to ask the user:

        "A new version is available. Update now?"
    */
});


// ==========================================
// ACTIVATE
// ==========================================

self.addEventListener("activate", event => {

    console.log("Horizon service worker activated:", CACHE_NAME);

    event.waitUntil(

        caches.keys()
            .then(cacheNames => {

                return Promise.all(

                    cacheNames
                        .filter(cacheName => {

                            return (
                                cacheName !== CACHE_NAME &&
                                cacheName.startsWith("horizon-app-")
                            );

                        })
                        .map(cacheName => {

                            console.log(
                                "Deleting old cache:",
                                cacheName
                            );

                            return caches.delete(cacheName);

                        })

                );

            })
            .then(() => {

                return self.clients.claim();

            })

    );

});


// ==========================================
// FETCH
// ==========================================

self.addEventListener("fetch", event => {

    const request = event.request;
    const url = new URL(request.url);

    /*
        Only handle this app's own files.

        Supabase is on another domain, so customer, machine, part and job
        data is never cached here.
    */

    if (request.method !== "GET" || url.origin !== self.location.origin) {
        return;
    }

    /*
        The page address without "?id=5", so every customer or job uses the
        same saved page.
    */

    const cacheKey = url.origin + url.pathname;

    const fromNetwork = fetch(request).then(async response => {

        if (response.status === 200 && !response.redirected) {

            const copy = response.clone();
            const cache = await caches.open(CACHE_NAME);

            await cache.put(cacheKey, copy);

        }

        return response;

    });

    // Let the saved copy finish updating after the page has its answer

    event.waitUntil(fromNetwork.catch(() => { }));

    const fromCache = caches.open(CACHE_NAME)
        .then(cache => cache.match(cacheKey));

    // Pages: network first. Without an answer in 4 seconds, the saved copy.

    if (request.mode === "navigate") {

        const slowNetwork = new Promise(resolve => {
            setTimeout(() => resolve(fromCache), 4000);
        });

        event.respondWith(

            Promise.race([fromNetwork, slowNetwork])
                .catch(() => fromCache)
                .then(response => response || fromNetwork)

        );

        return;
    }

    // Other files: saved copy first, refreshed in the background

    event.respondWith(

        fromCache.then(cachedResponse => cachedResponse || fromNetwork)

    );

});


// ==========================================
// MESSAGE FROM THE APP
// ==========================================

self.addEventListener("message", event => {

    if (!event.data) {
        return;
    }


    /*
        pwa.js sends this when the user presses
        "Update now".
    */

    if (
        event.data.type === "SKIP_WAITING"
    ) {

        console.log(
            "Activating new Horizon service worker..."
        );

        self.skipWaiting();

    }

});