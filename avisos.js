self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const url = new URL("./#agenda",self.registration.scope).href;
  event.waitUntil((async()=>{
    const tabs = await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const agenda = tabs.find(tab=>tab.url.endsWith("#agenda") && tab.url.startsWith(self.registration.scope));
    return agenda ? agenda.focus() : self.clients.openWindow(url);
  })());
});
