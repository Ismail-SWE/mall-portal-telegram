// Telegram covers a Mini App with its own loading picture until the page says "ready" or until everything,
// all the pictures too, has been downloaded. The text is on the screen here, so tell it now.
// Inside the page: another file would have to be fetched first. The event is described in core.telegram.org/api/web-events.
requestAnimationFrame(() => {
  const type = "web_app_ready";
  if (window.TelegramWebviewProxy) window.TelegramWebviewProxy.postEvent(type, '""');
  else if (window.external && "notify" in window.external) window.external.notify(JSON.stringify({ eventType: type, eventData: "" }));
  else if (window.parent !== window) window.parent.postMessage(JSON.stringify({ eventType: type, eventData: "" }), "https://web.telegram.org");
});
