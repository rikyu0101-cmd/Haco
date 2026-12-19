/**
 * @file sw.js
 * @description Haco v14.1.0 Service Worker (iOS PWA Web Push, App Badge, Same-Origin Deep Link)
 */
var SW_DEFAULTS = {
  TITLE: "Haco",
  BODY: "新しい更新があります",
  URL: "./#calendar",
  TAG: "haco-update",
  ICON: "./icon-192.png",
  BADGE_COUNT: 1
};

function sanitizeTargetUrl(raw) {
  var s = String(raw || "");
  return /^\.\/#[a-zA-Z0-9_-]+$/.test(s) ? s : SW_DEFAULTS.URL;
}

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", function (event) {
  var data = {
    title: SW_DEFAULTS.TITLE,
    body: SW_DEFAULTS.BODY,
    url: SW_DEFAULTS.URL,
    badge: SW_DEFAULTS.BADGE_COUNT,
    tag: SW_DEFAULTS.TAG
  };
  try {
    if (event.data) {
      var parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        data.title = String(parsed.title || data.title);
        data.body = String(parsed.body || data.body);
        data.url = sanitizeTargetUrl(parsed.url);
        data.badge = Number(parsed.badge || SW_DEFAULTS.BADGE_COUNT);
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
      icon: SW_DEFAULTS.ICON,
      badge: SW_DEFAULTS.ICON,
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
  var targetUrl = sanitizeTargetUrl(event.notification && event.notification.data && event.notification.data.url);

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
        if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
      });
    })()
  );
});
