const employeeCards = document.querySelectorAll(".employee2");
const passwordDialog = document.querySelector(".password-dialog");
const passwordForm = document.querySelector(".password-form");
const passwordTitle = document.querySelector("#passwordTitle");
const passwordInput = document.querySelector("#password");
const passwordError = document.querySelector(".password-error");
const cancelSignInBtn = document.querySelector(".cancel-sign-in");
const signInBtn = document.querySelector(".sign-in");

let selectedEmployee = "";

// Already signed in on this phone: go straight to the workspace
db.auth.getSession().then(({ data }) => {

    if (data.session && localStorage.getItem("currentWorker")) {
        window.location.replace("./main/main.html");
    }

});

employeeCards.forEach(employee => {

    employee.addEventListener("click", () => {

        selectedEmployee = employee.querySelector(".name2").textContent.trim();

        passwordTitle.textContent = "Hello, " + selectedEmployee;
        passwordInput.value = "";
        passwordError.textContent = "";

        passwordDialog.showModal();
        passwordInput.focus();

    });

});

cancelSignInBtn.addEventListener("click", () => {
    passwordDialog.close();
});

passwordForm.addEventListener("submit", async event => {

    event.preventDefault();

    signInBtn.disabled = true;
    passwordError.textContent = "";

    // Each account in Supabase is the name plus this ending. It isn't a real
    // mailbox: Supabase needs an email address to tell accounts apart.
    const { error } = await db.auth.signInWithPassword({
        email: selectedEmployee.toLowerCase() + "@horizoncas.example",
        password: passwordInput.value
    });

    signInBtn.disabled = false;

    if (error) {

        console.error("Error signing in:", error);

        if (error.code === "invalid_credentials") {
            passwordError.textContent = "That password isn't right. Please try again.";
        } else if (error.status === 429) {
            passwordError.textContent = "Too many tries. Wait a few minutes, then try again.";
        } else {
            passwordError.textContent = "Couldn't sign in. Check your connection and try again.";
        }

        passwordInput.select();
        return;
    }

    localStorage.setItem("currentWorker", selectedEmployee);

    window.location.href = "./main/main.html";

});
