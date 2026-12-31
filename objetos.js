const lostItems = (() => {
  const form = get("lost-form"), fields = form.elements, toggle = get("lost-toggle");
  const result = get("lost-result"), panel = get("lost-panel");
  let feedback = "";
  function say(text) {
    feedback = text;
    result.textContent = tr(text);
  }
  window.addEventListener("riderlanguage", () => say(feedback));
  function deliveryFields() {
    const needed = fields.delivery.value !== "pickup";
    fields.address.required = needed;
    fields.address.parentElement.hidden = !needed;
  }
  fields.delivery.onchange = deliveryFields;
  deliveryFields();
  const now = () => localClock.format(new Date()).replace(" ","T");
  get("lost-chat").href = whatsapp;
  async function checkAccess() {
    const fallback = get("lost-fallback");
    fallback.hidden = true;
    say("Cargando formulario…");
    try {
      await databaseReady;
      if (!cloudReady) throw Error();
      const check = await fetch(projectUrl+"/rest/v1/lost_items?select=id&limit=0",{
        headers:{apikey:publishableKey},cache:"no-store",signal:AbortSignal.timeout(8000)
      });
      if (![401,403].includes(check.status) || (await check.json()).code!=="42501") throw Error();
      form.hidden = false;
    } catch { fallback.hidden = false; }
    finally { say(""); }
  }
  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute("aria-expanded",String(!panel.hidden));
    toggle.lastElementChild.textContent = panel.hidden ? "＋" : "−";
    fields.trip_time.max = now();
    if (!panel.hidden && form.hidden && !feedback) checkAccess();
    if (!panel.hidden) toggle.scrollIntoView({block:"start"});
  };
  fields.trip_time.onfocus = () => fields.trip_time.max = now();

  // Volver a codificar elimina los metadatos de ubicación y limita el tamaño.
  async function compress(file) {
    if (!file) return null;
    if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size>10000000) throw Error();
    const image = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1,900/Math.max(image.width,image.height));
      canvas.width = Math.max(1,Math.round(image.width*scale));
      canvas.height = Math.max(1,Math.round(image.height*scale));
      canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
      for (const quality of [.8,.6,.4,.25]) {
        const data = canvas.toDataURL("image/jpeg",quality).split(",")[1];
        if (data.length<=350000) return data;
      }
      throw Error();
    } finally { image.close(); }
  }

  form.onsubmit = async event => {
    event.preventDefault();
    const group = get("lost-fields");
    if (group.disabled) return;
    const report = {};
    for (const key of ["passenger","trip_time","origin","destination","platform","item","description","delivery","phone","address"])
      report[key] = fields.namedItem(key).value.trim();
    if (report.delivery==="pickup") report.address = null;
    if (Object.values(report).includes("")) return say("Completa los campos obligatorios.");
    if (report.trip_time>now()) return say("Revisa la fecha y hora del viaje.");
    const raw = report.phone;
    report.phone = raw.replace(/\D/g,"");
    if (!raw.startsWith("+") && report.phone.length===10) report.phone = "1"+report.phone;
    if (!/^\+?[\d ().-]+$/.test(raw) || !/^[1-9]\d{7,14}$/.test(report.phone))
      return say("Usa un número válido con código de país.");
    group.disabled = true;
    say("Enviando reporte…");
    try {
      try { report.photo = await compress(fields.photo.files[0]); }
      catch { return say("Usa una foto JPG, PNG o WebP de hasta 10 MB."); }
      await databaseReady;
      const session = await client.auth.getSession();
      if (session.error) throw session.error;
      if (!session.data.session) {
        const auth = await client.auth.signInAnonymously();
        if (auth.error || !auth.data.session) throw Error();
      }
      const {error} = await client.from("lost_items").insert(report);
      if (error) throw error;
      form.reset();
      deliveryFields();
      say("Reporte recibido. Freddy te contactará al número indicado.");
      result.scrollIntoView({block:"center"});
    } catch {
      say("No se pudo confirmar el envío. Conservamos el formulario abierto. Inténtalo de nuevo o contacta a Freddy.");
    } finally { group.disabled = false; }
  };
  form.oninput = () => say("");

  const states = {
    reported:"🟡 Reportado", searching:"🔍 En búsqueda", found:"🟢 Encontrado",
    scheduled:"🚗 Devolución programada", returned:"✅ Entregado", missing:"🔴 No encontrado"
  };
  const methods = {pickup:"Punto acordado · Gratis",home:"A domicilio · $10 mínimo + millas adicionales",mail:"Por correo · Costo del envío"};
  const list = get("lost-list"), note = get("lost-note"), count = get("lost-count");
  let owner, previous, sequence = 0;
  function clear() {
    sequence++;
    owner = previous = null;
    list.replaceChildren();
    note.textContent = count.textContent = "";
    get("lost-admin").open = false;
  }
  function node(tag,text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }
  function card(row,db) {
    const box = node("article","");
    box.className = "ride";
    box.append(node("h3",row.item+" · "+row.platform),
      node("p",row.passenger+" · +"+row.phone),
      node("p",row.trip_time.slice(0,16).replace("T"," ")+" (San José) · "+row.origin+" → "+row.destination),
      node("p",row.description),node("p",methods[row.delivery]+(row.address?" · "+row.address:"")));
    const controls = node("div","");
    controls.className = "controls";
    const select = node("select","");
    select.setAttribute("aria-label","Estado de "+row.item);
    for (const [value,label] of Object.entries(states)) select.add(new Option(label,value));
    select.value = row.status;
    select.onchange = async () => {
      if (owner!==db) return;
      select.disabled = true;
      sequence++;
      try {
        const {error,data} = await db.from("lost_items").update({status:select.value})
          .eq("id",row.id).eq("status",row.status).select("status").single();
        if (owner!==db) return;
        if (error) throw error;
        row.status = data.status;
        summary(previous);
        note.textContent = "Estado guardado.";
      } catch {
        select.value = row.status;
        if (owner===db) note.textContent = "No se pudo guardar el estado. Actualiza la agenda.";
      } finally { select.disabled = false; }
    };
    controls.append(select);
    function link(label,href) {
      const a = node("a",label);
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      controls.append(a);
      return a;
    }
    const wa = link("WhatsApp","https://wa.me/"+row.phone);
    wa.onclick = () => {
      const text = get("reply-language").value==="en"
        ? "Hi "+row.passenger+", this is Freddy from Rides SJ regarding your lost item report."
        : "Hola "+row.passenger+", soy Freddy de Rides SJ. Te escribo sobre tu reporte de objeto perdido.";
      wa.href = "https://wa.me/"+row.phone+"?text="+encodeURIComponent(text);
    };
    link(row.address?"Navegar a la devolución":"Navegar al origen","https://www.google.com/maps/dir/?api=1&travelmode=driving&destination="+encodeURIComponent(row.address||row.origin));
    if (row.has_photo) {
      const button = node("button","Ver foto");
      controls.append(button);
      button.onclick = async () => {
        button.disabled = true;
        try {
          const {data,error} = await db.from("lost_items").select("photo").eq("id",row.id).single();
          if (owner!==db || !box.isConnected) return;
          if (error || !data.photo) throw Error();
          const image = new Image();
          image.alt = "Foto del objeto";
          image.src = "data:image/jpeg;base64,"+data.photo;
          await image.decode();
          box.append(image);
          button.remove();
        } catch { button.textContent = "Reintentar foto"; }
        finally { button.disabled = false; }
      };
    }
    box.append(controls);
    return box;
  }
  function summary(rows) {
    const pending = rows.filter(row=>row.status==="reported").length;
    count.textContent = " · "+rows.length+(pending?" ("+pending+" sin revisar)":"");
  }
  async function refresh(db,announce) {
    if (list.querySelector("select:disabled")) return;
    owner = db;
    const request = ++sequence;
    try {
      const rows = [];
      for (let i=0;;i+=250) {
        const {data,error} = await db.from("lost_items")
          .select("id,created_at,passenger,phone,trip_time,platform,origin,destination,item,description,delivery,address,status,has_photo")
          .order("created_at",{ascending:false}).order("id").range(i,i+249);
        if (request!==sequence) return;
        if (error) throw error;
        rows.push(...data);
        if (data.length<250) break;
      }
      if (previous) {
        const seen = new Set(previous.map(row=>row.id));
        const incoming = rows.filter(row=>!seen.has(row.id)).length;
        if (incoming) announce(incoming);
      }
      if (JSON.stringify(previous)!==JSON.stringify(rows)) {
        previous = rows;
        list.replaceChildren(...rows.map(row=>card(row,db)));
      }
      summary(rows);
      note.textContent = rows.length ? "" : "Aún no hay reportes.";
    } catch {
      if (request===sequence) note.textContent = "No se pudieron actualizar los reportes. Revisa la conexión y la instalación en Supabase.";
    }
  }
  return {clear,refresh};
})();
