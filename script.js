const phone = "+14085049624";
const icons = {
  wa: "M21.5 11.7a9.5 9.5 0 0 1-14 8.4L2 21.6l1.5-5.3a9.5 9.5 0 1 1 18-4.6Z M8 7c-3 3 5 11 8 9l1-2-3-1.5-1 1a8 8 0 0 1-3-3l1-1L9.5 7Z",
  sms: "M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2ZM7 8h10M7 13h6",
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  origin: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  route: "M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0h9a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h9a3 3 0 1 1 6 0 3 3 0 1 1-6 0",
  wallet: "M20 8V6H5a2 2 0 0 1 0-4h12M3 4v15a2 2 0 0 0 2 2h15v-5M22 10h-6a3 3 0 0 0 0 6h6zM17 13h.2",
  road: "M6 3 2 21M18 3l4 18M12 3v3m0 4v4m0 4v3",
  people: "M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M17 4a4 4 0 0 1 0 8m1 3q4 1 4 6",
  cash: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.5M18.5 12h.5",
  card: "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM2 9h20M6 15h4"
};
document.querySelectorAll("[data-icon]").forEach(icon => {
  icon.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[icon.dataset.icon]}"/></svg>`;
});

const get = id => document.getElementById(id);
function setTheme(dark) {
  document.documentElement.classList.toggle("dark",dark);
  get("theme").textContent = dark ? "☀" : "☾";
  get("theme").setAttribute("aria-pressed",String(dark));
  get("theme").title = tr(dark ? "Usar modo claro" : "Usar modo oscuro",pageLanguage());
}
let preference;
try { preference = localStorage.getItem("rides-sj.theme"); } catch {}
setTheme(preference ? preference === "dark" : !!window.matchMedia?.("(prefers-color-scheme: dark)").matches);
get("theme").onclick = () => {
  const dark = !document.documentElement.classList.contains("dark");
  setTheme(dark);
  try {localStorage.setItem("rides-sj.theme",dark?"dark":"light");} catch {}
};
const whatsapp = "https://wa.me/" + phone.slice(1);
const sms = "sms:" + phone;
get("chat").href = whatsapp;
get("text").href = sms;
const form = get("booking");
const money = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD"});
const localClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone:"America/Los_Angeles", year:"numeric", month:"2-digit",
  day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23"
});

let approach = null;
function fare(miles,pickupMiles=0,shortFare=10) {
  const units = Number.isFinite(miles) && miles>0 ? Math.round(miles*100) : 0;
  const flat = units>0 && units<500 && shortFare===10;
  const rate = units <= 2000 ? 100 : 150;
  const cents = flat ? 1000 : Math.round(units * rate / 100);
  const extra = units ? Math.max(0,Math.round(pickupMiles*100)-500) : 0;
  const pickupCents = Math.round(extra/2);
  return {flat,rate:money.format(rate/100), ride:money.format(cents/100), extra:extra/100,
    pickup:money.format(pickupCents/100),total:money.format((cents+pickupCents)/100)};
}

const addressIds = ["origin","destination","stop1","stop2"];
const chosen = {};
const addressLabels = ["Origen","Destino","Destino 1","Destino 2"];
const activeIds = () => addressIds.filter(id => !get(id).disabled);
let editingId = null;
const statusText = {pending:"Pendiente",accepted:"Aceptado",rejected:"Rechazado",completed:"Completado"};
let routeMinutes = 0;
function travelMinutes(miles) {
  return Math.min(1440,Math.max(15,Math.ceil(routeMinutes || miles * 2) + 15));
}
function refresh() {
  const contact = get("contact");
  contact.setCustomValidity(/^[+]?[-0-9 ().]+$/.test(contact.value.trim()) &&
    /^[0-9]{7,15}$/.test(contact.value.replace(/\D/g,"")) ? "" : tr("Escribe un número de teléfono válido."));
  const now = localClock.format(new Date());
  get("date").min = now.slice(0,10);
  const day = get("date").value;
  const time = get("time").value;
  get("time").setCustomValidity(day && time && day + " " + time <= now
    ? tr("Elige una hora futura en San José.") : "");
  const params = new URLSearchParams({api:1, travelmode:"driving"});
  const addresses = activeIds().map(id => {
    const field = get(id);
    field.setCustomValidity(field.value.trim() ? "" : tr("Escribe una dirección."));
    return field.value.trim();
  });
  const stops = addresses.slice(1).filter(Boolean);
  if (addresses[0]) params.set("origin",chosen.origin?.gps && chosen.origin.address === addresses[0] ? chosen.origin.gps : addresses[0]);
  if (stops.length) params.set("destination",stops.pop());
  if (stops.length) params.set("waypoints",stops.join("|"));
  get("maps").href = "https://www.google.com/maps/dir/?" + params;
  const field = get("miles");
  const value = field.valueAsNumber;
  const miles = field.validity.valid && Number.isFinite(value) && value > 0 ? value : 0;
  const {rate,total,ride,extra,pickup,flat} = fare(miles,approach?.miles,approach?.shortFare);
  get("amount").textContent = total;
  get("duration").textContent = miles ? tr("Tiempo reservado: ") + travelMinutes(miles) + tr(" min, incluidos 15 min de margen.") : "";
  get("detail").textContent = flat ? tr("Tarifa fija por viaje de menos de 5 millas: ") + ride
    : miles ? tr("Viaje: ") + miles + " mi × " + rate + " = " + ride
    : tr("La tarifa se calcula con la distancia del viaje.");
  get("pickup-detail").textContent = miles && approach?.version ?
    tr("Recogida: ") + approach.miles + tr(" mi desde ") + approach.label + ". " +
    (extra ? extra + " mi × $0.50 = " + pickup : tr("Sin cargo.")) : "";
}

form.addEventListener("input",refresh);
window.addEventListener("pageshow",refresh);
refresh();
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (saving) return;
  if (locating) {
    get("locate").focus();
    return;
  }
  refresh();
  if (!get("miles").value) {
    get("route-status").scrollIntoView({block:"center"});
    return;
  }
  if (!form.reportValidity()) return;
  if (!cloudReady) await databaseReady;
  if (saving || locating || !approach || !distance.value) return;
  const trips = readTrips();
  const original = trips.find(t => t.id === editingId);
  if (editingId && !original) return alert(tr("La solicitud ya no está disponible."));
  const pickup = original?.pickup ?? pickupTime(get("date").value,get("time").value);
  if (!pickup || pickup <= Date.now()) return alert(tr("Elige una hora futura válida de San José."));
  const trip = {
    id: editingId || Date.now().toString(36).toUpperCase(),
    pickup, channel: event.submitter?.value || "wa",
    name:get("passenger").value.trim(), contact:get("contact").value.replace(/[^+0-9]/g,""),
    minutes:travelMinutes(distance.valueAsNumber),
    places: activeIds().map(id => {
      const address = get(id).value.trim();
      return chosen[id]?.address === address ? chosen[id] : {address};
    }),
    people: get("people").value, payment: form.elements.payment.value || original?.payment,
    miles: distance.value, total: get("amount").textContent,
    pickupMiles:approach.miles,baseVersion:approach.version,baseLabel:approach.label
  };
  const referredBy = get("referredBy").value.trim();
  const cloud = original ? original.cloud : cloudReady;
  if (cloud) {
    if (!await writeCloud(trip,original ? "update" : "insert")) return;
  } else if (!saveTrips([...localTrips().filter(t => t.id !== trip.id),trip])) return;
  const message = [
    original ? tr("Hola Freddy, quiero modificar mi viaje.") : tr("Hola Freddy, quisiera reservar un viaje."),
    tr("Reserva #") + trip.id,
    tr("Nombre: ") + trip.name, tr("Teléfono: ") + trip.contact,
    ...(referredBy ? [tr("Recomendado por: ") + referredBy] : []),
    ...trip.places.map(({address},i) => tr(addressLabels[i]) + ": " + address),
    ...(trip.places[0].gps ? [tr("Recogida: ") + pickupLink(trip.places[0].gps)] : []),
    tr("Fecha y hora: ") + tripDate(trip),
    tr("Pasajeros: ") + trip.people,
    tr("Distancia: ") + trip.miles + tr(" millas"),
    ...(trip.baseVersion ? [tr("Desplazamiento a la recogida: ") + trip.pickupMiles + " mi · " + fare(+trip.miles,trip.pickupMiles).pickup] : []),
    tr("Tarifa estimada: ") + trip.total,
    tr("Pago: ") + tr(trip.payment),
    tr("¿Me confirmas la disponibilidad?")
  ].join("\n");
  resetBooking();
  get("reservations").scrollIntoView({block:"center"});
  openMessage(trip.channel,message);
});

function openMessage(channel,message) {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const link = channel === "sms"
    ? sms + (ios ? "&body=" : "?body=")
    : whatsapp + "?text=";
  window.location.href = link + encodeURIComponent(message);
}

const bayCounties = new Set([
  "Alameda", "Contra Costa", "Marin", "Napa", "San Francisco",
  "San Mateo", "Santa Clara", "Solano", "Sonoma"
]);

async function fetchFeatures(endpoint, params, signal) {
  const response = await fetch(endpoint + "?" + params, {signal, referrerPolicy:"no-referrer"});
  if (!response.ok) throw new Error("Address service unavailable: " + response.status);
  const {features} = await response.json();
  if (!Array.isArray(features)) throw new Error("Invalid address response");
  return features;
}

async function sanJoseAddresses(number, signal) {
  const params = new URLSearchParams({
    where: "Add_Number=" + number, outFields: "FullMailing,FullAddress",
    returnGeometry: true, outSR: 4326, resultRecordCount: 10, f: "json"
  });
  const rows = await fetchFeatures("https://geo.sanjoseca.gov/server/rest/services/OPN/OPN_OpenDataService/MapServer/36/query", params, signal);
  return rows.filter(row => row.geometry).map(({attributes,geometry}) => ({
    address: attributes.FullMailing || attributes.FullAddress,
    coords: [geometry.x,geometry.y]
  }));
}

const cityNames = new Intl.Collator("en", {sensitivity:"base"});
function normalizePlace(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim();
}

// Puntos frecuentes del Área de la Bahía. Coordenadas de OpenStreetMap vía Photon.
const landmarks = [
  ["San José Mineta International Airport (SJC), San José, CA",-121.9293365,37.3633299,"SJC","aeropuerto de San José","aeropuerto San Jose","San Jose International Airport","Mineta"],
  ["San Francisco International Airport (SFO), San Francisco, CA",-122.3839894,37.622452,"SFO","aeropuerto de San Francisco","aeropuerto San Francisco"],
  ["Oakland International Airport (OAK), Oakland, CA",-122.2123989,37.7131093,"OAK","aeropuerto de Oakland","aeropuerto Oakland"],
  ["SAP Center, 525 West Santa Clara Street, San José, CA",-121.9012247,37.3328604,"SAP Center San Jose","Shark Tank"],
  ["Santana Row, San José, CA",-121.9486002,37.3209796,"Santana Row San Jose"],
  ["Westfield Valley Fair, Santa Clara, CA",-121.9448415,37.3253267,"Valley Fair","Valley Fair Mall"],
  ["Levi’s Stadium, Santa Clara, CA",-121.9696489,37.4029867,"estadio de los 49ers","estadio Levi's"],
  ["San Jose Diridon, Cahill Street, San José, CA",-121.902496,37.3299203,"Diridon Station","estación Diridon"],
  ["Great Mall, Milpitas, CA",-121.8976784,37.4157232,"Great Mall Milpitas"],
  ["San Pedro Square Market, San José, CA",-121.894748,37.3364141],
  ["Kaiser Permanente San Jose, Hospital Parkway, San José, CA",-121.8008826,37.2400655,"Kaiser San Jose"],
  ["Chase Center, San Francisco, CA",-122.3874223,37.7679001],
  ["Oracle Park, San Francisco, CA",-122.3894716,37.7786059]
].map(([address,lon,lat,...aliases]) => {
  const name = address.split(",")[0].replace(/ \([A-Z]+\)$/,"");
  return {address,name,coords:[lon,lat],keys:[name,address,...aliases].map(normalizePlace)};
});

function localPlaces(query) {
  const key = normalizePlace(query);
  if (key.length < 2 || /^\d/.test(key)) return [];
  const rank = p => p.keys.includes(key) ? 3 : p.keys[0].startsWith(key) ? 2 : 1;
  return landmarks.filter(p => p.keys.some((k,i) => i !== 1 && (" "+k).includes(" "+key)) ||
    p.keys[1].startsWith(key)).sort((a,b) => rank(b)-rank(a));
}

function exactPlace(query, results) {
  const key = normalizePlace(query);
  if (!key) return null;
  const known = results.find(p => p.keys?.includes(key));
  if (known) return known;
  const matches = results.filter(p => normalizePlace(p.address) === key ||
    (p.name && [p.name,p.name+" "+p.city].some(n => normalizePlace(n) === key)));
  return matches.length === 1 ? matches[0] : null;
}

async function bayAddresses(query, number, city, signal) {
  const params = new URLSearchParams({
    bbox: "-123.55,36.88,-121.19,38.88", lang: "en", limit: number ? 100 : 30
  });
  if (number) {
    params.set("housenumber",number);
    if (city) params.set("city",city);
  } else {
    params.set("q",query.replace(/^aeropuerto(?: de)?\s+(.+)$/i,"$1 airport")
      .replace(/^centro comercial\b/i,"mall").replace(/^estación\b/i,"station"));
  }
  const endpoint = number ? "https://photon.komoot.io/structured" : "https://photon.komoot.io/api/";
  const features = await fetchFeatures(endpoint,params,signal);
  const cities = new Set(), first = [], more = [];
  for (const {properties:p,geometry} of features) {
    const county = p.county?.replace(/ County$/i,"");
    if (county && !bayCounties.has(county)) continue;
    if (number && (String(p.housenumber) !== number || !p.street)) continue;
    const street = [p.housenumber,p.street].filter(Boolean).join(" ");
    const region = [p.state,/^9\d{4}$/.test(p.postcode) ? p.postcode : ""].filter(Boolean).join(" ");
    const place = p.city || p.locality || county;
    if (city && ![p.city,p.locality].some(name => name && cityNames.compare(name,city) === 0)) continue;
    const address = [...new Set([p.name,street,place,region].filter(Boolean))].join(", ");
    // Para números repetidos, mostrar una opción por ciudad antes de repetir ciudad.
    const result = {address,coords:geometry.coordinates,name:p.name,city:place};
    if (number && cities.has(place)) more.push(result);
    else first.push(result);
    cities.add(place);
  }
  return [...new Map([...first,...more].map(item => [item.address,item])).values()];
}

const recentSuggestions = new Map();
async function findAddresses(query, signal) {
  if (recentSuggestions.has(query)) return recentSuggestions.get(query);
  const local = localPlaces(query);
  if (exactPlace(query,local)) return local;
  let remote;
  try {
    remote = await lookupAddresses(query,signal);
  } catch (error) {
    if (local.length && !signal.aborted) return local;
    throw error;
  }
  const exact = exactPlace(query,remote);
  if (exact) remote = [exact,...remote.filter(p => p !== exact)];
  const results = [...local,...remote.filter(p => !local.some(l =>
    p.name && normalizePlace(l.name) === normalizePlace(p.name) &&
    Math.hypot(l.coords[0]-p.coords[0],l.coords[1]-p.coords[1]) < 0.005))].slice(0,10);
  if (!signal.aborted && results.length) {
    if (recentSuggestions.size >= 30) recentSuggestions.delete(recentSuggestions.keys().next().value);
    recentSuggestions.set(query,results);
  }
  return results;
}

async function lookupAddresses(query, signal) {
  const match = query.match(/^(\d+)(?:\s*,\s*([^,]+))?$/);
  const number = match?.[1], city = match?.[2]?.trim();
  const regional = bayAddresses(query,number,city,signal);
  if (!number || city) return (await regional).slice(0,10);
  const [bay,local] = await Promise.allSettled([regional,sanJoseAddresses(number,signal)]);
  if (bay.status === "rejected" && local.status === "rejected") throw bay.reason;
  const nearby = local.value || [];
  return [...new Set([...nearby.slice(0,1), ...(bay.value || []), ...nearby.slice(1)])].slice(0,10);
}

function attachSuggestions(field,onBaseChange) {
  const suggestionText = text => onBaseChange ? text : tr(text);
  const list = document.createElement("div");
  list.className = "suggestions";
  list.id = field.id + "-results";
  list.hidden = true;
  list.setAttribute("role","listbox");
  list.setAttribute("aria-label",suggestionText("Direcciones sugeridas"));
  window.addEventListener("riderlanguage",()=>list.setAttribute("aria-label",suggestionText("Direcciones sugeridas")));
  field.after(list);
  field.setAttribute("role","combobox");
  field.setAttribute("aria-autocomplete","list");
  field.setAttribute("aria-controls",list.id);
  field.setAttribute("aria-expanded","false");
  let timer, request, selected = -1, suggestions = [];

  function close() {
    clearTimeout(timer);
    request?.abort();
    suggestions = [];
    selected = -1;
    list.hidden = true;
    list.replaceChildren();
    field.setAttribute("aria-expanded","false");
    field.removeAttribute("aria-activedescendant");
  }

  function choose(result) {
    if (onBaseChange) {
      field.value = result.address;
      close();
      onBaseChange(result);
      return;
    }
    if (field.id === "origin" && !result.gps) clearLocation();
    field.value = result.address;
    chosen[field.id] = result;
    close();
    updateRoute();
  }

  if (field.id === "origin") {
    get("locate").addEventListener("click", () => locatePassenger(choose));
    field.addEventListener("input", clearLocation);
    form.addEventListener("reset", clearLocation);
  }

  function show(results, message) {
    suggestions = results;
    selected = -1;
    field.removeAttribute("aria-activedescendant");
    list.replaceChildren();
    if (!results.length) {
      const status = document.createElement("div");
      status.setAttribute("role","status");
      status.textContent = message;
      list.append(status);
    }
    results.forEach((result,index) => {
      const item = document.createElement("div");
      item.id = list.id + "-" + index;
      item.setAttribute("role","option");
      item.setAttribute("aria-selected","false");
      if (result.name && result.address.startsWith(result.name)) {
        const title = document.createElement("b");
        title.textContent = result.address.split(",")[0];
        const location = document.createElement("small");
        location.textContent = result.address.split(", ").slice(1).join(", ");
        item.append(title,location);
      } else item.textContent = result.address;
      item.addEventListener("click", () => choose(result));
      list.append(item);
    });
    list.hidden = false;
    field.setAttribute("aria-expanded","true");
  }

  function search() {
    close();
    const query = field.value.trim();
    if (!query || (query.length < 2 && !/^\d$/.test(query))) return;
    const instant = recentSuggestions.get(query) || localPlaces(query);
    if (instant.length) show(instant);
    if (recentSuggestions.has(query) || exactPlace(query,instant)) return;
    timer = setTimeout(async () => {
      const controller = new AbortController();
      request = controller;
      if (!instant.length) show([], suggestionText("Buscando lugares y direcciones…"));
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const results = await findAddresses(query,controller.signal);
        if (!controller.signal.aborted && selected < 0) show(results,suggestionText("Sin coincidencias. Añade la ciudad o la calle."));
      } catch {
        if (request === controller && !list.hidden && !instant.length) {
          show([], suggestionText("No hay sugerencias disponibles. Puedes escribir la dirección completa."));
        }
      } finally {
        clearTimeout(timeout);
      }
    }, 400);
  }

  list.addEventListener("mousedown", event => event.preventDefault());
  field.addEventListener("blur",() => {
    const match = exactPlace(field.value,suggestions);
    if (match) choose(match);
    else close();
  });
  field.addEventListener("input",() => {
    if (onBaseChange) {
      onBaseChange(null);
      search();
      return;
    }
    delete chosen[field.id];
    updateRoute();
    search();
  });
  field.addEventListener("focus",() => {
    if (!chosen[field.id]) search();
  });
  field.addEventListener("keydown",event => {
    if (event.key === "Escape") return close();
    const options = list.querySelectorAll('[role="option"]');
    if (!options.length) return;
    if (event.key === "Enter") {
      event.preventDefault();
      options[Math.max(0,selected)].click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      options[selected]?.setAttribute("aria-selected","false");
      selected = event.key === "ArrowDown" ? (selected + 1) % options.length
        : selected <= 0 ? options.length - 1 : selected - 1;
      const item = options[selected];
      item.setAttribute("aria-selected","true");
      field.setAttribute("aria-activedescendant",item.id);
      item.scrollIntoView({block:"nearest"});
    }
  });
}

let locating = null;
const pickupLink = gps => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(gps);

// Guardar el punto en la misma columna que el origen permite recuperarlo al editar.
function readOrigin(address) {
  const match = address.match(/^(.+) \[GPS: (-?\d{1,2}\.\d{6}),(-?\d{1,3}\.\d{6})\]$/);
  if (!match || Math.abs(+match[2]) > 90 || Math.abs(+match[3]) > 180) return {address};
  return {address:match[1], gps:match[2]+","+match[3], coords:[+match[3],+match[2]]};
}

let locationDescription,routeDescription;
function locationStatus(message, gps, error = false) {
  locationDescription = typeof message === "function" ? message : null;
  get("geo-status").textContent = locationDescription ? locationDescription() : message;
  get("geo-status").toggleAttribute("data-error",error);
  get("origin-tip").hidden = !!message;
  const map = get("geo-map");
  map.hidden = !gps;
  if (gps) map.href = pickupLink(gps);
  else map.removeAttribute("href");
}

function clearLocation() {
  locating?.abort();
  locating = null;
  get("locate").removeAttribute("aria-busy");
  locationStatus("");
}

async function locatePassenger(choose) {
  if (saving) return;
  if (locating) {
    clearLocation();
    if (chosen.origin?.gps) locationStatus(tr("Se conserva el punto anterior."),chosen.origin.gps);
    return;
  }
  const request = new AbortController();
  locating = request;
  get("locate").setAttribute("aria-busy","true");
  locationStatus(tr("Buscando tu ubicación… Vuelve a pulsar para cancelar."));
  try {
    if (!navigator.geolocation) throw new Error();
    const {coords} = await new Promise((resolve,reject) =>
      navigator.geolocation.getCurrentPosition(resolve,reject,
        {enableHighAccuracy:true,timeout:15000,maximumAge:0}));
    if (locating !== request) return;
    const lat = coords.latitude.toFixed(6), lon = coords.longitude.toFixed(6);
    const gps = lat + "," + lon;
    if (coords.accuracy > 150) {
      locationStatus(tr("La ubicación es poco precisa. Activa la ubicación precisa y vuelve a intentar o escribe la dirección."),chosen.origin?.gps,true);
      return;
    }
    locationStatus(tr("Buscando la dirección del punto de recogida…"));
    const timer = setTimeout(() => request.abort(),4500);
    let address;
    try {
      const params = new URLSearchParams({lat,lon,lang:"en",limit:5,radius:0.08});
      const results = await fetchFeatures("https://photon.komoot.io/reverse",params,request.signal);
      for (const {properties:p,geometry} of results) {
        const [x,y] = geometry.coordinates;
        const meters = 111320 * Math.hypot((x-lon)*Math.cos(lat*Math.PI/180),y-lat);
        if (meters > 65 || !p.street) continue;
        const street = [p.housenumber,p.street].filter(Boolean).join(" ");
        address = [street,p.city || p.locality,p.state].filter(Boolean).join(", ").slice(0,160);
        break;
      }
    } catch {
      // La ruta puede calcularse sin una dirección postal.
    } finally {
      clearTimeout(timer);
    }
    if (locating !== request) return;
    choose({address:address || gps,coords:[+lon,+lat],gps});
    const accuracy = Math.ceil(coords.accuracy);
    locationStatus(() => (address ? tr("Dirección aproximada.") : tr("Usaremos las coordenadas.")) +
      tr(" Precisión de ±") + accuracy + tr(" m. Revisa el punto que recibirá Freddy al reservar."),gps);
  } catch (error) {
    if (locating !== request) return;
    const message = error.code === 1 ? tr("Permite el acceso a la ubicación en tu navegador o escribe el origen.") :
      tr("No pudimos ubicarte. Comprueba el GPS y vuelve a intentar o escribe el origen.");
    locationStatus(message,chosen.origin?.gps,true);
  } finally {
    if (locating === request) {
      locating = null;
      get("locate").removeAttribute("aria-busy");
    }
  }
}
const distance = get("miles");
const routeStatus = get("route-status");
let routeTimer, routeRequest;

async function resolvePlace(id, signal) {
  const query = get(id).value.trim();
  if (chosen[id]?.address === query) return chosen[id];
  if (/^\d+(?:\s*,.*)?$/.test(query)) return null;
  const results = await findAddresses(query,signal);
  const normalized = normalizePlace;
  const exact = exactPlace(query,results);
  if (exact) return exact;
  const number = query.match(/^\d+\b/)?.[0];
  if (number) {
    const street = normalized(query.split(",")[0]).split(/\s+/).slice(1)
      .filter(word => !/^(n|s|e|w|st|rd|dr|ave|blvd|ct|ln|pl|pkwy|way)$/.test(word));
    return results.find(item => {
      const parts = normalized(item.address).split(/\s+/);
      return parts.includes(number) && street.length && street.every(word => parts.includes(word));
    });
  }
  return query.length >= 3 && results.length === 1 &&
    normalized(results[0].address).includes(normalized(query)) ? results[0] : null;
}

async function drivingMiles(coords, signal, allowZero=false) {
  const points = coords.map(point => point.map(n => n.toFixed(6)).join(",")).join(";");
  const response = await fetch("https://router.project-osrm.org/route/v1/driving/" + points + "?overview=false", {
    signal, referrerPolicy:"no-referrer"
  });
  if (!response.ok) throw new Error("Route unavailable");
  const data = await response.json();
  const meters = data.routes?.[0]?.distance;
  if (data.code !== "Ok" || !Number.isFinite(meters) || meters < 0 || (!allowZero && !meters)) throw new Error("Invalid route");
  return {miles:Math.max(allowZero?0:0.01,Math.round(meters / 1609.344 * 100) / 100),
    minutes:Math.ceil(data.routes[0].duration / 60) || 0};
}

async function readBase(signal) {
  const res = await fetch(projectUrl+"/rest/v1/pickup_base?id=eq.1&select=*",{
    signal,cache:"no-store",headers:{apikey:publishableKey}
  });
  if (!res.ok) throw new Error("base");
  const [base] = await res.json();
  if (!base?.version || !Number.isFinite(base.lon) || !Number.isFinite(base.lat)) throw new Error("base");
  return base;
}

get("retry-route").onclick = () => updateRoute();
function updateRoute() {
  routeDescription = null;
  clearTimeout(routeTimer);
  routeRequest?.abort();
  routeRequest = null;
  approach = null;
  get("retry-route").hidden = true;
  distance.value = "";
  routeMinutes = 0;
  distance.readOnly = true;
  distance.placeholder = tr("Automática");
  routeStatus.removeAttribute("data-error");
  refresh();
  const ids = activeIds();
  if (ids.some(id => !get(id).value.trim())) {
    routeStatus.textContent = tr("Completa todas las direcciones para calcular las millas por carretera.");
    return;
  }
  const confirmed = ids.every(id => chosen[id]?.address === get(id).value.trim());
  routeStatus.textContent = tr("Calculando la distancia por carretera…");
  const controller = new AbortController();
  routeRequest = controller;
  const {signal} = controller;
  async function calculate() {
    const timeout = setTimeout(() => controller.abort(),15000);
    try {
      const [base,points] = await Promise.all([readBase(signal),Promise.all(ids.map(id => resolvePlace(id,signal)))]);
      if (signal.aborted) throw new Error("Timeout");
      if (!points[0]) {
        routeStatus.textContent = tr("Selecciona el origen de la lista o usa tu ubicación para calcular la recogida.");
        return;
      }
      const start = [base.lon,base.lat];
      const pickup = start.join() === points[0].coords.join() ? {miles:0} :
        await drivingMiles([start,points[0].coords],signal,true);
      if (signal.aborted || routeRequest !== controller) return;
      // La tarifa fija se activa al instalar la misma regla en Supabase.
      approach = {miles:pickup.miles,label:base.label,version:base.version,shortFare:Number(base.short_fare_usd ?? 0)};
      if (points.some(point => !point)) {
        routeStatus.textContent = tr("Selecciona una dirección de la lista o ingresa las millas manualmente.");
        distance.readOnly = false;
        distance.placeholder = tr("Ej. 12.5");
        return;
      }
      if (points.some((point,i) => i && point.coords.join() === points[i-1].coords.join())) {
        routeStatus.textContent = tr("Dos direcciones consecutivas no pueden ser iguales.");
        return;
      }
      const {miles,minutes} = await drivingMiles(points.map(p => p.coords),signal);
      if (signal.aborted) throw new Error("Timeout");
      routeMinutes = minutes;
      distance.value = miles.toFixed(2);
      routeDescription = () => confirmed
        ? tr("Distancia estimada por carretera. La ruta puede variar.")
        : tr("Ruta estimada: ") + points.map(p => p.address).join(" → ") + tr(". Verifica las direcciones.");
      routeStatus.textContent = routeDescription();
      refresh();
    } catch {
      if (routeRequest !== controller) return;
      distance.readOnly = !approach;
      if (approach) distance.placeholder = tr("Ej. 12.5");
      get("retry-route").hidden = false;
      routeStatus.setAttribute("data-error","");
      routeStatus.textContent = approach ? tr("No se pudo calcular el viaje. Consulta Google Maps e ingresa solo las millas con pasajero.") :
        tr("No se pudo calcular la recogida. Comprueba la conexión y vuelve a intentarlo.");
    } finally {
      clearTimeout(timeout);
    }
  }
  if (confirmed) calculate();
  else routeTimer = setTimeout(calculate,1200);
}

window.addEventListener("pageshow",updateRoute);
addressIds.forEach(id => attachSuggestions(get(id)));

function setStopCount(count) {
  for (const n of [1,2]) {
    const id = "stop" + n;
    get("row" + n).open = n <= count;
    get(id).disabled = n > count;
    get(id).required = n <= count;
    if (n > count) {
      get(id).value = "";
      delete chosen[id];
    }
  }
}

setStopCount(get("row2").open ? 2 : get("row1").open ? 1 : 0);
for (const n of [1,2]) {
  const row = get("row" + n);
  const field = get("stop" + n);
  function syncStop() {
    // Ignore toggle events caused by restoring an existing reservation.
    if (row.open === !field.disabled) return;
    const opening = row.open;
    if (!opening && n === 1 && get("row2").open) {
      get("stop1").value = get("stop2").value;
      chosen.stop1 = chosen.stop2;
      setStopCount(1);
    } else {
      setStopCount(opening ? n : n - 1);
    }
    updateRoute();
    if (opening) field.focus();
  }
  row.addEventListener("toggle",syncStop);
  row.querySelector("summary").addEventListener("click",() => queueMicrotask(syncStop));
}

// Comprueba ambos horarios del Pacífico. En otoño se usa la primera
// aparición de una hora repetida y en primavera se rechazan horas inexistentes.
function pickupTime(day,time) {
  for (const offset of ["-07:00","-08:00"]) {
    const ms = Date.parse(day + "T" + time + offset);
    if (Number.isFinite(ms) && localClock.format(ms) === day + " " + time) return ms;
  }
  return null;
}

const projectRef = "xmjslfqodifaabpkvlth";
const projectUrl = "https://" + projectRef + ".supabase.co";
const authStorageKey = "rides-sj.auth." + projectRef;
const publishableKey = "sb_publishable_EEUnhE3p0MDDtMEz0C9aag_7IWuDI8p";
const storageKey = "rides-sj.trips.v1";
let client, saving = false, cloudReady = false, cloudTrips = [], revision = 0;
const syncStatus = get("sync-status");

function fromDatabase(row) {
  return {
    id:row.id, pickup:Date.parse(row.pickup_at), cloud:true,
    name:row.passenger_name, contact:row.passenger_phone, status:row.status, minutes:row.duration_minutes,
    places:[row.origin,row.destination,row.destination_1,row.destination_2]
      .filter(Boolean).map((address,i) => i ? {address} : readOrigin(address)),
    people:String(row.passengers), payment:row.payment, channel:row.channel,
    miles:String(row.miles), total:money.format(row.estimated_usd),
    pickupMiles:Number(row.pickup_miles || 0),baseVersion:row.base_version,baseLabel:row.pickup_label
  };
}

async function loadCloud() {
  if (!client || saving) return;
  const version = ++revision;
  try {
    const session = await client.auth.getSession();
    if (session.error) throw session.error;
    const user = session.data.session?.user;
    if (!user) {
      cloudTrips = [];
      showTrips();
      return;
    }
    const result = await client.from("reservations").select("*")
      .eq("user_id",user.id).gt("pickup_at",new Date().toISOString()).order("pickup_at");
    if (result.error) throw result.error;
    if (version !== revision) return;
    cloudTrips = result.data.map(fromDatabase);
    syncStatus.textContent = "";
    showTrips();
  } catch {
    if (version === revision) syncStatus.textContent = tr("No se pudieron actualizar las reservas. Revisa tu conexión.");
  }
}

async function writeCloud(trip,action) {
  saving = true;
  revision++;
  form.inert = true;
  get("trips").inert = true;
  syncStatus.textContent = tr("Guardando en Supabase…");
  try {
    const session = await client.auth.getSession();
    if (session.error) throw session.error;
    if (!session.data.session) {
      if (action !== "insert") throw new Error("session");
      const auth = await client.auth.signInAnonymously();
      if (auth.error || !auth.data.session) throw new Error("auth");
    }
    const [origin,destination,destination_1=null,destination_2=null] = trip.places.map(p=>
      p.gps ? p.address + " [GPS: " + p.gps + "]" : p.address);
    const fields = {origin,destination,destination_1,destination_2,passengers:Number(trip.people),
      miles:Number(trip.miles),payment:trip.payment,channel:trip.channel};
    if (trip.baseVersion) Object.assign(fields,{pickup_miles:trip.pickupMiles,base_version:trip.baseVersion});
    if (!agendaReady && action !== "delete") {
      const check = await client.rpc("is_rides_manager");
      if (check.error && check.error.code !== "PGRST202") throw check.error;
      agendaReady = !check.error;
    }
    if (agendaReady) Object.assign(fields,{passenger_name:trip.name,passenger_phone:trip.contact,duration_minutes:trip.minutes});
    const table = client.from("reservations");
    let query;
    if (action === "insert") query = table.insert({...fields,pickup_at:new Date(trip.pickup).toISOString()});
    else if (action === "update") query = table.update(fields).eq("id",trip.id);
    else query = table.delete().eq("id",trip.id);
    const {data,error} = await query.select("*").single();
    if (error || !data) throw error || new Error("missing");
    cloudTrips = cloudTrips.filter(t => t.id !== data.id);
    if (action !== "delete") {
      Object.assign(trip,fromDatabase(data),{places:trip.places,name:trip.name,contact:trip.contact});
      cloudTrips.push(trip);
    }
    syncStatus.textContent = action === "delete" ? tr("Reserva eliminada de Supabase.") : tr("Solicitud guardada en Supabase.");
    showTrips();
    return true;
  } catch (error) {
    if (error.message === "rides_base_changed") updateRoute();
    syncStatus.textContent = error.message === "rides_base_changed"
      ? tr("Cambió la base de recogida. Revisa la nueva tarifa antes de enviar.")
      : error.message === "rides_unavailable"
      ? tr("El viaje coincide con un horario no disponible. Elige otra fecha u hora.")
      : action === "delete"
      ? tr("No se confirmó la cancelación. Verifica si faltan más de 30 minutos.")
      : tr("No se confirmó el guardado. Revisa tus reservas antes de volver a intentarlo.");
    alert(syncStatus.textContent);
    return false;
  } finally {
    saving = false;
    form.inert = false;
    get("trips").inert = false;
  }
}

let agendaReady = false;
async function connectDatabase() {
  if (!publishableKey.startsWith("sb_publishable_")) return;
  try {
    const options = {headers:{apikey:publishableKey},signal:AbortSignal.timeout(8000)};
    const settings = await fetch(projectUrl+"/auth/v1/settings",options);
    if (!settings.ok || !(await settings.json()).external?.anonymous_users) return;
    const check = await fetch(projectUrl+"/rest/v1/reservations?select=id&limit=0",options);
    // La tabla debe estar protegida contra lecturas sin sesión.
    if (![401,403].includes(check.status) || (await check.json()).code !== "42501") return;
    await new Promise((resolve,reject) => {
      const sdk = document.createElement("script");
      sdk.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js";
      sdk.integrity = "sha384-TcHRA3zBbn+Lexh5n+Oil4guNPOS3rjNDpGRAN46u/s/mB2IZ50ceC6TYDU2yvgK";
      sdk.crossOrigin = "anonymous";
      sdk.onload = resolve;
      sdk.onerror = reject;
      document.head.append(sdk);
    });
    client = window.supabase.createClient(projectUrl,publishableKey,{
      auth:{detectSessionInUrl:false,storageKey:authStorageKey}
    });
    cloudReady = true;
    await loadCloud();
    window.addEventListener("focus",loadCloud);
    setInterval(() => {
      if (cloudTrips.length && !document.hidden && !document.querySelector("main").hidden) loadCloud();
    },30000);
    window.addEventListener("storage",event => {
      if (event.key === authStorageKey) loadCloud();
    });
  } catch {
    syncStatus.textContent = tr("Sin conexión a Supabase. Las nuevas solicitudes solo se guardarán en este navegador.");
  }
}
const canCancel = trip => trip.pickup - Date.now() > 30 * 60 * 1000;
let sessionTrips = [];
let memoryOnly = false;
function localTrips() {
  if (!memoryOnly) {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(data)) sessionTrips = data;
    } catch { memoryOnly = true; }
  }
  return sessionTrips.filter(t => t.pickup > Date.now()).sort((a,b) => a.pickup-b.pickup);
}

function readTrips() {
  return [...localTrips(), ...cloudTrips.filter(t => t.pickup > Date.now())]
    .sort((a,b) => a.pickup-b.pickup);
}

function saveTrips(trips) {
  if (!memoryOnly) {
    try { localStorage.setItem(storageKey, JSON.stringify(trips)); }
    catch { memoryOnly = true; }
  }
  if (memoryOnly && !confirm(tr("No se puede guardar de forma permanente. ¿Continuar solo en esta pestaña hasta recargar?"))) return false;
  sessionTrips = trips;
  showTrips();
  return true;
}

function resetBooking(trip = null) {
  form.reset();
  editingId = trip?.id || null;
  get("previous-payment").hidden = trip?.payment !== "Transferencia";
  get("editing").hidden = !trip;
  get("date").readOnly = get("time").readOnly = !!trip;
  for (const id of addressIds) delete chosen[id];
  setStopCount(trip ? trip.places.length - 2 : 0);
  if (trip) {
    get("passenger").value = trip.name || "";
    get("contact").value = trip.contact || "";
    const [day,time] = localClock.format(trip.pickup).split(" ");
    get("date").value = day;
    get("time").value = time;
    get("people").value = trip.people;
    for (const method of form.elements.payment) method.checked = method.value === trip.payment;
    activeIds().forEach((id,i) => {
      const place = trip.places[i];
      get(id).value = place.address;
      if (place.coords) chosen[id] = place;
      if (id === "origin" && place.gps) locationStatus(tr("Revisa tu punto de recogida guardado."),place.gps);
    });
  }
  bookingLabels();
  updateRoute();
}
function bookingLabels() {
  for (const button of form.querySelectorAll("button[value]")) {
    button.lastChild.textContent = (editingId ? tr("Enviar cambios") : tr("Reservar")) + tr(" por ") + (button.value === "sms" ? "SMS" : "WhatsApp");
  }
}
get("discard").onclick = () => resetBooking();

function tripDate(trip,lang=riderLanguage) {
  if (lang==="en") return new Intl.DateTimeFormat("en-US",{
    timeZone:"America/Los_Angeles",dateStyle:"medium",timeStyle:"short"
  }).format(trip.pickup)+" (San Jose)";
  const [day,time] = localClock.format(trip.pickup).split(" ");
  return day.split("-").reverse().join("/") + " · " + time + " (San José)";
}

async function cancelTrip(id) {
  if (saving) return;
  const trip = readTrips().find(t => t.id === id);
  if (!trip || !canCancel(trip)) return showTrips();
  const channel = trip.channel === "sms" ? "SMS" : "WhatsApp";
  if (!confirm(tr("¿Eliminar la reserva #") + id + tr(" del ") + tripDate(trip) +
    tr("? Envía el mensaje por ") + channel + tr(" para avisar a Freddy."))) return;
  const trips = readTrips();
  const current = trips.find(t => t.id === id);
  if (!current || !canCancel(current)) {
    showTrips();
    return alert(tr("El plazo para cancelar ya terminó."));
  }
  if (current.cloud) {
    if (!await writeCloud(current,"delete")) return;
  } else if (!saveTrips(localTrips().filter(t => t.id !== id))) return;
  if (editingId === id) resetBooking();
  openMessage(current.channel,tr("Hola Freddy, quiero cancelar la reserva #") + id + tr(" del ") +
    tripDate(current) + tr(". ¿Me confirmas la cancelación?"));
}

let cutoffTimer;
function showTrips() {
  clearTimeout(cutoffTimer);
  const trips = readTrips();
  get("manage").hidden = get("reservations").hidden = trips.length === 0;
  get("trips").replaceChildren();
  let next = Infinity;
  for (const trip of trips) {
    const row = document.createElement("article");
    const title = document.createElement("b");
    title.textContent = tripDate(trip) + " · " + trip.total + " · #" + trip.id +
      (trip.status ? " · " + tr(statusText[trip.status]) : "") +
      (!trip.cloud ? tr(" · Solo en este navegador") : "");
    const route = document.createElement("p");
    route.textContent = trip.places.map(p => p.address).join(" → ");
    const actions = document.createElement("div");
    actions.className = "actions";
    const edit = document.createElement("button");
    edit.textContent = tr("Editar direcciones");
    edit.onclick = () => {
      resetBooking(trip);
      form.scrollIntoView({block:"start"});
      get("origin").focus({preventScroll:true});
    };
    const cancel = document.createElement("button");
    cancel.textContent = tr("Cancelar reserva");
    cancel.disabled = !canCancel(trip);
    cancel.onclick = () => cancelTrip(trip.id);
    const note = document.createElement("small");
    note.textContent = cancel.disabled ? tr("Quedan 30 minutos o menos. Ya no se puede cancelar.")
      : tr("Puedes cancelar si faltan más de 30 minutos.");
    next = Math.min(next,trip.pickup - (cancel.disabled ? 0 : 1800000));
    if (trip.status === "rejected") note.textContent = tr("Freddy no pudo aceptar este viaje.");
    else {
      actions.append(edit,cancel);
      if (trip.status === "accepted") note.textContent += tr(" Si editas el viaje, Freddy deberá aceptarlo de nuevo.");
    }
    row.append(title,route,actions,note);
    get("trips").append(row);
  }
  if (trips.length) cutoffTimer = setTimeout(showTrips, Math.min(2147483647,Math.max(1,next-Date.now())));
}
window.addEventListener("storage",showTrips);
window.addEventListener("pageshow",showTrips);
window.addEventListener("focus",showTrips);
showTrips();
const databaseReady = connectDatabase().finally(() => {
  get("storage-info").hidden = cloudReady || !!syncStatus.textContent;
});

function passengerLanguage() {
  bookingLabels();
  if (locationDescription) get("geo-status").textContent = locationDescription();
  if (routeDescription) routeStatus.textContent = routeDescription();
  setTheme(document.documentElement.classList.contains("dark"));
  distance.placeholder=tr(distance.readOnly ? "Automática" : "Ej. 12.5");
  // Cambia solo avisos generados por la aplicación, sin tocar direcciones ni reseñas.
  for (const id of ["route-status","geo-status","storage-info","sync-status","review-result","reviews-list"]) {
    const element=get(id);
    if (element.children.length) continue;
    const value=element.textContent;
    for (const [es,en] of translations) {
      if (value===es || value===en) {
        element.textContent=tr(es);
        break;
      }
    }
  }
  refresh();
  showTrips();
}
window.addEventListener("riderlanguage",passengerLanguage);
window.addEventListener("hashchange",()=>setTheme(document.documentElement.classList.contains("dark")));
passengerLanguage();

// Las opiniones públicas se cargan sin crear una sesión para el visitante.
(() => {
  const editor = get("review-form"), select = get("review-trip"), feedback = get("feedback");
  const list = get("reviews-list"), result = get("review-result");
  let publicReviews;
  let page = 0, version = 0, posting = false;
  const countLabel = n => n===1 ? tr("1 reseña") : n+tr(" reseñas");

  function paintStars(value) {
    for (const label of get("star-picker").children) {
      label.classList.toggle("lit",Number(label.firstChild.value)<=value);
    }
    get("rating-caption").textContent = value ? value+tr(" de 5 estrellas") : tr("Selecciona de 1 a 5 estrellas.");
  }
  for (let i=1;i<=5;i++) {
    const label=document.createElement("label"), radio=document.createElement("input");
    radio.type="radio";
    radio.name="rating";
    radio.value=i;
    radio.required=true;
    radio.setAttribute("aria-label",i===1?tr("1 estrella"):i+tr(" estrellas"));
    radio.onchange=()=>paintStars(i);
    label.append(radio,"★");
    get("star-picker").append(label);
  }
  function resetReview() {
    feedback.value="";
    for (const radio of editor.querySelectorAll("input")) radio.checked=false;
    paintStars(0);
  }
  select.onchange=()=>{resetReview();result.textContent="";};

  function showPublic(data) {
    publicReviews = data;
    const formatMonth = new Intl.DateTimeFormat(riderLanguage,{month:"long",year:"numeric",timeZone:"UTC"});
    list.replaceChildren();
    const total=Number(data.total);
    get("score").hidden=!total;
    get("review-pages").hidden=total<=6;
    if (!total) {
      get("rating-link").textContent=tr("Reseñas de pasajeros");
      list.textContent=tr("Aún no hay reseñas publicadas.");
      return;
    }
    const average=Number(data.average);
    get("rating-link").textContent=average.toFixed(1)+tr(" de 5 · ")+countLabel(total);
    get("average").textContent=average.toFixed(1);
    get("avg-stars").style.setProperty("--fill",average*20+"%");
    get("review-count").textContent=countLabel(total);
    for (const item of data.items) {
      const card=document.createElement("article");
      const stars=document.createElement("span"), text=document.createElement("p"), by=document.createElement("small");
      stars.className="stars";
      stars.style.setProperty("--fill",item.stars*20+"%");
      stars.textContent="★★★★★";
      stars.setAttribute("role","img");
      stars.setAttribute("aria-label",item.stars+tr(" de 5 estrellas"));
      text.textContent=item.feedback;
      by.textContent=tr("Viaje verificado · ")+formatMonth.format(new Date(item.month+"T00:00:00Z"));
      card.append(stars,text,by);
      list.append(card);
    }
    get("review-page").textContent=(page+1)+" / "+Math.ceil(total/6);
    get("reviews-prev").disabled=page===0;
    get("reviews-next").disabled=(page+1)*6>=total;
  }
  async function loadReviews(target=page) {
    if (posting || document.querySelector("main").hidden) return;
    const current=++version;
    try {
      const response=await fetch(projectUrl+"/rest/v1/rpc/ride_reviews",{
        method:"POST",headers:{apikey:publishableKey,"Content-Type":"application/json"},
        body:JSON.stringify({page_number:target}),signal:AbortSignal.timeout(10000)
      });
      if (response.status===404 && current===version) {
        document.querySelector(".rating-link").hidden=true;
        get("resenas").hidden=location.hash!=="#resenas";
        list.textContent=tr("Las reseñas aún no están disponibles.");
        return;
      }
      if (!response.ok) throw new Error();
      const data=await response.json();
      if (current!==version) return;
      document.querySelector(".rating-link").hidden=false;
      get("resenas").hidden=false;
      page=target;
      showPublic(data);
    } catch {
      if (current===version && !list.children.length) list.textContent=tr("No se pudieron cargar las reseñas. Vuelve a intentarlo más tarde.");
    }
    await databaseReady;
    if (!client || current!==version) return;
    try {
      const session=await client.auth.getSession();
      const {data,error}=session.data.session ? await client.rpc("trips_to_review") : {data:[]};
      if (current!==version) return;
      if (error || !Array.isArray(data)) throw new Error();
      const previous=select.value;
      select.replaceChildren();
      for (const trip of data) {
        const date=tripDate({pickup:Date.parse(trip.pickup_at)});
        const option=new Option(date+" · #"+trip.trip_id.slice(0,8),trip.trip_id);
        option.dataset.pickup=trip.pickup_at;
        select.add(option);
      }
      if (data.some(t=>t.trip_id===previous)) select.value=previous;
      else if (previous) resetReview();
      editor.hidden=get("rate-now").hidden=!data.length;
      get("review-hint").hidden=!!data.length || !!result.textContent;
    } catch {
      if (current===version) result.textContent=tr("No pudimos consultar tus viajes. Comprueba la conexión.");
    }
  }
  editor.onsubmit=async event=>{
    event.preventDefault();
    if (posting || !client || !select.value) return;
    if (!feedback.value.trim()) {result.textContent=tr("Escribe un comentario antes de publicar.");feedback.focus();return;}
    const args={trip_id:select.value,rating:Number(editor.elements.rating.value),comment_text:feedback.value.trim()};
    posting=true;
    version++;
    editor.inert=true;
    result.textContent=tr("Publicando…");
    try {
      const {error}=await client.rpc("review_trip",args);
      if (error && error.code!=="23505") throw error;
      result.textContent=error?tr("Este viaje ya tiene una reseña."):tr("¡Gracias! Tu reseña ya está publicada.");
      editor.hidden=get("rate-now").hidden=true;
      resetReview();
      page=0;
    } catch {
      result.textContent=tr("No se pudo confirmar la publicación. Revisa tu conexión y el viaje seleccionado.");
    } finally {
      editor.inert=false;
      posting=false;
      await loadReviews();
    }
  };
  function reviewLanguage() {
    for (const radio of editor.querySelectorAll("[name=rating]")) {
      radio.setAttribute("aria-label",radio.value==="1"?tr("1 estrella"):radio.value+tr(" estrellas"));
    }
    for (const option of select.options) {
      option.text=tripDate({pickup:Date.parse(option.dataset.pickup)})+" · #"+option.value.slice(0,8);
    }
    paintStars(Number(editor.elements.rating.value));
    if (publicReviews) showPublic(publicReviews);
    else get("rating-link").textContent=tr("Reseñas de pasajeros");
  }
  window.addEventListener("riderlanguage",reviewLanguage);
  reviewLanguage();
  get("reviews-prev").onclick=()=>loadReviews(Math.max(0,page-1));
  get("reviews-next").onclick=()=>loadReviews(page+1);
  window.addEventListener("focus",()=>loadReviews());
  window.addEventListener("hashchange",()=>{if (location.hash==="#resenas") loadReviews()});
  setInterval(()=>{if (!document.hidden && !editor.contains(document.activeElement) &&
    (cloudTrips.length || location.hash==="#resenas")) loadReviews()},60000);
  loadReviews();
})();
