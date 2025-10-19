class Database {
  static USERS_KEY = "users";

  constructor() {
    this.allowedFields = ["id", "email", "password", "role", "isActive", "createdAt", "updatedAt"];
    this.seed(); // inicializa o corrige
  }

  // Lee usuarios desde LocalStorage (si no hay, devuelve [])
  readUsers() {
    try {
      const raw = localStorage.getItem(Database.USERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  // Escribe usuarios a LocalStorage
  writeUsers(users) {
    localStorage.setItem(Database.USERS_KEY, JSON.stringify(users));
  }

  // Elimina campos no soportados, asegura tipos básicos y completa timestamps
  sanitizeUser(u) {
    const now = new Date().toISOString();
    const clean = {};

    // Copiar solo campos permitidos
    this.allowedFields.forEach((k) => {
      if (u[k] !== undefined) clean[k] = u[k];
    });

    // Reglas mínimas
    clean.id = typeof clean.id === "number" ? clean.id : Date.now();
    clean.email = (clean.email || "").toString().trim().toLowerCase();
    clean.password = (clean.password || "").toString();
    clean.role = clean.role === "admin" ? "admin" : "user";
    clean.isActive = clean.isActive === false ? false : true;
    clean.createdAt = clean.createdAt || now;
    clean.updatedAt = now;

    return clean;
  }

  // Agrega o reemplaza por email (clave única)
  upsertByEmail(user) {
    const users = this.readUsers();
    const email = user.email.toLowerCase();
    const idx = users.findIndex((u) => (u.email || "").toLowerCase() === email);

    const sanitized = this.sanitizeUser(user);

    if (idx >= 0) {
      // Conservar el id anterior si existe
      sanitized.id = users[idx].id || sanitized.id;
      users[idx] = sanitized;
    } else {
      users.push(sanitized);
    }

    this.writeUsers(this.dedupeByEmail(users));
  }

  // Elimina duplicados conservando el último
  dedupeByEmail(users) {
    const map = new Map();
    users.forEach((u) => {
      const email = (u.email || "").toLowerCase();
      if (email) map.set(email, this.sanitizeUser(u));
    });
    return Array.from(map.values());
  }

  // Asegura los dos usuarios base
  ensureDefaultUsers() {
    const defaults = [
      {
        id: 1,
        email: "admin@admin.com",
        password: "admin123",
        role: "admin",
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 2,
        email: "user@user.com",
        password: "user123",
        role: "user",
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    defaults.forEach((d) => this.upsertByEmail(d));
  }

  // Normaliza colección completa (por si vienes de un esquema viejo)
  normalizeAll() {
    const users = this.readUsers();
    const sanitized = users
      .map((u) => {
        // Migración simple: si venía con username, lo ignoramos (se valida por email)
        const clone = { ...u };
        delete clone.username;
        return this.sanitizeUser(clone);
      });

    this.writeUsers(this.dedupeByEmail(sanitized));
  }

  // Punto de entrada: normaliza + asegura defaults
  seed() {
    console.log("🔄 Inicializando base de datos...");
    this.normalizeAll();
    this.ensureDefaultUsers();
    console.log("✅ Usuarios actuales:", this.readUsers());
  }


  findUserByEmail(email) {
    const users = this.readUsers();
    return users.find((u) => (u.email || "").toLowerCase() === (email || "").toLowerCase()) || null;
  }

  listUsers() {
    return this.readUsers();
  }
}

// Inicializar al cargar
new Database();
