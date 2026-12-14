(() => {
  "use strict";
  const meta = document.querySelector('meta[name="ga-measurement-id"]');
  const measurementId = (meta?.content || "").trim();
  if (!/^G-[A-Z0-9]{6,20}$/.test(measurementId)) return;

  const storageKey = "km-analytics-consent-v1";
  const readConsent = () => {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  };
  let gtagReady = false;

  function track(name, parameters = {}) {
    if (readConsent() !== "granted" || !gtagReady || typeof window.gtag !== "function") return;
    window.gtag("event", name, parameters);
  }

  function enableAnalytics() {
    if (gtagReady) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    script.onload = () => {
      gtagReady = true;
      window.gtag("js", new Date());
      window.gtag("config", measurementId, {
        send_page_view: true,
        allow_google_signals: false,
        allow_ad_personalization_signals: false
      });
    };
    script.onerror = () => { gtagReady = false; };
    document.head.appendChild(script);
  }

  function showConsent() {
    if (document.getElementById("km-consent-banner")) return;
    const banner = document.createElement("section");
    banner.id = "km-consent-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Analytics privacy choices");
    banner.style.cssText = "position:fixed;z-index:9999;left:16px;right:16px;bottom:16px;max-width:720px;margin:auto;padding:18px;border:1px solid #49627b;border-radius:16px;background:#101d2e;color:#edf6ff;box-shadow:0 12px 48px #0009;font:14px/1.5 system-ui,sans-serif";
    const copy = document.createElement("p");
    copy.textContent = "Allow optional, privacy-conscious analytics to help improve KavisMart? Analytics is off unless you choose Allow. You can reject and continue using the site.";
    copy.style.margin = "0 0 12px";
    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:10px;flex-wrap:wrap";
    const button = (label, value) => {
      const el = document.createElement("button");
      el.type = "button";
      el.textContent = label;
      el.style.cssText = "min-height:44px;padding:10px 16px;border-radius:9px;border:1px solid #55d9ef;background:#0b263d;color:#fff;font:inherit;font-weight:700;cursor:pointer";
      el.addEventListener("click", () => {
        try { localStorage.setItem(storageKey, value); } catch {}
        banner.remove();
        if (value === "granted") enableAnalytics();
      });
      return el;
    };
    actions.append(button("Allow analytics", "granted"), button("Reject optional analytics", "denied"));
    banner.append(copy, actions);
    document.body.appendChild(banner);
  }

  const consent = readConsent();
  if (consent === "granted") enableAnalytics();
  else if (consent !== "denied") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showConsent, { once: true });
    else showConsent();
  }

  document.addEventListener("click", event => {
    const target = event.target instanceof Element ? event.target : null;
    const productButton = target?.closest("[data-product]");
    if (productButton) {
      track("checkout_start", { product_id: String(productButton.dataset.product || "").slice(0, 40) });
      return;
    }
    const link = target?.closest("a[href]");
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === "/contact.html") {
      track("plan_enquiry_click", { plan_topic: (url.searchParams.get("topic") || "general").slice(0, 80) });
    } else if (url.pathname === "/studio.html") {
      track("creator_studio_open");
    } else if (url.pathname.startsWith("/tools/")) {
      track("free_tool_open", { tool_path: url.pathname });
    }
  });
  document.addEventListener("km:enquiry-prepared", () => track("enquiry_prepared"));
})();
