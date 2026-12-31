(() => {
  const button = document.getElementById("install");
  const help = document.getElementById("install-help");
  const mode = matchMedia("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)");
  let pending;
  let installed = false;

  function update() {
    button.hidden = installed || mode.matches || navigator.standalone === true;
  }
  mode.addEventListener?.("change", update);
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    pending = event;
    if (help.open) help.close();
    update();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    pending = null;
    if (help.open) help.close();
    update();
  });

  button.addEventListener("click", async () => {
    if (pending) {
      const prompt = pending;
      pending = null;
      try {
        await prompt.prompt();
        return;
      } catch {
        // El navegador puede retirar la invitación antes del clic.
      }
    }
    const ua = navigator.userAgent;
    const apple = /iPhone|iPad|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let steps = "En Chrome o Edge, busca el icono de instalación en la barra de direcciones o la opción de instalar en el menú del navegador.";
    if (apple) {
      steps = "Abre esta página en Safari. Toca Compartir, elige Agregar a inicio y pulsa Agregar. Si aparece Abrir como app web, actívalo antes de agregarla.";
    } else if (/Android/.test(ua)) {
      steps = "Abre esta página en Chrome. Toca el menú ⋮ y elige Agregar a la pantalla principal o Instalar aplicación. Confirma tu elección.";
    } else if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome/.test(ua)) {
      steps = "En Safari, abre el menú Archivo y elige Añadir al Dock. Si la opción no aparece, prueba en Chrome.";
    }
    document.getElementById("install-steps").textContent = tr(steps,pageLanguage());
    help.showModal();
  });
  update();
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("./avisos.js").catch(() => {
      // El formulario sigue disponible aunque el navegador bloquee el registro.
    });
  }
})();
