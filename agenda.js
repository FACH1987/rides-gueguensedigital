// La autorización real la comprueban las políticas de Supabase en cada operación.
(() => {
  const main = document.querySelector("main");
  const message = get("admin-message");
  const dayOf = date => localClock.format(new Date(date)).slice(0,10);
  const today = () => dayOf(Date.now());
  let month = today().slice(0,7), day = "", rows = [], admin, generation = 0;
  let blocks = [], loaded = false, refreshing = false, lastDay = "", timer;
  const unseen = new Set();
  const alerts = get("alerts");
  const reply = get("reply-language");
  reply.onchange = () => render();
  let currentBase, selectedBase;
  const baseInput = get("base-search");
  function selectBase(place) {
    selectedBase = place;
    get("save-base").disabled = !place || !currentBase;
    get("base-note").textContent = place ? "Pulsa Guardar base para aplicar el cambio." : "Selecciona una sugerencia.";
  }
  attachSuggestions(baseInput,selectBase);
  get("default-base").onclick = () => {
    const place = landmarks.find(p=>p.address.startsWith("San Pedro Square Market,"));
    baseInput.value = place.address;
    selectBase(place);
  };
  async function loadBase() {
    const session = admin;
    try {
      const base = await readBase(AbortSignal.timeout(8000));
      if (session !== admin) return;
      currentBase = base;
      get("active-base").textContent = "Base actual: " + base.label;
      get("save-base").disabled = !selectedBase;
    } catch {
      if (session !== admin) return;
      currentBase = null;
      get("save-base").disabled = true;
      get("active-base").textContent = "No se pudo consultar la base. Pulsa Actualizar.";
    }
  }
  get("base-form").onsubmit = async event => {
    event.preventDefault();
    const place = selectedBase, session = admin;
    if (!session || !currentBase || !place || place.address !== baseInput.value) return;
    const [lon,lat] = place.coords;
    if (!confirm("¿Usar como base pública para las próximas cotizaciones?\n"+place.address)) return;
    get("base-form").inert = true;
    try {
      const {data,error} = await session.from("pickup_base")
        .update({label:place.address,lon,lat,version:crypto.randomUUID()})
        .eq("id",1).eq("version",currentBase.version).select("label,lon,lat,version").single();
      if (session !== admin) return;
      if (error || !data) throw new Error();
      currentBase = data;
      get("active-base").textContent = "Base actual: "+data.label;
      baseInput.value = "";
      selectedBase = null;
      get("save-base").disabled = true;
      get("base-note").textContent = "Base guardada. Las reservas existentes mantienen su total.";
      updateRoute();
    } catch {
      if (session === admin) {
        get("base-note").textContent = "No se guardó el cambio. Revisa la base actual e inténtalo de nuevo.";
        await loadBase();
      }
    } finally { get("base-form").inert = false; }
  };
  const squareKey = "rides-sj.square-app";
  const validSquareId = id => /^sq0idp-[A-Za-z0-9_-]{10,90}$/.test(id);
  let squareId = "";
  try {
    const saved = localStorage.getItem(squareKey);
    if (validSquareId(saved)) squareId = saved;
  } catch {}
  function squareStatus() {
    get("square-id").value = squareId;
    get("forget-square").hidden = !squareId;
    get("square-status").textContent = squareId
      ? "ID guardado. Abre la agenda en Android para cobrar viajes completados con tarjeta."
      : "Sin configurar. Puedes cobrar directamente en Square y registrar el pago aquí.";
  }
  squareStatus();
  function saveSquare(id) {
    try {
      if (id) localStorage.setItem(squareKey,id);
      else localStorage.removeItem(squareKey);
    } catch {
      get("square-status").textContent = "Este navegador no permite guardar la configuración.";
      return;
    }
    squareId = id;
    squareStatus();
    render();
  }
  get("square-form").onsubmit = event => {
    event.preventDefault();
    const id = get("square-id").value.trim();
    if (validSquareId(id)) return saveSquare(id);
    get("square-id").value = "";
    get("square-status").textContent = "Usa el Application ID de producción que comienza con sq0idp-.";
  };
  get("forget-square").onclick = () => saveSquare("");

  function squareCharge(ride,total) {
    const cents = Math.round(Number(ride.estimated_usd)*100);
    if (!squareId || !/Android/i.test(navigator.userAgent) ||
        !Number.isSafeInteger(cents) || cents <= 0 || cents > 2147483647) return null;
    const charge = node("a","Cobrar "+total+" con Square","route-link square-charge");
    const intent = [
      "intent:#Intent","action=com.squareup.pos.action.CHARGE","package=com.squareup",
      "S.com.squareup.pos.WEB_CALLBACK_URI=https://rides.gueguensedigital.com/square.html",
      "S.com.squareup.pos.CLIENT_ID="+squareId,"S.com.squareup.pos.API_VERSION=v2.0",
      "i.com.squareup.pos.TOTAL_AMOUNT="+cents,"S.com.squareup.pos.CURRENCY_CODE=USD",
      "S.com.squareup.pos.TENDER_TYPES=com.squareup.pos.TENDER_CARD","end"
    ].join(";");
    charge.href = intent;
    charge.onclick = event => {
      if (!confirm("¿Abrir Square por "+total+"? Comprueba que el viaje siga sin cobrar y revisa el importe antes de acercar la tarjeta.")) event.preventDefault();
    };
    return charge;
  }
  let notify = false;
  try {notify = localStorage.getItem("rides-sj.notify")==="yes" && window.Notification?.permission==="granted";} catch {}
  function alertLabel() {
    alerts.textContent = notify ? "Silenciar avisos" : "Activar avisos";
    alerts.setAttribute("aria-pressed",String(notify));
  }
  alertLabel();
  alerts.onclick = async () => {
    try {
      notify = !notify && "Notification" in window && await Notification.requestPermission()==="granted";
      if (notify && "serviceWorker" in navigator) await navigator.serviceWorker.register("./avisos.js");
      localStorage.setItem("rides-sj.notify",notify?"yes":"no");
    } catch {notify = false;}
    alertLabel();
    get("alert-help").textContent = notify ?
      "Avisos del navegador activos mientras mantengas abierta la agenda." :
      "Los avisos aparecerán dentro del panel. Para recibirlos fuera de la pestaña, permite las notificaciones en tu navegador.";
  };
  async function announce(count,lost=false) {
    const title = lost ? (count===1 ? "Nuevo reporte de objeto perdido" : count+" nuevos reportes de objetos perdidos") :
      (count===1 ? "Nueva reserva" : count+" reservas nuevas");
    if (!notify || !window.Notification || Notification.permission!=="granted") return;
    const options = {body:"Abre la agenda de Rides SJ para revisar las solicitudes.",tag:lost?"rides-lost":"rides-sj"};
    try {
      const registration = await navigator.serviceWorker?.getRegistration("./avisos.js");
      if (registration?.active) await registration.showNotification(title,options);
      else {
        const notice = new Notification(title,options);
        notice.onclick = () => {window.focus();notice.close()};
      }
    } catch {get("alert-help").textContent="Este navegador solo permite los avisos dentro de la agenda.";}
  }
  function showNotice() {
    get("new-rides").hidden = !unseen.size;
    get("new-rides").textContent = (unseen.size===1?"1 nueva solicitud":unseen.size+" nuevas solicitudes")+" · Ver pendientes";
  }
  get("new-rides").onclick = () => {
    day = "";
    get("state-filter").value = "pending";
    unseen.clear();
    showNotice();
    render();
    get("list-title").scrollIntoView({block:"start"});
  };
  const monthDate = offset => new Date(Date.UTC(+month.slice(0,4),+month.slice(5)-1+offset,1));
  function node(tag,text,style) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (style) el.className = style;
    return el;
  }
  function logout() {
    lostItems.clear();
    currentBase = selectedBase = null;
    baseInput.value = "";
    get("base-note").textContent = "";
    get("save-base").disabled = true;
    generation++;
    clearInterval(timer);
    loaded = refreshing = false;
    unseen.clear();
    showNotice();
    blocks = [];
    for (const id of ["blocks","charts","last-sync","block-note"]) get(id).replaceChildren();
    get("dashboard").inert = false;
    const previous = admin;
    admin = null;
    rows = [];
    for (const id of ["rides","days","earnings"]) get(id).replaceChildren();
    get("dashboard").hidden = get("signout").hidden = true;
    get("login").hidden = false;
    get("login").reset();
    message.textContent = "";
    previous?.auth.signOut({scope:"local"}).catch(()=>{});
  }
  function switchPage() {
    const active = location.hash === "#agenda";
    main.hidden = active;
    get("agenda").hidden = !active;
    if (!active && admin) logout();
    if (active) window.scrollTo(0,0);
  }
  window.addEventListener("hashchange",switchPage);
  window.addEventListener("pagehide",logout);
  switchPage();
  get("signout").onclick = logout;
  get("login").onsubmit = async event => {
    event.preventDefault();
    const submit = get("login").querySelector("button");
    submit.disabled = true;
    const version = ++generation;
    message.textContent = "Verificando acceso…";
    try {
      await databaseReady;
      if (version !== generation || get("agenda").hidden) return;
      if (!window.supabase) throw new Error("No se pudo conectar a Supabase.");
      admin = window.supabase.createClient(projectUrl,publishableKey,{auth:{
        detectSessionInUrl:false,persistSession:false,storageKey:"rides-sj.manager."+projectRef
      }});
      const login = await admin.auth.signInWithPassword({
        email:get("email").value.trim(),password:get("password").value
      });
      if (version !== generation) return;
      if (login.error) throw new Error("Revisa el correo y la contraseña.");
      const check = await admin.rpc("is_rides_manager");
      if (version !== generation) return;
      if (check.error || check.data !== true) throw new Error("Esta cuenta no tiene habilitado el panel.");
      get("login").hidden = true;
      get("signout").hidden = get("dashboard").hidden = false;
      await refreshAgenda();
      if (admin) timer = setInterval(() => refreshAgenda(true),20000);
    } catch (error) {
      if (version === generation) {
        logout();
        message.textContent = error.message;
      }
    } finally {
      get("password").value = "";
      submit.disabled = false;
    }
  };
  async function refreshAgenda(background=false) {
    if (!admin || get("dashboard").hidden || refreshing || (background && get("dashboard").inert)) return;
    if (!background) loadBase();
    lostItems.refresh(admin, count => announce(count,true));
    refreshing = true;
    const version = ++generation;
    if (!background) {
      get("dashboard").inert = true;
      message.textContent = "Consultando reservas…";
    }
    try {
      const result = [];
      for (let i=0;;i+=500) {
        const {data,error} = await admin.from("reservations").select("*")
          .order("pickup_at").order("id").range(i,i+499);
        if (version !== generation) return;
        if (error) throw error;
        result.push(...data);
        if (data.length < 500) break;
      }
      const unavailable = await admin.from("ride_blocks").select("*")
        .gt("ends_at",new Date().toISOString()).order("starts_at");
      if (version !== generation) return;
      const updatedBlocks = unavailable.data || [];
      get("block-submit").disabled = !!unavailable.error;
      get("block-note").textContent = unavailable.error ? "Bloqueos no disponibles. Comprueba la instalación en Supabase." :
        "Hora de San José. Las solicitudes pendientes se conservan.";
      const changed = !background || !loaded || lastDay !== today() ||
        rows.length!==result.length || result.some((r,i)=>rows[i]?.id!==r.id || rows[i]?.revision!==r.revision) ||
        JSON.stringify(updatedBlocks)!==JSON.stringify(blocks);
      if (loaded) {
        const previous = new Set(rows.map(r=>r.id));
        const incoming = result.filter(r=>!previous.has(r.id) && r.status==="pending");
        for (const r of incoming) unseen.add(r.id);
        for (const id of unseen) if (!result.some(r=>r.id===id && r.status==="pending")) unseen.delete(id);
        if (incoming.length) announce(incoming.length);
        showNotice();
      }
      blocks = updatedBlocks;
      rows = result;
      loaded = true;
      lastDay = today();
      get("last-sync").textContent = "Actualización automática cada 20 s · Última consulta "+localClock.format(new Date()).slice(11)+" (San José)";
      message.textContent = "";
      if (changed) render();
    } catch (error) {
      if (version === generation) {
        if (!loaded || ["42501","PGRST301","PGRST303"].includes(error.code)) {
          logout();
          message.textContent = "No se pudo cargar la agenda. Vuelve a entrar.";
        } else message.textContent = "No se pudo actualizar. Se muestran los últimos datos disponibles.";
      }
    } finally {
      if (version === generation) {
        refreshing = false;
        get("dashboard").inert = false;
      }
    }
  }
  async function change(ride,values,label) {
    if (!confirm(label+" · "+tripDate(fromDatabase(ride),"es")+" · "+money.format(ride.estimated_usd)+"?")) return;
    const version = ++generation;
    refreshing = false;
    get("dashboard").inert = true;
    message.textContent = "Guardando…";
    let problem = "";
    try {
      const {error} = await admin.from("reservations").update(values).eq("id",ride.id)
        .eq("revision",ride.revision).select("id").single();
      if (error) problem = error.message === "rides_unavailable" ? "El horario está bloqueado." :
        error.code === "23P01" ? "El horario coincide con otro viaje aceptado." :
        "No se guardó el cambio. Revisa el estado y la hora del viaje.";
    } catch { problem = "Error de conexión. Comprueba el estado antes de intentarlo de nuevo."; }
    if (version !== generation) return;
    await refreshAgenda();
    if (problem && admin) { message.textContent = problem; alert(problem); }
  }
  function renderEarnings() {
    const now = today();
    const monday = new Date(now+"T00:00:00Z");
    monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
    get("earnings").replaceChildren();
    for (const [label,start] of [["Hoy",now],["Esta semana",monday.toISOString().slice(0,10)],["Este mes",now.slice(0,7)+"-01"]]) {
      const cents = rows.reduce((sum,r) => {
        if (!r.paid_at) return sum;
        const date = dayOf(r.paid_at);
        return date >= start && date <= now ? sum+Math.round(r.estimated_usd*100) : sum;
      },0);
      const box = node("div",label);
      box.append(node("strong",money.format(cents/100)));
      get("earnings").append(box);
    }
  }
  function charts() {
    const grid = get("charts");
    grid.replaceChildren();
    const daily = get("period").value==="7";
    const now = new Date(today()+"T00:00:00Z");
    const buckets = Array.from({length:daily?7:6},(_,index)=>{
      const date = new Date(now);
      if (daily) date.setUTCDate(date.getUTCDate()+index-6);
      else date.setUTCMonth(date.getUTCMonth()+index-5,1);
      return {key:date.toISOString().slice(0,daily?10:7),label:date.toLocaleDateString("es",
        daily ? {weekday:"short",day:"numeric",timeZone:"UTC"} : {month:"short",timeZone:"UTC"}),
        income:0,trips:0};
    });
    for (const r of rows) {
      if (r.status!=="completed") continue;
      const slot = buckets.find(b=>dayOf(r.pickup_at).startsWith(b.key));
      if (slot) slot.trips++;
      const paid = r.paid_at && buckets.find(b=>dayOf(r.paid_at).startsWith(b.key));
      if (paid) paid.income+=Math.round(r.estimated_usd*100);
    }
    for (const [key,title] of [["income","Ingresos cobrados"],["trips","Viajes completados"]]) {
      const area = node("div","",key);
      const fmt = n=>key==="income"?money.format(n/100):String(n);
      const max = Math.max(1,...buckets.map(b=>b[key]));
      const header = node("div","","chart-header");
      header.append(node("b",title),node("b",fmt(buckets.reduce((s,b)=>s+b[key],0))));
      const bars = node("div","","bars");
      for (const bucket of buckets) {
        const value = bucket[key];
        const bar = node("div","","column");
        const fill = node("i","");
        fill.style.height = 100*value/max+"px";
        bar.append(node("span",fmt(value)),fill,node("small",bucket.label));
        bars.append(bar);
      }
      area.append(header,bars);
      grid.append(area);
    }
  }
  get("period").onchange = charts;

  const dateField = get("block-date");
  dateField.value = dateField.min = today();
  get("all-day").onchange = () => {
    const full = get("all-day").checked;
    get("hours").hidden = get("start-time").disabled = get("end-time").disabled = full;
  };
  async function saveBlock(id,fields) {
    const version = ++generation;
    refreshing = false;
    get("dashboard").inert = true;
    let errorMessage = "";
    try {
      const table = admin.from("ride_blocks");
      const query = id ? table.delete().eq("id",id) : table.insert(fields);
      const {error} = await query.select("id").single();
      if (error) errorMessage = error.code==="23P01" ? "El intervalo coincide con otro bloqueo." :
        error.message==="rides_confirmed_overlap" ? "Hay un viaje aceptado en ese horario." : "No se guardó el cambio de disponibilidad.";
    } catch {errorMessage="No se pudo comprobar el cambio de disponibilidad.";}
    if (version !== generation) return;
    await refreshAgenda();
    if (errorMessage && admin) alert(errorMessage);
  }
  get("block-form").onsubmit = event => {
    event.preventDefault();
    const key = dateField.value;
    const full = get("all-day").checked;
    const following = new Date(Date.parse(key+"T00:00Z")+86400000).toISOString().slice(0,10);
    const start = pickupTime(key,full?"00:00":get("start-time").value);
    const end = pickupTime(full?following:key,full?"00:00":get("end-time").value);
    if (!start || !end || end<=start || end<=Date.now()) return alert("Elige un intervalo válido que termine en el futuro.");
    const label = full ? key+" todo el día" : localClock.format(start)+" – "+localClock.format(end).slice(11);
    if (!confirm("¿Bloquear "+label+" (San José)?")) return;
    saveBlock(null,{starts_at:new Date(start).toISOString(),ends_at:new Date(end).toISOString()});
  };
  function renderBlocks() {
    dateField.min = today();
    get("blocks").replaceChildren();
    for (const b of blocks) {
      const label = localClock.format(Date.parse(b.starts_at))+" → "+localClock.format(Date.parse(b.ends_at));
      const box = node("div","","block-item");
      const remove = node("button","Desbloquear");
      remove.onclick = () => {
        if (confirm("¿Desbloquear "+label+"?")) saveBlock(b.id);
      };
      box.append(node("small",label),remove);
      get("blocks").append(box);
    }
  }
  function calendar() {
    const first = monthDate(0);
    get("month").textContent = first.toLocaleDateString("es",{month:"long",year:"numeric",timeZone:"UTC"});
    const dates = new Set(rows.filter(r=>["accepted","pending"].includes(r.status)).map(r=>dayOf(r.pickup_at)));
    const grid = get("days");
    grid.replaceChildren();
    for (const name of "LMXJVSD") grid.append(node("small",name));
    for(let i=0;i<(first.getUTCDay()+6)%7;i++) grid.append(node("span",""));
    const length = (monthDate(1)-first)/86400000;
    for(let i=1;i<=length;i++){
      const key = month+"-"+String(i).padStart(2,"0");
      const button = node("button",i,dates.has(key)?"scheduled":"");
      if (blocks.some(b=>dayOf(b.starts_at)<=key && dayOf(Date.parse(b.ends_at)-1)>=key)) {
        button.classList.add("blocked");
        button.title = "Hay horarios bloqueados";
      }
      button.setAttribute("aria-pressed",String(day===key));
      button.onclick = () => {day=key;if(key>=today()) dateField.value=key;render()};
      grid.append(button);
    }
  }
  function card(r) {
    const trip = fromDatabase(r);
    const el = node("article","","ride");
    const end = localClock.format(trip.pickup+r.duration_minutes*60000);
    el.append(node("span",statusText[r.status],"badge "+r.status),
      node("h3",tripDate(trip,"es")+" · "+trip.total),
      node("small","Fin previsto "+end+" · "+r.duration_minutes+" min · "+r.miles+" mi"),
      node("p",(r.passenger_name||"Sin nombre")+" · Pasajeros: "+r.passengers));
    if (r.passenger_phone) {
      const call = node("a",r.passenger_phone);
      call.href = "tel:"+r.passenger_phone;
      const smsLink = node("a","SMS");
      smsLink.href = "sms:"+r.passenger_phone;
      el.append(call,smsLink);
    }
    const list = node("ol","");
    for (const place of trip.places) list.append(node("li",place.address));
    el.append(list,node("small","#"+r.id+" · "+r.payment+" · "+(r.paid_at?"Cobrado":"Sin cobrar")));
    if (r.base_version) el.append(node("small","Viaje: "+money.format(r.ride_usd)+
      " · Recogida desde "+r.pickup_label+": "+r.pickup_miles+" mi · "+money.format(r.pickup_usd)));
    const controls = node("div","","controls");
    function link(label,url) {
      const a = node("a",label,"route-link");
      a.target="_blank";
      a.rel="noopener noreferrer";
      a.href=url;
      controls.append(a);
    }
    function action(label,values,style="") {
      const b = node("button",label,style);
      b.onclick = () => change(r,values,label);
      controls.append(b);
    }
    if (r.status === "pending") action("Aceptar",{status:"accepted"},"primary");
    if (r.status === "accepted") action("Marcar completado",{status:"completed"},"primary");
    if (["pending","accepted"].includes(r.status)) action("Rechazar",{status:"rejected"},"danger");
    if (r.status === "completed") {
      if (r.paid_at) action("Deshacer cobro",{paid_at:null});
      else {
        if (r.payment === "Tarjeta") {
          const charge = squareCharge(r,trip.total);
          if (charge) controls.append(charge);
          el.append(node("small","Verifica el importe y el pago en Square antes de registrarlo. Registrar el cobro solo actualiza la agenda."));
        }
        action("Registrar cobro",{paid_at:new Date().toISOString()},"primary");
      }
      if (r.passenger_phone) {
        let tel = r.passenger_phone.replace(/\D/g,"");
        if (!r.passenger_phone.startsWith("+") && tel.length===10) tel="1"+tel;
        const url = new URL("#resenas", location.href);
        url.search = "";
        const text = reply.value==="en"
          ? "Thanks for riding with Rides SJ! How was your ride? Your review helps other passengers. Open this link in the same browser you used to book: "+url.href
          : "¡Gracias por viajar con Rides SJ! ¿Cómo fue tu experiencia? Tu opinión ayuda a otros pasajeros. Abre este enlace en el mismo navegador que usaste para reservar: "+url.href;
        link("Pedir reseña por WhatsApp","https://wa.me/"+tel+"?text="+encodeURIComponent(text));
      }
    }
    if (["pending","accepted"].includes(r.status)) {
      const points = trip.places.map(p=>p.address);
      const maps = "https://www.google.com/maps/dir/?";
      const options = {api:1,travelmode:"driving",dir_action:"navigate"};
      const pickupPoint = trip.places[0].gps || points[0];
      link("Ir a recogida",maps+new URLSearchParams({...options,destination:pickupPoint}));
      const route = new URLSearchParams({...options,origin:pickupPoint,destination:points.at(-1)});
      if (points.length>2) route.set("waypoints",points.slice(1,-1).join("|"));
      link("Ruta en Google Maps",maps+route);
      if (r.status==="accepted" && r.passenger_phone) {
        let tel = r.passenger_phone.replace(/\D/g,"");
        if (!r.passenger_phone.startsWith("+") && tel.length===10) tel="1"+tel;
        const text = reply.value==="en" ? ["Hi"+(r.passenger_name?" "+r.passenger_name:"")+", this is Freddy from Rides SJ.",
          "Your ride is confirmed for "+tripDate(trip,"en")+".",
          "Route: "+points.join(" → "),"Estimated fare: "+trip.total,"Booking #"+r.id].join("\n")
          : ["Hola"+(r.passenger_name?" "+r.passenger_name:"")+", soy Freddy de Rides SJ.",
          "Tu viaje está confirmado para el "+tripDate(trip,"es")+".",
          "Recorrido: "+points.join(" → "),"Tarifa estimada: "+trip.total,"Reserva #"+r.id].join("\n");
        link("Confirmar por WhatsApp","https://wa.me/"+tel+"?text="+encodeURIComponent(text));
      }
    }
    el.append(controls);
    return el;
  }
  function render() {
    calendar();
    renderEarnings();
    charts();
    renderBlocks();
    const state = get("state-filter").value;
    const filtered = rows.filter(r=>(!day || dayOf(r.pickup_at)===day) &&
      (!state || (state==="unpaid" ? r.status==="completed" && !r.paid_at : r.status===state)));
    get("list-title").textContent = (day ? day.split("-").reverse().join("/") : "Todos los viajes")+" ("+filtered.length+")";
    get("rides").replaceChildren(...filtered.map(card));
    if (!filtered.length) get("rides").append(node("p","No hay viajes para esta selección."));
  }
  get("previous").onclick = () => {month=monthDate(-1).toISOString().slice(0,7);calendar()};
  get("next").onclick = () => {month=monthDate(1).toISOString().slice(0,7);calendar()};
  get("today").onclick = () => {day=today();month=day.slice(0,7);render()};
  get("all-days").onclick = () => {day="";render()};
  get("state-filter").onchange = render;
  get("reload").onclick = () => refreshAgenda();
  window.addEventListener("focus",()=>refreshAgenda(true));
})();
