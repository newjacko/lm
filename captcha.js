/**
 * Modernized Captcha Handler (v2 & v3)
 * Optimized for LegendMod integration
 */

const RECAPTCHA_V2_KEY = "6LfjUBcUAAAAAF6y2yIZHgHIOO5Y3cU5osS2gbMl";
const RECAPTCHA_V3_KEY = "6LcEt74UAAAAAIc_T6dWpsRufGCvvau5Fd7_G1tY";

class CaptchaManager {
    constructor(containerId, widgetId) {
        this.containerId = containerId || "captchaWindow";
        this.widgetId = widgetId || "verifyUser";
        this.widget = null;
        this.ready = false;
        this.v3ClientId = null;
        
        // Ensure container is hidden by default
        this.hide();
        
        // Expose callbacks globally for Google API
        window.onloadCallback = () => this.init();
        window.onloadCallbackV3 = () => this.initV3();
    }

    init() {
        this.ready = true;
        window.cookieCaptchaOK = true;
        console.log("[Captcha] V2 API Loaded");
    }

    initV3() {
        // Alias V3 object to standard grecaptcha if needed
        if (window.grecaptcha) {
            Object.defineProperty(window, "grecaptchaV3", {
                value: window.grecaptcha,
                writable: false,
                configurable: false
            });
        }
        window.cookieCaptchaOK = true;
        console.log("[Captcha] V3 API Loaded");
    }

    // --- Visibility ---

    show() {
        const el = document.getElementById(this.containerId);
        if (el) el.style.display = "block";
    }

    hide() {
        const el = document.getElementById(this.containerId);
        if (el) el.style.display = "none";
    }

    // --- V2 Logic ---

    requestCaptcha() {
        if (!this.ready) return;
        this.show();

        if (this.widget === null) {
            if (typeof grecaptcha === 'undefined') {
                console.error("Recaptcha API not found");
                return;
            }
            
            try {
                window.captchawidget = this.widget = grecaptcha.render(this.widgetId, {
                    sitekey: RECAPTCHA_V2_KEY,
                    callback: (token) => this.onV2Submit(token),
                    "data-theme": "dark",
                    "expired-callback": () => this.onExpire()
                });
            } catch (e) {
                console.error("Recaptcha Render Error:", e);
                this.reset();
            }
        } else {
            this.reset();
        }
    }

    onV2Submit(token) {
        window.cookieCaptchaOK = true;
        this.handleBotToken(token);
        
        console.log(`%c[Captcha] V2 Token Received`, "color: green; font-weight: bold;");
        window.sendTimeOutTokenBots = true;

        if (window.core && window.core.recaptchaResponse) {
            window.core.recaptchaResponse(token);
        }

        this.hide();
        this.reset();
    }

    onExpire() {
        console.log("[Captcha] V2 Token Expired");
        // Logic to re-show if needed could go here
    }

    reset() {
        if (typeof grecaptcha !== 'undefined' && this.widget !== null) {
            try {
                grecaptcha.reset(this.widget);
            } catch (e) { /* ignore reset errors */ }
        }
    }

    // --- V3 Logic ---

    requestCaptchaV3(action, callback) {
        if (typeof grecaptcha === 'undefined') return;

        // Initialize V3 client if missing
        if (this.v3ClientId === null && window.grecaptchaV3) {
            try {
                this.v3ClientId = window.grecaptchaV3.render("captchaWindowV3", {
                    sitekey: RECAPTCHA_V3_KEY,
                    badge: "inline",
                    size: "invisible"
                });
            } catch (e) { console.warn("V3 Render Error", e); }
        }

        if (this.v3ClientId !== null) {
            grecaptcha.reset(this.v3ClientId);
            window.grecaptchaV3.execute(this.v3ClientId, { action: action })
                .then((token) => {
                    console.log(`%c[Captcha] V3 Token Received (${action})`, "color: blue;");
                    if (callback) callback(token);
                })
                .catch(err => console.error("V3 Execute Error", err));
        }
    }

    // --- Helpers ---

    handleBotToken(token) {
        if (window.legendmod && window.legendmod.botscaptcha) {
            window.legendmod.botscaptcha = null;
            
            // Get speed delay from UI
            let delay = 0;
            const uiVal = $("#captchaSpeed").val();
            if (uiVal && uiVal !== "") delay = parseFloat(uiVal);

            setTimeout(() => {
                if (window.legendmod.sendSpawn2) {
                    window.legendmod.sendSpawn2(token);
                }
            }, delay * 1000);
        }
    }
}

// --- Initialization ---

// Create the global instance
window.agarCaptcha = new CaptchaManager("captchaWindow", "verifyUser");

// Backward compatibility router (Matches your old API structure)
window.CaptchaRouter = function() {
    return {
        requestCaptcha: () => window.agarCaptcha.requestCaptcha(),
        requestCaptchaV3: (a, b) => window.agarCaptcha.requestCaptchaV3(a, b),
        onloadCallback: () => window.agarCaptcha.init(),
        onloadCallbackV3: () => window.agarCaptcha.initV3()
    };
};