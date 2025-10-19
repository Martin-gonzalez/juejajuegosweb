// Botón "Inicio" (arriba-izquierda, sin ícono) reutilizable.
// Cambia si tu index está en otra ruta:
const DEFAULT_INDEX_URL = "/Full-Stack-2-main-real/index.html";

(function () {
  if (document.getElementById("goHomeFab")) return;

  // Permite sobreescribir el destino con data-index-url en <body>
  // <body data-index-url="/otra/ruta/index.html">
  const indexFromBody = document.body?.getAttribute("data-index-url");
  const INDEX_URL = indexFromBody || DEFAULT_INDEX_URL;

  const btn = document.createElement("button");
  btn.id = "goHomeFab";
  btn.type = "button";
  btn.setAttribute("aria-label", "Volver al inicio");
  btn.textContent = "Inicio"; // sin ícono

  btn.addEventListener("click", () => {
    window.location.href = INDEX_URL;
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => document.body.appendChild(btn));
  } else {
    document.body.appendChild(btn);
  }
})();
