
(function guard() {
  const LOGIN_URL = "login.html"; // mismo folder que admin.html
  const raw = sessionStorage.getItem("sessionUser");
  if (!raw) { location.href = `${LOGIN_URL}?reason=unauthorized`; return; }
  try {
    const u = JSON.parse(raw);
    if (!u || u.role !== "admin") {
      location.href = `${LOGIN_URL}?reason=unauthorized`; return;
    }
    const badge = document.getElementById("current-user");
    if (badge) badge.textContent = u.email || "Administrador";

    // Hidrata Perfil
    const pe = document.getElementById("perfil-email");
    const pr = document.getElementById("perfil-rol");
    const ps = document.getElementById("perfil-estado");
    if (pe) pe.textContent = u.email || "-";
    if (pr) pr.textContent = u.role || "-";
    if (ps) ps.textContent = (u.isActive === false ? "Inactivo" : "Activo");
  } catch {
    location.href = `${LOGIN_URL}?reason=unauthorized`;
  }
})();


const CATALOGS = {
  platforms: ["PC (Windows)","PC (Linux)","PC (macOS)","PlayStation 5","PlayStation 4","Xbox Series X|S","Xbox One","Nintendo Switch","Steam Deck","Mobile (iOS/Android)"],
  genres: ["Acción","Aventura","RPG","Shooter","Lucha","Carreras","Deportes","Estrategia","Simulación","Plataformas","Terror","Puzzle","Mundo Abierto","Indie"],
  esrb: ["E","E10+","T","M","AO","RP"],
  pegi: ["3","7","12","16","18"],
  formats: ["Digital","Físico"],
  editions: ["Estándar","Deluxe","Gold","Ultimate","Coleccionista"],
  languages: ["Español (Latam)","Español (España)","Inglés","Portugués","Francés","Alemán","Italiano","Japonés","Coreano","Chino"],
  userRoles: ["admin","user"],
  userStatus: ["Activo","Inactivo"]
};

// Utils
const $  = (s, ctx = document) => ctx.querySelector(s);
const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
const toOptions = arr => arr.map(v=>`<option value="${v}">${v}</option>`).join("");

function preventAllFormsAndDisableButtons(ctx=document) {
  $$("form", ctx).forEach(f => f.addEventListener("submit", e => e.preventDefault()));
  $$("button", ctx).forEach(b => {
    if (!b.closest(".quick-actions")) b.disabled = true; // quick actions sí funcionan para navegar
  });
}


document.addEventListener("DOMContentLoaded", () => {
  // Toggle sidebar
  const menuToggle = $("#menuToggle");
  const sidebar = $("#sidebar");
  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", ()=> sidebar.classList.toggle("open"));
  }

  // Navegación por sidebar
  const links = $$(".sidebar .nav-link");
  const title = $("#section-title");

  links.forEach(a=>{
    a.addEventListener("click",(e)=>{
      e.preventDefault();
      const section = a.dataset.section;

      links.forEach(l=>l.classList.remove("active"));
      a.classList.add("active");

      if (title) title.textContent = a.textContent.trim();

      showSection(section);
      window.scrollTo({top:0, behavior:"smooth"});
    });
  });

  // Hidrata campos (selects/tabs) y dashboard
  hydrateNuevoProducto();
  hydrateEditarProducto();
  hydrateUsuariosNuevoEditar();
  hydrateDashboard();

  // Desactiva formularios (maqueta)
  preventAllFormsAndDisableButtons(document);

  // Muestra Dashboard al inicio
  showSection("dashboard");

  // Quick actions del dashboard → navegan
  const actionButtons = document.querySelectorAll(".quick-actions .action-btn");
  actionButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const section = btn.dataset.section;
      const link = document.querySelector(`.sidebar .nav-link[data-section="${section}"]`);
      if (link) link.click();
    });
  });

  // Render tabla de usuarios cuando se entra a la sección
  renderUsersTable();
  const usuariosLink = document.querySelector('.sidebar .nav-link[data-section="usuarios"]');
  if (usuariosLink) {
    usuariosLink.addEventListener("click", () => setTimeout(renderUsersTable, 0));
  }
});


const SECTION_IDS = {
  "dashboard": "dashboard-section",
  "ordenes": "ordenes-section",
  "mostrar-boleta": "mostrar-boleta-section",
  "nuevo-producto": "nuevo-producto-section",
  "productos": "productos-section",
  "editar-producto": "editar-producto-section",
  "productos-criticos": "productos-criticos-section",
  "usuarios": "usuarios-section",
  "nuevo-usuario": "nuevo-usuario-section",
  "editar-usuario": "editar-usuario-section",
  "reportes": "reportes-section",
  "historial-compras": "historial-section",
  "perfil": "perfil-section"
};

function showSection(key) {
  const targetId = SECTION_IDS[key];
  $$(".content-section").forEach(s => s.classList.remove("active"));
  const el = document.getElementById(targetId);
  if (el) el.classList.add("active");
}


function hydrateDashboard() {
  let users = [];
  let products = [];
  try { users = JSON.parse(localStorage.getItem("users")) || []; } catch {}
  try { products = JSON.parse(localStorage.getItem("products")) || []; } catch {}

  const u = $("#total-users");     if (u) u.textContent = users.length.toString();
  const p = $("#total-products");  if (p) p.textContent = products.length.toString();
  const o = $("#today-orders");    if (o) o.textContent = "0";
  const c = $("#critical-products");if (c) c.textContent = "0";
}

function hydrateNuevoProducto() {
  const root = $("#nuevo-producto-section");
  if (!root) return;

  const genre = $("#product-category", root);
  if (genre && !genre.dataset.hydrated) {
    genre.innerHTML = `<option value="">Seleccionar categoría...</option>${toOptions(CATALOGS.genres)}`;
    genre.dataset.hydrated = "1";
  }

  const plat = $("#product-platforms", root);
  if (plat && !plat.dataset.hydrated) {
    plat.innerHTML = toOptions(CATALOGS.platforms);
    plat.dataset.hydrated = "1";
  }

  const fmt = $("#product-format", root);
  if (fmt && !fmt.dataset.hydrated) {
    fmt.innerHTML = toOptions(CATALOGS.formats);
    fmt.dataset.hydrated = "1";
  }

  const edi = $("#product-edition", root);
  if (edi && !edi.dataset.hydrated) {
    edi.innerHTML = toOptions(CATALOGS.editions);
    edi.dataset.hydrated = "1";
  }

  const esrb = $("#product-esrb", root);
  if (esrb && !esrb.dataset.hydrated) {
    esrb.innerHTML = `<option value="">(opcional)</option>${toOptions(CATALOGS.esrb)}`;
    esrb.dataset.hydrated = "1";
  }

  const pegi = $("#product-pegi", root);
  if (pegi && !pegi.dataset.hydrated) {
    pegi.innerHTML = `<option value="">(opcional)</option>${toOptions(CATALOGS.pegi)}`;
    pegi.dataset.hydrated = "1";
  }

  const langs = $("#product-languages", root);
  if (langs && !langs.dataset.hydrated) {
    langs.innerHTML = toOptions(CATALOGS.languages);
    langs.dataset.hydrated = "1";
  }
}

function hydrateEditarProducto() {
  const root = $("#editar-producto-section");
  if (!root) return;

  const platSel = $("#edit-platforms", root);
  if (platSel && !platSel.options.length) platSel.innerHTML = toOptions(CATALOGS.platforms);

  const genSel = $("#edit-category", root);
  if (genSel && !genSel.options.length) genSel.innerHTML = toOptions(CATALOGS.genres);

  const fmtSel = $("#edit-format", root);
  if (fmtSel && !fmtSel.options.length) fmtSel.innerHTML = toOptions(CATALOGS.formats);

  const ediSel = $("#edit-edition", root);
  if (ediSel && !ediSel.options.length) ediSel.innerHTML = toOptions(CATALOGS.editions);
}

function hydrateUsuariosNuevoEditar() {
  const nuevo = $("#nuevo-usuario-section");
  const editar = $("#editar-usuario-section");
  const roleNuevo = $("#user-role", nuevo || undefined);
  const statusNuevo = $("#user-status", nuevo || undefined);
  const roleEdit = $("#edit-user-role", editar || undefined);
  const statusEdit = $("#edit-user-status", editar || undefined);

  if (roleNuevo && !roleNuevo.options.length)  roleNuevo.innerHTML  = toOptions(CATALOGS.userRoles);
  if (statusNuevo && !statusNuevo.options.length) statusNuevo.innerHTML = toOptions(CATALOGS.userStatus);
  if (roleEdit && !roleEdit.options.length)    roleEdit.innerHTML   = toOptions(CATALOGS.userRoles);
  if (statusEdit && !statusEdit.options.length) statusEdit.innerHTML  = toOptions(CATALOGS.userStatus);
}


function getUsersFromLocalStorage() {
  try {
    const raw = localStorage.getItem("users");
    const arr = JSON.parse(raw) || [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function renderUsersTable() {
  const tbody = document.getElementById("users-tbody");
  if (!tbody) return;

  const users = getUsersFromLocalStorage();

  if (!users.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">No hay usuarios en localStorage.</td></tr>`;
    return;
  }

  const rows = users.map((u, idx) => {
    const id = u.id ?? (idx + 1);
    const nombre = u.name || u.fullName || "-";
    const email = u.email || "-";
    const role = (u.role || "user").toLowerCase();
    const roleBadge = role === "admin"
      ? `<span class="badge bg-dark">admin</span>`
      : `<span class="badge bg-secondary">user</span>`;
    const estado = (u.isActive === false)
      ? `<span class="badge bg-danger-subtle text-danger">Inactivo</span>`
      : `<span class="badge bg-success-subtle text-success">Activo</span>`;

    return `
      <tr>
        <td>${id}</td>
        <td>${nombre}</td>
        <td>${email}</td>
        <td>${roleBadge}</td>
        <td>${estado}</td>
        <td>
          <button class="btn btn-sm btn-outline-secondary" disabled>Ver</button>
          <button class="btn btn-sm btn-outline-secondary" disabled>Editar</button>
        </td>
      </tr>
    `;
  }).join("");

  tbody.innerHTML = rows;
}
