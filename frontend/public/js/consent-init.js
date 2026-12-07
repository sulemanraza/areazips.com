// Google Consent Mode v2 defaults, run in <head> before gtag.js (only in
// builds with GA; app/layout.tsx). Region list = CONSENT_COUNTRIES and
// storage key = CONSENT_STORAGE_KEY in lib/analytics/consent.ts (unit test).
// Page location without query string and hash: our URLs can hold typed ZIPs.
(function () {
  var w = window;
  w.dataLayer = w.dataLayer || [];
  function gtag() {
    w.dataLayer.push(arguments);
  }
  w.gtag = gtag;
  var REGIONS = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "NO", "LI", "GB", "CH"];
  var ALL = ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"];
  function values(v) {
    var o = {};
    for (var i = 0; i < ALL.length; i++) o[ALL[i]] = v;
    return o;
  }
  gtag("consent", "default", values("granted"));
  var eu = values("denied");
  eu.region = REGIONS;
  gtag("consent", "default", eu);
  var choice = null;
  try {
    choice = localStorage.getItem("az-consent");
  } catch {}
  if (choice === "granted") gtag("consent", "update", { analytics_storage: "granted" });
  if (choice === "denied") gtag("consent", "update", values("denied"));
  function clean(href) {
    try {
      var u = new URL(href);
      return u.origin + u.pathname;
    } catch {
      return "";
    }
  }
  // No choice yet and a European time zone: show the banner from the first
  // paint (it is in the HTML; CSS shows it). The country check then keeps or
  // hides it. Not in automated browsers (tests), where analytics stays off.
  try {
    var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (!choice && !navigator.webdriver && tz.indexOf("Europe/") === 0)
      document.documentElement.setAttribute("data-consent", "ask");
  } catch {}
  gtag("set", {
    page_location: clean(location.href),
    page_referrer: clean(document.referrer),
  });
})();
