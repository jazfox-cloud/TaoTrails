(function () {
  const measurementId = "G-VFXK4415Z7";
  const productionHost = "taotrails.com";
  const storageKey = "taotrails_analytics_consent";
  const scriptId = "taotrails-ga4-script";
  const deniedConsent = {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    wait_for_update: 500
  };
  const analyticsGrantedConsent = {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  };

  const isProduction = window.location.hostname === productionHost;
  let configured = false;

  function gtag() {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(arguments);
  }

  function ensureGtag() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
  }

  function getChoice() {
    try {
      return window.localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }

  function setChoice(choice) {
    try {
      window.localStorage.setItem(storageKey, choice);
    } catch {
      // Consent still applies for this page load if localStorage is unavailable.
    }
  }

  function clearAnalyticsCookies() {
    const cookieOptions = [
      "path=/; max-age=0; SameSite=Lax",
      "path=/; domain=.taotrails.com; max-age=0; SameSite=Lax",
      "path=/; domain=taotrails.com; max-age=0; SameSite=Lax"
    ];
    ["_ga", "_ga_VFXK4415Z7"].forEach(function (name) {
      cookieOptions.forEach(function (options) {
        document.cookie = name + "=; " + options;
      });
    });
  }

  function queueDefaultConsent() {
    if (!isProduction) return;
    ensureGtag();
    gtag("consent", "default", deniedConsent);
  }

  function loadGtag() {
    if (!isProduction || document.getElementById(scriptId)) return;
    const script = document.createElement("script");
    script.id = scriptId;
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    document.head.appendChild(script);
  }

  function grantAnalytics() {
    setChoice("analytics_granted");
    if (!isProduction) {
      renderConsentState();
      return;
    }
    ensureGtag();
    gtag("consent", "update", analyticsGrantedConsent);
    if (!configured) {
      gtag("js", new Date());
      gtag("config", measurementId, {
        anonymize_ip: true,
        allow_google_signals: false,
        allow_ad_personalization_signals: false
      });
      configured = true;
    }
    loadGtag();
    hideBanner();
    renderConsentState();
  }

  function denyAnalytics() {
    setChoice("denied");
    clearAnalyticsCookies();
    if (isProduction) {
      ensureGtag();
      gtag("consent", "update", deniedConsent);
    }
    hideBanner();
    renderConsentState();
  }

  function eventParams(params) {
    return Object.assign({ transport_type: "beacon" }, params);
  }

  function trackEvent(name, params) {
    if (!isProduction || getChoice() !== "analytics_granted" || !window.gtag) return;
    window.gtag("event", name, eventParams(params));
  }

  function hideBanner() {
    const banner = document.querySelector("[data-analytics-banner]");
    if (banner) banner.hidden = true;
  }

  function showBanner() {
    const banner = document.querySelector("[data-analytics-banner]");
    if (banner) banner.hidden = false;
  }

  function renderConsentState() {
    const status = document.querySelector("[data-analytics-status]");
    if (!status) return;
    status.textContent = getChoice() === "analytics_granted" ? "Analytics on" : "Analytics off";
  }

  function mountBanner() {
    if (document.querySelector("[data-analytics-banner]")) return;
    const banner = document.createElement("section");
    banner.className = "analytics-banner";
    banner.setAttribute("data-analytics-banner", "");
    banner.setAttribute("aria-label", "Analytics privacy choices");
    banner.hidden = getChoice() !== null;
    banner.innerHTML = [
      "<div>",
      "<strong>Analytics privacy</strong>",
      "<p>TaoTrails uses Google Analytics only after you accept analytics cookies. Advertising consent stays off.</p>",
      "</div>",
      '<div class="analytics-banner-actions">',
      '<button type="button" class="button secondary" data-analytics-reject>Reject</button>',
      '<button type="button" class="button" data-analytics-accept>Accept analytics</button>',
      "</div>"
    ].join("");
    document.body.appendChild(banner);
  }

  function bindControls() {
    document.addEventListener("click", function (event) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-analytics-accept]")) grantAnalytics();
      if (target.closest("[data-analytics-reject]")) denyAnalytics();
      if (target.closest("[data-analytics-open]")) showBanner();
    });

    document.querySelectorAll("[data-map-filter]").forEach(function (button) {
      button.addEventListener("click", function () {
        trackEvent("filter_use", {
          filter_type: "sacred_mountain_tradition",
          region_slug: "china",
          filter_value: button.getAttribute("data-map-filter") || "unknown"
        });
      });
    });

    document.querySelectorAll("[data-tea]").forEach(function (button) {
      button.addEventListener("click", function () {
        trackEvent("filter_use", {
          filter_type: "tea_timer_type",
          content_type: "tea_timer",
          content_slug: button.getAttribute("data-tea") || "unknown"
        });
      });
    });
  }

  queueDefaultConsent();
  document.addEventListener("DOMContentLoaded", function () {
    mountBanner();
    bindControls();
    renderConsentState();
    if (getChoice() === "analytics_granted") grantAnalytics();
  });
})();
