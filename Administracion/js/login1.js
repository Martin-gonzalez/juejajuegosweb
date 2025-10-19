// js/login1.js

document.addEventListener("DOMContentLoaded", () => {
  const ADMIN_URL = "/Full-Stack-2-main-real/Administracion/html/admin.html";
  const USER_URL  = "/Full-Stack-2-main-real/index.html";

  if (!window.Auth) {
    console.error("❌ Auth no está definido. Verifica que 'js/auth.js' se cargue ANTES que 'js/login1.js'.");
    return;
  }

  const form = document.querySelector(".login-form");
  if (!form) {
    console.error("❌ No se encontró el formulario con clase .login-form");
    return;
  }

  // Email: dominio con punto y TLD de >= 2 letras
  function isValidEmail(value) {
    if (!value) return false;
    const v = String(value).trim();
    if (v.length > 254) return false;
    if (v.includes("..")) return false;

    const parts = v.split("@");
    if (parts.length !== 2) return false;

    const [local, domain] = parts;
    if (!local || !domain) return false;
    if (local.startsWith(".") || local.endsWith(".")) return false;

    if (!domain.includes(".")) return false;
    const labels = domain.split(".");
    if (labels.length < 2) return false;

    // TLD de 2+ letras
    const tld = labels[labels.length - 1];
    if (!/^[A-Za-z]{2,}$/.test(tld)) return false;

    // Etiquetas del dominio (excepto TLD)
    for (let i = 0; i < labels.length - 1; i++) {
      const lbl = labels[i];
      if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(lbl)) return false;
    }

    // Parte local (RFC5322-lite)
    const localOk = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~^-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~^-]+)*$/.test(local);
    return localOk;
  }

  // Feedback + saneado en tiempo real para el email
  const emailInput = document.getElementById("email");
  if (emailInput) {
    emailInput.addEventListener("input", () => {
      const cleaned = emailInput.value.replace(/\s+/g, "").toLowerCase();
      if (emailInput.value !== cleaned) emailInput.value = cleaned;

      const ok = isValidEmail(emailInput.value);
      emailInput.setCustomValidity(
        ok ? "" : "Correo inválido. Debe ser usuario@dominio.tld (al menos 2 letras después del punto)."
      );
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const emailEl = document.getElementById("email");
    const passEl  = document.getElementById("password");

    const rawEmail = emailEl ? emailEl.value.trim() : "";
    const email = rawEmail.toLowerCase();
    const password = passEl ? passEl.value.trim() : "";

    if (!email || !password) {
      alert("⚠️ Completa correo y contraseña.");
      emailEl?.focus();
      return;
    }
    if (!isValidEmail(rawEmail)) {
      alert("❌ Correo inválido. Debe ser usuario@dominio.tld (al menos 2 letras después del punto).");
      emailEl?.focus();
      return;
    }

    try {
      console.log("🔎 Intentando login con:", email);
      const ok = Auth.login(email, password);
      if (!ok) throw new Error("Credenciales inválidas");

      const user = (Auth.getSessionUser && Auth.getSessionUser()) || Auth.currentUser;
      console.log("✅ Login ok → rol:", user?.role);

      if (user && user.role === "admin") {
        console.log("➡️ Redirigiendo a ADMIN:", ADMIN_URL);
        window.location.href = ADMIN_URL;
      } else {
        console.log("➡️ Redirigiendo a USER:", USER_URL);
        window.location.href = USER_URL;
      }
    } catch (err) {
      console.error("❌ Error en login:", err);
      alert(err?.message || "Error al iniciar sesión");
    }
  });

  window.onerror = function (msg, url, line, col, error) {
    console.error("🧯 Error global:", { msg, url, line, col, error });
  };
});
