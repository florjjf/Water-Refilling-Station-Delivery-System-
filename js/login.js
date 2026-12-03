
const form = document.getElementById("loginForm");
const password = document.getElementById("password");
const errorMessage = document.getElementById("error");
const toggleButton = document.getElementById("toggle");
const submitButton = form.querySelector('button[type="submit"]');

// Show or hide password
toggleButton.addEventListener("click", () => {
    const showPassword = password.type === "password";

    password.type = showPassword ? "text" : "password";
    toggleButton.textContent = showPassword ? "Hide" : "Show";
});

// Handle login
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    errorMessage.hidden = true;

    const email = form.username.value.trim();
    const passwordValue = password.value;

    if (!email || !passwordValue) {
        errorMessage.textContent = "Please enter your email and password.";
        errorMessage.hidden = false;
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Signing in...";

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: passwordValue
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Login failed.");
        }

        // Redirect according to account role
        if (result.role === "owner" || result.role === "staff") {
            window.location.href = "dashboard.html";
        } else if (result.role === "rider") {
            window.location.href = "my-deliveries.html";
        } else {
            throw new Error("Your account role is not recognized.");
        }

    } catch (error) {
        errorMessage.textContent = error.message;
        errorMessage.hidden = false;
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Sign In";
    }
});
