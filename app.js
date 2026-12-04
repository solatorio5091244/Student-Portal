import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyA_w2P3vIpdw4pFR2eqspNBkd62C02f0R8",
  authDomain: "login-63a60.firebaseapp.com",
  projectId: "login-63a60",
  storageBucket: "login-63a60.firebasestorage.app",
  messagingSenderId: "761161221378",
  appId: "1:761161221378:web:24d683f1c9e6962bb7ae1b",
  measurementId: "G-QN29PX0WNW"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const rememberInput = document.getElementById("rememberMe");
const submitBtn = document.getElementById("submitBtn");
const statusMsg = document.getElementById("statusMsg");
const formTitle = document.getElementById("formTitle");
const formSubtitle = document.getElementById("formSubtitle");
const switchPrompt = document.getElementById("switchPrompt");
const switchModeLink = document.getElementById("switchModeLink");
const loginOptions = document.getElementById("loginOptions");
const forgotPasswordLink = document.getElementById("forgotPasswordLink");
const togglePassword = document.getElementById("togglePassword");

let isSignUpMode = false;

// Kung naka-login na daan, diretso na sa dashboard
onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.href = "dashboard.html";
  }
});

function showStatus(message, isSuccess = false) {
  statusMsg.textContent = message;
  statusMsg.classList.remove("hidden", "success");
  if (isSuccess) statusMsg.classList.add("success");
}

togglePassword.addEventListener("click", () => {
  passwordInput.type = passwordInput.type === "password" ? "text" : "password";
});

switchModeLink.addEventListener("click", (e) => {
  e.preventDefault();
  isSignUpMode = !isSignUpMode;
  statusMsg.classList.add("hidden");

  if (isSignUpMode) {
    formTitle.textContent = "Create Account";
    formSubtitle.textContent = "Sign up to get started";
    submitBtn.textContent = "Sign Up";
    switchPrompt.textContent = "Already have an account?";
    switchModeLink.textContent = "Login";
    loginOptions.classList.add("hidden");
  } else {
    formTitle.textContent = "Welcome Back";
    formSubtitle.textContent = "Sign in to continue";
    submitBtn.textContent = "Login";
    switchPrompt.textContent = "Don't have an account?";
    switchModeLink.textContent = "Create Account";
    loginOptions.classList.remove("hidden");
  }
});

forgotPasswordLink.addEventListener("click", async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  if (!email) {
    showStatus("Enter your email first to reset password.");
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    showStatus("Password reset link sent to your email!", true);
  } catch (err) {
    showStatus("Error: " + err.message);
  }
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  submitBtn.disabled = true;
  submitBtn.textContent = isSignUpMode ? "Creating..." : "Signing in...";

  try {
    const persistence = rememberInput.checked
      ? browserLocalPersistence
      : browserSessionPersistence;
    await setPersistence(auth, persistence);

    if (isSignUpMode) {
      await createUserWithEmailAndPassword(auth, email, password);
      showStatus("Account created! Opening dashboard...", true);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      showStatus("Login successful! Opening dashboard...", true);
    }

    setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 700);
  } catch (err) {
    showStatus("Error: " + err.message);
    submitBtn.disabled = false;
    submitBtn.textContent = isSignUpMode ? "Sign Up" : "Login";
  }
});
