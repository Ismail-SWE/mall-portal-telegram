// "Get the coupon" on a promotion. Inside Telegram the link opens the page of the coupons, which gives it at once.
// In an ordinary browser a sheet says why it goes on in Telegram.
const sheet = document.getElementById("coupon-sheet");

const inTelegram = () => {
  try {
    return Boolean(JSON.parse(sessionStorage.getItem("__telegram__initParams"))?.tgWebAppData);
  } catch {
    return false;
  }
};

if (sheet?.dataset.bot && !inTelegram()) {
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("[data-claim]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    sheet.querySelector("a").href = `${sheet.dataset.bot}?start=c_${link.dataset.claim}`;
    sheet.showModal();
  });
  // A tap beside the sheet closes it.
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) sheet.close();
  });
}
