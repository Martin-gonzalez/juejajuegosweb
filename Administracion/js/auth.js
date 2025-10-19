// js/auth.js
console.log("✅ auth.js cargado (persistente)");

window.Auth = {
  // Iniciar sesión por EMAIL (case-insensitive)
  login(email, password) {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u =>
      (u.email || "").toLowerCase() === (email || "").toLowerCase() &&
      u.password === password
    );

    if (!user) throw new Error("❌ Correo o contraseña incorrectos");
    if (user.isActive === false) throw new Error("⚠️ Tu cuenta está deshabilitada");

    // Sesión persistente (todas las pestañas)
    localStorage.setItem("auth_user", JSON.stringify({
      id: user.id,
      email: user.email,
      username: user.username || null,
      fullName: user.fullName || null,
      role: user.role || "user",
      isActive: user.isActive !== false,
      createdAt: user.createdAt,
      updatedAt: new Date().toISOString()
    }));

    // Sesión temporal (si tu app actual la usa)
    sessionStorage.setItem("sessionUser", JSON.stringify(user));
    return true;
  },

  // Obtener usuario de la sesión temporal (para compatibilidad con tu código actual)
  getSessionUser() {
    try { return JSON.parse(sessionStorage.getItem("sessionUser")); } catch { return null; }
  },

  // Obtener usuario persistente (útil para mostrar login en la página principal)
  getAuthUser() {
    try { return JSON.parse(localStorage.getItem("auth_user")); } catch { return null; }
  },

  // Estado
  isLogged() {
    // considera logueado si existe cualquiera de los dos
    return !!sessionStorage.getItem("sessionUser") || !!localStorage.getItem("auth_user");
  },

  isAdmin() {
    // prioriza la sesión temporal; si no, revisa la persistente
    const u = this.getSessionUser() || this.getAuthUser();
    return !!u && u.role === "admin";
  },

  // Cerrar sesión (limpia ambas)
  logout() {
    sessionStorage.removeItem("sessionUser");
    localStorage.removeItem("auth_user");
  }
};
