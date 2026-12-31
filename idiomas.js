// Solo se traducen textos de la interfaz. Los datos de viaje y comentarios se conservan.
const translations = new Map(Object.entries({
  "¿Alguien te recomendó? (Nombre o teléfono)": "Referred by (Name or phone)",
  "Opcional": "Optional",
  "Recomendado por: ": "Referred by: ",
  "Gana $5 por recomendar:": "Earn $5 for referring:",
  "Cuando un amigo complete y pague su primer viaje usando tu nombre, ambos reciben $5 de descuento en viajes de $15 o más.": "When a friend completes and pays for their first ride using your name, you both get $5 off rides of $15 or more.",
  "El formulario no está disponible en este momento. Puedes reportar el objeto por WhatsApp.": "The form is currently unavailable. You can report your lost item via WhatsApp.",
  "Contactar a Freddy por WhatsApp": "Contact Freddy on WhatsApp",
  "Cargando formulario…": "Loading form…",
  "¿Olvidaste algo?": "Lost something?",
  "Te ayudamos a recuperar tus pertenencias.": "We’ll help you get your belongings back.",
  "¿Olvidaste algo en mi vehículo?": "Did you leave something in my car?",
  "Puedes reportarlo sin reserva, incluso si viajaste con Uber o Lyft.": "No booking required. You can also report items from Uber or Lyft rides.",
  "Nombre de contacto": "Contact name",
  "Teléfono alternativo con código de país": "Alternate phone with country code",
  "Servicio de viaje": "Ride service",
  "Otro": "Other",
  "Fecha y hora aproximadas (San José)": "Approximate date and time (San Jose)",
  "Lugar de recogida": "Pickup location",
  "Destino del viaje": "Ride destination",
  "Tipo de objeto": "Item type",
  "Foto opcional (hasta 10 MB)": "Optional photo (up to 10 MB)",
  "Descripción del objeto": "Item description",
  "Incluye el color, la marca o alguna señal distintiva. Evita compartir documentos o datos bancarios.": "Include the color, brand or distinctive marks. Avoid sharing documents or banking details.",
  "¿Cómo prefieres recuperarlo?": "How would you like it returned?",
  "Punto acordado · Gratis": "Agreed pickup point · Free",
  "A domicilio · $10 mínimo + millas adicionales": "Home delivery · $10 minimum plus extra mileage",
  "Por correo · Costo del envío": "By mail · Shipping cost",
  "Dirección de devolución": "Return address",
  "Freddy te contactará para acordar la devolución y confirmar cualquier costo antes de la entrega.": "Freddy will contact you to arrange the return and confirm any costs before delivery.",
  "Enviar reporte": "Submit report",
  "Enviando reporte…": "Submitting report…",
  "Reporte recibido. Freddy te contactará al número indicado.": "Report received. Freddy will contact you at the number provided.",
  "Usa un número válido con código de país.": "Enter a valid number with country code.",
  "Revisa la fecha y hora del viaje.": "Check the ride date and time.",
  "Completa los campos obligatorios.": "Fill in the required fields.",
  "Usa una foto JPG, PNG o WebP de hasta 10 MB.": "Use a JPG, PNG or WebP photo up to 10 MB.",
  "No se pudo confirmar el envío. Conservamos el formulario abierto. Inténtalo de nuevo o contacta a Freddy.": "Submission could not be confirmed. Your form is still open. Try again or contact Freddy.",
  "Tarifa fija por viaje de menos de 5 millas: ": "Flat fare for rides under 5 miles: ",
  "Aplicación y contacto": "App and contact",
  "Instalar app": "Install app",
  "Instalar Rides SJ": "Install Rides SJ",
  "Necesitas internet para consultar rutas y reservar.": "You need an internet connection to check routes and book a ride.",
  "Cerrar": "Close",
  "Modo oscuro": "Dark mode",
  "Usar modo claro": "Use light mode",
  "Usar modo oscuro": "Use dark mode",
  "Área de la Bahía de San Francisco, CA": "San Francisco Bay Area, CA",
  "Reserva tu": "Book your",
  "viaje": "ride",
  "Agenda con anticipación y conoce tu tarifa al instante.": "Book ahead and get an instant fare estimate.",
  "Reseñas de pasajeros": "Rider reviews",
  "Califica tu viaje →": "Rate your ride →",
  "Auto rojo frente a las palmeras y edificios de San José": "Red car in front of palm trees and buildings in San Jose",
  "Detalles del viaje": "Ride details",
  "Modifica las direcciones y envía los cambios a Freddy.": "Edit the addresses and send your changes to Freddy.",
  "Salir sin guardar": "Discard changes",
  "Nombre": "Name",
  "Tu nombre": "Your name",
  "Teléfono": "Phone",
  "Origen": "Pickup",
  "Usar mi ubicación": "Use my location",
  "Número, calle o lugar": "Street address or place",
  "Ver punto de recogida en el mapa ↗": "View pickup point on the map ↗",
  "Escribe una dirección o elige tu ubicación. Si la usas, se compartirá con los servicios de mapas y con Freddy al reservar.": "Enter an address or use your location. If you use it, it will be shared with mapping services and with Freddy when you book.",
  "Destino": "Destination",
  "＋ Agregar otro destino": "＋ Add another destination",
  "Destino 1": "Destination 1",
  "Destino 2": "Destination 2",
  "Quitar": "Remove",
  "Fecha del viaje": "Ride date",
  "Hora de recogida": "Pickup time",
  "Distancia (millas)": "Distance (miles)",
  "Automática": "Automatic",
  "Pasajeros": "Passengers",
  "Elige el origen y el destino para calcular las millas por carretera.": "Choose a pickup and destination to calculate driving distance.",
  "Reintentar cálculo": "Try again",
  "Ver ruta en Google Maps ↗": "View route in Google Maps ↗",
  "Usa la hora local de San José, California.": "Use local time in San Jose, California.",
  "Rutas en auto con": "Driving directions by",
  "Búsqueda de direcciones con": "Address search by",
  "y": "and",
  "Resumen de tu viaje": "Ride summary",
  "Tarifa estimada": "Estimated fare",
  "La tarifa se calcula con la distancia del viaje.": "Your fare is based on the driving distance.",
  "Punto de partida: San Pedro Square. Las primeras 5 millas hasta tu origen son gratis y cada milla adicional cuesta $0.50.": "Starting point: San Pedro Square. The first 5 miles to your pickup location are free. Each additional mile costs $0.50.",
  "Método de pago": "Payment method",
  "Efectivo": "Cash",
  "Tarjeta": "Card",
  "Transferencia": "Bank transfer",
  "Paga en efectivo a Freddy al finalizar el viaje.": "Pay Freddy in cash at the end of your ride.",
  "Paga en persona al finalizar el viaje. Confirma con Freddy si acepta tu tarjeta.": "Pay in person at the end of your ride. Check with Freddy that he accepts your card.",
  "Se conservará el pago por transferencia si no eliges otro método.": "Your bank transfer option will stay selected unless you choose a different method.",
  "Reservar por WhatsApp": "Book via WhatsApp",
  "Reservar por SMS": "Book via SMS",
  "La solicitud se guarda en este navegador al abrir el mensaje.": "Your request is saved in this browser when you open the message.",
  "Envía el mensaje para que Freddy confirme el viaje y el pago. No se harán cargos aquí.": "Send the message so Freddy can confirm your ride and payment method. You won't be charged here.",
  "Solo puedes cancelar si faltan más de 30 minutos para la recogida.": "You can only cancel more than 30 minutes before pickup.",
  "Ver mis reservas ↓": "View my bookings ↓",
  "Mis reservas": "My bookings",
  "Solicitudes de este navegador. Envía los cambios o la cancelación a Freddy y espera su confirmación.": "Requests from this browser. Send changes or cancellations to Freddy and wait for his confirmation.",
  "Solo pueden opinar pasajeros con un viaje completado.": "Only riders who have completed a ride can leave a review.",
  "¿Cómo fue tu viaje con Freddy?": "How was your ride with Freddy?",
  "Viaje completado": "Completed ride",
  "Tu calificación": "Your rating",
  "Selecciona de 1 a 5 estrellas.": "Choose 1 to 5 stars.",
  "Tu reseña": "Your review",
  "Cuéntanos cómo fue el servicio.": "Tell us about your ride.",
  "Se publicarán tus estrellas, tu comentario y el mes de la reseña. Evita incluir nombres, direcciones o teléfonos.": "Your rating, comment and review month will be public. Leave out names, addresses and phone numbers.",
  "Publicar reseña": "Post review",
  "Para calificar, vuelve aquí desde el navegador que usaste para reservar cuando Freddy marque tu viaje como completado.": "Once Freddy marks your ride as completed, return here in the browser you used to book to leave a review.",
  "Anteriores": "Previous",
  "Siguientes": "Next",
  "Acceso de Freddy": "Freddy’s sign-in",
  "En Chrome o Edge, busca el icono de instalación en la barra de direcciones o la opción de instalar en el menú del navegador.": "In Chrome or Edge, select the install icon in the address bar or the install option in the browser menu.",
  "Abre esta página en Safari. Toca Compartir, elige Agregar a inicio y pulsa Agregar. Si aparece Abrir como app web, actívalo antes de agregarla.": "Open this page in Safari. Tap Share, choose Add to Home Screen, then tap Add. If Open as Web App appears, turn it on before adding.",
  "Abre esta página en Chrome. Toca el menú ⋮ y elige Agregar a la pantalla principal o Instalar aplicación. Confirma tu elección.": "Open this page in Chrome. Tap the ⋮ menu, choose Add to Home screen or Install app, and confirm.",
  "En Safari, abre el menú Archivo y elige Añadir al Dock. Si la opción no aparece, prueba en Chrome.": "In Safari, open File and choose Add to Dock. If that option is missing, try Chrome.",
  "Pendiente": "Pending",
  "Aceptado": "Accepted",
  "Rechazado": "Declined",
  "Completado": "Completed",
  "Escribe un número de teléfono válido.": "Enter a valid phone number.",
  "Elige una hora futura en San José.": "Choose a future time in San Jose.",
  "Escribe una dirección.": "Enter an address.",
  "Tiempo reservado: ": "Time reserved: ",
  " min, incluidos 15 min de margen.": " min, including a 15-minute buffer.",
  "Viaje: ": "Ride: ",
  "Recogida: ": "Pickup: ",
  " mi desde ": " mi from ",
  "Sin cargo.": "No charge.",
  "La solicitud ya no está disponible.": "This request is no longer available.",
  "Elige una hora futura válida de San José.": "Choose a valid future time in San Jose.",
  "Hola Freddy, quiero modificar mi viaje.": "Hi Freddy, I'd like to change my ride.",
  "Hola Freddy, quisiera reservar un viaje.": "Hi Freddy, I'd like to book a ride.",
  "Reserva #": "Booking #",
  "Nombre: ": "Name: ",
  "Teléfono: ": "Phone: ",
  "Fecha y hora: ": "Date and time: ",
  "Pasajeros: ": "Passengers: ",
  "Distancia: ": "Distance: ",
  " millas": " miles",
  "Desplazamiento a la recogida: ": "Travel to pickup: ",
  "Tarifa estimada: ": "Estimated fare: ",
  "Pago: ": "Payment: ",
  "¿Me confirmas la disponibilidad?": "Can you confirm availability?",
  "Direcciones sugeridas": "Suggested addresses",
  "Buscando lugares y direcciones…": "Searching for places and addresses…",
  "Sin coincidencias. Añade la ciudad o la calle.": "No matches. Add a city or street.",
  "No hay sugerencias disponibles. Puedes escribir la dirección completa.": "Suggestions unavailable. You can type the full address.",
  "Se conserva el punto anterior.": "Your previous pickup point is still selected.",
  "Buscando tu ubicación… Vuelve a pulsar para cancelar.": "Finding your location… Tap again to cancel.",
  "La ubicación es poco precisa. Activa la ubicación precisa y vuelve a intentar o escribe la dirección.": "Location accuracy is low. Turn on precise location and try again or type the address.",
  "Buscando la dirección del punto de recogida…": "Looking up the pickup address…",
  "Dirección aproximada.": "Approximate address.",
  "Usaremos las coordenadas.": "We'll use your coordinates.",
  " Precisión de ±": " Accuracy ±",
  " m. Revisa el punto que recibirá Freddy al reservar.": " m. Check the pickup point Freddy will receive when you book.",
  "Permite el acceso a la ubicación en tu navegador o escribe el origen.": "Allow location access in your browser or type the pickup address.",
  "No pudimos ubicarte. Comprueba el GPS y vuelve a intentar o escribe el origen.": "Couldn't find your location. Check your GPS and try again or type the pickup address.",
  "Completa todas las direcciones para calcular las millas por carretera.": "Enter all addresses to calculate driving distance.",
  "Calculando la distancia por carretera…": "Calculating driving distance…",
  "Selecciona el origen de la lista o usa tu ubicación para calcular la recogida.": "Select a pickup from the list or use your location to calculate the pickup fee.",
  "Selecciona una dirección de la lista o ingresa las millas manualmente.": "Choose an address from the list or enter the miles manually.",
  "Ej. 12.5": "e.g. 12.5",
  "Dos direcciones consecutivas no pueden ser iguales.": "Two consecutive addresses cannot be the same.",
  "Distancia estimada por carretera. La ruta puede variar.": "Estimated driving distance. The route may vary.",
  "Ruta estimada: ": "Estimated route: ",
  ". Verifica las direcciones.": ". Check the addresses.",
  "No se pudo calcular el viaje. Consulta Google Maps e ingresa solo las millas con pasajero.": "Couldn't calculate the ride. Check Google Maps and enter only the miles traveled with the passenger.",
  "No se pudo calcular la recogida. Comprueba la conexión y vuelve a intentarlo.": "Couldn't calculate the pickup fee. Check your connection and try again.",
  "No se pudieron actualizar las reservas. Revisa tu conexión.": "Couldn't refresh bookings. Check your connection.",
  "Guardando en Supabase…": "Saving to Supabase…",
  "Reserva eliminada de Supabase.": "Booking removed from Supabase.",
  "Solicitud guardada en Supabase.": "Request saved in Supabase.",
  "Cambió la base de recogida. Revisa la nueva tarifa antes de enviar.": "The driver's base changed. Check the new fare before sending.",
  "El viaje coincide con un horario no disponible. Elige otra fecha u hora.": "This time is unavailable. Choose another date or time.",
  "No se confirmó la cancelación. Verifica si faltan más de 30 minutos.": "Cancellation wasn't confirmed. Check that pickup is more than 30 minutes away.",
  "No se confirmó el guardado. Revisa tus reservas antes de volver a intentarlo.": "Couldn't confirm that the booking was saved. Check your bookings before trying again.",
  "Sin conexión a Supabase. Las nuevas solicitudes solo se guardarán en este navegador.": "Can't connect to Supabase. New requests will only be saved in this browser.",
  "No se puede guardar de forma permanente. ¿Continuar solo en esta pestaña hasta recargar?": "Permanent storage is unavailable. Continue in this tab until you reload?",
  "Revisa tu punto de recogida guardado.": "Check your saved pickup point.",
  "Enviar cambios": "Send changes",
  "Reservar": "Book",
  " por ": " via ",
  "¿Eliminar la reserva #": "Cancel booking #",
  " del ": " for ",
  "? Envía el mensaje por ": "? Send the message via ",
  " para avisar a Freddy.": " to notify Freddy.",
  "El plazo para cancelar ya terminó.": "The cancellation deadline has passed.",
  "Hola Freddy, quiero cancelar la reserva #": "Hi Freddy, I'd like to cancel booking #",
  ". ¿Me confirmas la cancelación?": ". Can you confirm the cancellation?",
  " · Solo en este navegador": " · On this browser only",
  "Editar direcciones": "Edit addresses",
  "Cancelar reserva": "Cancel booking",
  "Quedan 30 minutos o menos. Ya no se puede cancelar.": "Pickup is in 30 minutes or less. You can no longer cancel.",
  "Puedes cancelar si faltan más de 30 minutos.": "You can cancel more than 30 minutes before pickup.",
  "Freddy no pudo aceptar este viaje.": "Freddy couldn't accept this ride.",
  " Si editas el viaje, Freddy deberá aceptarlo de nuevo.": " If you edit this ride, Freddy will need to accept it again.",
  "1 reseña": "1 review",
  " reseñas": " reviews",
  " de 5 estrellas": " out of 5 stars",
  "1 estrella": "1 star",
  " estrellas": " stars",
  "Aún no hay reseñas publicadas.": "No reviews yet.",
  " de 5 · ": " out of 5 · ",
  "Viaje verificado · ": "Verified ride · ",
  "Las reseñas aún no están disponibles.": "Reviews are not available yet.",
  "No se pudieron cargar las reseñas. Vuelve a intentarlo más tarde.": "Couldn't load reviews. Try again later.",
  "No pudimos consultar tus viajes. Comprueba la conexión.": "Couldn't load your rides. Check your connection.",
  "Escribe un comentario antes de publicar.": "Write a comment before posting.",
  "Publicando…": "Posting…",
  "Este viaje ya tiene una reseña.": "This ride already has a review.",
  "¡Gracias! Tu reseña ya está publicada.": "Thank you! Your review is now public.",
  "No se pudo confirmar la publicación. Revisa tu conexión y el viaje seleccionado.": "Couldn't confirm your review was posted. Check your connection and the selected ride."
}));
const languageKey = "rides-sj.language";
let riderLanguage = /^es(?:-|$)/i.test(navigator.languages?.[0] || navigator.language) ? "es" : "en";
try {
  const saved = localStorage.getItem(languageKey);
  if (["es","en"].includes(saved)) riderLanguage = saved;
} catch {}

function tr(text,lang=riderLanguage) {
  return lang === "en" ? translations.get(text) ?? text : text;
}
function pageLanguage() {
  return location.hash === "#agenda" ? "es" : riderLanguage;
}

(() => {
  // Recoge las etiquetas originales antes de que se añadan reservas y reseñas.
  const labels = [];
  for (const root of document.querySelectorAll("header, #install-help, main")) {
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const source = node.data, key = source.trim();
      if (!translations.has(key) || node.parentElement.closest("#storage-info,#rating-link,#rating-caption,#route-status,#detail,button[value]")) continue;
      labels.push(lang => {node.data = source.replace(key, () => tr(key,lang));});
    }
    for (const item of root.querySelectorAll("[title],[placeholder],[aria-label],[alt]")) {
      for (const attr of ["title","placeholder","aria-label","alt"]) {
        const key = item.getAttribute(attr);
        if (item.id !== "miles" && translations.has(key)) labels.push(lang => item.setAttribute(attr,tr(key,lang)));
      }
    }
  }
  const picker = document.getElementById("language");
  function renderLanguage() {
    const lang = pageLanguage(), adminPage = location.hash === "#agenda";
    document.documentElement.lang = lang;
    document.title = (adminPage ? "Agenda de viajes" : lang==="en" ? "Book a ride" : "Reserva tu viaje") + " | Rides SJ - Freddy";
    picker.hidden = adminPage;
    picker.setAttribute("aria-label",lang==="en" ? "Language" : "Idioma");
    for (const button of picker.children) button.setAttribute("aria-pressed",String(button.lang === lang));
    for (const apply of labels) apply(lang);
  }
  picker.addEventListener("click",event=>{
    const lang = event.target.lang;
    if (!["es","en"].includes(lang)) return;
    riderLanguage = lang;
    try {localStorage.setItem(languageKey,lang);} catch {}
    renderLanguage();
    window.dispatchEvent(new Event("riderlanguage"));
  });
  window.addEventListener("hashchange",renderLanguage);
  renderLanguage();
})();
