// Every page except the login page loads this file. It sends people who aren't
// signed in to the login page. The access rules in Supabase protect the data.

function goToLogin() {
    localStorage.removeItem("currentWorker");
    window.location.replace("../index.html");
}

db.auth.getSession().then(({ data, error }) => {

    // An error means the sign-in couldn't be checked, for example offline.
    // Only leave when there really is no sign-in.
    if (!data.session && !error) {
        goToLogin();
    }

});

db.auth.onAuthStateChange(event => {

    if (event === "SIGNED_OUT") {
        goToLogin();
    }

});
