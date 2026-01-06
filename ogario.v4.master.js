/* * Ogario/LegendMod Master Controller (v5 Refactored)
 * Improved by Gemini
 */
const consoleMsgLMMaster = "[Master] ";

// --- Configuration & Constants ---
const DEFAULT_HEADERS = {
    fb_app_id: "677505792353827",
    gplus_client_id: "686981379285-oroivr8u2ag1dtm3ntcs6vi05i3cpv0j.apps.googleusercontent.com",
    master_url: "webbouncer-live-v8-0.agario.miniclippt.com",
    endpoint_version: "v4",
    proto_version: "15.0.3",
    client_version: 31100,
    client_version_string: "3.11.0",
    protocolVersion: 23
};

const REGION_NAMES = {
    "North America": Premadeletter134,
    "South America": Premadeletter135,
    "Europe": Premadeletter136,
    "Ukraine": Premadeletter137,
    "Turkey": Premadeletter138,
    "East Asia": Premadeletter139,
    "China": Premadeletter139a,
    "Oceania": Premadeletter140,
    " -- Select a Region -- ": Premadeletter140a
};

class LegendModMaster {
    constructor() {
        this.config = this.loadConfig();
        this.state = {
            loggedIn: false,
            accessToken: null,
            context: null, // 'facebook' or 'google'
            serverIP: null,
            partyToken: null,
            gameMode: ":ffa",
            region: localStorage.getItem("location") || "US-Atlanta",
            clientVersion: DEFAULT_HEADERS.client_version,
            xProtoVersion: DEFAULT_HEADERS.proto_version,
            protocolVersion: DEFAULT_HEADERS.protocolVersion
        };
        
        this.fbInitialized = false;
        this.googleAuthApi = null;
        
        // Bindings
        window.master = this; // Expose to global scope for core interaction
        this.init();
    }

    // --- Initialization & Config ---

    loadConfig() {
        const stored = {
            fb_app_id: localStorage.getItem("EnvConfig.fb_app_id"),
            google_client_id: localStorage.getItem("EnvConfig.google_client_id"),
            master_url: localStorage.getItem("EnvConfig.master_url"),
            configVersion: localStorage.getItem("EnvConfig.configVersion")
        };

        // If missing critical config, default to hardcoded values
        return {
            fb_app_id: stored.fb_app_id || DEFAULT_HEADERS.fb_app_id,
            google_client_id: stored.google_client_id || DEFAULT_HEADERS.gplus_client_id,
            master_url: (stored.master_url || DEFAULT_HEADERS.master_url).replace("https://", ""),
        };
    }

    async init() {
        console.log(`${consoleMsgLMMaster} Initializing...`);
        
        // 1. Fetch Dynamic Config from Agar.io if not on local dev
        if (!(document.URL && document.URL.includes('jimboy3100.github.io'))) {
            await this.fetchAgarConfig();
            await this.fetchLatestID();
            this.startVersionScraper();
        }

        // 2. Initialize Auth Providers
        this.initFacebook();
        this.initGoogle();

        // 3. UI Bindings
        this.setupUIListeners();
        this.refreshRegionInfo();
        
        // 4. Periodic Updates
        setInterval(() => this.refreshRegionInfo(), 180000); // 3 minutes
    }

    async fetchAgarConfig() {
        try {
            const content = await $.get("//agar.io/index.html");
            // Safer Regex extraction instead of 'new Function' eval
            const match = content.match(/EnvConfig\s*=\s*({[^}]+})/);
            if (match && match[1]) {
                // Parse the object string (simple parser)
                const configStr = match[1];
                const fb = configStr.match(/fb_app_id:\s*'(\d+)'/);
                const google = configStr.match(/google_client_id:\s*'([^']+)'/);
                const masterUrl = configStr.match(/master_url:\s*'([^']+)'/);

                if (fb) localStorage.setItem("EnvConfig.fb_app_id", fb[1]);
                if (google) localStorage.setItem("EnvConfig.google_client_id", google[1]);
                if (masterUrl) localStorage.setItem("EnvConfig.master_url", masterUrl[1]);
                
                // Update current instance
                this.config = this.loadConfig();
            }
        } catch (e) {
            console.warn(`${consoleMsgLMMaster} Failed to fetch EnvConfig`, e);
        }
    }

    async fetchLatestID() {
        if (!this.config.master_url) return;
        try {
            const data = await $.get(`https://${this.config.master_url}/getLatestID`);
            window.getLatestID = $($.parseHTML(data)).text();
            localStorage.setItem("getLatestID", window.getLatestID);
        } catch (e) {
            console.error(`${consoleMsgLMMaster} Error fetching LatestID`);
        }
    }

    // --- Version Management ---

    startVersionScraper() {
        // Run immediately
        this.checkAgarioVersion();
        
        // And fetch core logic
        $.get("//agar.io/agario.core.js", (data) => {
            const match = data.match(/\w\[\w\+\d+>>\d\]=\w;\w+\(\w,(\d+)\);/);
            if (match) this.setProtocolVersion(match[1]);
        });
    }

    async checkAgarioVersion() {
        try {
            const data = await $.get("//agar.io/mc/agario.js");
            
            const verMatch = data.match(/versionString\s?=\s,?"(\d+\.\d+).\d+"/);
            const protoMatch = data.match(/x-support-proto-version\","(\d+\.\d+\.\d+)"/);

            if (verMatch) {
                let pluginVersion = verMatch[1] + ".11"; // Custom Logic
                console.log(`${consoleMsgLMMaster} Detected Client Version: ${pluginVersion}`);
                
                const numericVer = this.parseClientVersion(pluginVersion);
                this.setClientVersion(numericVer, pluginVersion);
            }

            if (protoMatch) {
                console.log(`${consoleMsgLMMaster} Detected Proto Version: ${protoMatch[1]}`);
                this.setXSupportProtoVersion(protoMatch[1]);
            }
        } catch (e) {
            console.warn("Version check failed", e);
        }
    }

    parseClientVersion(verStr) {
        const parts = verStr.split(".");
        return 10000 * parseInt(parts[0]) + 100 * parseInt(parts[1]) + parseInt(parts[2]);
    }

    setClientVersion(numeric, string) {
        if (this.state.clientVersion !== numeric) {
            this.state.clientVersion = numeric;
            localStorage.setItem("ogarioClientVersionString", string);
            if (window.core) window.core.setClientVersion(numeric, string);
            this.reconnect(true);
        }
    }

    setXSupportProtoVersion(ver) {
        if (this.state.xProtoVersion !== ver) {
            this.state.xProtoVersion = ver;
            localStorage.setItem("ogarioXProtoVersion", ver);
            this.reconnect(true);
        }
    }

    setProtocolVersion(ver) {
        if (this.state.protocolVersion !== ver) {
            this.state.protocolVersion = ver;
            localStorage.setItem("ogarioProtocolVersion", ver);
            this.reconnect(true);
        }
    }

    // --- Authentication ---

    initFacebook() {
        if (document.URL.includes('jimboy3100.github.io')) return;

        window.fbAsyncInit = () => {
            FB.init({
                appId: this.config.fb_app_id,
                cookie: true,
                xfbml: true,
                status: true,
                version: "v2.8"
            });
            this.fbInitialized = true;
            this.checkFacebookLoginStatus();
        };
    }

    checkFacebookLoginStatus() {
        // Logic handled by UI trigger usually, but can be auto-checked here
        if (localStorage.getItem("storeObjectInfo") && JSON.parse(localStorage.getItem("storeObjectInfo")).context === 'facebook') {
             FB.getLoginStatus((response) => this.handleFacebookResponse(response));
        }
    }

    handleFacebookResponse(response) {
        if (response.status === 'connected') {
            const token = response.authResponse.accessToken;
            this.doLogin('facebook', token);
            
            // Fetch Profile Data
            FB.api("/me/picture?width=180&height=180", (img) => {
                if (img.data?.url) $(".agario-profile-picture").attr("src", img.data.url);
            });
            this.fetchFacebookProfile();
        } else {
            this.logout();
        }
    }

    fetchFacebookProfile() {
        FB.api('/me', { fields: 'first_name, last_name, gender, id' }, (data) => {
            this.updateUserProfile(data.first_name, data.id, data.first_name); // Simplified mapping
            this.updateUIForLogin('facebook', Premadeletter126);
        });
        // Fetch friends
        FB.api('/me/friends', (response) => { window.master.fbUsers = response.data; }, {scope: 'user_friends'});
    }

    initGoogle() {
        if (document.URL.includes('jimboy3100.github.io')) return;

        window.gapiAsyncInit = () => {
            gapi.load("auth2", () => {
                this.googleAuthApi = gapi.auth2.init({
                    client_id: this.config.google_client_id,
                    cookie_policy: "single_host_origin",
                    scope: "profile",
                    app_package_name: "com.miniclip.agar.io"
                });
                
                const btn = document.getElementById("gplusLogin");
                if(btn) {
                    this.googleAuthApi.attachClickHandler(btn, {}, 
                        (user) => this.handleGoogleResponse(user), 
                        (err) => console.error(err)
                    );
                }
            });
        };
    }

    handleGoogleResponse(googleUser) {
        const profile = googleUser.getBasicProfile();
        const token = googleUser.getAuthResponse().id_token;
        
        this.doLogin('google', token);
        
        $(".agario-profile-picture").attr("src", profile.getImageUrl());
        this.updateUserProfile(profile.getGivenName(), googleUser.getId(), profile.getGivenName());
        this.updateUIForLogin('google', Premadeletter126);
    }

    doLogin(context, token) {
        this.state.context = context;
        this.state.accessToken = token;
        this.state.loggedIn = true;

        if (window.MultiPending) {
            // Handle LegendMod Multibox Tokens
            if (context === 'facebook') master.accessTokenFB = token;
            if (context === 'google') master.accessTokenGPlus = token;
            MultiTokenReady(window.MultiPending);
            window.MultiPending = null;
        }

        // Send to Core
        if (window.core) {
            if (context === 'facebook' && window.core.sendFbToken) window.core.sendFbToken(token);
            if (context === 'google' && window.core.sendGplusToken) window.core.sendGplusToken(token);
        }
    }

    logout() {
        this.state.loggedIn = false;
        this.state.accessToken = null;
        this.state.context = null;
        
        if (this.googleAuthApi) this.googleAuthApi.signOut();
        
        localStorage.removeItem("storeObjectInfo");
        this.updateUIForLogout();
    }

    // --- Server Connection ---

    

    async findServer(region = this.state.region, mode = this.state.gameMode) {
        const now = Date.now();
        // Debounce logic
        if (this.state.findingServer && (now - this.state.findingServer < 500)) return;
        this.state.findingServer = now;

        if (window.core) window.core.disconnect();

        // Construct Handshake Packet (Protocol specific)
        const packet = this.buildHandshakePacket(region, mode);

        try {
            const response = await this.makeMasterRequest("findServer", packet);
            const endpoints = response.endpoints;
            
            if (endpoints && endpoints.https !== "0.0.0.0:0") {
                this.state.serverIP = endpoints.https;
                if (response.token) this.state.partyToken = response.token;
                
                this.connect(this.state.serverIP);
            } else {
                // Retry with backoff
                setTimeout(() => this.findServer(region, mode), 1000);
            }
        } catch (e) {
            console.error("FindServer failed", e);
            setTimeout(() => this.findServer(region, mode), 2000);
        }
    }

    connect(ip) {
        let wsUrl = `wss://${ip}`;
        if (this.state.gameMode === ":party" && this.state.partyToken) {
            wsUrl += `?party_id=${encodeURIComponent(this.state.partyToken)}`;
        }
        
        this.state.ws = wsUrl;
        if (window.core) window.core.connect(wsUrl);
    }

    reconnect(force = false) {
        if (this.state.region) {
            if (!force && this.state.serverIP) {
                this.connect(this.state.serverIP);
            } else {
                if (!document.URL.includes('jimboy3100.github.io')) {
                    this.findServer(this.state.region, this.state.gameMode);
                }
            }
        }
    }

    // --- Helpers ---

    makeMasterRequest(endpoint, data) {
        return new Promise((resolve, reject) => {
            $.ajax({
                url: `https://${this.config.master_url}/${this.config.endpoint_version}/${endpoint}`,
                type: "POST",
                data: data,
                processData: false,
                dataType: "json",
                headers: {
                    "Accept": "text/plain",
                    "Content-Type": "application/octet-stream",
                    "x-support-proto-version": this.state.xProtoVersion,
                    "x-client-version": this.state.clientVersion
                },
                success: resolve,
                error: reject
            });
        });
    }

    buildHandshakePacket(version, region) {
        // Legacy byte construction logic preserved for compatibility
        // In a full rewrite, use DataView
        const strToBytes = (str) => {
            const arr = [str.length];
            for (let i = 0; i < str.length; i++) arr.push(str.charCodeAt(i));
            return arr;
        };

        const output = [10, 0, 10]; // Header placeholder
        const verBytes = strToBytes(version);
        const regBytes = strToBytes(region);
        
        output.push(...verBytes);
        output.push(18);
        output.push(...regBytes);
        
        // Update length byte
        output[1] = 4 + verBytes.length + regBytes.length; // Approximate logic from original
        
        return new Uint8Array(output);
    }

    // --- UI Helpers ---

    updateUserProfile(name, uid, displayName) {
        $("#UserProfileName1").text(name || "Guest");
        $("#UserProfileUID1").val(uid || "");
        $("#replayuid").val(uid || "");
        
        localStorage.setItem("userfirstname", name);
        localStorage.setItem("userid", uid);
    }

    updateUIForLogin(provider, msg) {
        $("#helloContainer").attr("data-logged-in", "1");
        $("#login-google").toggleClass("barf", provider === 'google');
        $("#login-facebook").toggleClass("barf", provider === 'facebook');
        toastr.info(`<b>[${Premadeletter123}]:</b> ${msg} ${provider === 'google' ? 'Google' : 'Facebook'}!`);
    }

    updateUIForLogout() {
        $("#UserProfileName1").text("Guest");
        $(".agario-profile-picture").attr('src', 'https://jimboy3100.github.io/banners/profilepic_guest.png');
        // ... Reset progress bars and other UI elements
        if(typeof potionsLogout === 'function') potionsLogout();
    }

    refreshRegionInfo() {
        this.makeMasterRequest("info", null).then(data => {
            const regions = data.regions;
            for (const key in regions) {
                if (regions.hasOwnProperty(key)) {
                    let name = REGION_NAMES[key] || REGION_NAMES[this.state.region] || key;
                    $(`#region option[value="${key}"]`).text(`${name} (${regions[key].numPlayers})`);
                }
            }
        }).catch(console.error);
    }
    
    setupUIListeners() {
        // Event delegation for static buttons
        $(document).on("click", ".btn-play, .btn-play-guest", (e) => {
            e.preventDefault();
            this.setNick();
        });
        
        $("#region").on("change", (e) => {
            this.state.region = $(e.target).val();
            localStorage.setItem("location", this.state.region);
            this.reconnect(true);
        });
        
        $("#gamemode").on("change", (e) => {
            this.state.gameMode = $(e.target).val();
            this.reconnect(true);
        });
    }

    setNick() {
        // Clean nickname logic
        let nick = $("#nick").val() || "";
        // Remove joiner chars if too long
        while (this.fancyCount(nick) > 15) {
            nick = nick.slice(0, -1);
        }
        if (window.core) window.core.sendNick(nick);
    }
    
    fancyCount(str) {
        const joiner = "\u{200D}";
        return str.split(joiner).reduce((acc, s) => acc + Array.from(s).length, 0);
    }
}

// --- Bootstrap ---
const legendMaster = new LegendModMaster();