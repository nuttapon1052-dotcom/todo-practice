import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// ---- ตั้งค่าการเชื่อมต่อ Supabase ของโปรเจกต์นี้ ----
const SUPABASE_URL = "https://tnbxahwxiocgmabrajpz.supabase.co";
const SUPABASE_KEY = "sb_publishable_u8s6AuflgTbsn8Or1TJxnw_GezZH5kS";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ---- อ้างอิง element ต่างๆ ----
const authSection = document.getElementById("auth-section");
const todoSection = document.getElementById("todo-section");

const tabLogin = document.getElementById("tab-login");
const tabSignup = document.getElementById("tab-signup");
const authForm = document.getElementById("auth-form");
const authSubmit = document.getElementById("auth-submit");
const authMessage = document.getElementById("auth-message");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const googleSigninBtn = document.getElementById("google-signin-btn");

const userEmailEl = document.getElementById("user-email");
const logoutBtn = document.getElementById("logout-btn");
const todoForm = document.getElementById("todo-form");
const taskInput = document.getElementById("task-input");
const todoMessage = document.getElementById("todo-message");
const todoList = document.getElementById("todo-list");

let mode = "login"; // "login" หรือ "signup"

// ---- สลับแท็บ Login / Signup ----
tabLogin.addEventListener("click", () => setMode("login"));
tabSignup.addEventListener("click", () => setMode("signup"));

function setMode(newMode) {
  mode = newMode;
  authMessage.textContent = "";
  if (mode === "login") {
    tabLogin.classList.add("active");
    tabSignup.classList.remove("active");
    authSubmit.textContent = "เข้าสู่ระบบ";
  } else {
    tabSignup.classList.add("active");
    tabLogin.classList.remove("active");
    authSubmit.textContent = "สมัครสมาชิก";
  }
}

// ---- ส่งฟอร์ม login / signup ----
authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authMessage.textContent = "";

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  const { error } =
    mode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });

  if (error) {
    authMessage.textContent = error.message;
    return;
  }

  if (mode === "signup") {
    authMessage.style.color = "#16a34a";
    authMessage.textContent =
      "สมัครสำเร็จ! ถ้าโปรเจกต์เปิดยืนยันอีเมลไว้ ให้เช็คอีเมลก่อนเข้าสู่ระบบ";
  }

  authForm.reset();
});

// ---- เข้าสู่ระบบด้วย Google ----
googleSigninBtn.addEventListener("click", async () => {
  authMessage.textContent = "";

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin + window.location.pathname,
    },
  });

  if (error) {
    authMessage.textContent = error.message;
  }
});

// ---- ออกจากระบบ ----
logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
});

// ---- แสดงผลตามสถานะ login ----
async function renderAuthState(session) {
  if (session) {
    authSection.classList.add("hidden");
    todoSection.classList.remove("hidden");
    userEmailEl.textContent = session.user.email;
    await loadTodos();
  } else {
    authSection.classList.remove("hidden");
    todoSection.classList.add("hidden");
    todoList.innerHTML = "";
  }
}

// เช็ค session ตอนเปิดหน้าเว็บ
const {
  data: { session: initialSession },
} = await supabase.auth.getSession();
renderAuthState(initialSession);

// ฟังการเปลี่ยนแปลงสถานะ auth (login / logout / signup)
supabase.auth.onAuthStateChange((_event, session) => {
  renderAuthState(session);
});

// ---- โหลดรายการ todo ของ user ปัจจุบัน ----
async function loadTodos() {
  todoMessage.textContent = "";
  const { data, error } = await supabase
    .from("todos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    todoMessage.textContent = error.message;
    return;
  }

  renderTodos(data);
}

function renderTodos(todos) {
  todoList.innerHTML = "";
  todos.forEach((todo) => {
    const li = document.createElement("li");
    if (todo.is_completed) li.classList.add("completed");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.is_completed;
    checkbox.addEventListener("change", () => toggleTodo(todo.id, checkbox.checked));

    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = todo.task;

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "ลบ";
    deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

    li.append(checkbox, span, deleteBtn);
    todoList.appendChild(li);
  });
}

// ---- เพิ่มรายการใหม่ ----
todoForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const task = taskInput.value.trim();
  if (!task) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase
    .from("todos")
    .insert({ task, user_id: user.id });

  if (error) {
    todoMessage.textContent = error.message;
    return;
  }

  taskInput.value = "";
  await loadTodos();
});

// ---- ติ๊ก / ยกเลิกติ๊ก ว่าทำเสร็จแล้ว ----
async function toggleTodo(id, isCompleted) {
  const { error } = await supabase
    .from("todos")
    .update({ is_completed: isCompleted })
    .eq("id", id);

  if (error) {
    todoMessage.textContent = error.message;
    return;
  }
  await loadTodos();
}

// ---- ลบรายการ ----
async function deleteTodo(id) {
  const { error } = await supabase.from("todos").delete().eq("id", id);

  if (error) {
    todoMessage.textContent = error.message;
    return;
  }
  await loadTodos();
}
