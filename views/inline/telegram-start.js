// Telegram adds its data to the first address of a Mini App only. It is kept where Telegram's own script looks for it on the
// next pages: that script arrives later, and a quick tap must not lose the data (public/js/telegram.js).
{
  const sent = new URLSearchParams(location.hash.slice(1));
  try {
    if (sent.has("tgWebAppVersion")) sessionStorage.setItem("__telegram__initParams", JSON.stringify(Object.fromEntries(sent)));
  } catch {
    // The storage is closed: the pages work, only without the Back button of Telegram.
  }
}
