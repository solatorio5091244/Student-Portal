import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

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
const db = getFirestore(app);

// Theme toggle
const themeToggleBtn = document.getElementById("themeToggleBtn");
themeToggleBtn.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");
  const isLight = document.body.classList.contains("light-theme");
  themeToggleBtn.textContent = isLight ? "🌙 Dark" : "☀ Light";
});

// Bottom tab switching
const navItems = document.querySelectorAll(".nav-item");
const tabPanels = document.querySelectorAll(".tab-panel");

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.dataset.tab;
    navItems.forEach((n) => n.classList.remove("active"));
    tabPanels.forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(targetId)?.classList.add("active");
  });
});

// Session & Logout
const sessionEmailText = document.getElementById("sessionEmailText");
const profileEmailEl = document.getElementById("profileEmail");
const logoutBtn = document.getElementById("logoutBtn");
const profileLogoutBtn = document.getElementById("profileLogoutBtn");

async function handleLogout() {
  try {
    await signOut(auth);
  } finally {
    window.location.href = "index.html";
  }
}

logoutBtn.addEventListener("click", handleLogout);
profileLogoutBtn.addEventListener("click", handleLogout);

// Student Records CRUD + Local Fallback
const openAddModalBtn = document.getElementById("openAddModalBtn");
const toggleSearchBtn = document.getElementById("toggleSearchBtn");
const searchBarWrap = document.getElementById("searchBarWrap");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const studentTableBody = document.getElementById("studentTableBody");

const studentModal = document.getElementById("studentModal");
const modalTitle = document.getElementById("modalTitle");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const studentForm = document.getElementById("studentForm");
const editDocIdInput = document.getElementById("editDocId");
const inpId = document.getElementById("inpId");
const inpName = document.getElementById("inpName");
const inpCourse = document.getElementById("inpCourse");
const inpYear = document.getElementById("inpYear");
const saveStudentBtn = document.getElementById("saveStudentBtn");

const portalStudentName = document.getElementById("portalStudentName");
const portalIdPill = document.getElementById("portalIdPill");
const idCardName = document.getElementById("idCardName");
const idCardNumber = document.getElementById("idCardNumber");
const profileName = document.getElementById("profileName");
const profileId = document.getElementById("profileId");

let allStudents = [];
let firestoreReady = false;
const LOCAL_STUDENTS_KEY = "sms_portal_students_v1";

// Grades State + Local Fallback
const gradesListContainer = document.getElementById("gradesListContainer");
const openAddGradeBtn = document.getElementById("openAddGradeBtn");
const gradeModal = document.getElementById("gradeModal");
const gradeModalTitle = document.getElementById("gradeModalTitle");
const closeGradeModalBtn = document.getElementById("closeGradeModalBtn");
const cancelGradeModalBtn = document.getElementById("cancelGradeModalBtn");
const gradeForm = document.getElementById("gradeForm");
const editGradeIdInput = document.getElementById("editGradeId");
const inpSubject = document.getElementById("inpSubject");
const inpSectionUnits = document.getElementById("inpSectionUnits");
const inpGradeValue = document.getElementById("inpGradeValue");
const saveGradeBtn = document.getElementById("saveGradeBtn");

const DEFAULT_GRADES = [
  {
    id: "g_default_1",
    subject: "IT 301 - Web Systems & Technologies",
    sectionUnits: "BSIT 3-C · 3.0 Units",
    grade: "1.50"
  },
  {
    id: "g_default_2",
    subject: "IT 302 - Mobile Application Development",
    sectionUnits: "BSIT 3-C · 3.0 Units",
    grade: "1.25"
  },
  {
    id: "g_default_3",
    subject: "IT 303 - Database Management Systems",
    sectionUnits: "BSIT 3-C · 3.0 Units",
    grade: "1.75"
  }
];

let allGrades = [];
let gradesFirestoreReady = false;
const LOCAL_GRADES_KEY = "sms_portal_grades_v1";

function loadLocalStudents() {
  try {
    allStudents = JSON.parse(localStorage.getItem(LOCAL_STUDENTS_KEY) || "[]");
  } catch {
    allStudents = [];
  }
  syncFeaturedStudent();
  renderTable();
}

function saveLocalStudents() {
  localStorage.setItem(LOCAL_STUDENTS_KEY, JSON.stringify(allStudents));
  syncFeaturedStudent();
  renderTable();
}

function loadLocalGrades() {
  try {
    const raw = localStorage.getItem(LOCAL_GRADES_KEY);
    if (raw === null) {
      allGrades = [...DEFAULT_GRADES];
      localStorage.setItem(LOCAL_GRADES_KEY, JSON.stringify(allGrades));
    } else {
      allGrades = JSON.parse(raw);
    }
  } catch {
    allGrades = [...DEFAULT_GRADES];
  }
  renderGrades();
}

function saveLocalGrades() {
  localStorage.setItem(LOCAL_GRADES_KEY, JSON.stringify(allGrades));
  renderGrades();
}

function syncFeaturedStudent() {
  if (allStudents.length > 0) {
    const first = allStudents[0];
    portalStudentName.textContent = first.fullName;
    portalIdPill.textContent = `● ${first.studentId} · San Carlos`;
    idCardName.textContent = first.fullName;
    idCardNumber.textContent = `ID: ${first.studentId}`;
    profileName.textContent = first.fullName;
    profileId.textContent = first.studentId;
  }
}

function withTimeout(promise, ms = 4000) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Firestore timeout")), ms)
    )
  ]);
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  sessionEmailText.textContent = `Signed in as ${user.email}`;
  profileEmailEl.textContent = user.email;
  loadLocalStudents();
  loadLocalGrades();
  listenToStudents();
  listenToGrades();
});

function listenToStudents() {
  try {
    onSnapshot(
      collection(db, "students"),
      (snapshot) => {
        firestoreReady = true;
        const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (docs.length > 0 || localStorage.getItem(LOCAL_STUDENTS_KEY) === null) {
          allStudents = docs;
          localStorage.setItem(LOCAL_STUDENTS_KEY, JSON.stringify(allStudents));
        }
        syncFeaturedStudent();
        renderTable();
      },
      () => {
        firestoreReady = false;
        loadLocalStudents();
      }
    );
  } catch {
    firestoreReady = false;
    loadLocalStudents();
  }
}

function listenToGrades() {
  try {
    onSnapshot(
      collection(db, "grades"),
      (snapshot) => {
        gradesFirestoreReady = true;
        const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (docs.length > 0) {
          allGrades = docs;
          localStorage.setItem(LOCAL_GRADES_KEY, JSON.stringify(allGrades));
        }
        renderGrades();
      },
      () => {
        gradesFirestoreReady = false;
        loadLocalGrades();
      }
    );
  } catch {
    gradesFirestoreReady = false;
    loadLocalGrades();
  }
}

function renderTable() {
  const keyword = searchInput.value.trim().toLowerCase();
  const filtered = allStudents.filter(
    (s) =>
      String(s.studentId || "").toLowerCase().includes(keyword) ||
      String(s.fullName || "").toLowerCase().includes(keyword) ||
      String(s.course || "").toLowerCase().includes(keyword) ||
      String(s.yearLevel || "").toLowerCase().includes(keyword)
  );

  if (filtered.length === 0) {
    studentTableBody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-cell">No student records yet. Click "+ Add Student".</td>
      </tr>
    `;
    return;
  }

  studentTableBody.innerHTML = filtered
    .map(
      (s, i) => `
      <tr>
        <td>${s.studentId || i + 1}</td>
        <td>${s.fullName}</td>
        <td>${s.course}</td>
        <td>${s.yearLevel}</td>
        <td>
          <div class="row-actions">
            <button type="button" class="btn-edit-sm" data-id="${s.id}">Edit</button>
            <button type="button" class="btn-del-sm" data-id="${s.id}">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderGrades() {
  if (!allGrades.length) {
    gradesListContainer.innerHTML = `<p class="empty-cell">No grades recorded yet. Click "+ Add Grade".</p>`;
    return;
  }

  gradesListContainer.innerHTML = allGrades
    .map(
      (g) => `
      <div class="grade-row">
        <div class="grade-info">
          <strong>${g.subject}</strong>
          <p>${g.sectionUnits}</p>
        </div>
        <div class="grade-right">
          <span class="grade-badge">${g.grade}</span>
          <div class="grade-actions">
            <button type="button" class="btn-edit-sm btn-edit-grade" data-id="${g.id}">Edit</button>
            <button type="button" class="btn-del-sm btn-del-grade" data-id="${g.id}">Delete</button>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

toggleSearchBtn.addEventListener("click", () => {
  searchBarWrap.classList.toggle("hidden");
  if (!searchBarWrap.classList.contains("hidden")) {
    searchInput.focus();
  }
});

clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  renderTable();
});

searchInput.addEventListener("input", renderTable);

// Student Modal
function openAddModal() {
  editDocIdInput.value = "";
  studentForm.reset();
  modalTitle.textContent = "Add Student";
  saveStudentBtn.textContent = "Save";
  studentModal.classList.remove("hidden");
  setTimeout(() => inpId.focus(), 50);
}

function openEditModal(student) {
  editDocIdInput.value = student.id;
  inpId.value = student.studentId || "";
  inpName.value = student.fullName || "";
  inpCourse.value = student.course || "";
  inpYear.value = student.yearLevel || "";
  modalTitle.textContent = "Edit Student";
  saveStudentBtn.textContent = "Update";
  studentModal.classList.remove("hidden");
}

function closeModal() {
  studentModal.classList.add("hidden");
  saveStudentBtn.disabled = false;
}

openAddModalBtn.addEventListener("click", openAddModal);
closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);

studentForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    studentId: inpId.value.trim(),
    fullName: inpName.value.trim(),
    course: inpCourse.value,
    yearLevel: inpYear.value
  };

  if (!payload.studentId || !payload.fullName || !payload.course || !payload.yearLevel) {
    alert("Pakisagutan ang tanang fields.");
    return;
  }

  saveStudentBtn.disabled = true;
  const prevText = saveStudentBtn.textContent;
  saveStudentBtn.textContent = "Saving...";
  const editId = editDocIdInput.value;

  try {
    if (editId) {
      if (firestoreReady && !String(editId).startsWith("local_")) {
        await withTimeout(updateDoc(doc(db, "students", editId), payload));
      } else {
        allStudents = allStudents.map((s) =>
          String(s.id) === String(editId) ? { id: editId, ...payload } : s
        );
        saveLocalStudents();
      }
    } else if (firestoreReady) {
      await withTimeout(addDoc(collection(db, "students"), payload));
    } else {
      allStudents = [...allStudents, { id: `local_${Date.now()}`, ...payload }];
      saveLocalStudents();
    }
    closeModal();
  } catch {
    if (editId) {
      allStudents = allStudents.map((s) =>
        String(s.id) === String(editId) ? { id: editId, ...payload } : s
      );
    } else {
      allStudents = [...allStudents, { id: `local_${Date.now()}`, ...payload }];
    }
    saveLocalStudents();
    closeModal();
  } finally {
    saveStudentBtn.disabled = false;
    saveStudentBtn.textContent = prevText;
  }
});

studentTableBody.addEventListener("click", async (e) => {
  const id = e.target.dataset.id;
  if (!id) return;

  if (e.target.classList.contains("btn-del-sm")) {
    if (!confirm("I-delete kini nga student record?")) return;
    try {
      if (firestoreReady && !String(id).startsWith("local_")) {
        await withTimeout(deleteDoc(doc(db, "students", id)));
      } else {
        allStudents = allStudents.filter((s) => String(s.id) !== String(id));
        saveLocalStudents();
      }
    } catch {
      allStudents = allStudents.filter((s) => String(s.id) !== String(id));
      saveLocalStudents();
    }
  }

  if (e.target.classList.contains("btn-edit-sm")) {
    const student = allStudents.find((s) => String(s.id) === String(id));
    if (student) openEditModal(student);
  }
});

// Grade Modal (Add / Edit / Delete)
function openAddGradeModal() {
  editGradeIdInput.value = "";
  gradeForm.reset();
  inpSectionUnits.value = "BSIT 3-C · 3.0 Units";
  gradeModalTitle.textContent = "Add Grade";
  saveGradeBtn.textContent = "Save Grade";
  gradeModal.classList.remove("hidden");
  setTimeout(() => inpSubject.focus(), 50);
}

function openEditGradeModal(gradeItem) {
  editGradeIdInput.value = gradeItem.id;
  inpSubject.value = gradeItem.subject || "";
  inpSectionUnits.value = gradeItem.sectionUnits || "";
  inpGradeValue.value = gradeItem.grade || "";
  gradeModalTitle.textContent = "Edit Grade";
  saveGradeBtn.textContent = "Update Grade";
  gradeModal.classList.remove("hidden");
}

function closeGradeModal() {
  gradeModal.classList.add("hidden");
  saveGradeBtn.disabled = false;
}

openAddGradeBtn.addEventListener("click", openAddGradeModal);
closeGradeModalBtn.addEventListener("click", closeGradeModal);
cancelGradeModalBtn.addEventListener("click", closeGradeModal);

gradeForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    subject: inpSubject.value.trim(),
    sectionUnits: inpSectionUnits.value.trim(),
    grade: inpGradeValue.value.trim()
  };

  if (!payload.subject || !payload.sectionUnits || !payload.grade) {
    alert("Pakisagutan ang tanang fields para sa grade.");
    return;
  }

  saveGradeBtn.disabled = true;
  const prevText = saveGradeBtn.textContent;
  saveGradeBtn.textContent = "Saving...";
  const editId = editGradeIdInput.value;

  try {
    if (editId) {
      if (gradesFirestoreReady && !String(editId).startsWith("g_") && !String(editId).startsWith("local_")) {
        await withTimeout(updateDoc(doc(db, "grades", editId), payload));
      } else {
        allGrades = allGrades.map((g) =>
          String(g.id) === String(editId) ? { id: editId, ...payload } : g
        );
        saveLocalGrades();
      }
    } else if (gradesFirestoreReady) {
      await withTimeout(addDoc(collection(db, "grades"), payload));
    } else {
      allGrades = [...allGrades, { id: `local_g_${Date.now()}`, ...payload }];
      saveLocalGrades();
    }
    closeGradeModal();
  } catch {
    if (editId) {
      allGrades = allGrades.map((g) =>
        String(g.id) === String(editId) ? { id: editId, ...payload } : g
      );
    } else {
      allGrades = [...allGrades, { id: `local_g_${Date.now()}`, ...payload }];
    }
    saveLocalGrades();
    closeGradeModal();
  } finally {
    saveGradeBtn.disabled = false;
    saveGradeBtn.textContent = prevText;
  }
});

gradesListContainer.addEventListener("click", async (e) => {
  const id = e.target.dataset.id;
  if (!id) return;

  if (e.target.classList.contains("btn-del-grade")) {
    if (!confirm("I-delete kini nga grade record?")) return;
    try {
      if (gradesFirestoreReady && !String(id).startsWith("g_") && !String(id).startsWith("local_")) {
        await withTimeout(deleteDoc(doc(db, "grades", id)));
      } else {
        allGrades = allGrades.filter((g) => String(g.id) !== String(id));
        saveLocalGrades();
      }
    } catch {
      allGrades = allGrades.filter((g) => String(g.id) !== String(id));
      saveLocalGrades();
    }
  }

  if (e.target.classList.contains("btn-edit-grade")) {
    const gradeItem = allGrades.find((g) => String(g.id) === String(id));
    if (gradeItem) openEditGradeModal(gradeItem);
  }
});
