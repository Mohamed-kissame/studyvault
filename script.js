let db = null;
const validCourses = ["javascript", "css", "c#", "sql", "backend", "other"];
const validStatuses = ["pending", "completed"];

function initializeDatabase() {
  const request = indexedDB.open("StudyVaultDB", 1);

  request.onupgradeneeded = (event) => {
    const database = event.target.result;

    if (!database.objectStoreNames.contains("tasks")) {
      const store = database.createObjectStore("tasks", {
        keyPath: "id",
        autoIncrement: true,
      });

      store.createIndex("courseIdx", "course", { unique: false });
      store.createIndex("statusIdx", "status", { unique: false });
      store.createIndex("dueDateIdx", "dueDate", { unique: false });
    }
  };

  request.onsuccess = (event) => {
    db = event.target.result;
    console.log("StudentValutDb its ready");
  };

  request.onerror = (event) => {
    console.log("Database error : ", event.target.error);
  };
}

initializeDatabase();

function validateTask(task) {
  const title = task.title.trim();
  const course = task.course.trim().toLowerCase();
  const dueDate = task.dueDate.trim();
  const status = task.status.trim().toLowerCase();

  if (!title) {
    return {
      isValid: false,
      message: "Task title is required.",
    };
  }

  if (!validCourses.includes(course)) {
    return {
      isValid: false,
      message: "Please select a valid course.",
    };
  }

  if (!dueDate) {
    return {
      isValid: false,
      message: "Please select a due date.",
    };
  }

  const selectedDate = new Date(dueDate + "T00:00:00");

  if (isNaN(selectedDate.getTime())) {
    return {
      isValid: false,
      message: "Please enter a valid date.",
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (selectedDate < today) {
    return {
      isValid: false,
      message: "The due date cannot be in the past.",
    };
  }

  if (!validStatuses.includes(status)) {
    return {
      isValid: false,
      message: "Status must be Pending or Completed.",
    };
  }

  return {
    isValid: true,
    message: "",
  };
}

function addTask(task) {
  if (db === null) {
    console.log("Error with the db");
    return;
  }

  const transaction = db.transaction(["tasks"], "readwrite");
  const store = transaction.objectStore("tasks");

  const addRequest = store.add(task);

  addRequest.onerror = function (event) {
    console.log("Failed to save task : ", event.target.error);
  };
  transaction.oncomplete = function () {
    console.log("Task saved successfully.");

    document.getElementById("taskForm").reset();

    const feedback = document.getElementById("formFeedback");

    feedback.textContent = "Task saved successfully.";
    feedback.style.color = "green";

    getAllTasks();
  };
}

function handleTaskSubmit(event) {
  event.preventDefault();

  const title = document.getElementById("taskTitle").value.trim();
  const course = document.getElementById("taskCourse").value;
  const dueDate = document.getElementById("taskDueDate").value;
  const status = document.getElementById("taskStatus").value;
  const formFeedback = document.getElementById("formFeedback");

  formFeedback.textContent = "";

  const newTask = {
    title: title,
    course: course,
    dueDate: dueDate,
    status: status,
  };

  const result = validateTask(newTask);

  if (!result.isValid) {
    formFeedback.textContent = result.message;
    formFeedback.style.color = "red";
    return;
  }

  addTask(newTask);
}

document
  .getElementById("taskForm")
  .addEventListener("submit", handleTaskSubmit);

function getAllTasks() {
  if (db === null) {
    console.error("Database is not ready.");
    return;
  }

  const transaction = db.transaction(["tasks"], "readonly");
  const store = transaction.objectStore("tasks");

  const request = store.getAll();

  request.onsuccess = function (event) {
    const tasks = event.target.result;

    renderTasks(tasks);
    renderStatistics(tasks);
  };

  request.onerror = function (event) {
    console.error("Failed to retrieve tasks:", event.target.error);
  };
}

function renderTasks(tasks) {
  const tasksContainer = document.getElementById("tasksContainer");

  tasksContainer.textContent = "";

  if (tasks.length === 0) {
    tasksContainer.textContent = "No tasks found.";
    return;
  }

  for (const task of tasks) {
    const article = document.createElement("article");
    article.className = "task-card";

    const contentDiv = document.createElement("div");
    contentDiv.className = "task-content";

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;

    const meta = document.createElement("p");
    meta.className = "task-meta";
    meta.textContent = `${task.course} · ${task.dueDate}`;

    const badge = document.createElement("span");
    badge.className = "status-badge " + task.status.toLowerCase();
    badge.textContent = task.status;

    contentDiv.append(title, meta, badge);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "button button-secondary";
    editBtn.textContent = "Edit";

    const completeBtn = document.createElement("button");
    completeBtn.type = "button";
    completeBtn.className = "button button-secondary";
    completeBtn.textContent = "Complete";
    completeBtn.disabled = task.status.toLowerCase() === "completed";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "button button-danger";
    deleteBtn.textContent = "Delete";

    actionsDiv.append(editBtn, completeBtn, deleteBtn);

    article.append(contentDiv, actionsDiv);
    tasksContainer.appendChild(article);
  }
}

function renderStatistics(tasks) {
  const statsContainer = document.getElementById("statsContainer");

  statsContainer.textContent = "";

  const totalTasks = tasks.length;
  let pendingTasks = 0;
  let completedTasks = 0;

  for (const task of tasks) {
    if (task.status.toLowerCase() === "pending") {
      pendingTasks++;
    } else if (task.status.toLowerCase() === "completed") {
      completedTasks++;
    }
  }

  const statistics = [
    {
      label: "Total Tasks",
      value: totalTasks,
      className: "total",
    },
    {
      label: "Pending",
      value: pendingTasks,
      className: "pending",
    },
    {
      label: "Completed",
      value: completedTasks,
      className: "completed",
    },
  ];

  for (const stat of statistics) {
    const card = document.createElement("div");
    card.className = "stat-card " + stat.className;

    const label = document.createElement("p");
    label.className = "stat-label";
    label.textContent = stat.label;

    const value = document.createElement("span");
    value.className = "stat-value";
    value.textContent = stat.value;

    card.append(label, value);
    statsContainer.appendChild(card);
  }
}

document.getElementById("showAllBtn").addEventListener("click", getAllTasks);
