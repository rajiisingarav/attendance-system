// CampusRoll – Student Attendance Management System
// Data is kept in LocalStorage so it survives page refreshes.

const STUDENTS_KEY = "campusroll-students";
const ATTENDANCE_KEY = "campusroll-attendance";
const DEPARTMENTS = ["CSE", "IT", "ECE", "EEE", "Mechanical", "Civil", "Others"];
const YEARS = [1, 2, 3, 4];
const LOW_LIMIT = 75; // percent

// ----- Small helpers -----
const $ = (id) => document.getElementById(id);
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text; // textContent = safe from HTML injection
  return node;
}
function todayStr() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function prettyDate(s) {
  return new Date(s + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
function ordinal(y) { return ["", "1st", "2nd", "3rd", "4th"][y] + " year"; }

// ----- Storage -----
function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v && typeof v === "object" ? v : fallback;
  } catch (e) { return fallback; }
}
function save() {
  try {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(attendance));
  } catch (e) { alert("Could not save data. Browser storage may be full or disabled."); }
}

// students: [{ id, name, regNo, dept, year }]
// attendance: { "2026-11-30": { studentId: "P" | "A" } }
let students = Array.isArray(read(STUDENTS_KEY, [])) ? read(STUDENTS_KEY, []) : [];
let attendance = read(ATTENDANCE_KEY, {});
if (Array.isArray(attendance)) attendance = {};

let editingId = null;
let query = "";

// ----- Calculations -----
function statsFor(studentId) {
  let present = 0, total = 0;
  for (const date in attendance) {
    const mark = attendance[date][studentId];
    if (mark) { total++; if (mark === "P") present++; }
  }
  return { present, total, percent: total ? (present / total) * 100 : null };
}
function badge(percent) {
  if (percent === null) return el("span", "badge none", "No data");
  const cls = percent < LOW_LIMIT ? "low" : percent < 85 ? "mid" : "";
  return el("span", "badge " + cls, percent.toFixed(1) + "%");
}
function matches(s) {
  const q = query.trim().toLowerCase();
  return !q || s.name.toLowerCase().includes(q) || s.regNo.toLowerCase().includes(q);
}

// ----- Navigation -----
const TITLES = {
  dashboard: ["Dashboard", "Overview of today's attendance"],
  students: ["Students", "Add, edit and remove student records"],
  attendance: ["Mark attendance", "Choose a date and mark each student"],
  history: ["Attendance history", "Every attendance record, newest first"],
};
let currentView = "dashboard";
function showView(name) {
  currentView = name;
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== "view-" + name));
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
  $("pageTitle").textContent = TITLES[name][0];
  $("pageSub").textContent = TITLES[name][1];
  $("search").hidden = name === "dashboard";
  render();
}
document.querySelectorAll(".nav-btn").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
$("search").addEventListener("input", (e) => { query = e.target.value; render(); });

// ----- Student form (add + edit) -----
function fillSelect(id, values, labelFn) {
  const sel = $(id);
  values.forEach((v) => {
    const o = el("option", "", labelFn ? labelFn(v) : v);
    o.value = v;
    sel.appendChild(o);
  });
}
fillSelect("fDept", DEPARTMENTS);
fillSelect("fYear", YEARS, ordinal);

function showError(msg) { $("formError").textContent = msg; $("formError").hidden = !msg; }

function resetForm() {
  editingId = null;
  $("studentForm").reset();
  $("formTitle").textContent = "Add student";
  $("saveBtn").textContent = "Add student";
  $("cancelBtn").hidden = true;
  showError("");
}

$("studentForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("fName").value.trim();
  const regNo = $("fReg").value.trim();
  if (!name) return showError("Please enter the student's name.");
  if (!regNo) return showError("Please enter the register number.");
  const duplicate = students.some((s) => s.regNo.toLowerCase() === regNo.toLowerCase() && s.id !== editingId);
  if (duplicate) return showError("This register number already exists.");

  const data = { name, regNo, dept: $("fDept").value, year: Number($("fYear").value) };
  if (editingId) {
    Object.assign(students.find((s) => s.id === editingId), data);
  } else {
    students.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...data });
  }
  save();
  resetForm();
  render();
});
$("cancelBtn").addEventListener("click", resetForm);

function startEdit(id) {
  const s = students.find((x) => x.id === id);
  editingId = id;
  $("fName").value = s.name;
  $("fReg").value = s.regNo;
  $("fDept").value = s.dept;
  $("fYear").value = s.year;
  $("formTitle").textContent = "Edit student";
  $("saveBtn").textContent = "Save changes";
  $("cancelBtn").hidden = false;
  showError("");
  $("fName").focus();
  $("fName").scrollIntoView({ behavior: "smooth", block: "center" });
}

function deleteStudent(id) {
  const s = students.find((x) => x.id === id);
  if (!confirm("Delete " + s.name + "? Their attendance records will also be removed.")) return;
  students = students.filter((x) => x.id !== id);
  for (const date in attendance) {
    delete attendance[date][id];
    if (!Object.keys(attendance[date]).length) delete attendance[date]; // drop empty days
  }
  if (editingId === id) resetForm();
  save();
  render();
}

// ----- Renderers -----
function renderDashboard() {
  const today = attendance[todayStr()] || {};
  const marks = students.map((s) => today[s.id]);
  $("sTotal").textContent = students.length;
  $("sPresent").textContent = marks.filter((m) => m === "P").length;
  $("sAbsent").textContent = marks.filter((m) => m === "A").length;

  let p = 0, t = 0;
  students.forEach((s) => { const st = statsFor(s.id); p += st.present; t += st.total; });
  $("sOverall").textContent = t ? ((p / t) * 100).toFixed(1) + "%" : "–";

  const low = $("lowList");
  low.innerHTML = "";
  const lowStudents = students
    .map((s) => ({ s, st: statsFor(s.id) }))
    .filter((x) => x.st.percent !== null && x.st.percent < LOW_LIMIT)
    .sort((a, b) => a.st.percent - b.st.percent);
  if (!lowStudents.length) low.appendChild(el("li", "empty", students.length ? "Nobody is below " + LOW_LIMIT + "%." : "Add students to get started."));
  lowStudents.forEach(({ s, st }) => {
    const li = el("li", "item");
    const info = el("div", "info");
    info.append(el("strong", "", s.name), el("small", "", s.regNo + " · " + s.dept));
    li.append(info, badge(st.percent));
    low.appendChild(li);
  });

  const recent = $("recentList");
  recent.innerHTML = "";
  const dates = Object.keys(attendance).sort().reverse().slice(0, 6);
  if (!dates.length) recent.appendChild(el("li", "empty", "No attendance marked yet."));
  dates.forEach((d) => {
    const vals = Object.values(attendance[d]);
    const pc = vals.filter((v) => v === "P").length;
    const li = el("li", "item");
    const info = el("div", "info");
    info.append(el("strong", "", prettyDate(d)), el("small", "", pc + " present · " + (vals.length - pc) + " absent"));
    li.append(info, badge((pc / vals.length) * 100));
    recent.appendChild(li);
  });
}

function renderStudents() {
  const list = $("studentList");
  list.innerHTML = "";
  const shown = students.filter(matches).sort((a, b) => a.name.localeCompare(b.name));
  const empty = $("studentEmpty");
  empty.hidden = shown.length > 0;
  empty.textContent = students.length ? "No students match your search." : "No students yet. Add the first one using the form.";
  if (!students.length) {
    const btn = el("button", "btn ghost small", "Load sample students");
    btn.addEventListener("click", loadSamples);
    empty.append(document.createElement("br"), btn);
  }
  shown.forEach((s) => {
    const li = el("li", "item");
    const info = el("div", "info");
    info.append(el("strong", "", s.name), el("small", "", s.regNo + " · " + s.dept + " · " + ordinal(s.year)));
    const actions = el("div", "actions-col");
    const edit = el("button", "icon-btn", "Edit");
    edit.addEventListener("click", () => startEdit(s.id));
    const del = el("button", "icon-btn danger", "Delete");
    del.addEventListener("click", () => deleteStudent(s.id));
    actions.append(badge(statsFor(s.id).percent), edit, del);
    li.append(el("div", "avatar", s.name.charAt(0).toUpperCase()), info, actions);
    list.appendChild(li);
  });
}

function renderAttendance() {
  const date = $("attDate").value || todayStr();
  const day = attendance[date] || {};
  const list = $("attList");
  list.innerHTML = "";
  const shown = students.filter(matches).sort((a, b) => a.name.localeCompare(b.name));

  const marked = students.filter((s) => day[s.id]).length;
  const presentCount = students.filter((s) => day[s.id] === "P").length;
  $("attSummary").textContent = students.length
    ? presentCount + " present, " + (marked - presentCount) + " absent, " + (students.length - marked) + " not marked on " + prettyDate(date)
    : "";
  $("attEmpty").hidden = shown.length > 0;
  $("attEmpty").textContent = students.length ? "No students match your search." : "Add students first, then mark attendance here.";
  $("markAllBtn").disabled = !students.length;

  shown.forEach((s) => {
    const li = el("li", "item");
    const info = el("div", "info");
    info.append(el("strong", "", s.name), el("small", "", s.regNo + " · " + s.dept + " · " + ordinal(s.year)));
    const mark = el("div", "mark");
    [["P", "Present", "p"], ["A", "Absent", "a"]].forEach(([val, label, cls]) => {
      const b = el("button", cls + (day[s.id] === val ? " on" : ""), label);
      b.setAttribute("aria-pressed", day[s.id] === val);
      b.addEventListener("click", () => setMark(date, s.id, val));
      mark.appendChild(b);
    });
    li.append(el("div", "avatar", s.name.charAt(0).toUpperCase()), info, badge(statsFor(s.id).percent), mark);
    list.appendChild(li);
  });
}

function setMark(date, id, value) {
  if (!attendance[date]) attendance[date] = {};
  attendance[date][id] = value;
  save();
  renderAttendance();
}
$("markAllBtn").addEventListener("click", () => {
  const date = $("attDate").value || todayStr();
  if (!attendance[date]) attendance[date] = {};
  students.forEach((s) => (attendance[date][s.id] = "P"));
  save();
  renderAttendance();
});
$("attDate").addEventListener("change", renderAttendance);

function renderHistory() {
  const body = $("histBody");
  body.innerHTML = "";
  const dateFilter = $("histDate").value;
  const statusFilter = $("histStatus").value;
  const rows = [];
  Object.keys(attendance).sort().reverse().forEach((date) => {
    if (dateFilter && date !== dateFilter) return;
    students.filter(matches).sort((a, b) => a.name.localeCompare(b.name)).forEach((s) => {
      const m = attendance[date][s.id];
      if (m && (statusFilter === "all" || statusFilter === m)) rows.push({ date, s, m });
    });
  });
  $("histEmpty").hidden = rows.length > 0;
  rows.forEach(({ date, s, m }) => {
    const tr = document.createElement("tr");
    const status = el("td");
    status.appendChild(el("span", m === "P" ? "badge" : "badge low", m === "P" ? "Present" : "Absent"));
    tr.append(el("td", "", prettyDate(date)), el("td", "", s.name), el("td", "", s.regNo), status);
    body.appendChild(tr);
  });
}
$("histDate").addEventListener("change", renderHistory);
$("histStatus").addEventListener("change", renderHistory);
$("clearHist").addEventListener("click", () => {
  $("histDate").value = "";
  $("histStatus").value = "all";
  $("search").value = query = "";
  renderHistory();
});

function loadSamples() {
  const names = [["Aarav Kumar", "21CS1001", "CSE", 3], ["Diya Sharma", "21CS1002", "CSE", 3], ["Karthik Raja", "22EC2015", "ECE", 2], ["Meena Iyer", "23IT3008", "IT", 1]];
  names.forEach(([name, regNo, dept, year], i) => students.push({ id: "sample" + i, name, regNo, dept, year }));
  save();
  render();
}

function render() {
  if (currentView === "dashboard") renderDashboard();
  if (currentView === "students") renderStudents();
  if (currentView === "attendance") renderAttendance();
  if (currentView === "history") renderHistory();
}

// ----- Start -----
$("attDate").value = todayStr();
$("attDate").max = todayStr();
showView("dashboard");
