/* Haco v14.0.0 Service Worker (iOS PWA Web Push & App Badge) */
self.addEventListener("install", function (event) {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", function (event) {
  var data = { title: "Haco", body: "新しい更新があります", url: "./#calendar", badge: 1, tag: "haco-update" };
  try {
    if (event.data) {
      var parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        data.title = String(parsed.title || data.title);
        data.body = String(parsed.body || data.body);
        data.url = String(parsed.url || data.url);
        data.badge = Number(parsed.badge || 1);
        data.tag = String(parsed.tag || data.tag);
      }
    }
  } catch (e) {
    try {
      var txt = event.data && event.data.text();
      if (txt) data.body = txt;
    } catch (e2) {}
  }

  var tasks = [
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: data.tag,
      renotify: true,
      data: { url: data.url }
    })
  ];

  try {
    if (self.navigator && typeof self.navigator.setAppBadge === "function") {
      tasks.push(self.navigator.setAppBadge(data.badge > 0 ? data.badge : 1).catch(function () {}));
    }
  } catch (e) {}

  event.waitUntil(Promise.all(tasks));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var targetUrl = (event.notification && event.notification.data && event.notification.data.url) || "./#calendar";

  event.waitUntil(
    (function () {
      try {
        if (self.navigator && typeof self.navigator.clearAppBadge === "function") {
          self.navigator.clearAppBadge().catch(function () {});
        }
      } catch (e) {}

      return self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clientList) {
        for (var i = 0; i < clientList.length; i++) {
          var c = clientList[i];
          if (c && "focus" in c) {
            try { c.postMessage({ type: "haco-open-url", url: targetUrl }); } catch (e) {}
            return c.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      });
    })()
  );
});
