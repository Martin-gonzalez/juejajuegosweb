// js/register.js

/*****************************************
 *  DB mínima en LocalStorage (users)
 *****************************************/
(function ensureDB() {
  if (window.DB) return;

  const USERS_KEY = "users";

  function readUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function writeUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function normEmail(email) {
    return (email || "").trim().toLowerCase();
  }
  function normUsername(u) {
    return (u || "").trim().toLowerCase();
  }

  window.DB = {
    getAll() { return readUsers(); },
    getUserByEmail(email) {
      const e = normEmail(email);
      return readUsers().find(u => normEmail(u.email) === e) || null;
    },
    getUserByUsername(username) {
      const n = normUsername(username);
      return readUsers().find(u => normUsername(u.username) === n) || null;
    },
    createUser(data) {
      const users = readUsers();
      const email = normEmail(data.email);
      const username = normUsername(data.username);

      if (!email) throw new Error("Email requerido");
      if (this.getUserByEmail(email)) throw new Error("El email ya está registrado");
      if (!username) throw new Error("Usuario requerido");
      if (this.getUserByUsername(username)) throw new Error("El usuario ya existe");

      const now = new Date().toISOString();
      const ids = users.map(u => u.id || 0);
      const nextId = (ids.length ? Math.max(...ids) : 0) + 1;

      const newUser = {
        id: nextId,
        fullName: (data.fullName || "").trim(),
        email,
        username,
        password: data.password, // (En producción: hashear)
        role: data.role || "user",
        isActive: true,
        createdAt: now,
        updatedAt: now
      };

      users.push(newUser);
      writeUsers(users);
      return newUser;
    }
  };
})();

/*****************************************
 *  Sistema de Registro robusto
 *****************************************/
class RegisterSystem {
  constructor() {
    this.form = null;
    this.init();
  }

  init() {
    document.addEventListener("DOMContentLoaded", () => {
      this.form = document.getElementById("registerForm");
      if (!this.form) {
        console.error("❌ No se encontró #registerForm");
        return;
      }
      this.bindEvents();
      this.setupValidation();
      this.prefillRememberedEmail();
    });
  }

  bindEvents() {
    const emailEl = document.getElementById("email");
    const userEl  = document.getElementById("username");
    const passEl  = document.getElementById("password");
    const confEl  = document.getElementById("confirmPassword");
    const registerBtn = document.getElementById("registerBtn");

    // Saneado de email/usuario
    emailEl?.addEventListener("input", () => {
      const cleaned = emailEl.value.replace(/\s+/g, "").toLowerCase();
      if (emailEl.value !== cleaned) emailEl.value = cleaned;
      this.validateField("email");
    });
    userEl?.addEventListener("input", () => {
      const cleaned = userEl.value.replace(/\s+/g, "");
      if (userEl.value !== cleaned) userEl.value = cleaned;
      this.validateField("username");
    });

    // Validaciones en tiempo real
    ["fullName","email","username"].forEach(id => {
      const el = document.getElementById(id);
      el?.addEventListener("blur", () => this.validateField(id));
    });
    passEl?.addEventListener("input", () => this.validateField("password"));
    confEl?.addEventListener("input", () => this.validateField("confirmPassword"));

    // Submit
    this.form.addEventListener("submit", (e) => this.handleRegister(e));

    // Evitar "Enter" accidental
    this.form.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.handleRegister(new Event("submit"));
      }
    });

    // Deshabilitar doble click en botón
    registerBtn?.addEventListener("click", () => {
      registerBtn.disabled = true;
      setTimeout(() => (registerBtn.disabled = false), 800);
    });
  }

  setupValidation() {
    this.validatePasswordStrength();
    this.validatePasswordMatch();
  }

  prefillRememberedEmail() {
    const remembered = sessionStorage.getItem("register_email");
    if (remembered) {
      const emailEl = document.getElementById("email");
      if (emailEl) emailEl.value = remembered;
    }
  }

  $(id) { return document.getElementById(id); }
  _val(id) { return (this.$(id)?.value || "").trim(); }
  _exists(id) { return !!this.$(id); }

  notify(type, text) {
    // type: 'success' | 'error' | 'info'
    let box = document.getElementById("toast-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "toast-box";
      box.style.cssText = "position:fixed;right:16px;bottom:16px;display:flex;flex-direction:column;gap:8px;z-index:9999";
      document.body.appendChild(box);
    }
    const item = document.createElement("div");
    item.textContent = text;
    item.style.cssText = "padding:10px 14px;border-radius:8px;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.15);font-size:14px";
    item.style.background = type === "success" ? "#198754" : (type === "error" ? "#dc3545" : "#0d6efd");
    box.appendChild(item);
    setTimeout(() => item.remove(), 2600);

    // Mostrar también en pantalla (#registerMessage)
    const msg = document.getElementById("registerMessage");
    if (msg) {
      msg.textContent = text;
      msg.className = `message ${type}`;
      msg.style.display = "block";
    }
  }

  focusFirstInvalid() {
    const first = this.form.querySelector(".invalid, [aria-invalid='true']");
    if (first && typeof first.focus === "function") first.focus();
  }

  showFieldValidation(fieldId, ok, message = "") {
    const input = this.$(fieldId);
    if (!input) return;
    let err = this.$(`${fieldId}-error`);
    if (!err) {
      err = document.createElement("div");
      err.id = `${fieldId}-error`;
      err.className = "form-error";
      err.setAttribute("aria-live", "polite");
      input.parentNode.appendChild(err);
    }
    if (ok) {
      input.classList.remove("invalid");
      input.classList.add("valid");
      input.setAttribute("aria-invalid", "false");
      input.setCustomValidity("");
      err.textContent = "";
      err.style.display = "none";
    } else {
      input.classList.remove("valid");
      input.classList.add("invalid");
      input.setAttribute("aria-invalid", "true");
      input.setCustomValidity(message || "Campo inválido");
      err.textContent = message;
      err.style.display = "block";
    }
  }

  /************ Validadores ************/
  // Email: dominio con punto y TLD de >=2 letras (ej: .cl, .com, .online)
  isValidEmail(v) {
    if (!v) return false;
    const value = String(v).trim();
    if (value.length > 254) return false;
    if (value.includes("..")) return false;

    const parts = value.split("@");
    if (parts.length !== 2) return false;

    const [local, domain] = parts;
    if (!local || !domain) return false;
    if (local.startsWith(".") || local.endsWith(".")) return false;

    if (!domain.includes(".")) return false;

    const labels = domain.split(".");
    if (labels.length < 2) return false;

    // TLD: solo letras, mínimo 2
    const tld = labels[labels.length - 1];
    if (!/^[A-Za-z]{2,}$/.test(tld)) return false;

    // etiquetas del dominio (excepto TLD)
    for (let i = 0; i < labels.length - 1; i++) {
      const lbl = labels[i];
      if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(lbl)) return false;
    }

    // parte local (RFC5322-lite)
    const localOk = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~^-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~^-]+)*$/.test(local);
    return localOk;
  }

  isValidUsername(u) {
    return /^[a-zA-Z0-9_]{3,20}$/.test((u || "").trim());
  }

  validatePasswordStrength() {
    const passEl = this.$("password");
    const bar = document.querySelector(".strength-bar");
    const txt = document.querySelector(".strength-text");
    const p = passEl ? passEl.value : "";
    if (!p) {
      if (bar) bar.className = "strength-bar";
      if (txt) { txt.textContent = "Seguridad: Baja"; txt.className = "strength-text"; }
      passEl?.setCustomValidity("La contraseña es requerida");
      return false;
    }
    let score = 0;
    const hasLen = p.length >= 8;
    const hasNum = /\d/.test(p);
    const hasLower = /[a-z]/.test(p);
    const hasUpper = /[A-Z]/.test(p);
    const hasSym = /[^a-zA-Z0-9]/.test(p);
    if (hasLen) score++;
    if (hasNum) score++;
    if (hasLower && hasUpper) score++;
    if (hasSym) score++;

    if (bar && txt) {
      if (score <= 1) {
        bar.className = "strength-bar weak";
        txt.textContent = "Seguridad: Baja";
        txt.className = "strength-text weak";
      } else if (score <= 3) {
        bar.className = "strength-bar medium";
        txt.textContent = "Seguridad: Media";
        txt.className = "strength-text medium";
      } else {
        bar.className = "strength-bar strong";
        txt.textContent = "Seguridad: Alta";
        txt.className = "strength-text strong";
      }
    }

    const ok = hasLen && hasNum && hasLower && hasUpper && hasSym;
    passEl?.setCustomValidity(ok ? "" : "Contraseña insegura: mínimo 8, número, mayúscula, minúscula y símbolo");
    return ok;
  }

  validatePasswordMatch() {
    const pass = this._val("password");
    const conf = this._val("confirmPassword");
    const label = this.$("passwordMatch");
    const confEl = this.$("confirmPassword");

    if (!conf) {
      if (label) { label.textContent = ""; label.className = "password-match"; }
      confEl?.setCustomValidity("Confirma tu contraseña");
      return false;
    }

    const ok = pass === conf;
    if (label) {
      label.textContent = ok ? "✓ Las contraseñas coinciden" : "✗ Las contraseñas no coinciden";
      label.style.color = ok ? "#28a745" : "#dc3545";
    }
    confEl?.setCustomValidity(ok ? "" : "Las contraseñas no coinciden");
    return ok;
  }

  validateField(fieldId) {
    const val = this._val(fieldId);
    let ok = true, msg = "";

    switch (fieldId) {
      case "fullName":
        ok = !!val && val.length >= 2;
        msg = ok ? "" : "El nombre es requerido (mínimo 2 caracteres)";
        break;

      case "email":
        if (!val) { ok = false; msg = "El email es requerido"; }
        else if (!this.isValidEmail(val)) {
          ok = false;
          msg = "Correo inválido: necesita dominio con punto y al menos 2 letras después del punto (ej: @empresa.cl).";
        }
        else if (DB.getUserByEmail(val)) { ok = false; msg = "Este email ya está registrado"; }
        break;

      case "username":
        if (!val) { ok = false; msg = "El usuario es requerido"; }
        else if (!this.isValidUsername(val)) { ok = false; msg = "Usuario inválido (3-20, letras/números/_)"; }
        else if (DB.getUserByUsername(val)) { ok = false; msg = "Este usuario ya existe"; }
        break;

      case "password":
        ok = this.validatePasswordStrength();
        msg = ok ? "" : "Contraseña insegura (mín. 8, número, mayúscula, minúscula y símbolo)";
        this.validatePasswordMatch();
        break;

      case "confirmPassword":
        ok = this.validatePasswordMatch();
        msg = ok ? "" : "Las contraseñas no coinciden";
        break;
    }

    this.showFieldValidation(fieldId, ok, msg);
    return ok;
  }

  validateForm() {
    const fields = ["fullName", "email", "username", "password", "confirmPassword"].filter(id => this._exists(id));
    let allOK = true;
    fields.forEach(id => { if (!this.validateField(id)) allOK = false; });

    const terms = this.$("terms");
    if (terms && !terms.checked) {
      allOK = false;
      this.notify("error", "Debes aceptar los términos y condiciones.");
      terms.setCustomValidity("Debes aceptar los términos");
      terms.focus();
    } else if (terms) {
      terms.setCustomValidity("");
    }

    if (!allOK && this.form.reportValidity) this.form.reportValidity();
    return allOK;
  }

  async handleRegister(e) {
    e.preventDefault();

    if (!this.validateForm()) {
      this.notify("error", "Corrige los errores del formulario.");
      this.focusFirstInvalid();
      return;
    }

    this.setLoading(true);
    try {
      await this.simulateNetworkDelay();

      const userData = {
        fullName: this._val("fullName"),
        email: this._val("email").toLowerCase(),
        username: this._val("username"),
        password: this._val("password"),
        role: "user"
      };

      if (!this.isValidEmail(userData.email)) throw new Error("Correo inválido: dominio con punto y TLD de 2+ letras.");
      if (DB.getUserByEmail(userData.email)) throw new Error("El email ya está registrado");
      if (!this.isValidUsername(userData.username)) throw new Error("Usuario inválido");
      if (DB.getUserByUsername(userData.username)) throw new Error("El usuario ya existe");
      if (!this.validatePasswordStrength()) throw new Error("Contraseña insegura");
      if (!this.validatePasswordMatch()) throw new Error("Las contraseñas no coinciden");

      const newUser = DB.createUser(userData);
      console.log("✅ Usuario creado:", newUser);

      // Mostrar en pantalla + toast
      this.notify("success", "🎉 Cuenta creada con éxito.");
      const msg = document.getElementById("registerMessage");
      if (msg) {
        msg.textContent = "Cuenta creada";
        msg.className = "message success";
        msg.style.display = "block";
      }

      sessionStorage.setItem("register_email", userData.email);

      this.form.reset();
      this.setupValidation();

      setTimeout(() => {
        window.location.href = "login.html?reason=registered";
      }, 1200);

    } catch (err) {
      const msg = String(err?.message || "Error al registrar");
      if (/ya está registrado|ya existe/i.test(msg)) {
        this.notify("error", "⚠️ La cuenta ya fue creada anteriormente. Intenta iniciar sesión.");
      } else {
        this.notify("error", msg);
      }
      this.focusFirstInvalid();
    } finally {
      this.setLoading(false);
    }
  }

  setLoading(loading) {
    const btn = this.$("registerBtn");
    if (btn) {
      btn.disabled = loading;
      const text = btn.querySelector(".btn-text") || btn;
      const spinner = btn.querySelector(".btn-loading");
      if (text) text.style.display = loading ? "none" : "inline-flex";
      if (spinner) spinner.style.display = loading ? "inline-flex" : "none";
    }
  }

  simulateNetworkDelay() {
    return new Promise((r) => setTimeout(r, 600));
  }
}

new RegisterSystem();
