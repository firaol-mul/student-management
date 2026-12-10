
import { useEffect, useState } from "react";
import "./App.css";

const menuGroups = [
  { name: "Student Profile", icon: "🎓", items: ["My Profile"] },
  {
    name: "Academics",
    icon: "🎓",
    items: [
      "Curriculum",
      "Course Exemption",
      "Registration",
      "Teacher Marks Entry",
      "Assessment Result",
      "Transcript",
      "Course audit"
    ]
  },
  {
    name: "Requests",
    icon: "🎓",
    items: ["Course add or drop", "Withdrawal", "Transfer", "Clearance"]
  },
  {
    name: "Schedules",
    icon: "📅",
    items: ["Class Schedule", "Exam Schedule"]
  },
  { name: "Dormitory", icon: "🏠", items: ["My Dorm"] }
];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  department: "",
  status: "Active"
};

const emptyMarksForm = {
  studentId: "",
  subject: "",
  exam: "Final Exam",
  mark: ""
};

const subjects = [
  "Mathematics",
  "English",
  "Biology",
  "Physics",
  "Chemistry",
  "Programming",
  "Database",
  "Computer Networks",
  "Accounting"
];

// ASSESSMENT WEIGHTS

const WEIGHTS = {
  Quiz: 1,
  Assignment: 1,
  "Mid Exam": 1,
  "Final Exam": 1
};


// LOCAL STORAGE
function readStorage(key, fallback = []) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

// GRADE CALCULATION

function getGrade(mark) {
  if (mark >= 90) return "A+";
  if (mark >= 85) return "A";
  if (mark >= 80) return "A-";
  if (mark >= 75) return "B+";
  if (mark >= 70) return "B";
  if (mark >= 65) return "B-";
  if (mark >= 60) return "C+";
  if (mark >= 50) return "C";
  if (mark >= 45) return "D";
  return "F";
}

function getResult(mark) {
  return mark >= 50 ? "Pass" : "Fail";
}


// WEIGHTED RESULT CALCULATION


function calculateWeightedResults(marks) {
  const groups = {};

  marks.forEach(item => {
    const key = `${item.studentId}-${item.subject}`;

    if (!groups[key]) {
      groups[key] = {
        studentId: item.studentId,
        studentName: item.studentName,
        department: item.department,
        subject: item.subject,
        scores: {}
      };
    }

    groups[key].scores[item.exam] = Number(item.mark);
  });

  return Object.values(groups).map(group => {

    const complete = Object.keys(WEIGHTS).every(
      exam => group.scores[exam] !== undefined
    );

    const total = complete
      ? Object.values(WEIGHTS).reduce(
          (sum, weight, index) => {
            const exam = Object.keys(WEIGHTS)[index];
            return sum + group.scores[exam];
          },
          0
        )
      : null;

    const finalTotal = complete ? total : null;

    return {
      ...group,
      total: finalTotal,
      complete,
      grade: complete ? getGrade(finalTotal) : "Pending",
      result: complete ? getResult(finalTotal) : "Pending"
    };
  });
}


function App() {
  const [students, setStudents] = useState(() =>
    readStorage("students")
  );

  const [marks, setMarks] = useState(() =>
    readStorage("studentMarks")
  );

  const [role, setRole] = useState("Admin");
  const [page, setPage] = useState("Dashboard");
  const [expanded, setExpanded] = useState("Academics");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [marksForm, setMarksForm] = useState(emptyMarksForm);
  const [editingMarkId, setEditingMarkId] = useState(null);
  const [marksSearch, setMarksSearch] = useState("");
  const [assessmentFilter, setAssessmentFilter] = useState("All");

  const [requests, setRequests] = useState(() =>
    readStorage("studentRequests")
  );

  const [requestForm, setRequestForm] = useState({
    type: "Course add or drop",
    reason: ""
  });

  // SAVE DATA TO LOCAL STORAGE
  useEffect(() => {
    localStorage.setItem("students", JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem("studentMarks", JSON.stringify(marks));
  }, [marks]);

  useEffect(() => {
    localStorage.setItem("studentRequests", JSON.stringify(requests));
  }, [requests]);

  // STUDENT STATISTICS
  const activeCount = students.filter(
    student => student.status === "Active"
  ).length;

  const inactiveCount = students.length - activeCount;

  const departments = new Set(
    students.map(student =>
      (student.department || "").toLowerCase()
    )
  ).size;

  // FILTER STUDENTS
  const filteredStudents = students.filter(student =>
    `${student.name} ${student.email} ${student.department} ${student.id}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // FILTER MARKS
  const filteredMarks = marks.filter(item => {
    const matchesSearch =
      `${item.studentName} ${item.studentId} ${item.subject} ${item.exam} ${item.department}`
        .toLowerCase()
        .includes(marksSearch.toLowerCase());

    const matchesAssessment =
      assessmentFilter === "All" ||
      item.exam === assessmentFilter;

    return matchesSearch && matchesAssessment;
  });

  // CALCULATE WEIGHTED RESULTS
  const weightedResults = calculateWeightedResults(marks);

  // NAVIGATION
  function navigate(value) {
    setPage(value);
    setSearch("");
    setMarksSearch("");

    if (value !== "Add Student") {
      setEditingId(null);
      setForm(emptyForm);
    }

    if (value !== "Teacher Marks Entry") {
      setEditingMarkId(null);
      setMarksForm(emptyMarksForm);
    }

    if (window.innerWidth <= 700) {
      setSidebarOpen(false);
    }
  }

  // STUDENT MANAGEMENT
  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    navigate("Add Student");
  }

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  function saveStudent(e) {
    e.preventDefault();

    if (!form.name.trim() || !form.email.trim()) {
      alert("Maqaa fi Email guuti.");
      return;
    }

    if (editingId) {
      setStudents(previous =>
        previous.map(student =>
          student.id === editingId
            ? { ...student, ...form }
            : student
        )
      );

      alert("Student updated successfully!");
    } else {
      const newStudent = {
        ...form,
        id: "STU-" + Date.now(),
        date: new Date().toLocaleDateString()
      };

      setStudents(previous => [...previous, newStudent]);
      alert("Student registered successfully!");
    }

    setForm(emptyForm);
    setEditingId(null);
    navigate("All Students");
  }

  function editStudent(student) {
    setForm({
      name: student.name,
      email: student.email,
      phone: student.phone || "",
      department: student.department || "",
      status: student.status
    });

    setEditingId(student.id);
    navigate("Add Student");
  }

  function deleteStudent(id) {
    if (window.confirm("Barataa kana haquu barbaaddaa?")) {
      setStudents(previous =>
        previous.filter(student => student.id !== id)
      );

      setMarks(previous =>
        previous.filter(item => item.studentId !== id)
      );
    }
  }

  // MARKS MANAGEMENT
  function handleMarksChange(e) {
    setMarksForm({
      ...marksForm,
      [e.target.name]: e.target.value
    });
  }

  function openMarksForm() {
    setMarksForm(emptyMarksForm);
    setEditingMarkId(null);
    navigate("Teacher Marks Entry");
  }

  function saveMarks(e) {
    e.preventDefault();

    const selectedStudent = students.find(
      student => student.id === marksForm.studentId
    );

    const numericMark = Number(marksForm.mark);

    if (!selectedStudent) {
      alert("Barataa filadhu.");
      return;
    }

    if (!marksForm.subject) {
      alert("Subject filadhu.");
      return;
    }

    if (
      marksForm.mark === "" ||
      !Number.isFinite(numericMark) ||
      numericMark < 0 ||
      numericMark > 100
    ) {
      alert("Qabxii 0 hanga 100 galchi.");
      return;
    }

    // CHECK DUPLICATE ASSESSMENT
    const duplicate = marks.some(item =>
      item.studentId === selectedStudent.id &&
      item.subject === marksForm.subject &&
      item.exam === marksForm.exam &&
      item.id !== editingMarkId
    );

    if (duplicate) {
      alert("Qabxiin barataa kanaaf duraan galmaa'eera.");
      return;
    }

    // SAVE ONE ASSESSMENT RECORD
    const markData = {
      id: editingMarkId || "MARK-" + Date.now(),
      studentId: selectedStudent.id,
      studentName: selectedStudent.name,
      department: selectedStudent.department,
      subject: marksForm.subject,
      exam: marksForm.exam,
      mark: numericMark,

      // FINAL GRADE IS CALCULATED ONLY AFTER FOUR ASSESSMENTS
      grade: "Pending",
      result: "Pending",

      teacher: role,
      date: new Date().toLocaleDateString()
    };

    if (editingMarkId) {
      setMarks(previous =>
        previous.map(item =>
          item.id === editingMarkId ? markData : item
        )
      );
    } else {
      setMarks(previous => [...previous, markData]);
    }

    alert("Qabxiin milkaa'inaan galmaa'eera.");

    setMarksForm(emptyMarksForm);
    setEditingMarkId(null);
    navigate("Assessment Result");
  }

  function editMarks(item) {
    setMarksForm({
      studentId: item.studentId,
      subject: item.subject,
      exam: item.exam,
      mark: String(item.mark)
    });

    setEditingMarkId(item.id);
    navigate("Teacher Marks Entry");
  }

  function deleteMarks(id) {
    if (window.confirm("Qabxii kana haquu barbaaddaa?")) {
      setMarks(previous =>
        previous.filter(item => item.id !== id)
      );
    }
  }

  // REQUEST MANAGEMENT
  function submitRequest(e) {
    e.preventDefault();

    if (!requestForm.reason.trim()) {
      alert("Sababa gaaffii kee barreessi.");
      return;
    }

    setRequests(previous => [
      ...previous,
      {
        id: "REQ-" + Date.now(),
        type: requestForm.type,
        reason: requestForm.reason,
        status: "Pending",
        date: new Date().toLocaleDateString()
      }
    ]);

    setRequestForm({
      type: "Course add or drop",
      reason: ""
    });

    alert("Request submitted successfully!");
    navigate("My Requests");
  }

  // SIDEBAR GROUP
  function toggleGroup(name) {
    setExpanded(previous =>
      previous === name ? "" : name
    );
  }

  // DASHBOARD AVERAGE
  const averageMark = marks.length
    ? (
        marks.reduce(
          (total, item) => total + Number(item.mark),
          0
        ) / marks.length
      ).toFixed(1)
    : "0";

  // DASHBOARD PASS / FAIL
  const weightedPassCount = weightedResults.filter(
    item => item.complete && item.result === "Pass"
  ).length;

  const weightedFailCount = weightedResults.filter(
    item => item.complete && item.result === "Fail"
  ).length;

  const passCount = weightedPassCount;
  const failCount = weightedFailCount;

  return (
    <div className="app-layout">

      {/* HEADER */}
      <header className="top-header">
        <div className="school-logo">
          <div className="logo-placeholder">🎓</div>
          <div>
            <strong>FIRAOL</strong>
            <small>Student Information System</small>
          </div>
        </div>

        <div className="top-actions">
          <button onClick={() => navigate("Dashboard")}>
            🏠 Home
          </button>

          <span className="semester">
            🟢 Active Semester
          </span>

          <select
            className="role-selector"
            value={role}
            onChange={e => setRole(e.target.value)}
          >
            <option value="Admin">Admin</option>
            <option value="Teacher">Teacher</option>
          </select>

          <div className="profile-avatar">
            {role === "Admin" ? "A" : "T"}
          </div>

          <button onClick={() => navigate("Settings")}>
            ⚙️
          </button>
        </div>
      </header>

      <div className="app-body">

        {/* SIDEBAR */}
        <aside className={`sidebar ${sidebarOpen ? "" : "closed"}`}>
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            ☰
          </button>

          <button
            className={`home-link ${
              page === "Dashboard" ? "active-link" : ""
            }`}
            onClick={() => navigate("Dashboard")}
          >
            🏠 Dashboard
          </button>

          <div className="menu-label">MAIN MENU</div>

          {menuGroups.map(group => (
            <div className="menu-group" key={group.name}>
              <button
                className={`group-title ${
                  expanded === group.name ? "group-active" : ""
                }`}
                onClick={() => toggleGroup(group.name)}
              >
                <span>{group.icon}</span>
                <strong>{group.name}</strong>
                <span className="arrow">
                  {expanded === group.name ? "⌄" : "‹"}
                </span>
              </button>

              {expanded === group.name && (
                <div className="submenu">
                  {group.items.map(item => (
                    <button
                      key={item}
                      className={page === item ? "sub-active" : ""}
                      onClick={() => navigate(item)}
                    >
                      <span className="circle-icon">○</span>
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          <div className="sidebar-bottom">
            <div className="admin-card">
              <div className="admin-avatar">
                {role === "Admin" ? "A" : "T"}
              </div>
              <div>
                <strong>{role}</strong>
                <small>System User</small>
              </div>
            </div>
            <p>StudentHub © 2026</p>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="main-content">

          <div className="page-heading">
            <div>
              <h2>{page}</h2>
              <p>
                {page === "Dashboard"
                  ? "Welcome to your student information system."
                  : `Manage your ${page.toLowerCase()} information.`}
              </p>
            </div>

            {page === "All Students" && (
              <button
                className="primary-btn"
                onClick={openAddForm}
              >
                + Add Student
              </button>
            )}

            {page === "Assessment Result" && (
              <button
                className="primary-btn"
                onClick={openMarksForm}
              >
                + Enter Marks
              </button>
            )}
          </div>

          {/* DASHBOARD */}
          {page === "Dashboard" && (
            <section>
              <div className="success-message">
                Welcome back, {role}! You are signed in successfully.
              </div>

              <div className="welcome-banner">
                <div>
                  <h1>Welcome Back, {role}! 👋</h1>
                  <p>
                    Manage your students and academic records easily.
                  </p>
                  <button onClick={openAddForm}>
                    + Register New Student
                  </button>
                </div>
                <div className="banner-icon">🎓</div>
              </div>

              <div className="stats-grid">
                <div className="stat-card blue">
                  <div className="stat-icon">👥</div>
                  <p>Total Students</p>
                  <h1>{students.length}</h1>
                  <small>All registered students</small>
                </div>

                <div className="stat-card green">
                  <div className="stat-icon">✓</div>
                  <p>Active Students</p>
                  <h1>{activeCount}</h1>
                  <small>Currently active</small>
                </div>

                <div className="stat-card orange">
                  <div className="stat-icon">⏸</div>
                  <p>Inactive Students</p>
                  <h1>{inactiveCount}</h1>
                  <small>Currently inactive</small>
                </div>

                <div className="stat-card purple">
                  <div className="stat-icon">📚</div>
                  <p>Departments</p>
                  <h1>{departments}</h1>
                  <small>Different departments</small>
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card green">
                  <div className="stat-icon">📝</div>
                  <p>Total Marks Records</p>
                  <h1>{marks.length}</h1>
                </div>

                <div className="stat-card blue">
                  <div className="stat-icon">📊</div>
                  <p>Average Mark</p>
                  <h1>{averageMark}</h1>
                </div>

                <div className="stat-card purple">
                  <div className="stat-icon">✓</div>
                  <p>Passed</p>
                  <h1>{passCount}</h1>
                </div>

                <div className="stat-card orange">
                  <div className="stat-icon">!</div>
                  <p>Failed</p>
                  <h1>{failCount}</h1>
                </div>
              </div>

              <div className="section-heading">
                <div>
                  <h2>Recent Students</h2>
                  <p>Recently registered students</p>
                </div>
                <button
                  className="view-all"
                  onClick={() => navigate("All Students")}
                >
                  View All →
                </button>
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Department</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.slice(-5).reverse().map(student => (
                      <tr key={student.id}>
                        <td>{student.id}</td>
                        <td>{student.name}</td>
                        <td>{student.email}</td>
                        <td>{student.department}</td>
                        <td>{student.status}</td>
                      </tr>
                    ))}

                    {students.length === 0 && (
                      <tr>
                        <td colSpan="5" className="empty">
                          No students registered yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ADD STUDENT */}
          {page === "Add Student" && (
            <section className="form-container">
              <h2>
                {editingId ? "Edit Student" : "Register New Student"}
              </h2>

              <form onSubmit={saveStudent}>
                <label>Full Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter student name"
                  required
                />

                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter email"
                  required
                />

                <label>Phone</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                />

                <label>Department</label>
                <input
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Enter department"
                  required
                />

                <label>Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>

                <button type="submit" className="primary-btn">
                  {editingId ? "Update Student" : "Register Student"}
                </button>

                <button
                  type="button"
                  onClick={() => navigate("All Students")}
                >
                  Cancel
                </button>
              </form>
            </section>
          )}

          {/* ALL STUDENTS */}
          {page === "All Students" && (
            <section>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search students..."
              />

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Department</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map(student => (
                      <tr key={student.id}>
                        <td>{student.id}</td>
                        <td>{student.name}</td>
                        <td>{student.email}</td>
                        <td>{student.phone}</td>
                        <td>{student.department}</td>
                        <td>{student.status}</td>
                        <td>
                          <button onClick={() => editStudent(student)}>
                            Edit
                          </button>
                          <button onClick={() => deleteStudent(student.id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredStudents.length === 0 && (
                      <tr>
                        <td colSpan="7">No students found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TEACHER MARKS ENTRY */}
          {page === "Teacher Marks Entry" && (
            <section className="form-container">
              <h2>
                {editingMarkId ? "Edit Marks" : "Enter Student Marks"}
              </h2>

              <form onSubmit={saveMarks}>
                <label>Student</label>
                <select
                  name="studentId"
                  value={marksForm.studentId}
                  onChange={handleMarksChange}
                  required
                >
                  <option value="">Select Student</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.name} - {student.id}
                    </option>
                  ))}
                </select>

                <label>Subject</label>
                <select
                  name="subject"
                  value={marksForm.subject}
                  onChange={handleMarksChange}
                  required
                >
                  <option value="">Select Subject</option>
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>

                <label>Exam</label>
                <select
                  name="exam"
                  value={marksForm.exam}
                  onChange={handleMarksChange}
                >
                  <option>Mid Exam</option>
                  <option>Final Exam</option>
                  <option>Quiz</option>
                  <option>Assignment</option>
                </select>

                <label>Mark (0-100)</label>
                <input
                  type="number"
                  name="mark"
                  min="0"
                  max="100"
                  value={marksForm.mark}
                  onChange={handleMarksChange}
                  required
                />

                <button type="submit" className="primary-btn">
                  {editingMarkId ? "Update Marks" : "Save Marks"}
                </button>
              </form>
            </section>
          )}

          {/* ASSESSMENT RESULTS */}
          {page === "Assessment Result" && (
            <section>

              {/* WEIGHT DISTRIBUTION */}
              <div className="form-container">
                <h2>Assessment Weight Distribution</h2>

                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Assessment</th>
                        <th>Weight</th>
                      </tr>
                    </thead>

                    <tbody>
                      {Object.entries(WEIGHTS).map(([exam, weight]) => (
                        <tr key={exam}>
                          <td>{exam}</td>
                          <td>{weight}%</td>
                        </tr>
                      ))}

                      <tr>
                        <th>Total</th>
                        <th>100%</th>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* WEIGHTED FINAL RESULTS */}
              <div className="form-container">
                <h2>Weighted Assessment Results</h2>
                <p>
                  Final result is calculated after all four assessments
                  have been entered.
                </p>

                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Subject</th>
                        <th>Quiz (5%)</th>
                        <th>Assignment (20%)</th>
                        <th>Mid Exam (25%)</th>
                        <th>Final Exam (50%)</th>
                        <th>Total</th>
                        <th>Grade</th>
                        <th>Result</th>
                      </tr>
                    </thead>

                    <tbody>
                      {weightedResults.map((item, index) => (
                        <tr key={`${item.studentId}-${item.subject}-${index}`}>
                          <td>{item.studentName}</td>
                          <td>{item.subject}</td>
                          <td>{item.scores.Quiz ?? "-"}</td>
                          <td>{item.scores.Assignment ?? "-"}</td>
                          <td>{item.scores["Mid Exam"] ?? "-"}</td>
                          <td>{item.scores["Final Exam"] ?? "-"}</td>
                          <td>
                            {item.complete ? `${item.total}%` : "Pending"}
                          </td>
                          <td>{item.grade}</td>
                          <td>{item.result}</td>
                        </tr>
                      ))}

                      {weightedResults.length === 0 && (
                        <tr>
                          <td colSpan="9">
                            No weighted assessment results available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* INDIVIDUAL ASSESSMENT RECORDS */}
              <div className="form-container">
                <h2>Individual Assessment Records</h2>

                <input
                  value={marksSearch}
                  onChange={e => setMarksSearch(e.target.value)}
                  placeholder="Search results..."
                />

                <select
                  value={assessmentFilter}
                  onChange={e => setAssessmentFilter(e.target.value)}
                >
                  <option value="All">All Assessments</option>
                  <option value="Mid Exam">Mid Exam</option>
                  <option value="Final Exam">Final Exam</option>
                  <option value="Quiz">Quiz</option>
                  <option value="Assignment">Assignment</option>
                </select>

                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Subject</th>
                        <th>Exam</th>
                        <th>Mark</th>
                        <th>Grade</th>
                        <th>Result</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMarks.map(item => (
                        <tr key={item.id}>
                          <td>{item.studentName}</td>
                          <td>{item.subject}</td>
                          <td>{item.exam}</td>
                          <td>{item.mark}</td>
                          <td>Weighted Only</td>
                          <td>See Weighted Results</td>
                          <td>
                            <button onClick={() => editMarks(item)}>
                              Edit
                            </button>
                            <button onClick={() => deleteMarks(item.id)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}

                      {filteredMarks.length === 0 && (
                        <tr>
                          <td colSpan="7">
                            No assessment records found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </section>
          )}

          {/* REQUEST PAGES */}
          {menuGroups.find(group => group.name === "Requests")
            .items.includes(page) && (
            <section className="form-container">
              <h2>{page} Request</h2>

              <form onSubmit={submitRequest}>
                <label>Request Type</label>
                <select
                  value={requestForm.type}
                  onChange={e =>
                    setRequestForm({
                      ...requestForm,
                      type: e.target.value
                    })
                  }
                >
                  {menuGroups.find(group => group.name === "Requests")
                    .items.map(item => (
                      <option key={item}>{item}</option>
                    ))}
                </select>

                <label>Reason</label>
                <textarea
                  value={requestForm.reason}
                  onChange={e =>
                    setRequestForm({
                      ...requestForm,
                      reason: e.target.value
                    })
                  }
                  placeholder="Write your reason..."
                  required
                />

                <button className="primary-btn" type="submit">
                  Submit Request
                </button>
              </form>

              <h3>My Requests</h3>

              {requests.map(request => (
                <p key={request.id}>
                  {request.type} - {request.status} - {request.date}
                </p>
              ))}
            </section>
          )}

          {/* OTHER PAGES */}
          {![
            "Dashboard",
            "Add Student",
            "All Students",
            "Teacher Marks Entry",
            "Assessment Result",
            ...menuGroups.find(group => group.name === "Requests").items
          ].includes(page) && (
            <section className="form-container">
              <h2>{page}</h2>
              <p>
                This page is ready for additional information and features.
              </p>
            </section>
          )}

        </main>
      </div>
    </div>
  );
}

export default App;
