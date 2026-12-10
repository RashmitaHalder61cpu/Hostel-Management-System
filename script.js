/* HOSTEL MANAGEMENT SYSTEM
   Existing records use the original localStorage keys.
   New modules use separate keys so they do not overwrite old data.
*/

const STORAGE = {
  students: "students",
  rooms: "rooms",
  allocations: "allocations",
  fees: "fees",
  complaints: "complaints",
  roomChanges: "hostel_room_changes",
  feedback: "hostel_feedback",
  menus: "hostel_mess_menus",
  staff: "hostel_mess_staff",
  meals: "hostel_meal_attendance",
  messComplaints: "hostel_mess_complaints",
};

function loadData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

let students = loadData(STORAGE.students);
let rooms = loadData(STORAGE.rooms);
let allocations = loadData(STORAGE.allocations);
let fees = loadData(STORAGE.fees);
let complaints = loadData(STORAGE.complaints);

let roomChanges = loadData(STORAGE.roomChanges);
let feedback = loadData(STORAGE.feedback);
let menus = loadData(STORAGE.menus);
let staff = loadData(STORAGE.staff);
let meals = loadData(STORAGE.meals);
let messComplaints = loadData(STORAGE.messComplaints);

let occupancyChart = null;
let feesChart = null;
let currentExport = "students";

const $ = (id) => document.getElementById(id);

function value(id) {
  return $(id).value.trim();
}

function makeId() {
  return Date.now().toString() + Math.random().toString(36).slice(2, 7);
}

function escapeHTML(input) {
  return String(input ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function saveAll() {
  saveData(STORAGE.students, students);
  saveData(STORAGE.rooms, rooms);
  saveData(STORAGE.allocations, allocations);
  saveData(STORAGE.fees, fees);
  saveData(STORAGE.complaints, complaints);
  saveData(STORAGE.roomChanges, roomChanges);
  saveData(STORAGE.feedback, feedback);
  saveData(STORAGE.menus, menus);
  saveData(STORAGE.staff, staff);
  saveData(STORAGE.meals, meals);
  saveData(STORAGE.messComplaints, messComplaints);
}

function studentIdOf(item) {
  return String(item.studentId ?? item.id ?? item.studentID ?? "");
}

function studentNameOf(item) {
  return item.name ?? item.studentName ?? item.student_name ?? "";
}

function roomNumberOf(item) {
  return String(
    item.roomNo ?? item.roomNumber ?? item.room ?? item.number ?? "",
  );
}

function capacityOf(room) {
  return Number(room.capacity ?? room.totalBeds ?? room.beds ?? 0);
}

function findStudent(id) {
  return students.find((s) => studentIdOf(s) === String(id));
}

function findRoom(number) {
  return rooms.find((r) => roomNumberOf(r) === String(number));
}

function allocationStudentId(item) {
  return String(item.studentId ?? item.studentID ?? item.id ?? "");
}

function allocationRoom(item) {
  return String(item.roomNo ?? item.roomNumber ?? item.room ?? "");
}

function occupiedCount(roomNumber) {
  return allocations.filter((a) => allocationRoom(a) === String(roomNumber))
    .length;
}

function availableBeds(room) {
  return Math.max(0, capacityOf(room) - occupiedCount(roomNumberOf(room)));
}

function money(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function dateText(date) {
  return date || today();
}

function statusBadge(status) {
  return `<span class="status ${escapeHTML(status)}">${escapeHTML(status)}</span>`;
}

function safeDelete(list, index, key) {
  list.splice(index, 1);
  saveAll();
  renderAll();
}

// NAVIGATION
const sectionTitles = {
  dashboard: "Dashboard",
  students: "Students",
  rooms: "Rooms",
  allocation: "Room Allocation",
  roomChanges: "Room Change Requests",
  fees: "Fees",
  complaints: "Complaints",
  feedback: "Student Feedback",
  mess: "Mess Management",
};

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    const sectionId = link.dataset.section;

    document.querySelectorAll(".section").forEach((section) => {
      section.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach((nav) => {
      nav.classList.remove("active");
    });

    $(sectionId).classList.add("active");
    link.classList.add("active");
    $("pageTitle").textContent = sectionTitles[sectionId] || "Dashboard";

    currentExport = sectionId;
    $("notificationPanel").classList.add("hidden");
  });
});

// STUDENTS
$("studentForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const id = value("studentId");

  if (findStudent(id)) {
    notify("Student ID already exists.");
    return;
  }

  students.push({
    id,
    studentId: id,
    name: value("studentName"),
    email: value("studentEmail"),
    phone: value("studentPhone"),
    course: value("course"),
  });

  saveAll();
  $("studentForm").reset();
  renderAll();
  notify("Student added successfully.");
});

function renderStudents(search = "") {
  const term = search.toLowerCase();

  const filtered = students.filter((s) =>
    [studentIdOf(s), studentNameOf(s), s.email, s.phone, s.course]
      .join(" ")
      .toLowerCase()
      .includes(term),
  );

  $("studentTable").innerHTML = filtered
    .map((s) => {
      const originalIndex = students.indexOf(s);
      return `<tr>
      <td>${escapeHTML(studentIdOf(s))}</td>
      <td>${escapeHTML(studentNameOf(s))}</td>
      <td>${escapeHTML(s.email || "")}</td>
      <td>${escapeHTML(s.phone || "")}</td>
      <td>${escapeHTML(s.course || "")}</td>
      <td><button class="delete-btn" onclick="deleteStudent(${originalIndex})">Delete</button></td>
    </tr>`;
    })
    .join("");
}

function deleteStudent(index) {
  const id = studentIdOf(students[index]);

  if (allocations.some((a) => allocationStudentId(a) === id)) {
    notify("Remove the student's room allocation first.");
    return;
  }

  if (confirm("Delete this student record?")) {
    safeDelete(students, index);
    notify("Student deleted.");
  }
}

$("studentSearch").addEventListener("input", (e) =>
  renderStudents(e.target.value),
);

// ROOMS
$("roomForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const number = value("roomNo");
  const capacity = Number(value("capacity"));

  if (findRoom(number)) {
    notify("Room number already exists.");
    return;
  }

  if (capacity < 1) {
    notify("Enter a valid room capacity.");
    return;
  }

  rooms.push({
    roomNo: number,
    capacity,
    type: value("roomType"),
  });

  saveAll();
  $("roomForm").reset();
  renderAll();
  notify("Room added successfully.");
});

function renderRooms(search = "") {
  const term = search.toLowerCase();

  const filtered = rooms.filter((r) =>
    [roomNumberOf(r), r.type].join(" ").toLowerCase().includes(term),
  );

  $("roomTable").innerHTML = filtered
    .map((r) => {
      const index = rooms.indexOf(r);
      const occupied = occupiedCount(roomNumberOf(r));
      const available = availableBeds(r);

      return `<tr>
      <td>${escapeHTML(roomNumberOf(r))}</td>
      <td>${escapeHTML(r.type || "")}</td>
      <td>${capacityOf(r)}</td>
      <td>${occupied}</td>
      <td>${available}</td>
      <td><button class="delete-btn" onclick="deleteRoom(${index})">Delete</button></td>
    </tr>`;
    })
    .join("");

  $("roomCards").innerHTML = filtered
    .map((r) => {
      const occupied = occupiedCount(roomNumberOf(r));
      return `<div class="room-card">
      <h4>Room ${escapeHTML(roomNumberOf(r))}</h4>
      <p>Type: ${escapeHTML(r.type || "Not specified")}</p>
      <p>Capacity: ${capacityOf(r)}</p>
      <p>Occupied: ${occupied}</p>
      <p>Available: ${availableBeds(r)}</p>
    </div>`;
    })
    .join("");
}

function deleteRoom(index) {
  const number = roomNumberOf(rooms[index]);

  if (allocations.some((a) => allocationRoom(a) === number)) {
    notify("This room has students allocated.");
    return;
  }

  if (confirm("Delete this room?")) {
    safeDelete(rooms, index);
    notify("Room deleted.");
  }
}

$("roomSearch").addEventListener("input", (e) => renderRooms(e.target.value));

// ROOM ALLOCATION
$("allocationForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const studentId = value("allocationStudentId");
  const roomNo = value("allocationRoomNo");

  const student = findStudent(studentId);
  const room = findRoom(roomNo);

  if (!student) {
    notify("Student ID not found.");
    return;
  }

  if (!room) {
    notify("Room not found.");
    return;
  }

  if (allocations.some((a) => allocationStudentId(a) === studentId)) {
    notify("Student already has a room.");
    return;
  }

  if (availableBeds(room) <= 0) {
    notify("This room is full.");
    return;
  }

  allocations.push({ studentId, roomNo });
  saveAll();
  $("allocationForm").reset();
  renderAll();
  notify("Room allocated successfully.");
});

function renderAllocations(search = "") {
  const term = search.toLowerCase();

  const filtered = allocations.filter((a) => {
    const student = findStudent(allocationStudentId(a));
    return [
      allocationStudentId(a),
      studentNameOf(student || {}),
      allocationRoom(a),
    ]
      .join(" ")
      .toLowerCase()
      .includes(term);
  });

  $("allocationTable").innerHTML = filtered
    .map((a) => {
      const index = allocations.indexOf(a);
      const student = findStudent(allocationStudentId(a));

      return `<tr>
      <td>${escapeHTML(allocationStudentId(a))}</td>
      <td>${escapeHTML(studentNameOf(student || {}) || "Unknown")}</td>
      <td>${escapeHTML(allocationRoom(a))}</td>
      <td><button class="delete-btn" onclick="deleteAllocation(${index})">Remove</button></td>
    </tr>`;
    })
    .join("");
}

function deleteAllocation(index) {
  if (confirm("Remove this room allocation?")) {
    safeDelete(allocations, index);
    notify("Allocation removed.");
  }
}

$("allocationSearch").addEventListener("input", (e) =>
  renderAllocations(e.target.value),
);

// ROOM CHANGE REQUESTS
$("roomChangeForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const studentId = value("changeStudentId");
  const fromRoom = value("changeFromRoom");
  const toRoom = value("changeToRoom");

  const student = findStudent(studentId);
  const allocation = allocations.find(
    (a) => allocationStudentId(a) === studentId,
  );
  const newRoom = findRoom(toRoom);

  if (!student) {
    notify("Student ID not found.");
    return;
  }

  if (!allocation) {
    notify("This student has no current room allocation.");
    return;
  }

  if (allocationRoom(allocation) !== fromRoom) {
    notify("Current room does not match the allocation record.");
    return;
  }

  if (fromRoom === toRoom) {
    notify("Choose a different room.");
    return;
  }

  if (!findRoom(fromRoom)) {
    notify("Current room was not found.");
    return;
  }

  if (!newRoom) {
    notify("Requested room does not exist.");
    return;
  }

  if (availableBeds(newRoom) <= 0) {
    notify("Requested room is full.");
    return;
  }

  if (
    roomChanges.some((r) => r.studentId === studentId && r.status === "Pending")
  ) {
    notify("This student already has a pending request.");
    return;
  }

  roomChanges.push({
    id: makeId(),
    studentId,
    fromRoom,
    toRoom,
    reason: value("changeReason"),
    date: today(),
    status: "Pending",
  });

  saveAll();
  $("roomChangeForm").reset();
  renderAll();
  notify("Room change request submitted.");
});

function decideRoomChange(id, decision) {
  const request = roomChanges.find((r) => r.id === id);
  if (!request || request.status !== "Pending") return;

  if (decision === "Approved") {
    const allocation = allocations.find(
      (a) => allocationStudentId(a) === request.studentId,
    );
    const targetRoom = findRoom(request.toRoom);

    if (!allocation || allocationRoom(allocation) !== request.fromRoom) {
      notify("Allocation has changed. Request cannot be approved.");
      return;
    }

    if (!targetRoom || availableBeds(targetRoom) <= 0) {
      notify("New room is unavailable or full.");
      return;
    }

    allocation.roomNo = request.toRoom;
    request.status = "Approved";
    request.decidedDate = today();
  } else {
    request.status = "Rejected";
    request.decidedDate = today();
  }

  saveAll();
  renderAll();
  notify("Room change request " + decision.toLowerCase() + ".");
}

function deleteRoomChange(id) {
  if (!confirm("Delete this request?")) return;
  roomChanges = roomChanges.filter((r) => r.id !== id);
  saveAll();
  renderAll();
}

function renderRoomChanges() {
  $("roomChangeTable").innerHTML = roomChanges
    .map(
      (r) => `
    <tr>
      <td>${escapeHTML(r.studentId)}</td>
      <td>${escapeHTML(r.fromRoom)}</td>
      <td>${escapeHTML(r.toRoom)}</td>
      <td>${escapeHTML(r.reason)}</td>
      <td>${escapeHTML(r.date)}</td>
      <td>${statusBadge(r.status)}</td>
      <td>
        ${
          r.status === "Pending"
            ? `
          <button class="approve-btn" onclick="decideRoomChange('${r.id}','Approved')">Approve</button>
          <button class="reject-btn" onclick="decideRoomChange('${r.id}','Rejected')">Reject</button>
        `
            : ""
        }
        <button class="delete-btn" onclick="deleteRoomChange('${r.id}')">Delete</button>
      </td>
    </tr>
  `,
    )
    .join("");
}

// FEES
$("feeForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const studentId = value("feeStudentId");
  const amount = Number(value("feeAmount"));
  const student = findStudent(studentId);

  if (!student) {
    notify("Student ID not found.");
    return;
  }

  if (amount <= 0) {
    notify("Enter a valid amount.");
    return;
  }

  fees.push({
    id: makeId(),
    studentId,
    amount,
    status: value("feeStatus"),
  });

  saveAll();
  $("feeForm").reset();
  renderAll();
  notify("Fee record added.");
});

function renderFees(search = "") {
  const term = search.toLowerCase();

  const filtered = fees.filter((f) => {
    const student = findStudent(f.studentId ?? f.studentID ?? "");
    return [f.studentId, studentNameOf(student || {}), f.amount, f.status]
      .join(" ")
      .toLowerCase()
      .includes(term);
  });

  $("feeTable").innerHTML = filtered
    .map((f) => {
      const index = fees.indexOf(f);
      const student = findStudent(f.studentId ?? f.studentID ?? "");

      return `<tr>
      <td>${escapeHTML(f.studentId ?? f.studentID ?? "")}</td>
      <td>${escapeHTML(studentNameOf(student || {}) || "Unknown")}</td>
      <td>${money(f.amount)}</td>
      <td>${statusBadge(f.status || "Pending")}</td>
      <td><button class="delete-btn" onclick="deleteFee(${index})">Delete</button></td>
    </tr>`;
    })
    .join("");

  const collected = fees
    .filter((f) => f.status === "Paid")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  const pending = fees
    .filter((f) => f.status !== "Paid")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  $("collectedFees").textContent = money(collected);
  $("feesPending").textContent = money(pending);
}

function deleteFee(index) {
  if (confirm("Delete this fee record?")) {
    safeDelete(fees, index);
    notify("Fee record deleted.");
  }
}

$("feeSearch").addEventListener("input", (e) => renderFees(e.target.value));

// GENERAL COMPLAINTS
$("complaintForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const studentId = value("complaintStudentId");

  if (!findStudent(studentId)) {
    notify("Student ID not found.");
    return;
  }

  complaints.push({
    id: makeId(),
    studentId,
    text: value("complaintText"),
    status: "Unresolved",
    date: today(),
  });

  saveAll();
  $("complaintForm").reset();
  renderAll();
  notify("Complaint submitted.");
});

function renderComplaints(search = "") {
  const term = search.toLowerCase();

  const filtered = complaints.filter((c) => {
    const student = findStudent(c.studentId);
    return [c.studentId, studentNameOf(student || {}), c.text, c.status]
      .join(" ")
      .toLowerCase()
      .includes(term);
  });

  $("complaintTable").innerHTML = filtered
    .map((c) => {
      const index = complaints.indexOf(c);
      const student = findStudent(c.studentId);

      return `<tr>
      <td>${escapeHTML(c.studentId)}</td>
      <td>${escapeHTML(studentNameOf(student || {}) || "Unknown")}</td>
      <td>${escapeHTML(c.text)}</td>
      <td>${statusBadge(c.status)}</td>
      <td>
        ${c.status !== "Resolved" ? `<button class="resolve-btn" onclick="resolveComplaint(${index})">Resolve</button>` : ""}
        <button class="delete-btn" onclick="deleteComplaint(${index})">Delete</button>
      </td>
    </tr>`;
    })
    .join("");
}

function resolveComplaint(index) {
  complaints[index].status = "Resolved";
  saveAll();
  renderAll();
  notify("Complaint marked as resolved.");
}

function deleteComplaint(index) {
  if (confirm("Delete this complaint?")) {
    safeDelete(complaints, index);
    notify("Complaint deleted.");
  }
}

$("complaintSearch").addEventListener("input", (e) =>
  renderComplaints(e.target.value),
);

// STUDENT FEEDBACK
$("feedbackForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const studentId = value("feedbackStudentId");

  if (!findStudent(studentId)) {
    notify("Student ID not found.");
    return;
  }

  feedback.push({
    id: makeId(),
    studentId,
    category: value("feedbackCategory"),
    rating: Number(value("feedbackRating")),
    message: value("feedbackMessage"),
    date: today(),
  });

  saveAll();
  $("feedbackForm").reset();
  renderAll();
  notify("Thank you! Feedback submitted.");
});

function renderFeedback(search = "") {
  const term = search.toLowerCase();

  const filtered = feedback.filter((f) => {
    const student = findStudent(f.studentId);
    return [
      f.studentId,
      studentNameOf(student || {}),
      f.category,
      f.message,
      f.rating,
    ]
      .join(" ")
      .toLowerCase()
      .includes(term);
  });

  $("feedbackTable").innerHTML = filtered
    .map((f) => {
      const index = feedback.indexOf(f);
      const student = findStudent(f.studentId);

      return `<tr>
      <td>${escapeHTML(f.studentId)} - ${escapeHTML(studentNameOf(student || {}) || "Unknown")}</td>
      <td>${escapeHTML(f.category)}</td>
      <td>${"★".repeat(Math.max(0, Math.min(5, Number(f.rating))))}${"☆".repeat(5 - Math.max(0, Math.min(5, Number(f.rating))))}</td>
      <td>${escapeHTML(f.message)}</td>
      <td>${escapeHTML(f.date)}</td>
      <td><button class="delete-btn" onclick="deleteFeedback(${index})">Delete</button></td>
    </tr>`;
    })
    .join("");

  const average = feedback.length
    ? feedback.reduce((sum, f) => sum + Number(f.rating || 0), 0) /
      feedback.length
    : 0;

  $("averageRating").textContent = feedback.length
    ? `Average rating: ${average.toFixed(1)} / 5 (${feedback.length} responses)`
    : "Average rating: Not rated yet";
}

function deleteFeedback(index) {
  if (confirm("Delete this feedback?")) {
    safeDelete(feedback, index);
    notify("Feedback deleted.");
  }
}

$("feedbackSearch").addEventListener("input", (e) =>
  renderFeedback(e.target.value),
);

// MESS MENU
$("menuForm").addEventListener("submit", (event) => {
  event.preventDefault();

  menus.push({
    id: makeId(),
    day: value("menuDay"),
    meal: value("menuMeal"),
    items: value("menuItems"),
  });

  saveAll();
  $("menuForm").reset();
  renderAll();
  notify("Mess menu added.");
});

function renderMenus() {
  $("menuTable").innerHTML = menus
    .map(
      (m) => `
    <tr>
      <td>${escapeHTML(m.day)}</td>
      <td>${escapeHTML(m.meal)}</td>
      <td>${escapeHTML(m.items)}</td>
      <td><button class="delete-btn" onclick="deleteMenu('${m.id}')">Delete</button></td>
    </tr>
  `,
    )
    .join("");
}

function deleteMenu(id) {
  if (!confirm("Delete this menu item?")) return;
  menus = menus.filter((m) => m.id !== id);
  saveAll();
  renderAll();
  notify("Menu item deleted.");
}

// MESS STAFF
$("staffForm").addEventListener("submit", (event) => {
  event.preventDefault();

  staff.push({
    id: makeId(),
    name: value("staffName"),
    role: value("staffRole"),
    phone: value("staffPhone"),
    shift: value("staffShift"),
  });

  saveAll();
  $("staffForm").reset();
  renderAll();
  notify("Mess staff added.");
});

function renderStaff() {
  $("staffTable").innerHTML = staff
    .map(
      (s) => `
    <tr>
      <td>${escapeHTML(s.name)}</td>
      <td>${escapeHTML(s.role)}</td>
      <td>${escapeHTML(s.phone)}</td>
      <td>${escapeHTML(s.shift)}</td>
      <td><button class="delete-btn" onclick="deleteStaff('${s.id}')">Delete</button></td>
    </tr>
  `,
    )
    .join("");

  $("messStaffCount").textContent = staff.length;
}

function deleteStaff(id) {
  if (!confirm("Delete this staff record?")) return;
  staff = staff.filter((s) => s.id !== id);
  saveAll();
  renderAll();
  notify("Staff record deleted.");
}

// MEAL ATTENDANCE
$("mealDate").value = today();

$("mealForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const date = value("mealDate");
  const meal = value("mealType");
  const count = Number(value("mealCount"));

  if (meals.some((m) => m.date === date && m.meal === meal)) {
    notify("Attendance for this meal and date already exists.");
    return;
  }

  meals.push({
    id: makeId(),
    date,
    meal,
    count,
  });

  saveAll();
  $("mealForm").reset();
  $("mealDate").value = today();
  renderAll();
  notify("Meal attendance recorded.");
});

function renderMeals() {
  $("mealTable").innerHTML = meals
    .map(
      (m) => `
    <tr>
      <td>${escapeHTML(m.date)}</td>
      <td>${escapeHTML(m.meal)}</td>
      <td>${Number(m.count)}</td>
      <td><button class="delete-btn" onclick="deleteMeal('${m.id}')">Delete</button></td>
    </tr>
  `,
    )
    .join("");

  const todayCount = meals
    .filter((m) => m.date === today())
    .reduce((sum, m) => sum + Number(m.count || 0), 0);

  $("todayMealCount").textContent = todayCount;
}

function deleteMeal(id) {
  if (!confirm("Delete this attendance record?")) return;
  meals = meals.filter((m) => m.id !== id);
  saveAll();
  renderAll();
  notify("Meal record deleted.");
}

// MESS COMPLAINTS
$("messComplaintForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const studentId = value("messComplaintStudent");

  if (!findStudent(studentId)) {
    notify("Student ID not found.");
    return;
  }

  messComplaints.push({
    id: makeId(),
    studentId,
    category: value("messComplaintCategory"),
    text: value("messComplaintText"),
    status: "Pending",
    date: today(),
  });

  saveAll();
  $("messComplaintForm").reset();
  renderAll();
  notify("Mess complaint submitted.");
});

function renderMessComplaints() {
  $("messComplaintTable").innerHTML = messComplaints
    .map(
      (m) => `
    <tr>
      <td>${escapeHTML(m.studentId)}</td>
      <td>${escapeHTML(m.category)}</td>
      <td>${escapeHTML(m.text)}</td>
      <td>${statusBadge(m.status)}</td>
      <td>
        ${m.status !== "Resolved" ? `<button class="resolve-btn" onclick="resolveMessComplaint('${m.id}')">Resolve</button>` : ""}
        <button class="delete-btn" onclick="deleteMessComplaint('${m.id}')">Delete</button>
      </td>
    </tr>
  `,
    )
    .join("");

  $("messComplaintCount").textContent = messComplaints.filter(
    (m) => m.status !== "Resolved",
  ).length;

  $("openMessComplaints").textContent = messComplaints.filter(
    (m) => m.status !== "Resolved",
  ).length;
}

function resolveMessComplaint(id) {
  const item = messComplaints.find((m) => m.id === id);
  if (!item) return;

  item.status = "Resolved";
  saveAll();
  renderAll();
  notify("Mess complaint resolved.");
}

function deleteMessComplaint(id) {
  if (!confirm("Delete this mess complaint?")) return;
  messComplaints = messComplaints.filter((m) => m.id !== id);
  saveAll();
  renderAll();
  notify("Mess complaint deleted.");
}

// DASHBOARD
function renderDashboard() {
  $("totalStudents").textContent = students.length;
  $("totalRooms").textContent = rooms.length;

  $("availableBeds").textContent = rooms.reduce(
    (sum, room) => sum + availableBeds(room),
    0,
  );

  const pending = fees
    .filter((f) => f.status !== "Paid")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  $("pendingFees").textContent = money(pending);

  $("pendingChanges").textContent = roomChanges.filter(
    (r) => r.status === "Pending",
  ).length;

  $("openMessComplaints").textContent = messComplaints.filter(
    (m) => m.status !== "Resolved",
  ).length;

  if (typeof Chart === "undefined") return;

  const occupied = allocations.length;
  const available = rooms.reduce((sum, room) => sum + availableBeds(room), 0);

  if (occupancyChart) occupancyChart.destroy();
  if (feesChart) feesChart.destroy();

  occupancyChart = new Chart($("occupancyChart"), {
    type: "doughnut",
    data: {
      labels: ["Occupied Beds", "Available Beds"],
      datasets: [
        {
          data: [occupied, available],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });

  const collected = fees
    .filter((f) => f.status === "Paid")
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  feesChart = new Chart($("feesChart"), {
    type: "bar",
    data: {
      labels: ["Collected", "Pending"],
      datasets: [
        {
          label: "Fee Amount (₹)",
          data: [collected, pending],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true },
      },
    },
  });
}

// NOTIFICATIONS
function renderNotifications() {
  const messages = [];

  const pendingFeeCount = fees.filter((f) => f.status !== "Paid").length;
  const unresolvedCount = complaints.filter(
    (c) => c.status !== "Resolved",
  ).length;
  const pendingChangeCount = roomChanges.filter(
    (r) => r.status === "Pending",
  ).length;
  const messPendingCount = messComplaints.filter(
    (m) => m.status !== "Resolved",
  ).length;

  if (pendingFeeCount)
    messages.push(`${pendingFeeCount} fee records are pending.`);
  if (unresolvedCount)
    messages.push(`${unresolvedCount} hostel complaints need attention.`);
  if (pendingChangeCount)
    messages.push(
      `${pendingChangeCount} room change requests await a decision.`,
    );
  if (messPendingCount)
    messages.push(`${messPendingCount} mess complaints need attention.`);

  $("notificationList").innerHTML = messages.length
    ? messages.map((m) => `<li>${escapeHTML(m)}</li>`).join("")
    : "<li>No pending notifications.</li>";
}

$("notificationBtn").addEventListener("click", () => {
  $("notificationPanel").classList.toggle("hidden");
});

// SEARCH LISTENERS
// Each search box is connected to its relevant rendering function.
$("studentSearch").addEventListener("input", (e) =>
  renderStudents(e.target.value),
);
$("roomSearch").addEventListener("input", (e) => renderRooms(e.target.value));
$("allocationSearch").addEventListener("input", (e) =>
  renderAllocations(e.target.value),
);
$("feeSearch").addEventListener("input", (e) => renderFees(e.target.value));
$("complaintSearch").addEventListener("input", (e) =>
  renderComplaints(e.target.value),
);
$("feedbackSearch").addEventListener("input", (e) =>
  renderFeedback(e.target.value),
);

// CSV EXPORT
function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function exportCSV() {
  const activeSection =
    document.querySelector(".section.active")?.id || "students";

  const exportMap = {
    students: {
      filename: "students.csv",
      headers: ["Student ID", "Name", "Email", "Phone", "Course"],
      rows: students.map((s) => [
        studentIdOf(s),
        studentNameOf(s),
        s.email,
        s.phone,
        s.course,
      ]),
    },
    rooms: {
      filename: "rooms.csv",
      headers: ["Room", "Type", "Capacity", "Occupied", "Available"],
      rows: rooms.map((r) => [
        roomNumberOf(r),
        r.type,
        capacityOf(r),
        occupiedCount(roomNumberOf(r)),
        availableBeds(r),
      ]),
    },
    allocation: {
      filename: "allocations.csv",
      headers: ["Student ID", "Student Name", "Room"],
      rows: allocations.map((a) => [
        allocationStudentId(a),
        studentNameOf(findStudent(allocationStudentId(a)) || {}),
        allocationRoom(a),
      ]),
    },
    roomChanges: {
      filename: "room-change-requests.csv",
      headers: [
        "Student ID",
        "From Room",
        "To Room",
        "Reason",
        "Date",
        "Status",
      ],
      rows: roomChanges.map((r) => [
        r.studentId,
        r.fromRoom,
        r.toRoom,
        r.reason,
        r.date,
        r.status,
      ]),
    },
    fees: {
      filename: "fees.csv",
      headers: ["Student ID", "Amount", "Status"],
      rows: fees.map((f) => [f.studentId ?? f.studentID, f.amount, f.status]),
    },
    complaints: {
      filename: "complaints.csv",
      headers: ["Student ID", "Complaint", "Status", "Date"],
      rows: complaints.map((c) => [c.studentId, c.text, c.status, c.date]),
    },
    feedback: {
      filename: "feedback.csv",
      headers: ["Student ID", "Category", "Rating", "Message", "Date"],
      rows: feedback.map((f) => [
        f.studentId,
        f.category,
        f.rating,
        f.message,
        f.date,
      ]),
    },
    mess: {
      filename: "mess-menu.csv",
      headers: ["Day", "Meal", "Menu"],
      rows: menus.map((m) => [m.day, m.meal, m.items]),
    },
  };

  const data = exportMap[activeSection] || exportMap.students;
  const csv = [
    data.headers.map(csvCell).join(","),
    ...data.rows.map((row) => row.map(csvCell).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = data.filename;
  a.click();
  URL.revokeObjectURL(url);

  notify("CSV exported.");
}

$("exportBtn").addEventListener("click", exportCSV);
$("printBtn").addEventListener("click", () => window.print());

// RENDER ALL MODULES
function renderAll() {
  renderStudents($("studentSearch").value);
  renderRooms($("roomSearch").value);
  renderAllocations($("allocationSearch").value);
  renderFees($("feeSearch").value);
  renderComplaints($("complaintSearch").value);
  renderRoomChanges();
  renderFeedback($("feedbackSearch").value);
  renderMenus();
  renderStaff();
  renderMeals();
  renderMessComplaints();
  renderDashboard();
  renderNotifications();
}

// INITIAL LOAD
renderAll();
