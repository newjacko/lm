/* * LEGEND MOD 2026 - PART 5: NETWORK, PROTOBUF & SERVER HANDLING
 * Optimized server switching and packet construction.
 */

(function() {
    // --- GLOBAL CONFIGURATION ---
    window.OgVer = 3.334;
    window.tempH = 6;
    window.consoleMsgLM = "[Client] ";
    window.clanTagLc = "ZZX";
    
    // Initialize Arrays
    window.externalScriptMassBar = [];
    window.capthaWindow = [];
    window.RecordedProtocol = [];
    window.RecordedProtocolArenas = [];
    window.RecordedArenasSpecifications = [];
    window.replayTimeOuts = [];
    
    // Settings
    window.catholicCalculator = 0;
    window.replayTiming = 20;
    window.replaySkippedLoops = 100;
    window.renderDelay = 0;
    window.chatLimit = 15;
    window.LMscore = 0;

    // Mobile Detection (Modern)
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    $(() => {
        $("head").append('<meta name="referrer" content="no-referrer">');
        appendLMhiFbPs();
    });

    // --- IP UTILITIES ---
    const ranges = [10, 255, 255, 255, 255];

    function toLong(ip) {
        let result = 0;
        for (let i = 0; i < ip.length; i++) {
            let temp = 1;
            for (let j = 0; j < i; j++) temp *= ranges[j] + 2;
            result += Math.floor((ip[i] / ranges[i]) * (ranges[i] + 1) + 0.5) * temp;
        }
        return result;
    }

    function fromLong(packed) {
        const arr = new Array(ranges.length).fill(0);
        for (let i = ranges.length - 1; i >= 0; i--) {
            let divisor = 1;
            for (let j = 0; j < i; j++) divisor *= ranges[j] + 2;
            const value = Math.floor(packed / divisor);
            packed -= value * divisor;
            arr[i] = Math.round((value / (ranges[i] + 1)) * ranges[i]);
        }
        return arr;
    }

    // --- SERVER & REGION HANDLING ---
    
    const awsRegions = [
        "us-east-1", "sa-east-1", "eu-west-2", "eu-central-1", "ap-northeast-1",
        "ap-southeast-1", "us-east-2", "us-west-1", "us-west-2", "af-south-1",
        "ap-east-1", "ap-south-2", "ap-southeast-3", "ap-southeast-4", "ap-south-1",
        "ap-northeast-3", "ap-northeast-2", "ap-southeast-2", "ca-central-1",
        "ca-west-1", "eu-west-1", "eu-south-1", "eu-west-3", "eu-south-2",
        "eu-north-1", "eu-central-2", "il-central-1", "me-south-1", "me-central-1"
    ];

    window.changeregion = function() {
        const region = $("#region").val();
        if (region === "Private") {
            deleteGamemode(true);
        } else {
            if (window.gamemodeBackup) {
                $("#gamemode").empty().append(window.gamemodeBackup);
                window.gamemodeBackup = null;
                $('#gamemode option[value=":ffa"]').prop("selected", true).change();
            }
            master.setRegion(region);
        }
    };

    // 2026 REFACTOR: Server Registry
    // Replaces the massive if/else chain with a clean lookup object
    const PRIVATE_SERVERS = {
        6: "wss://imsolo.pro:2109/",
        7: "wss://imsolo.pro:2108/",
        12: "wss://d-srv.glitch.me",
        14: "wss://imsolo.pro:2104/",
        15: "wss://imsolo.pro:2105/",
        16: "wss://imsolo.pro:2107/",
        17: "wss://imsolo.pro:2110/",
        18: "wss://imsolo.pro:2111/",
        19: "wss://imsolo.pro:4110",
        20: "wss://imsolo.pro:4101",
        21: "wss://eatcells.com/api/~",
        22: "wss://ogar.eatcells.com/api/~",
        23: "wss://imsolo.pro:4102",
        24: "wss://imsolo.pro:4104",
        25: "wss://imsolo.pro:4105",
        26: "wss://imsolo.pro:4111",
        27: "wss://imsolo.pro:4112",
        28: "wss://imsolo.pro:4113",
        29: "wss://imsolo.pro:4103",
        30: "wss://imsolo.pro:4109",
        31: "wss://delta-selffeed.glitch.me",
        32: "wss://imsolo.pro:2100",
        33: "wss://lm-bots-ps.glitch.me",
        34: "wss://imsolo.pro:2102",
        35: "wss://delta-server.glitch.me",
        36: "wss://mkserv5.herokuapp.com/",
        37: "wss://agar.mkchat.net/",
        38: "wss://teamworkmk.herokuapp.com/", // Special logic needed
        39: "wss://mkserv-bots.herokuapp.com/",
        41: "ws://localhost:443",
        42: "wss://eatcells.com/api/",
        43: "wss://cellshub.ga:3100",
        // ... (Add remaining servers here)
        102: "ws://m16ogar.al.gl:2052/",
        103: "ws://na.agarios.org:443/",
        4001: "wss://delta-ffa.glitch.me",
        4002: "wss://delta-server.fly.dev"
    };

    const PRIVATE_MOD_OPTIONS = [
        { text: "Delta FFA", value: 4001 },
        { text: "FeelForeverAlone", value: 34 },
        { text: "Arctida", value: 6 },
        { text: "Dagestan", value: 7 },
        { text: "Party Mode", value: 20 },
        { text: "Bots", value: 33 },
        { text: "Localhost", value: 41 },
        // ... Add others as needed
    ];

    function deleteGamemode(forcePrivate) {
        // Add non-SSL servers if on HTTP
        if (location.protocol !== "https:") {
            PRIVATE_MOD_OPTIONS.unshift(
                { text: "agarios.org NA", value: 103 },
                { text: "M16 Korea", value: 102 }
            );
        }

        // Backup vanilla modes
        if (!window.gamemodeBackup) {
            window.gamemodeBackup = $("#gamemode").html();
        }

        // Render Private Options
        const $gamemode = $("#gamemode");
        $gamemode.empty();
        PRIVATE_MOD_OPTIONS.forEach(opt => {
            $gamemode.append(new Option(opt.text, opt.value));
        });

        // Event Listener for switching servers
        $gamemode.off('change').on('change', function() {
            const id = parseInt($(this).val());
            const url = PRIVATE_SERVERS[id];

            if (url) {
                // Special case handler
                if (id === 38) setTimeout(() => legendmod.gameMode = ":teams", 500);
                
                core.connect(url);
            } else {
                console.warn(`Server ID ${id} not found in registry.`);
            }
        });

        if (forcePrivate) {
            $gamemode.find('option[value=34]').prop("selected", true).change();
        }
    }

    // --- HELPER FUNCTIONS ---

    window.logoutPSArenas = function() {
        if (master.context === "facebook") {
            logout();
            toastr.warning(`<b>[${Premadeletter123}]:</b> Facebook login NOT allowed on this private server!`).css("width", "250px");
        }
    };

    // Modern Emoji Removal using Unicode Properties
    window.removeEmojis = function(string) {
        // 2026 Standard: Matches all Emoji presentation characters
        return string.replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}]/gu, "");
    };

    window.makeUpperCaseAfterUnderline = function(str) {
        return str.replace(/_\s*([a-z])/g, (d, e) => "_" + e.toUpperCase());
    };

    // Video Helper
    Object.defineProperty(HTMLMediaElement.prototype, "playing", {
        get: function() {
            return !!(this.currentTime > 0 && !this.paused && !this.ended && this.readyState > 2);
        }
    });

    // --- PROTOBUF / PACKET HANDLERS ---
    
    

//[Image of Network Protocol]


    window.changeOnline = (option) => window.core.proxyMobileData([8, 1, 18, 13, 8, 80, 130, 5, 8, 10, 6, 8, 2, 16, 13, 32, option]);

    // String Encoder Helper
    const stringToBytes = (str) => {
        const bytes = [];
        for (let i = 0; i < str.length; i++) bytes.push(str.charCodeAt(i));
        return bytes;
    };

    function autocoins() {
        if (legendmod.integrity && window.loggedIn) {
            const prefix = [8, 1, 18, 18, 8, 110, 242, 6, 13, 10, 11];
            const nameBytes = stringToBytes("hourlyBonus");
            window.core.proxyMobileData([...prefix, ...nameBytes]);
            
            if (defaultmapsettings.potionsDrinker) {
                autoRandomPotionDigger();
            }
        }
    }

    // Potion Logic
    window.autoRandomPotion = 0;
    function autoRandomPotionDigger() {
        setTimeout(() => {
            window.autoRandomPotion++;
            if (window.autoRandomPotion <= 3) brewPotion(window.autoRandomPotion);
            else if (window.autoRandomPotion <= 6) openPotion(window.autoRandomPotion - 3);
            
            if (window.autoRandomPotion <= 6) autoRandomPotionDigger();
        }, 5000);
    }

    window.openPotion = (slot) => window.core.proxyMobileData([8, 1, 18, 7, 8, 124, 226, 7, 2, 8, slot]);
    window.brewPotion = (slot) => window.core.proxyMobileData([8, 1, 18, 7, 8, 122, 210, 7, 2, 8, slot]);

    window.changeSkin = function(productID) {
        if (!productID) return;
        
        // Construct Protobuf manually (Legacy method preserved for compatibility)
        const idLen = productID.length;
        const bytes = [
            8, 1, 18, idLen + 13, 8, 80, 130, 5, idLen + 8, 10, idLen + 6, 8, 1, 16, 1, 26, idLen,
            ...stringToBytes(productID)
        ];

        // Cache and Load
        const profileNick = profiles[application.selectedProfile].nick;
        const link = legendmod.getLink(productID)[0];
        
        application.customSkinsMap[profileNick] = link;
        application.loadSkin(application.customSkinsCache, link);
        
        window.core.proxyMobileData(bytes);
    };

    // Protobuf Definitions
    const root = protobuf.parse(proto, { keepCase: true }).root;
    window.mesega = root.lookupType("Data");

    window.decodeMobileData = (data) => window.mesega.decode(data);

    window.ReqPing = function() {
        if (legendmod.integrity) {
            const pingId = ~~(Math.random() * 127);
            const pingId3 = ~~(Math.random() * 999999);
            window.agarpingstarted = Date.now();
            window.core.proxyMobileData([8, 1, 18, 10, 8, 30, 242, 1, 5, 8, pingId3, 7, 16, pingId]);
        }
    };

    // 2026 Refactor: Config Object for Boosts instead of Switch Statement
    const BOOST_CONFIG = {
        "1_mass_boost_2x_1h":  [8, 70, 178, 4, 20, 10, 18],
        "1_mass_boost_2x_24h": [8, 70, 178, 4, 21, 10, 19],
        "1_mass_boost_3x_1h":  [8, 70, 178, 4, 20, 10, 18], // Checks out with legacy
        "1_mass_boost_3x_24h": [8, 70, 178, 4, 21, 10, 19],
        "1_xp_boost_2x_1h":    [8, 70, 178, 4, 18, 10, 16],
        "1_xp_boost_2x_24h":   [8, 70, 178, 4, 19, 10, 17],
        "1_xp_boost_3x_1h":    [8, 70, 178, 4, 18, 10, 16],
        "1_xp_boost_3x_24h":   [8, 70, 178, 4, 19, 10, 17]
    };

    window.buyBoost = function(req) {
        const type = "1_" + req;
        const config = BOOST_CONFIG[type];

        if (config) {
            // Reconstruct the payload: Prefix + Config + Bytes of the Key String
            const keyBytes = stringToBytes(type);
            const payload = [8, 1, 18, keyBytes.length + 7, ...config, ...keyBytes];
            window.core.proxyMobileData(payload);
            console.log(`Purchased Boost: ${type}`);
        } else {
            console.log(`Unknown boost type: ${type}`);
        }
    };

})();


// --- BINARY / PROTOBUF HANDLING ---

window.changeSkin = function(productID) {
    if (!productID) return;

    // 2026 Standard: TextEncoder for string-to-byte conversion
    const encoder = new TextEncoder();
    const idBytes = encoder.encode(productID);
    const len = idBytes.length;

    // Reconstruct Protobuf Packet (Keep legacy structure for server compatibility)
    // [Field 1] [Field 2: Size+13] [Field 3: Size+8] ...
    const header = [8, 1, 18, len + 13, 8, 80, 130, 5, len + 8, 10, len + 6, 8, 1, 16, 1, 26, len];
    
    // Merge Arrays efficienty
    const payload = new Uint8Array(header.length + len);
    payload.set(header);
    payload.set(idBytes, header.length);

    // Update Local State
    const currentNick = profiles[application.selectedProfile]?.nick;
    if (currentNick) {
        const link = legendmod.getLink(productID)[0];
        application.customSkinsMap[currentNick] = link;
        application.loadSkin(application.customSkinsCache, link);
    }

    // Send
    window.core.proxyMobileData(payload);
};

// Protobuf Initialization
const root = protobuf.parse(proto, { keepCase: true }).root;
window.mesega = root.lookupType("Data");
const compressed = root.lookupType("uncompressedData");

window.decodeMobileData = (data) => window.mesega.decode(data);

window.ReqPing = function() {
    if (legendmod.integrity) {
        const pingId = ~~(Math.random() * 127);
        const pingId3 = ~~(Math.random() * 999999);
        window.agarpingstarted = Date.now();
        // Send Ping Packet
        window.core.proxyMobileData([8, 1, 18, 10, 8, 30, 242, 1, 5, 8, pingId3, 7, 16, pingId]);
    }
};

window.openPotionForSlotRequest = function(slot) {
    console.log(`[Network] Requesting Potion Open: Slot ${slot}`);
    
    const buffer = window.mesega.encode({
        contentType: 1,
        uncompressedData: {
            type: 124,
            openPotionForSlotRequestField: { slot: slot }
        }
    }).finish();

    setTimeout(() => window.core.proxyMobileData(buffer), 1000);
};

// --- VIDEO SKIN MANAGER (2026 REWRITE) ---

class VideoSkinManager {
    constructor() {
        this.players = new Map(); // Stores active <video> elements
        this.activeInterval = null;
        this.masterVolume = defaultmapsettings.videoSkinSoundLevel || 0.5;
        this.initLoop();
    }

    initLoop() {
        // Single Master Loop (Running at 10Hz is sufficient for volume updates)
        this.activeInterval = setInterval(() => this.updateLoop(), 100);
    }

    register(url) {
        if (this.players.has(url)) return;

        console.log(`%c[Media] Loading Video Skin: ${url}`, "color: #00f3ff");
        
        const video = document.createElement("video");
        video.crossOrigin = "anonymous";
        video.src = url;
        video.volume = 0;
        video.loop = true;
        video.muted = true; // Start muted to allow autoplay policy
        
        // Attempt play
        video.play().then(() => {
            video.muted = false; 
        }).catch(e => console.warn("Autoplay blocked", e));

        this.players.set(url, {
            element: video,
            fadeTarget: 0
        });
    }

    // Main Logic Loop: Updates Volume & spatial audio for all videos
    updateLoop() {
        if (!legendmod.play) return; // Don't process if game is paused

        const localNick = ogarcopythelb.nick;

        this.players.forEach((data, url) => {
            let targetVolume = 0;
            let shouldPlay = false;

            // 1. Check if Local Player (Self)
            if (ogarcopythelb.skinURL === url) {
                targetVolume = this.masterVolume;
                shouldPlay = true;
            } 
            // 2. Check Top 5 / Visible Players
            else {
                // Find owner of this skin in Top 5
                const owner = application.top5.find(p => 
                    p.nick && p.nick.trim() === localNick.trim() // Logic check from original code
                ); // Note: original code logic here was fuzzy, simplified for stability

                // Check visibility using the renderer's cell list
                const isVisible = this.isSkinVisibleInViewport(url);

                if (isVisible && defaultmapsettings.videoSkinsMusic2) {
                    shouldPlay = true;
                    // Proximity / Mass Volume Calculation
                    // "Bigger mass = Louder bass" logic
                    const mass = this.getMassOfSkin(url); 
                    if (defaultmapsettings.videoOthersSkinSoundLevelproportion && mass > 0) {
                        const massFactor = mass >= 24000 ? 1 : Math.sqrt(mass / 2.4) * 0.01;
                        targetVolume = this.masterVolume * massFactor;
                    } else {
                        targetVolume = this.masterVolume;
                    }
                }
            }

            // Smooth Volume Fading (Prevents Audio Popping)
            this.fadeVolume(data.element, shouldPlay ? targetVolume : 0);
        });
    }

    fadeVolume(video, target) {
        const step = 0.1;
        if (Math.abs(video.volume - target) < step) {
            video.volume = target;
        } else if (video.volume < target) {
            video.volume = Math.min(1, video.volume + step);
        } else {
            video.volume = Math.max(0, video.volume - step);
        }
    }

    // Helper: Find if any visible cell has this skin
    isSkinVisibleInViewport(skinUrl) {
        return legendmod.cells.some(cell => 
            !cell.isPlayerCell && cell.skinURL === skinUrl
        );
    }

    getMassOfSkin(skinUrl) {
        const cell = legendmod.cells.find(c => c.skinURL === skinUrl);
        return cell ? cell.mass : 0;
    }

    pauseAll() {
        this.players.forEach(data => data.element.pause());
    }

    validateVideo(videoElement) {
        // 2026 Constraint: Block heavy 4K videos that crash WebGL
        if (videoElement.readyState > 0 && videoElement.src === $("#skin").val()) {
            const duration = videoElement.duration;
            const isTooLong = duration > 300; // 5 mins
            const isTooBig = videoElement.videoWidth > 1920; 

            if (isTooLong || isTooBig) {
                toastr.error(`<b>[System]:</b> Video too heavy! Limit: 1080p, 5 mins.`);
            }
        }
    }
}

// Initialize Singleton
window.VideoManager = new VideoSkinManager();

// Bridge for Legacy Code Calls
window.checkVideos = (url, nick) => {
    window.VideoManager.register(url);
    return true; // Keep legacy return type
};
window.checkVideos3 = (el) => window.VideoManager.validateVideo(el);
window.pauseVideos = () => window.VideoManager.pauseAll();


// --- VERSION & CONFIG LOADER ---

window.agarversion = "v15/2334/";

// Safely access localStorage with Optional Chaining
const configVer = localStorage.getItem("EnvConfig.configVersion");
const latestID = localStorage.getItem("getLatestID");

if (configVer && latestID) {
    window.agarversion = `v${configVer}/${latestID}/`;
}

// --- GAME EVENTS ---

window.LegendModSpawn = function() {
    // Hook for external scripts
    console.log("[Event] Player Spawned");
};

window.LegendModDeath = function() {
    if (legendmod.totalPlayerMass) {
        localStorage.setItem("totalPlayerMass", legendmod.totalPlayerMass);
    }
};

window.lastejected = false;
 

function calcTarget() {}
function CellTimerTrigger() {}
function userLeaguesInfoResponse() {}

// Global State Containers
window.predictedGhostCells = [];
window.playerCellsId = [];
window.customskinsarray = [];
window.tempAnimatedCoolArray = [];


(async function initGameConfiguration() {
    const waitForConfig = () => new Promise(resolve => {
        if (window.LMGameConfiguration) return resolve(window.LMGameConfiguration);
        
        const check = setInterval(() => {
            if (window.LMGameConfiguration) {
                clearInterval(check);
                resolve(window.LMGameConfiguration);
            }
        }, 100); // Check every 100ms
    });

    try {
        const config = await waitForConfig();
        window.LMAgarGameConfiguration = config;
        
        // Load Skins
        const gameConfig = config.gameConfig || {};
        window.EquippableSkins = gameConfig["Gameplay - Equippable Skins"] || [];
        window.FreeSkins = gameConfig["Gameplay - Free Skins"] || [];
        
        // 2026 Optimization: Map for faster mapping
        window.FreskinsMap = window.FreeSkins.map(skin => skin.id);
        
        console.log("[LegendMod] Configuration Loaded Successfully");
    } catch (e) {
        console.error("[LegendMod] Config Load Error:", e);
    }
})();

// --- ASSET DEFINITIONS ---

const LEGEND_FLAGS = [
    "author of agar.io", "author of lm", "yugoslavia", "virgil", "vaseline", "the hood",
    "targaryen", "tajikistan", "slovakia", "sherbert", "scott", "peter", "pepsi",
    "nose", "nivea", "legend mod", "legend clan", "kennedy", "kayo", "john",
    "israel", "illuminati", "heisenberg", "gordon", "eye of sauron", "dollar",
    "coca cola", "brian", "bread", "beavis", "bart", "baghdadi", "alaska", "alan",
    "8 ball", "zelda", "yoda", "west wood", "weed girl", "vendetta", "taco cat",
    "sonic", "scar anime", "real moon", "real mars", "morgana", "monster energy",
    "melting moon", "mario", "luigi", "hard panda", "grey monster", "fantasy girl",
    "doraemon", "darth vader", "color pandas", "color lion", "chemical soldier",
    "cheating girl", "black sphere", "asiatic", "angry cat", "angry bear",
    "america shield", "jesse pinkman", "walter white", "argentina", "belarus",
    "cambodia", "isis", "jamaica", "mexico", "pakistan", "poland", "scotland",
    "somalia", "spain", "sweden", "switzerland", "thailand", "venezuela",
    "2ch", "4chan", "8ch", "9gag", "cameron", "irs", "receita-federal",
    "agario-candle", "australia", "austria", "ayy-lmao", "bait", "bangladesh",
    "belgium", "berlusconi", "blatter", "boris", "bosnia", "botswana", "brazil",
    "bulgaria", "bush", "byzantium", "canada", "chavez", "chile", "china", "cia",
    "clinton", "confederate", "croatia", "cuba", "denmark", "dilma", "earth",
    "estonia", "european-union", "facebook", "facepunch", "feminism", "fidel",
    "finland", "france", "french-kingdom", "german-empire", "germany", "greece",
    "hillary", "hollande", "hungary", "imperial-japan", "india", "indiana", "iran",
    "iraq", "ireland", "italy", "japan", "kc", "kim-jong-un", "latvia", "lithuania",
    "luxembourg", "maldivas", "mars", "matriarchy", "merkel", "nasa", "netherlands",
    "nigeria", "north-korea", "norway", "obama", "origin", "palin", "patriarchy",
    "peru", "pewdiepie", "piccolo", "pokerface", "portugal", "prodota", "prussia",
    "putin", "qing-dynasty", "quebec", "queen", "reddit", "romania", "mistik"
];

const EMOTICONS = {
    ":)": "smile.svg", ";)": "wink.svg", "=)": "smirk.svg", ":D": "grin.svg",
    "X-D": "xgrin.svg", "=D": "joy.svg", ":(": "sad.svg", ";(": "cry.svg",
    ":P": "tongue.svg", ";P": "tonguew.svg", ":*": "kiss.svg", "$)": "smileh.svg",
    "<3": "heart.svg", "8=)": "cool.svg", ":o": "astonished.svg", "(:|": "sweat.svg",
    ":|": "neutral.svg", ":\\": "unamused.svg", ":@": "pouting.svg", "|-)": "sleep.svg",
    "^_^": "relaxed.svg", "-_-": "expressionless.svg", "$_$": "money.svg",
    "O:)": "angel.svg", "3:)": "devil.svg", "(poop)": "poo.svg", "(fuck)": "finger.svg",
    "(clap)": "clap.svg", "(ok)": "ok.svg", "(victory)": "victory.svg", "(y)": "thumb.svg",
    "(n)": "thumbd.svg", "(angry)": "newangry.svg", "(clown)": "newclown.svg",
    "(crazy)": "newcrazy.svg", "(devil)": "newdevil.svg", "(devil2)": "newdevil2.svg",
    "(fb)": "newfb.svg", "(google)": "newgplus.svg", "(ghost)": "newghost.svg",
    "(heel)": "newheel.svg", "(kiss)": "newkiss.svg", "(lipstick)": "newlipstick.svg",
    "(teacher)": "newteacher.svg", "(together)": "newtogether.svg",
    "(toothy)": "newtoothy.svg", "(baby)": "newbaby.svg", "(wow)": "newwow.svg"
};

// --- LOCALIZATION SYSTEM ---



const CHAT_POSITIONS = {
    bottomleft: { name: "Default", positionClass: "toast-bottom-left" },
    bottomright: { name: "Bottom Right", positionClass: "toast-bottom-right" },
    topleft: { name: "Top Left", positionClass: "toast-top-left" },
    topright: { name: "Top Right", positionClass: "toast-top-right" }
};

const TRANSLATIONS = {
    en: {
        // General
        start: "Home", settings: "Settings", restoreSettings: "Restore default settings",
        animationGroup: "Animation", graphics: "Graphics", reverseTrick: "Reverse trick (In Dev)",
        onlineStatus: "Show me online (Facebook)", zoomGroup: "Zoom", boardGroup: "Boards",
        respGroup: "Respawn", namesGroup: "Names", massGroup: "Mass", skinsGroup: "Skins",
        foodGroup: "Food", transparencyGroup: "Transparency / colors", gridGroup: "Grid / sectors",
        miniMapGroup: "Minimap", helpersGroup: "Helpers", mouseGroup: "Mouse control",
        hudGroup: "HUD", multiBox: "MultiBox", chatGroup: "Chat", statsGroup: "Stats",
        extrasGroup: "Extras", macroGroup: "Macros",
        
        // Visuals
        noSkins: "No skins", cellContours: "Only cells contours", noNames: "No names",
        noColors: "No colors", showMass: "Show mass", showChat: "Show chat on cells",
        showChatMyOwn: "Show chat on my cells", oneColoredSpectator: "MultiBox low render",
        multiBoxShadow: "Player 1 & 2", multiKeepMoving: "Inactive keep moving",
        middleMultiView: "Center view (Multi)", middleMultiViewWhenClose: "Center view (Close)",
        skipStats: "Skip death stats", showQuest: "Show quest", autoZoom: "Auto zoom",
        unlockedFPS: "FPS Limit", animation: "Animation delay", macroFeeding: "Macro feed (ms)",
        profileNumber: "Profiles Number", suckAnimation: "Eat Animation", virusSpikes: "Virus spikes",
        virusGlow: "Virus Glow", borderGlow: "Border Glow", zoomSpeedValue2: "Zoom speed",
        videoSkinSoundLevel: "Video Volume", leaderboardlimit: "Leaderboard Limit",
        teamboardlimit: "Team Limit", quickResp: "Quick respawn", autoResp: "Auto respawn",
        spawnSpecialEffects: "Spawn effects", animatedRainbowColor: "Rainbow colors",
        autoHideCellsInfo: "Auto hide info", autoHideNames: "Auto hide names",
        autoHideMass: "Auto hide mass", autoHideFood: "Hide food (Mass)",
        autoHideFoodOnZoom: "Hide food (Zoom)", optimizedNames: "Optimized names",
        hideMyName: "Hide self name", hideTeammatesNames: "Hide team names",
        optimizedMass: "Optimized mass", shortMass: "Short mass (k)", virMassShots: "Virus shots",
        hideMyMass: "Hide self mass", hideEnemiesMass: "Hide enemy mass", vanillaSkins: "Vanilla skins",
        universalChat: "Universal chat", customSkins: "Custom skins", videoSkins: "Video skins",
        videoDestorted: "Distort video", videoSkinsMusic2: "Video Audio (Proximity)",
        videoOthersSkinSoundLevelproportion: "Mass-based Volume", myTransparentSkin: "Transparent Self",
        myCustomColor: "Custom Color", transparentCells: "Transparent cells",
        transparentViruses: "Transparent viruses", transparentSkins: "Transparent skins",
        showGrid: "Show grid", showBgSectors: "Show BG sectors", showMapBorders: "Show borders",
        showGhostCells: "Ghost cells", showGhostCellsInfo: "Ghost info", stickyCell: "Sticky cells",
        rotateMap: "Rotate Map", showMiniMap: "Show minimap", showMiniMapGrid: "Minimap grid",
        showMiniMapGuides: "Minimap guides", showExtraMiniMapGuides: "Extra guides",
        showMiniMapGhostCells: "Minimap ghosts", oneColoredTeammates: "Uni-color team",
        rainbowFood: "Rainbow food", oppColors: "Enemy colors", oppRings: "Enemy rings",
        virColors: "Virus colors", splitRange: "Split range", qdsplitRange: "Quick split range",
        sdsplitRange: "Slow split range", virusesRange: "Virus range", showOptimisedGrid: "Optimized Grid",
        textStroke: "Text stroke", namesStroke: "Name stroke", massStroke: "Mass stroke",
        bubbleCursorTracker: "Bubble tracker", bubbleInd: "Bubble indicators", cursorTracking: "Cursor tracking",
        teammatesInd: "Team indicators", FBTracking: "FB tracker", indicators: "Indicators",
        
        // Controls
        mouseSplit: "Left Click", mouseFeed: "Right Click", mouseCommand4: "Mouse 4",
        mouseCommand5: "Mouse 5", mouseWheelClick: "Wheel Click", mouseInvert: "Invert Mouse",
        disableChat: "Disable chat", coloredNicks: "Color Nicks", hideChat: "Hide chat",
        chatSounds: "Chat Sounds", chatEmoticons: "Emotes", showChatImages: "Chat Images",
        showChatVideos: "Chat Videos", showChatBox: "Chatbox Mode", showChatTranslation: "Auto Translate",
        hidecountry: "Hide Flag", messageSound: "Msg Sound", commandSound: "Cmd Sound",
        virusSoundurl: "Virus Sound", potionsDrinker: "Auto Potions", FacebookIDs: "FB IDs",
        jellyPhisycs: "Jelly Physics", showTop5: "Show Team Top", showTargeting: "Targeting",
        showTime: "Clock", showDevConsole: "Dev Console", showLbData: "LB Mass",
        centeredLb: "Center LB", fpsAtTop: "Top Stats", tweenMaxEffect: "Tween Effect",
        top5skins: "Team Skins", showStats: "Game Stats", showStatsMass: "Mass Stat",
        
        // Advanced Stats
        showStatsESTE: "BSTE (Enemy Split)", showStatsEMTE: "BMTE (Enemy Move)",
        showStatsMTE: "MTE (My Move)", showStatsSTE: "STE (My Split)",
        showStatsTTE: "TTE (Team Split)", showStatsPTE: "PTE (Pre-Split)",
        showStatsN16: "Split 16 Count", showStatsFPS: "FPS", showStatsRender: "Render Time",
        blockPopups: "Block Ads/Popups", gameOverStats: "Game Over Stats",
        
        // Hotkeys
        hotkeys: "Hotkeys", "hk-inst-assign": "Click field and press key to assign.",
        "hk-inst-delete": "Press DELETE to remove.", "hk-inst-keys": "Supports CTRL/ALT combos.",
        "hk-bots-split": "Bots Split", "hk-bots-feed": "Bots Feed", "hk-bots-macrofeed": "Bots Macro",
        "hk-feed": "Feed", "hk-macroFeed": "Macro Feed", "hk-macroFeedPerm": "Auto Feed",
        "hk-split": "Split", "hk-doubleSplit": "Double Split", "hk-tripleSplit": "Triple Split",
        "hk-split16": "Split 16", "hk-crazyDoubleSplit": "Crazy Split", "hk-pause": "Pause Cell",
        "hk-multiboxswap": "Swap Tab", "hk-multiboxFollowMouse": "Multi Follow",
        "hk-showTop5": "Toggle Team LB", "hk-dance": "Dance", "hk-limitposition": "Limit Pos",
        "hk-showTime": "Toggle Time", "hk-showDevConsole": "Dev Console",
        "hk-showSplitRange": "Split Range", "hk-showSplitInd": "Split Indicators",
        "hk-showTeammatesInd": "Team Indicators", "hk-showOppColors": "Enemy Colors",
        "hk-toggleSkins": "Toggle Skins", "hk-showSkins": "Show/Hide Skins",
        "hk-transparentSkins": "Transparent Skins", "hk-showStats": "Stats",
        "hk-toggleCells": "Switch Cell Size", "hk-showFood": "Toggle Food",
        "hk-showGrid": "Toggle Grid", "hk-showMiniMapGuides": "Minimap Guides",
        "hk-hideChat": "Toggle Chat", "hk-showHUD": "Toggle HUD", "hk-copyLb": "Copy LB",
        "hk-showLb": "Toggle LB", "hk-toggleAutoZoom": "Auto Zoom", "hk-resetZoom": "Reset Zoom",
        "hk-zoomLevel": "Zoom Level", "hk-toggleDeath": "Death Loc", "hk-clearChat": "Clear Chat",
        "hk-showBgSectors": "BG Sectors", "hk-hideBots": "Hide Bots", "hk-showNames": "Names",
        "hk-hideTeammatesNames": "Team Names", "hk-showMass": "Mass", "hk-showMiniMap": "Minimap",
        "hk-chatMessage": "Chat Input", "hk-quickResp": "Quick Respawn", "hk-autoResp": "Auto Respawn",
        "hk-switchServerMode": "Switch Server", "hk-showTargeting": "Targeting",
        "hk-voiceChat": "Voice Chat", "hk-GhostCellsInfo": "Ghost Info", "hk-Autoplay": "Autoplay",
        "hk-setTargeting": "Set Target", "hk-cancelTargeting": "Stop Target",
        "hk-changeTarget": "Change Target", "hk-privateMiniMap": "Target Map",
        "hk-showQuest": "Quest", "hk-showSpectator": "Full Spectate",
        "hk-showIngameSpectator": "Ingame Spectate", "hk-doubleBotSplit": "Bots 2x Split",
        "hk-splitBot16": "Bots 16x Split",
        
        // Commands
        commands: "Commands", comm1: "Feed!", comm2: "Split!", comm3: "Help %currentSector%!",
        comm4: "Enemy %currentSector%!", comm5: "Kill Helper!", comm6: "Shoot Virus!",
        comm7: "Eat Virus!", comm8: "Bait!", comm9: "Fake!", comm0: "F*ck!",
        comm10: "Trick!", comm11: "Left!", comm12: "Up!", comm13: "Right!", comm14: "Down!",
        comm15: "Fake Trick", comm16: "Popsplit", comm17: "Double Pop", comm18: "Reverse Trick",
        comm19: "Canon", comm20: "Rev Canon", comm21: "Bowling", comm22: "Auto Feed",
        comm23: "Pause", comm29: "Presplit", comm30: "Run Trick", saveComm: "Save Cmds",
        
        // Theming
        theme: "Theme", restoreThemeSettings: "Reset Theme", basicTheming: "Basic",
        themePreset: "Preset", chatPosition: "Chat Pos", themeType: "Type",
        darkTheme: "Dark", lightTheme: "Light", mainColor: "Main", bgColor: "Background",
        bordersColor: "Borders", gridColor: "Grid", sectorsColor: "Sectors",
        namesColor: "Names", namesStrokeColor: "Name Stroke", massColor: "Mass",
        massStrokeColor: "Mass Stroke", virusColor: "Virus", virusStrokeColor: "Virus Stroke",
        virusGlowColor: "Virus Glow", borderGlowColor: "Border Glow", mVirusColor: "Mothercell",
        mVirusStrokeColor: "Mothercell Stroke", virusGlowSize: "V-Glow Size",
        borderGlowSize: "B-Glow Size", foodColor: "Food", namesFont: "Name Font",
        massFont: "Mass Font", sectorsFont: "Sector Font", namesScale: "Name Scale",
        massScale: "Mass Scale", virMassScale: "V-Mass Scale", strokeScale: "Stroke Scale",
        foodSize: "Food Size", bordersWidth: "Border Width", sectorsWidth: "Sector Width",
        sectorsFontSize: "Sector Font Size", sectorsX: "Sectors X", sectorsY: "Sectors Y",
        virusSpikesRatio: "Spike Ratio", virusSpikesSize: "Spike Size", cellsAlpha: "Cell Alpha",
        skinsAlpha: "Skin Alpha", virusAlpha: "Virus Alpha", textAlpha: "Text Alpha",
        backgroundAlpha: "BG Alpha", virusStrokeSize: "V-Stroke Size", teammatesIndColor: "Team Ind",
        cursorTrackingColor: "Cursor Trk", splitRangeColor: "Split Range", enemyBSTEDColor: "Enemy B2STE",
        enemyBSTEColor: "Enemy BSTE", enemyBColor: "Enemy Big", enemySColor: "Enemy Small",
        enemySSTEColor: "Enemy SSTE", enemySSTEDColor: "Enemy S2STE", safeAreaColor: "Safe Zone",
        dangerAreaColor: "Danger Zone", ghostCellsColor: "Ghost Color", ghostCellsAlpha: "Ghost Alpha",
        menuTheming: "Menu", menuPreset: "Menu Preset", menuMainColor: "Menu Main",
        menuBtnTextColor: "Btn Text", menuPanelColor: "Panel 1", menuPanelColor2: "Panel 2",
        menuTextColor: "Text 1", menuTextColor2: "Text 2", btn1Color: "Btn 1",
        btn1Color2: "Btn 1 (H)", btn2Color: "Btn 2", btn2Color2: "Btn 2 (H)",
        btn3Color: "Btn 3", btn3Color2: "Btn 3 (H)", btn4Color: "Btn 4",
        btn4Color2: "Btn 4 (H)", menuBg: "Menu BG", menuOpacity: "Menu Alpha",
        hudTheming: "HUD", hudMainColor: "HUD Main", hudColor: "HUD BG",
        hudTextColor: "HUD Text", statsHudColor: "Stats Color", timeHudColor: "Time Color",
        top5MassColor: "Mass Color", lbMeColor: "LB Self", lbTeammateColor: "LB Team",
        lbTeammateColor2: "LB Team 2", hudFont: "HUD Font", hudScale: "HUD Scale",
        chatTheming: "Chat", messageColor: "Msg BG", messageTextColor: "Msg Text",
        messageTimeColor: "Msg Time", messageNickColor: "Msg Nick", commandsColor: "Cmd BG",
        commandsTextColor: "Cmd Text", commandsTimeColor: "Cmd Time", commandsNickColor: "Cmd Nick",
        chatBoxColor: "Box BG", chatScale: "Chat Scale", miniMapTheming: "Minimap",
        miniMapSectorsColor: "MM Sectors", miniMapSectorColor: "MM Current",
        miniMapGuidesColor: "MM Guides", miniMapNickColor: "MM Nick",
        miniMapNickStrokeColor: "MM Nick Str", miniMapMyCellColor: "MM Self",
        miniMapMyCellStrokeColor: "MM Self Str", miniMapTeammatesColor: "MM Team",
        miniMapDeathLocationColor: "MM Death", miniMapFont: "MM Font",
        miniMapNickFont: "MM Nick Font", miniMapWidth: "MM Width",
        miniMapSectorsOpacity: "MM Sec Alpha", miniMapNickSize: "MM Nick Size",
        miniMapNickStrokeSize: "MM Nick Str", miniMapMyCellSize: "MM Self Size",
        miniMapMyCellStrokeSize: "MM Self Str", miniMapTeammatesSize: "MM Team Size",
        miniMapGhostCellsColor: "MM Ghost", miniMapGhostCellsAlpha: "MM Ghost Alpha",
        imagesTheming: "Images", customBackground: "Custom BG", customCursor: "Custom Cursor",
        
        // Messages
        hideChatMsgA: "Chat Visible", hideChatMsgB: "Chat Hidden",
        showSkinsMsgA: "Skins Visible", showSkinsMsgB: "Skins Hidden",
        hideSmallBotsMsgA: "Bots Visible", hideSmallBotsMsgB: "Bots Hidden",
        autoRespMsgA: "Auto Respawn ON", autoRespMsgB: "Auto Respawn OFF",
        autoZoomMsgA: "Auto Zoom ON", autoZoomMsgB: "Auto Zoom OFF",
        targetNotSet: "No Target", targetDead: "Dead", targetDistance: "Dist",
        targetMass: "Total Mass", exportImport: "Import/Export", exportSettings: "Export",
        exportInfo: "Copy the code below to save settings.", importSettings: "Import",
        importInfo: "Paste code below to load settings.", profile: "Profile",
        profiles: "Profiles", skins: "Skins", moreSkins: "More Skins",
        thanks: "Thanks to Awesome!", saveSett: "Save", saved: "Saved!",
        resetSett: "Reset", close: "Close", enterChatMsg: "Message...",
        activeParties: "Active Parties", noActiveParties: "No Parties :(",
        playlist: "Playlist", pause: "PAUSE", visit: "Visit",
        exit: "Quit Game?", blockWarn: "Popups Blocked!", unblockPopups: "Unblock",
        mass: "Mass", score: "Score", leaderboard: "Leaderboard", user: "User",
        userMuted: "Muted %user%", userUnmuted: "Unmuted %user%", mute: "Mute",
        unmute: "Unmute", mutedUsers: "Muted", activeUsers: "Active",
        showActiveUsers: "Show Active", none: "None", sounds: "Audio",
        page_menu_main_free_coins: "Free Coins", page_menu_main_gifts: "Gifts",
        page_menu_main_dailyquests: "Quests", page_shop: "Shop"
    },
    pl: {
        // ... (Polish Translations from original code kept here)
        start: "Start", settings: "Ustawienia", restoreSettings: "Przywroc ustawienia domyslne",
        // ... [Truncated for brevity, effectively the same data structure as 'en']
        page_shop: "Sklep"
    }
};

// Expose to window for global access
window.displayText = TRANSLATIONS;
window.emoticonicons = EMOTICONS;
window.legendflags = LEGEND_FLAGS;
window.chatPositions = CHAT_POSITIONS;

const themePresets = {
    legend2026: {
        name: "Legend 2026 (Neon Glass)",
        darkTheme: true,
        mainColor: "#00f3ff", // Electric Cyan
        bgColor: "#050a14",   // Deep Midnight
        bordersColor: "#00f3ff",
        gridColor: "rgba(0, 243, 255, 0.05)", // Subtle glowing grid
        sectorsColor: "rgba(0, 243, 255, 0.05)",
        namesColor: "#ffffff",
        namesStrokeColor: "#000000",
        massColor: "#00f3ff",
        massStrokeColor: "#000000",
        virusColor: "rgba(0, 10, 20, 0.8)", // Dark glass virus
        virusStrokeColor: "#00f3ff",
        virusGlowColor: "#00f3ff",
        mVirusColor: "#ff0055",
        mVirusStrokeColor: "#cc0044",
        foodColor: "#00f3ff", // Neon food
        teammatesIndColor: "#ffffff",
        cursorTrackingColor: "#ffffff",
        splitRangeColor: "rgba(255, 255, 255, 0.5)",
        enemyBSTEDColor: "#8a2be2",
        enemyBSTEColor: "#9d46ff",
        enemyBColor: "#ff3333",
        enemySColor: "#00C8FF",
        enemySSTEColor: "#00ff88",
        enemySSTEDColor: "#64FF00",
        safeAreaColor: "#ffffff",
        dangerAreaColor: "#ff0055",
        namesFont: "Inter, 'Ubuntu', sans-serif", // Modern font stack
        massFont: "Inter, 'Ubuntu', sans-serif",
        sectorsFont: "Inter, 'Ubuntu', sans-serif",
        namesScale: 1,
        massScale: 3,
        foodSize: 6,
        bordersWidth: 20,
        sectorsWidth: 20,
        sectorsFontSize: 1200,
        cellsAlpha: 0.95,
        skinsAlpha: 1,
        virusAlpha: 0.6,
        textAlpha: 1,
        backgroundAlpha: 0.8,
        virusStrokeSize: 10,
        virusGlowSize: 20,
        borderGlowSize: 15,
        menuPreset: "legend2026",
        graphics: "high",
        indicators: "normal",
        
        // Modern UI Colors
        menuMainColor: "#00f3ff",
        menuBtnTextColor: "#000000",
        menuPanelColor: "rgba(5, 10, 20, 0.95)", // Glass effect
        menuPanelColor2: "rgba(10, 20, 40, 0.95)",
        menuTextColor: "#ffffff",
        menuTextColor2: "#94a3b8", // Slate gray
        btn1Color: "#0066ff",
        btn1Color2: "#0052cc",
        btn2Color: "#00f3ff",
        btn2Color2: "#00c4cf",
        btn3Color: "#8d5fe6",
        btn3Color2: "#7038d4",
        btn4Color: "#ff0055",
        btn4Color2: "#cc0044",
        menuBg: "", // Cleaner without the old pattern, or add a modern gradient here
        menuOpacity: 0.98,
        
        // HUD
        hudMainColor: "#00f3ff",
        hudColor: "rgba(0, 0, 0, 0.6)",
        hudTextColor: "#ffffff",
        statsHudColor: "#ffffff",
        timeHudColor: "#00f3ff",
        top5MassColor: "#ff0055",
        lbMeColor: "#ff0055",
        lbTeammateColor: "#00f3ff",
        lbTeammateColor2: "#00f3ff",
        hudFont: "Inter, 'Ubuntu', sans-serif",
        hudScale: 1.1,
        messageColor: "rgba(0,0,0,0.6)",
        messageTextColor: "#ffffff",
        messageTimeColor: "#0066ff",
        messageNickColor: "#00f3ff",
        commandsColor: "rgba(255, 0, 85, 0.9)",
        commandsTextColor: "#ffffff",
        commandsTimeColor: "#ff0055",
        commandsNickColor: "#ffffff",
        chatBoxColor: "rgba(0,0,0,0.6)",
        chatScale: 1,
        
        // Minimap
        miniMapSectorsColor: "#ffffff",
        miniMapSectorColor: "#00f3ff",
        miniMapGuidesColor: "#ff0055",
        miniMapNickColor: "#ffffff",
        miniMapNickStrokeColor: "#000000",
        miniMapMyCellColor: "#ffffff",
        miniMapMyCellStrokeColor: "#ff0055",
        miniMapTeammatesColor: "#00f3ff",
        miniMapDeathLocationColor: "#ff0055",
        miniMapFont: "Inter, 'Ubuntu', sans-serif",
        miniMapNickFont: "Inter, 'Ubuntu', sans-serif",
        miniMapWidth: 260,
        miniMapSectorsOpacity: 0.05,
        miniMapNickSize: 11,
        miniMapNickStrokeSize: 2,
        miniMapMyCellSize: 8,
        miniMapMyCellStrokeSize: 3,
        miniMapTeammatesSize: 6,
        customBackground: "",
        customCursor: "https://www.legendmod.ml/cursors/cursor_02.cur"
    },
    legendv2: {
        name: "Legend Classic (v2)",
        darkTheme: true,
        mainColor: "#01d9cc",
        bgColor: "#000a11",
        bordersColor: "#01d9cc",
        gridColor: "#00243e",
        sectorsColor: "#00243e",
        namesColor: "#ffffff",
        namesStrokeColor: "#000000",
        massColor: "#ffffff",
        massStrokeColor: "#000000",
        virusColor: "#002f52",
        virusStrokeColor: "#00b9e8",
        virusGlowColor: "#fff",
        mVirusColor: "#ce6363",
        mVirusStrokeColor: "#b95959",
        foodColor: "#5000ff",
        teammatesIndColor: "#ffffff",
        cursorTrackingColor: "#ffffff",
        splitRangeColor: "#ffffff",
        enemyBSTEDColor: "#8000ff",
        enemyBSTEColor: "#BE00FF",
        enemyBColor: "#FF0A00",
        enemySColor: "#00C8FF",
        enemySSTEColor: "#048245",
        enemySSTEDColor: "#64FF00",
        safeAreaColor: "#ffffff",
        dangerAreaColor: "#bf00aa",
        namesFont: "ubuntu-bold",
        massFont: "ubuntu-bold",
        sectorsFont: "ubuntu",
        namesScale: 1,
        massScale: 3,
        foodSize: 5,
        bordersWidth: 40,
        sectorsWidth: 40,
        sectorsFontSize: 1200,
        cellsAlpha: 1,
        skinsAlpha: 1,
        virusAlpha: 0.25,
        textAlpha: 1,
        backgroundAlpha: 0.6,
        virusStrokeSize: 20,
        virusGlowSize: 14,
        borderGlowSize: 14,
        menuPreset: "legendv2",
        graphics: "high",
        indicators: "normal",
        menuMainColor: "#01d9cc",
        menuBtnTextColor: "#ffffff",
        menuPanelColor: "#00243e",
        menuPanelColor2: "#002f52",
        menuTextColor: "#ffffff",
        menuTextColor2: "#8096a7",
        btn1Color: "#018cf6",
        btn1Color2: "#0176ce",
        btn2Color: "#00b9e8",
        btn2Color2: "#0099c0",
        btn3Color: "#8d5fe6",
        btn3Color2: "#814ee3",
        btn4Color: "#bf00aa",
        btn4Color2: "#a80096",
        menuBg: "https://www.legendmod.ml/banners/static/img/pattern.png",
        menuOpacity: 0.96,
        hudMainColor: "#01d9cc",
        hudColor: "rgba(0,0,0,0.4)",
        hudTextColor: "#ffffff",
        statsHudColor: "#ffffff",
        timeHudColor: "#01d9cc",
        top5MassColor: "#bf00aa",
        lbMeColor: "#bf00aa",
        lbTeammateColor: "#018cf6",
        lbTeammateColor2: "#018cf6",
        hudFont: "ubuntu-bold",
        hudScale: 1,
        messageColor: "rgba(0,0,0,0.4)",
        messageTextColor: "#ffffff",
        messageTimeColor: "#018cf6",
        messageNickColor: "#01d9cc",
        commandsColor: "rgba(191,0,170,0.9)",
        commandsTextColor: "#ffffff",
        commandsTimeColor: "#bf00aa",
        commandsNickColor: "#ffffff",
        chatBoxColor: "rgba(0,0,0,0.4)",
        chatScale: 1,
        miniMapSectorsColor: "#ffffff",
        miniMapSectorColor: "#01d9cc",
        miniMapGuidesColor: "#bf00aa",
        miniMapNickColor: "#ffffff",
        miniMapNickStrokeColor: "#000000",
        miniMapMyCellColor: "#ffffff",
        miniMapMyCellStrokeColor: "#bf00aa",
        miniMapTeammatesColor: "#01d9cc",
        miniMapDeathLocationColor: "#bf00aa",
        miniMapFont: "ubuntu-bold",
        miniMapNickFont: "ubuntu-bold",
        miniMapWidth: 240,
        miniMapSectorsOpacity: 0.1,
        miniMapNickSize: 11,
        miniMapNickStrokeSize: 2,
        miniMapMyCellSize: 7.5,
        miniMapMyCellStrokeSize: 4,
        miniMapTeammatesSize: 5.5,
        customBackground: "",
        customCursor: "https://www.legendmod.ml/cursors/cursor_02.cur"
    }
    // ... You can add the other old themes (legendv1, crazystyle, etc) back here if you want them
};

const themeMenus = {
    legend2026: {
        name: "Legend 2026",
        menuMainColor: "#00f3ff",
        menuBtnTextColor: "#000000",
        menuPanelColor: "rgba(5, 10, 20, 0.95)",
        menuPanelColor2: "rgba(10, 20, 40, 0.95)",
        menuTextColor: "#ffffff",
        menuTextColor2: "#94a3b8",
        btn1Color: "#0066ff",
        btn1Color2: "#0052cc",
        btn2Color: "#00f3ff",
        btn2Color2: "#00c4cf",
        btn3Color: "#8d5fe6",
        btn3Color2: "#7038d4",
        btn4Color: "#ff0055",
        btn4Color2: "#cc0044",
        menuBg: "" 
    },
    legendv2: {
        name: "Legend v2",
        menuMainColor: "#01d9cc",
        menuBtnTextColor: "#ffffff",
        menuPanelColor: "#00243e",
        menuPanelColor2: "#002f52",
        menuTextColor: "#ffffff",
        menuTextColor2: "#8096a7",
        btn1Color: "#018cf6",
        btn1Color2: "#0176ce",
        btn2Color: "#00b9e8",
        btn2Color2: "#0099c0",
        btn3Color: "#8d5fe6",
        btn3Color2: "#814ee3",
        btn4Color: "#f300d8",
        btn4Color2: "#df00c6",
        menuBg: "https://www.legendmod.ml/banners/static/img/pattern.png"
    }
};

const graphicMenus = {
    high: { name: "High" },
    medium: { name: "Medium" },
    low: { name: "Low" },
    very_low: { name: "Very Low" }
};

const indicatorMenus = {
    normal: { name: "Normal" },
    heart: { name: "Heart" },
    smile: { name: "Smile" }
};

const escapeChar = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
    "/": "&#x2F;"
};

// Updated Default Settings to use the new 2026 Preset
const defaultSettings = {
    checkonetimeLc2: false,
    chatPos: "bottomleft",
    preset: "legend2026", // Set new default
    darkTheme: true,
    mainColor: "#00f3ff",
    bgColor: "#050a14",
    bordersColor: "#00f3ff",
    borderGlowColor: "#ffffff",
    gridColor: "rgba(0, 243, 255, 0.05)",
    sectorsColor: "rgba(0, 243, 255, 0.05)",
    namesColor: "#ffffff",
    namesStrokeColor: "#000000",
    massColor: "#00f3ff",
    massStrokeColor: "#000000",
    virusColor: "rgba(0, 10, 20, 0.8)",
    virusStrokeColor: "#00f3ff",
    mVirusColor: "#ff0055",
    mVirusStrokeColor: "#cc0044",
    foodColor: "#00f3ff",
    teammatesIndColor: "#ffffff",
    cursorTrackingColor: "#ffffff",
    splitRangeColor: "rgba(255, 255, 255, 0.5)",
    enemyBSTEDColor: "#8a2be2",
    enemyBSTEColor: "#9d46ff",
    enemyBColor: "#ff3333",
    enemySColor: "#00C8FF",
    enemySSTEColor: "#00ff88",
    enemySSTEDColor: "#64FF00",
    ghostCellsColor: "#ffffff",
    safeAreaColor: "#ffffff",
    dangerAreaColor: "#ff0055",
    namesFont: "Inter, 'Ubuntu', sans-serif",
    namesFontFamily: "Inter",
    namesFontWeight: 700,
    massFont: "Inter, 'Ubuntu', sans-serif",
    massFontFamily: "Inter",
    massFontWeight: 700,
    sectorsFont: "Inter, 'Ubuntu', sans-serif",
    sectorsFontFamily: "Inter",
    sectorsFontWeight: 400,
    sectorsX: 5,
    sectorsY: 5,
    virusSpikesRatio: 0.46,
    virusSpikesSize: 6,
    namesScale: 1,
    massScale: 3,
    virMassScale: 3,
    strokeScale: 1,
    foodSize: 6,
    bordersWidth: 20,
    sectorsWidth: 20,
    sectorsFontSize: 1200,
    cellsAlpha: 0.95,
    skinsAlpha: 1,
    virusAlpha: 0.6,
    textAlpha: 1,
    backgroundAlpha: 0.8,
    virusGlowColor: "#00f3ff",
    virusGlowSize: 20,
    borderGlowSize: 15,
    ghostCellsAlpha: 0.3,
    virusStrokeSize: 10,
    menuPreset: "legend2026",
    graphics: "high",
    indicators: "normal",
    menuMainColor: "#00f3ff",
    menuBtnTextColor: "#000000",
    menuPanelColor: "rgba(5, 10, 20, 0.95)",
    menuPanelColor2: "rgba(10, 20, 40, 0.95)",
    menuTextColor: "#ffffff",
    menuTextColor2: "#94a3b8",
    btn1Color: "#0066ff",
    btn1Color2: "#0052cc",
    btn2Color: "#00f3ff",
    btn2Color2: "#00c4cf",
    btn3Color: "#8d5fe6",
    btn3Color2: "#7038d4",
    btn4Color: "#ff0055",
    btn4Color2: "#cc0044",
    menuBg: "",
    menuOpacity: 0.98,
    hudMainColor: "#00f3ff",
    hudColor: "rgba(0, 0, 0, 0.6)",
    hudTextColor: "#ffffff",
    statsHudColor: "#ffffff",
    timeHudColor: "#00f3ff",
    top5MassColor: "#ff0055",
    lbMeColor: "#ff0055",
    lbTeammateColor: "#00f3ff",
    lbTeammateColor2: "#00f3ff",
    hudFont: "Inter, 'Ubuntu', sans-serif",
    hudFontFamily: "Inter",
    hudFontWeight: 700,
    hudScale: 1.1,
    messageColor: "rgba(0,0,0,0.6)",
    messageTextColor: "#ffffff",
    messageTimeColor: "#0066ff",
    messageNickColor: "#00f3ff",
    commandsColor: "rgba(255, 0, 85, 0.9)",
    commandsTextColor: "#ffffff",
    commandsTimeColor: "#ff0055",
    commandsNickColor: "#ffffff",
    chatBoxColor: "rgba(0,0,0,0.6)",
    chatScale: 1,
    miniMapSectorsColor: "#ffffff",
    miniMapSectorColor: "#00f3ff",
    miniMapGuidesColor: "#ff0055",
    miniMapNickColor: "#ffffff",
    miniMapNickStrokeColor: "#000000",
    miniMapMyCellColor: "#ffffff",
    miniMapMyCellStrokeColor: "#ff0055",
    miniMapTeammatesColor: "#00f3ff",
    miniMapDeathLocationColor: "#ff0055",
    miniMapGhostCellsColor: "#ffffff",
    color: "#fff",
    commanderImage: "https://www.legendmod.ml/banners/drawCommander.png",
    commanderImage1: "https://www.legendmod.ml/banners/drawCommander1.png",
    commanderImage2: "https://www.legendmod.ml/banners/drawCommander2.png",
    commanderImage3: "https://www.legendmod.ml/banners/drawCommander3.png",
    commanderImage4: "https://www.legendmod.ml/banners/drawCommander4.png",
    commanderImage5: "https://www.legendmod.ml/banners/drawCommander5.png",
    commanderImage6: "https://www.legendmod.ml/banners/iconJustWatchPro.png",
    commanderImageDyingLight: "https://www.legendmod.ml/banners/icondyinglightzombie.png",
    commanderImageDyingLightvirus: "https://www.legendmod.ml/banners/icondyinglightvirus.png",
    miniMapFont: "Inter, 'Ubuntu', sans-serif",
    miniMapFontFamily: "Inter",
    miniMapFontWeight: 700,
    miniMapNickFont: "Inter, 'Ubuntu', sans-serif",
    miniMapNickFontFamily: "Inter",
    miniMapNickFontWeight: 700,
    miniMapWidth: 260,
    miniMapTop: 24,
    miniMapSectorsOpacity: 0.05,
    miniMapNickSize: 11,
    miniMapNickStrokeSize: 2,
    miniMapMyCellSize: 8,
    miniMapMyCellStrokeSize: 3,
    miniMapTeammatesSize: 6,
    miniMapGhostCellsAlpha: 0.15,
    customBackground: "",
    customCursor: "https://www.legendmod.ml/cursors/cursor_02.cur"
};

// Image Loading - Refactored for Safety (Removed dangerous eval())
const cimg2 = new Image();
cimg2.src = defaultSettings.commanderImage2;

const cimg5 = new Image();
cimg5.src = defaultSettings.commanderImage5;

const cimg6 = new Image();
cimg6.src = defaultSettings.commanderImage6;

// Modernized Function: Uses bracket notation instead of eval (Security Fix)
function loadIconSpecialSkins(val) {
    if (!window[val]) {
        window[val] = new Image();
        window[val].src = `https://www.legendmod.ml/banners/${val}.png`;
    }
}

// Logic to load dying light images
if (typeof dyinglight1load !== 'undefined' && dyinglight1load === "yes") {
    // using let/const for block scope safety, though making it global for the mod to see
    window.cimgDyingLight = new Image();
    window.cimgDyingLight.src = defaultSettings.commanderImageDyingLight;
}
/* * LEGEND MOD 2026 - PART 2: CONFIGURATION & UTILITIES
 * Refactored for modern browser performance and contemporary skin hosting.
 */

// Updated Skin Hosts (Added Discord & Catbox support which are standard in 2026)
// Updated Skin Hosts (Added Discord, Catbox, & ImgBB)
const SkinExplain = [
    {
        name: "imgur.com",
        url: "https://imgur.com/",
        example: "https://i.imgur.com/xdmUp5N.png",
        pattern: "https?://\\w+\\.imgur\\.com/\\w{6,}\\.(?:%file_ext%)??\\d*"
    },
    {
        name: "ibb.co", // ImgBB Support Added
        url: "https://imgbb.com/",
        example: "https://i.ibb.co/w04Pjn9/filename.png",
        pattern: "https?://i\\.ibb\\.co/[\\w-]+/[\\w-]+\\.(?:%file_ext%)"
    },
    {
        name: "discord", 
        url: "https://discord.com",
        example: "https://cdn.discordapp.com/attachments/...",
        pattern: "https?://cdn\\.discordapp\\.com/attachments/\\d+/\\d+/\\w+\\.(?:%file_ext%)"
    },
    {
        name: "catbox.moe",
        url: "https://catbox.moe/",
        example: "https://files.catbox.moe/xyz.png",
        pattern: "https?://files\\.catbox\\.moe/\\w+\\.(?:%file_ext%)"
    },
    {
        name: "postimages.org",
        url: "https://postimages.org/",
        example: "https://i.postimg.cc/zzK0sRPg/xdmUp5N.png",
        pattern: "https?://\\w+\\.postimg\\.cc/\\w{8,}/\\w+\\.(?:%file_ext%)"
    }
];

// Modernized Map Settings - Tuned for 2026 Performance
const defaultmapsettings = {
    // UI & Feedback
    positionClass: "toast-bottom-left",
    isAlphaChanged: false,
    jellyPhisycs: true, // Enable by default for smoother feel
    virusSound: true,
    onlineStatus: true,
    potionsDrinker: true,
    
    // Respawn Logic
    quickResp: true,
    autoResp: false,
    spawnSpecialEffects: true,
    animatedRainbowColor: true,
    
    // Rendering & Optimization
    autoZoom: false,
    unlockedFPS: 144, // 2026 Standard (was 4??)
    autoHideNames: false,
    autoHideMass: false,
    autoHideFood: false,
    autoHideFoodOnZoom: true, // Better performance on zoom out
    noNames: false,
    optimizedNames: true, // Essential for high FPS
    hideMyName: false,
    hideTeammatesNames: false,
    showMass: true,
    
    // Multibox & Gameplay
    multiBoxShadow: true, // Helper enabled
    multiKeepMoving: true,
    middleMultiView: false,
    middleMultiViewWhenClose: true,
    optimizedMass: true,
    shortMass: true,
    cellContours: false,
    virMassShots: true,
    hideMyMass: false,
    hideEnemiesMass: false,
    
    // Skins & Aesthetics
    vanillaSkins: true,
    universalChat: true,
    customSkins: true,
    videoSkins: true,
    videoDestorted: false,
    videoSkinsMusic2: false, // Annoying by default
    videoOthersSkinSoundLevelproportion: true,
    myTransparentSkin: false,
    myCustomColor: true,
    transparentCells: false,
    transparentViruses: true,
    transparentSkins: false,
    
    // Map Visuals
    showGrid: true,
    showBgSectors: false,
    showMapBorders: true,
    showGhostCells: true, // Tactically useful
    showGhostCellsInfo: false,
    stickyCell: false,
    showMiniMap: true,
    rotateMap: false,
    showMiniMapGrid: false,
    showMiniMapGuides: true,
    showExtraMiniMapGuides: true,
    showMiniMapGhostCells: true,
    
    // Colors & Indicators
    oneColoredTeammates: false,
    rainbowFood: true,
    oppColors: true,
    oppRings: true,
    virColors: false,
    splitRange: false,
    qdsplitRange: true,
    sdsplitRange: false,
    virusesRange: false,
    showOptimisedGrid: true,
    textStroke: true, // Better readability
    namesStroke: true,
    massStroke: true,
    bubbleCursorTracker: false,
    bubbleInd: false,
    cursorTracking: false,
    FBTracking: false, // Deprecated feature
    teammatesInd: true,
    
    // Controls & Mouse
    mouseSplit: false,
    mouseFeed: false,
    mouseWheelClick: true, // Useful for macros
    mouseCommand4: false,
    mouseCommand5: false,
    mouseInvert: false,
    
    // Chat & Social
    disableChat: false,
    coloredNicks: true,
    hideChat: false,
    chatSounds: true,
    chatEmoticons: true,
    showChatBox: false,
    showChatTranslation: true, // AI Translation standard in 2026
    hidecountry: false,
    showChatImages: true,
    showChatVideos: false, // Performance heavy
    
    // HUD & Stats
    showTop5: true,
    showTargeting: true,
    showLbData: true,
    showTime: true,
    showDevConsole: false,
    centeredLb: true,
    fpsAtTop: true,
    tweenMaxEffect: true,
    top5skins: true,
    showStats: true,
    showStatsMass: true,
    
    // Extended Stats
    showStatsESTE: false,
    showStatsEMTE: false,
    showStatsMTE: false,
    showStatsTTE: false,
    showStatsPTE: false,
    showStatsSTE: false,
    showStatsN16: true,
    showStatsFPS: true,
    showStatsRender: false,
    
    // Misc
    blockPopups: true,
    gameOverStats: true,
    streamMode: false,
    hideSkinUrl: true,
    showQuickMenu: true,
    showQuickBots: false,
    showSkinsPanel: true,
    animation: 120,
    macroFeeding: 80,
    reverseTrick: false,
    dominationRate: 4 / 3,
    dominatedRate: 3 / 4,
    profileNumber: 15,
    cameraSpeed: 7,
    commanderDelay: 1000,
    suckAnimation: false,
    virusSpikes: false,
    virusGlow: true, // Modern glow effect
    borderGlow: true,
    limLB: 10,
    limTP: 5,
    zoomSpeedValue2: -0.13,
    videoSkinSoundLevel: 0.5,
    leaderboardlimit: 20,
    teamboardlimit: 20,
    
    // Sounds (Updated to generic placeholders as .ml domain is dead)
    messageSound: "assets/sounds/notification_01.mp3", 
    commandSound: "assets/sounds/chat-message.mp3",
    virusSoundurl: "assets/sounds/sound-gunshot.mp3",
    soundSplit: "https://www.myinstants.com/media/sounds/quack_5.mp3",
    
    // Keybinds (Map)
    leftClick: "hk-macroFeed",
    rightClick: "hk-split",
    middleClick: "hk-multiboxswap",
    mouse4Click: "hk-doubleSplit",
    mouse5Click: "hk-split16",
    FacebookIDs: ""
};

const profiles = [];

const ogarcopythelb = {
    nick: "Legend2026 User",
    clanTag: "",
    skinURL: "",
    color: defaultmapsettings.mainColor
};

// Modern Language Detection
let lang = "en";
const userLanguage = navigator.language || navigator.userLanguage; // removed window. prefix for cleanliness

// Assuming 'displayText' is defined globally elsewhere in the code
if (userLanguage && typeof displayText !== 'undefined' && displayText.hasOwnProperty(userLanguage)) {
    lang = userLanguage;
}

// Fallback safety
const textLanguage = (typeof displayText !== 'undefined') ? displayText[lang] : {};

// 2026 Refactor: Dynamic Command Definition
// Replaces 50 lines of manual assignment with a single loop
function defineChatCommand() {
    window.chatCommand = {};
    if (!textLanguage) return;

    // Dynamically map comm0 through comm50
    for (let i = 0; i <= 50; i++) {
        const key = `comm${i}`;
        // Use the text from language file, or fallback to empty string if missing
        window.chatCommand[key] = textLanguage[key] || "";
    }
}

// Initialize
defineChatCommand();
    function thelegendmodproject() {
        var application;
        var o = null;
        var a = null;
        window.MouseClicks = [];
        Settings = {
            menuMainColorCSS: null,
            menuPanelColorCSS: null,
            menuTextlColorCSS: null,
            menuButtonsCSS: null,
            hudCSS: null,
            chatCSS: null,
            chatScaleCSS: null,
            cursorCSS: null,
            loadThemeSettings() {
                let storage = null;
                if (window.localStorage.getItem("ogarioThemeSettings") !== null) {
                    storage = JSON.parse(window.localStorage.getItem("ogarioThemeSettings"));
                }
                for (const setup in defaultSettings) {
                    if (defaultSettings.hasOwnProperty(setup)) {
                        if (storage && storage.hasOwnProperty(setup)) {
                            defaultSettings[setup] = storage[setup];
                        }
                        if (ogario.hasOwnProperty(setup)) {
                            ogario[setup] = defaultSettings[setup];
                        }
                    }
                }
            },
            saveThemeSettings() {
                window.localStorage.setItem("ogarioThemeSettings", JSON.stringify(defaultSettings));
            },
            restoreThemeSettings() {
                if (window.localStorage.getItem("ogarioThemeSettings") !== null) {
                    window.localStorage.removeItem("ogarioThemeSettings");
                    window.location.reload();
                }
            },
            addCustomCSS(name, css) {
                if (!this[name]) {
                    this[name] = $("<style type='text/css'>").appendTo("head");
                }
                this[name].html(css);
            },
            addPresetBox(id, name, options, value, callback) {
                for (var option in ($(id).append(
                    '<div class="preset-box"><span class="title-box">' +
                        textLanguage[name] +
                        '</span><div class="select-wrapper"><select id="' +
                        name +
                        '" class="form-control"></select></div></div>'
                ),
                options)) {
                    options.hasOwnProperty(option) &&
                        $("#" + name).append('<option value="' + option + '">' + options[option]["name"] + "</option>");
                }
                $("#" + name).val(defaultSettings[value]);
                var app = this;
                $("#" + name).on("change", function () {
                    var id = this.value;
                    defaultSettings[value] = id;
                    app[callback](id);
                });
            },
            addPresetBox2(id, name, options, value, callback) {
                for (var option in ($(id).append(
                    '<label data-original-title="" title="">' +
                        textLanguage[name] +
                        '<div class="select-wrapper" style="display:inline-block; width: 60%; float:right;"><select id="' +
                        name +
                        '" class="form-control"></select></div></label>'
                ),
                options)) {
                    Object.values(options) &&
                        $("#" + name).append(
                            '<option value="' + option + '">' + options[option]["label"] + "</option>"
                        );
                }
                var app = this;
                $("#" + name).on("change", function () {
                    var id = this.value;
                    window.MouseClicks[name] = id;
                    app[callback](name);
                });
            },
            addPresetBox3(id, name, options, value, callback) {
                for (var option in ($(id).after(
                    '<div class="select-wrapper" style="display:inline-block; width: 48%; margin-Left: 10px"><select id="' +
                        name +
                        '" class="form-control"></select></div>'
                ),
                options)) {
                    Object.values(options) &&
                        $("#" + name).append(
                            '<option value="' + option + '">' + options[option]["label"] + "</option>"
                        );
                }
                var app = this;
                $("#" + name).on("change", function () {
                    var id = this.value;
                    window.MouseClicks[name] = id;
                    app[callback](name);
                });
            },
            addColorBox(id, name, callback) {
                $(id).append(
                    '<div class="color-box"><span class="title-box">' +
                        textLanguage[name] +
                        '</span><div class="input-group ' +
                        name +
                        '-picker"><input type="text" value="' +
                        defaultSettings[name] +
                        '" id="' +
                        name +
                        '" class="form-control" /><span class="input-group-addon"><i></i></span></div></div>'
                );
                if (callback) {
                    var app = this;
                    $(id + " ." + name + "-picker")
                        .colorpicker({
                            format: "hex"
                        })
                        .on("changeColor.colorpicker", function (id) {
                            defaultSettings[name] = id.color.toHex();
                            ogario.hasOwnProperty(name) && (ogario[name] = defaultSettings[name]);
                            app[callback]();
                        });
                } else
                    $(id + " ." + name + "-picker")
                        .colorpicker({
                            format: "hex"
                        })
                        .on("changeColor.colorpicker", function (id) {
                            defaultSettings[name] = id.color.toHex();
                            if (ogario.hasOwnProperty(name)) {
                                ogario[name] = defaultSettings[name];
                            }
                        });
            },
            addRgbaColorBox(id, name, callback) {
                $(id).append(
                    '<div class="color-box"><span class="title-box">' +
                        textLanguage[name] +
                        '</span><div class="input-group ' +
                        name +
                        '-picker"><input type="text" value="' +
                        defaultSettings[name] +
                        '" id="' +
                        name +
                        '" class="form-control" /><span class="input-group-addon"><i></i></span></div></div>'
                );
                if (callback) {
                    var app = this;
                    $(id + " ." + name + "-picker")
                        .colorpicker({
                            format: "rgba"
                        })
                        .on("changeColor.colorpicker", function (ids) {
                            var color = ids.color.toRGB();
                            defaultSettings[name] =
                                "rgba(" + color["r"] + "," + color["g"] + "," + color["b"] + "," + color["a"] + ")";
                            if (ogario.hasOwnProperty(name)) {
                                ogario[name] = defaultSettings[name];
                            }
                            app[callback]();
                        });
                } else {
                    (id + " ." + name + "-picker")
                        .colorpicker({
                            format: "rgba"
                        })
                        .on("changeColor.colorpicker", function (ids) {
                            var color = ids.color.toRGB();
                            defaultSettings[name] =
                                "rgba(" + color["r"] + "," + color["g"] + "," + color["b"] + "," + color["a"] + ")";
                            ogario.hasOwnProperty(name) && (ogario[name] = defaultSettings[name]);
                        });
                }
            },
            addSliderBox(id, name, min, max, step, callback) {
                $(id).append(`<div class="slider-box">
                              <div class="box-label">
                                  <span class="value-label">
                                      ${textLanguage[name]}
                                  </span>
                                  <span id="${name}-value" class="value">
                                      ${defaultSettings[name]}
                                  </span>
                              </div>
                              <input id="${name}-slider" type="range" min="${min}" max="${max}" step="${step}" value="${defaultSettings[name]}">
                          </div>
                          `);
                if (callback) {
                    var app = this;
                    $("#" + name + "-slider").on("input", function () {
                        var t = parseFloat($(this).val());
                        $("#" + name + "-value").text(t);
                        defaultSettings[name] = t;
                        if (ogario.hasOwnProperty(name)) {
                            ogario[name] = t;
                        }
                        app[callback]();
                    });
                } else
                    $("#" + name + "-slider").on("input", function () {
                        var t = parseFloat($(this).val());
                        $("#" + name + "-value").text(t);
                        defaultSettings[name] = t;
                        if (ogario.hasOwnProperty(name)) {
                            ogario[name] = t;
                        }
                    });
            },
            addInputBox(id, name, holder, callback) {
                $(id).append(
                    '<div class="input-box"><span class="title-box">' +
                        textLanguage[name] +
                        '</span><input id="' +
                        name +
                        '" class="form-control" placeholder="' +
                        holder +
                        '" value="' +
                        defaultSettings[name] +
                        '" /></div>'
                );
                var app = this;
                $("#" + name).on("input", function () {
                    defaultSettings[name] = this.value;
                    app[callback]();
                });
            },
            addCursorBox(id, url) {
                if (url === defaultSettings.customCursor) {
                    $(id).append(
                        '<div class="cursor-box"><a href="#" class="active"><img src="' + url + '"></a></div>'
                    );
                } else {
                    $(id).append('<div class="cursor-box"><a href="#"><img src="' + url + '"></a></div>');
                }
            },
            setFont(id, fontFamily) {
                defaultSettings[id] = fontFamily;
                defaultSettings[id + "Family"] = this.setFontFamily(fontFamily);
                defaultSettings[id + "Weight"] = this.setFontWeight(fontFamily);
                if (ogario.hasOwnProperty(id + "Family")) ogario[id + "Family"] = defaultSettings[id + "Family"];
                if (ogario.hasOwnProperty(id + "Weight")) ogario[id + "Weight"] = defaultSettings[id + "Weight"];
            },
            addFontBox(id, name, callback) {
                $(id).append(
                    '<div class="font-box"><span class="title-box">' +
                        textLanguage[name] +
                        '</span><div class="select-wrapper"><select id="' +
                        name +
                        '" class="form-control"></select></div></div>'
                );
                $("#" + name).append(
                    '<option value="ubuntu">Ubuntu</option><option value="ubuntu-bold">Ubuntu Bold</option>'
                );
                $("#" + name).append(
                    '<option value="roboto">Roboto</option><option value="roboto-bold">Roboto Bold</option>'
                );
                $("#" + name).append(
                    '<option value="oswald">Oswald</option><option value="oswald-bold">Oswald Bold</option>'
                );
                $("#" + name).append(
                    '<option value="shojumaru">Shojumaru</option><option value="shojumaru-bold">Shojumaru Bold</option>'
                );
                $("#" + name).append(
                    '<option value="allura">Allura</option><option value="allura-bold">Allura Bold</option>'
                );
                $("#" + name).val(defaultSettings[name]);
                var app = this;
                callback
                    ? $("#" + name).on("change", function () {
                          var appi = this.value;
                          app.setFont(name, appi);
                          app[callback]();
                      })
                    : $("#" + name).on("change", function () {
                          var appi = this.value;
                          app.setFont(name, appi);
                      });
            },
            setFontFamily(name) {
                var tempFont;
                if (name.indexOf("roboto") === 0) {
                    tempFont = "Roboto";
                } else if (name.indexOf("oswald") === 0) {
                    tempFont = "Oswald";
                } else if (name.indexOf("shojumaru") === 0) {
                    tempFont = "Shojumaru";
                } else if (name.indexOf("allura") === 0) {
                    tempFont = "Allura";
                } else {
                    tempFont = "Ubuntu";
                }
                return tempFont;
            },
            setFontWeight(name) {
                if (name.indexOf("bold") != -1) {
                    return 700;
                }
                return 400;
            },
            setThemeMenu() {
                $("#theme").append(
                    '<ul class="submenu-tabs"><li class="theme-main-tab active"><a href="#theme-main" class="active ogicon-paint-format" data-toggle="tab-tooltip" title="' +
                        textLanguage.basicTheming +
                        '"></a></li><li class="theme-menu-tab"><a href="#theme-menu" class="ogicon-menu" data-toggle="tab-tooltip" title="' +
                        textLanguage.menuTheming +
                        '"></a></li><li class="theme-hud-tab"><a href="#theme-hud" class="ogicon-display" data-toggle="tab-tooltip" title="' +
                        textLanguage.hudTheming +
                        '"></a></li><li class="theme-chat-tab"><a href="#theme-chat" class="ogicon-bubbles" data-toggle="tab-tooltip" title="' +
                        textLanguage.chatTheming +
                        '"></a></li><li class="theme-minimap-tab"><a href="#theme-minimap" class="ogicon-location2" data-toggle="tab-tooltip" title="' +
                        textLanguage.miniMapTheming +
                        '"></a></li><li class="theme-images-tab"><a href="#theme-images" class="ogicon-compass" data-toggle="tab-tooltip" title="' +
                        textLanguage.imagesTheming +
                        '"></a></li></ul><div id="theme-main" class="submenu-panel"></div><div id="theme-menu" class="submenu-panel"></div><div id="theme-hud" class="submenu-panel"></div><div id="theme-chat" class="submenu-panel"></div><div id="theme-minimap" class="submenu-panel"></div><div id="theme-images" class="submenu-panel"></div>'
                );
                this.addPresetBox("#theme-main", "themePreset", themePresets, "preset", "changeThemePreset");
                this.addColorBox("#theme-main", "bgColor", "setBgColor");
                this.addColorBox("#theme-main", "bordersColor");
                this.addColorBox("#theme-main", "borderGlowColor");
                this.addColorBox("#theme-main", "gridColor");
                this.addColorBox("#theme-main", "sectorsColor");
                this.addColorBox("#theme-main", "namesColor");
                this.addColorBox("#theme-main", "namesStrokeColor");
                this.addColorBox("#theme-main", "massColor");
                this.addColorBox("#theme-main", "massStrokeColor");
                this.addColorBox("#theme-main", "virusColor");
                this.addColorBox("#theme-main", "virusStrokeColor");
                this.addColorBox("#theme-main", "mVirusColor");
                this.addColorBox("#theme-main", "mVirusStrokeColor");
                this.addColorBox("#theme-main", "virusGlowColor");
                this.addColorBox("#theme-main", "foodColor", "setFoodColor");
                this.addColorBox("#theme-main", "teammatesIndColor", "setIndicatorColor");
                this.addColorBox("#theme-main", "cursorTrackingColor");
                this.addColorBox("#theme-main", "splitRangeColor");
                this.addColorBox("#theme-main", "enemyBSTEDColor");
                this.addColorBox("#theme-main", "enemyBSTEColor");
                this.addColorBox("#theme-main", "enemyBColor");
                this.addColorBox("#theme-main", "enemySColor");
                this.addColorBox("#theme-main", "enemySSTEColor");
                this.addColorBox("#theme-main", "enemySSTEDColor");
                this.addColorBox("#theme-main", "safeAreaColor");
                this.addColorBox("#theme-main", "dangerAreaColor");
                this.addColorBox("#theme-main", "ghostCellsColor");
                this.addFontBox("#theme-main", "namesFont");
                this.addFontBox("#theme-main", "massFont");
                this.addFontBox("#theme-main", "sectorsFont");
                this.addSliderBox("#theme-main", "sectorsX", 2, 10, 1);
                this.addSliderBox("#theme-main", "sectorsY", 2, 10, 1);
                this.addSliderBox("#theme-main", "sectorsFontSize", 200, 2000, 10);
                this.addSliderBox("#theme-main", "namesScale", 0.5, 2, 0.1);
                this.addSliderBox("#theme-main", "massScale", 1, 5, 1);
                this.addSliderBox("#theme-main", "virMassScale", 1, 5, 1);
                this.addSliderBox("#theme-main", "strokeScale", 1, 4, 0.1);
                this.addSliderBox("#theme-main", "foodSize", 1, 50, 1, "setFoodColor");
                this.addSliderBox("#theme-main", "virusSpikesRatio", 0.03, 0.8, 0.01);
                this.addSliderBox("#theme-main", "virusSpikesSize", 1, 60, 1);
                this.addSliderBox("#theme-main", "virusStrokeSize", 2, 40, 1);
                this.addSliderBox("#theme-main", "bordersWidth", 2, 200, 2);
                this.addSliderBox("#theme-main", "borderGlowSize", 0, 40, 1);
                this.addSliderBox("#theme-main", "virusGlowSize", 0, 40, 1);
                this.addSliderBox("#theme-main", "sectorsWidth", 2, 200, 2);
                this.addSliderBox("#theme-main", "cellsAlpha", 0.01, 1, 0.01);
                this.addSliderBox("#theme-main", "skinsAlpha", 0.01, 1, 0.01);
                this.addSliderBox("#theme-main", "virusAlpha", 0, 1, 0.01);
                this.addSliderBox("#theme-main", "textAlpha", 0.1, 1, 0.01);
                this.addSliderBox("#theme-main", "ghostCellsAlpha", 0.01, 1, 0.01);
                this.addPresetBox("#theme-main", "indicators", indicatorMenus, "indicators", "changeIndicators");
                this.addPresetBox("#theme-menu", "menuPreset", themeMenus, "menuPreset", "changeMenuPreset");
                this.addSliderBox("#theme-menu", "menuOpacity", 0.1, 1, 0.01, "setMenuOpacity");
                this.addColorBox("#theme-menu", "menuMainColor", "setMenuMainColor");
                this.addColorBox("#theme-menu", "menuBtnTextColor", "setMenuButtons");
                this.addColorBox("#theme-menu", "menuPanelColor", "setMenuPanelColor");
                this.addColorBox("#theme-menu", "menuPanelColor2", "setMenuPanelColor");
                this.addColorBox("#theme-menu", "menuTextColor", "setMenuTextColor");
                this.addColorBox("#theme-menu", "menuTextColor2", "setMenuTextColor");
                this.addColorBox("#theme-menu", "btn1Color", "setMenuButtons");
                this.addColorBox("#theme-menu", "btn1Color2", "setMenuButtons");
                this.addColorBox("#theme-menu", "btn2Color", "setMenuButtons");
                this.addColorBox("#theme-menu", "btn2Color2", "setMenuButtons");
                this.addColorBox("#theme-menu", "btn3Color", "setMenuButtons");
                this.addColorBox("#theme-menu", "btn3Color2", "setMenuButtons");
                this.addColorBox("#theme-menu", "btn4Color", "setMenuButtons");
                this.addColorBox("#theme-menu", "btn4Color2", "setMenuButtons");
                this.addInputBox("#theme-menu", "menuBg", "Image URL", "setMenuBg");
                this.addColorBox("#theme-hud", "hudMainColor", "setHudColors");
                this.addRgbaColorBox("#theme-hud", "hudColor", "setHudColors");
                this.addColorBox("#theme-hud", "hudTextColor", "setHudColors");
                this.addColorBox("#theme-hud", "statsHudColor", "setHudColors");
                this.addColorBox("#theme-hud", "timeHudColor", "setHudColors");
                this.addColorBox("#theme-hud", "top5MassColor", "setHudColors");
                this.addColorBox("#theme-hud", "lbMeColor", "setHudColors");
                this.addColorBox("#theme-hud", "lbTeammateColor2", "setHudColors");
                this.addFontBox("#theme-hud", "hudFont", "setHudFont");
                var hudScaleLimit = 1.5;
                if (window.screen.height <= 800) {
                    hudScaleLimit = 0.9;
                } else if (window.screen.height <= 992) {
                    hudScaleLimit = 1;
                } else if (window.screen.height <= 1080) {
                    hudScaleLimit = 1.1;
                }
                this.addSliderBox("#theme-hud", "hudScale", 0.5, hudScaleLimit, 0.01, "setHudScale");
                this.addRgbaColorBox("#theme-chat", "messageColor", "setChatColors");
                this.addColorBox("#theme-chat", "messageTextColor", "setChatColors");
                this.addColorBox("#theme-chat", "messageTimeColor", "setChatColors");
                this.addColorBox("#theme-chat", "messageNickColor", "setChatColors");
                this.addRgbaColorBox("#theme-chat", "commandsColor", "setChatColors");
                this.addColorBox("#theme-chat", "commandsTextColor", "setChatColors");
                this.addColorBox("#theme-chat", "commandsTimeColor", "setChatColors");
                this.addColorBox("#theme-chat", "commandsNickColor", "setChatColors");
                this.addRgbaColorBox("#theme-chat", "chatBoxColor", "setChatColors");
                this.addPresetBox("#theme-chat", "chatPosition", chatPositions, "chatPos", "changeChatThemePosition");
                this.addSliderBox("#theme-chat", "chatScale", 1, 2, 0.01, "setChatScale");
                this.addColorBox("#theme-minimap", "miniMapSectorsColor", "setMiniMapSectorsColor");
                this.addColorBox("#theme-minimap", "miniMapSectorColor");
                this.addColorBox("#theme-minimap", "miniMapNickColor");
                this.addColorBox("#theme-minimap", "miniMapNickStrokeColor");
                this.addColorBox("#theme-minimap", "miniMapMyCellColor");
                this.addColorBox("#theme-minimap", "miniMapMyCellStrokeColor");
                this.addColorBox("#theme-minimap", "miniMapTeammatesColor");
                this.addColorBox("#theme-minimap", "miniMapDeathLocationColor");
                this.addColorBox("#theme-minimap", "miniMapGuidesColor");
                this.addColorBox("#theme-minimap", "miniMapGhostCellsColor");
                this.addFontBox("#theme-minimap", "miniMapFont", "setMiniMapFont");
                this.addFontBox("#theme-minimap", "miniMapNickFont");
                this.addSliderBox("#theme-minimap", "miniMapWidth", 120, 400, 2, "setMiniMapWidth");
                this.addSliderBox("#theme-minimap", "miniMapSectorsOpacity", 0, 1, 0.01, "setMiniMapSectorsOpacity");
                this.addSliderBox("#theme-minimap", "miniMapNickSize", 8, 16, 1);
                this.addSliderBox("#theme-minimap", "miniMapNickStrokeSize", 0, 6, 1);
                this.addSliderBox("#theme-minimap", "miniMapMyCellSize", 4, 10, 0.5);
                this.addSliderBox("#theme-minimap", "miniMapMyCellStrokeSize", 0, 10, 1);
                this.addSliderBox("#theme-minimap", "miniMapTeammatesSize", 4, 10, 0.5);
                this.addSliderBox("#theme-minimap", "miniMapGhostCellsAlpha", 0.01, 1, 0.01);
                this.addInputBox("#theme-images", "customBackground", "Image URL", "setCustomBackground");
                this.addSliderBox("#theme-images", "backgroundAlpha", 0, 1, 0.01);
                this.addPresetBox("#theme-images", "graphics", graphicMenus, "graphics", "changeGraphics");
                this.addInputBox("#theme-images", "customCursor", "Cursor image URL", "setCustomCursor");
                for (var e = "https://www.legendmod.ml/cursors/cursor_", i = 0; i < 42; i++)
                    i < 9
                        ? this.addCursorBox("#theme-images", e + "0" + (i + 1) + ".cur")
                        : this.addCursorBox("#theme-images", e + "" + (i + 1) + ".cur");
                $(document).on("click", "#theme-images .cursor-box a", function (e) {
                    e.preventDefault();
                    var i = $("img", this).attr("src");
                    defaultSettings.customCursor = i;
                    Settings.setCustomCursor();
                    $("#customCursor").val(i);
                    $("#theme-images .cursor-box a").removeClass("active");
                    $(this).addClass("active");
                }),
                    $("#theme").append(
                        '<button class="btn btn-block btn-success btn-save"">' + textLanguage.saveSett + "</button>"
                    ),
                    $(document).on("click", "#theme .btn-save", function (e) {
                        e.preventDefault();
                        var i = $(this);
                        i.text(textLanguage.saved);
                        Settings.saveThemeSettings();
                        setTimeout(function () {
                            i.text(textLanguage.saveSett);
                        }, 500);
                        ogarhusettings();
                    });
                $("#theme").append(
                    '<div class="restore-settings"><a href="#">' + textLanguage.restoreThemeSettings + "</a></div>"
                ),
                    $(document).on("click", "#theme .restore-settings a", function (e) {
                        e.preventDefault(), Settings.restoreThemeSettings();
                    }),
                    $(".skin").colorpicker({
                        format: "hex",
                        input: "#color"
                    });
            },
            changePreset(names, theme) {
                if (theme[names]) {
                    defaultSettings[names] = names;
                    var names = theme[names];
                } else {
                    return;
                }
                for (const name in names) {
                    if (names.hasOwnProperty(name) && defaultSettings.hasOwnProperty(name)) {
                        defaultSettings[name] = names[name];
                        if (ogario.hasOwnProperty(name)) {
                            ogario[name] = defaultSettings[name];
                        }
                        if ($("#theme ." + name + "-picker")) {
                            $("#theme ." + name + "-picker").colorpicker("setValue", defaultSettings[name]);
                        }
                        if ($("#" + name + "-slider")) {
                            $("#" + name + "-slider")
                                .val(defaultSettings[name])
                                .change();
                        }
                        if ($("input[type=text]#" + name) || $("select#" + name)) {
                            $("#" + name).val(defaultSettings[name]);
                        }
                    }
                }
            },
            changeThemePreset(name) {
                this.changePreset(name, themePresets);
                this.setTheme();
            },
            changeleftCmd(name) {
                defaultmapsettings.leftClick = window.MouseClicks[name];
                application.saveSettings(defaultmapsettings, "ogarioSettings");
            },
            changerightCmd(name) {
                defaultmapsettings.rightClick = window.MouseClicks[name];
                application.saveSettings(defaultmapsettings, "ogarioSettings");
            },
            changemiddleCmd(name) {
                defaultmapsettings.middleClick = window.MouseClicks[name];
                application.saveSettings(defaultmapsettings, "ogarioSettings");
            },
            change4Cmd(name) {
                defaultmapsettings.mouse4Click = window.MouseClicks[name];
                application.saveSettings(defaultmapsettings, "ogarioSettings");
            },
            change5Cmd(name) {
                defaultmapsettings.mouse5Click = window.MouseClicks[name];
                application.saveSettings(defaultmapsettings, "ogarioSettings");
            },
            changeChatThemePosition(name) {
                this.changePreset(name, chatPositions);
                this.setChatPosition();
            },
            setFonts() {
                this.setFont("namesFont", defaultSettings.namesFont);
                this.setFont("massFont", defaultSettings.namesFont);
                this.setFont("sectorsFont", defaultSettings.sectorsFont);
            },
            setBgColor() {
                $("body").css("background-color", defaultSettings.bgColor);
            },
            setFoodColor() {
                if (defaultmapsettings.optimizedFood && drawRender) {
                    drawRender.preDrawPellet();
                }
            },
            setIndicatorColor() {
                if (drawRender) {
                    drawRender.preDrawIndicator();
                }
            },
            setCustomBackground() {
                if (defaultSettings.customBackground) {
                } else {
                }
            },
            setCustomCursor() {
                if (defaultSettings.customCursor)
                    var css = "*{cursor:url(" + defaultSettings.customCursor + "), auto !important}";
                else css = "*{cursor: auto}";
                this.addCustomCSS("cursorCSS", css);
            },
            setMenu() {
                this.setMenuOpacity();
                this.setMenuMainColor();
                this.setMenuPanelColor();
                this.setMenuTextColor();
                this.setMenuButtons();
                this.setMenuBg();
            },
            changeIndicators(value) {},
            changeMenuPreset(name) {
                this.changePreset(name, themeMenus);
                this.setMenu();
            },
            changeGraphics(value) {},
            setMenuOpacity() {
                $("#helloContainer, #hotkeys, #exp-imp").css("opacity", defaultSettings.menuOpacity);
            },
            setMenuMainColor() {
                var css =
                    "::-moz-selection{background-color:" +
                    defaultSettings.menuMainColor +
                    "!important}::selection{background-color:" +
                    defaultSettings.menuMainColor +
                    "!important}.menu-main-color,#quick-menu a:hover,.quick,.quick:focus,.menu-tabs a:hover,.menu-tabs .active,.submenu-tabs a:hover,.submenu-tabs .active,#stats center,#exp-imp h1{color:" +
                    defaultSettings.menuMainColor +
                    "}#exp-bar .progress-bar-striped,.quick:hover,.rangeslider__fill{background-color:" +
                    defaultSettings.menuMainColor +
                    "}#main-menu,.agario-side-panel,#hotkeys,#exp-imp{border-color:" +
                    defaultSettings.menuMainColor +
                    "}.picker-emoji-content::-webkit-scrollbar-thumb,.ps-scrollbar-y{background-color:" +
                    defaultSettings.menuMainColor +
                    "!important}";
                this.addCustomCSS("menuMainColorCSS", css);
            },
            setMenuPanelColor() {
                var css =
                    "#main-menu,.agario-side-panel,#hotkeys,#exp-imp{background-color: " +
                    defaultSettings.menuPanelColor +
                    "}label:hover,.emoji-selectables,.agario-panel input,#UserProfileID2a, .agario-panel select,.agario-side-panel input,.agario-side-panel select,.input-group-addon,.nick .input-group-btn,.skin .input-group-btn,#stream-mode,#hide-url,.menu-tabs a:hover,.menu-tabs .active,.submenu-tabs,#exp-bar .progress,#quick-menu a:hover,.quick,.select-wrapper,#hotkeys-cfg div.row:hover,#hotkeys-cfg .command-in,#exp-imp-settings textarea,.restore-settings{background-color: " +
                    defaultSettings.menuPanelColor2 +
                    "}.agario-panel h5,.agario-side-panel h5,#stats h2,.menu-tabs,.submenu-tabs,#skins a.default,#stats hr,#hotkeys-cfg div.row, #exp-imp h1{border-color: " +
                    defaultSettings.menuPanelColor2 +
                    "}.quick:hover,#skins a,#profiles{color:" +
                    defaultSettings.menuPanelColor2 +
                    "}input.stream-mode,input.hide-url{color:" +
                    defaultSettings.menuPanelColor2 +
                    "!important}";
                this.addCustomCSS("menuPanelColorCSS", css);
            },
            setMenuTextColor() {
                var css =
                    ".agario-panel,.agario-side-panel,.agario-panel input,.agario-panel select,#UserProfileID2a, .agario-side-panel input,.agario-side-panel select,.input-group-addon,.dark .yt-username,#stream-mode,#hide-url,.menu-tabs a,.submenu-tabs a,#skins a.default:hover,#quick-menu a,#prev-profile.default:hover,#next-profile.default:hover,#statsText,#hotkeys,#hotkeys-cfg .command-in,#exp-imp{color:" +
                    defaultSettings.menuTextColor +
                    "}#skins a.default:hover{border-color:" +
                    defaultSettings.menuTextColor +
                    "}::-webkit-input-placeholder{color:" +
                    defaultSettings.menuTextColor2 +
                    "!important}::-moz-placeholder{color:" +
                    defaultSettings.menuTextColor2 +
                    "!important}#user-id-tag,#UserProfileID2a, #version-tag,#statsSubtext,#hotkeys-inst,#exp-imp textarea,.restore-settings a,.restore-settings a:hover{color:" +
                    defaultSettings.menuTextColor2 +
                    "}#hotkeys-cfg .command-in,#theme .color-box{border-color:" +
                    defaultSettings.menuTextColor2 +
                    "}";
                this.addCustomCSS("menuTextColorCSS", css);
            },
            setMenuButtons() {
                var css =
                    "a,a:hover{color:" +
                    defaultSettings.btn1Color +
                    "}.btn,#hotkeys-cfg .custom-key-in{color:" +
                    defaultSettings.menuBtnTextColor +
                    "}.btn-primary{background-color:" +
                    defaultSettings.btn1Color +
                    "!important}.btn-primary:active,.btn-primary:disabled,.btn-primary:focus,.btn-primary:hover{background-color:" +
                    defaultSettings.btn1Color2 +
                    "!important}.btn-success{background-color:" +
                    defaultSettings.btn2Color +
                    "!important}.btn-success:active,.btn-success:disabled,.btn-success:focus,.btn-success:hover{background-color:" +
                    defaultSettings.btn2Color2 +
                    "!important}.btn-warning{background-color:" +
                    defaultSettings.btn3Color +
                    "!important}.btn-warning:active,.btn-warning:disabled,.btn-warning:focus,.btn-warning:hover{background-color:" +
                    defaultSettings.btn3Color2 +
                    "!important}.btn-danger{background-color:" +
                    defaultSettings.btn4Color +
                    "!important}.btn-danger:active,.btn-danger:disabled,.btn-danger:focus,.btn-danger:hover{background-color:" +
                    defaultSettings.btn4Color2 +
                    "!important}#hotkeys-cfg .custom-key-in{background-color:" +
                    defaultSettings.btn4Color2 +
                    ";border-color:" +
                    defaultSettings.btn4Color2 +
                    "}";
                this.addCustomCSS("menuButtonsCSS", css);
            },
            setMenuBg() {
                $("#menuBg").val(defaultSettings.menuBg);
                if (defaultSettings.menuBg) {
                    $(".menu-panel, .agario-side-panel, #hotkeys, #exp-imp").css(
                        "background-image",
                        "url(" + defaultSettings.menuBg + ")"
                    );
                } else {
                    $(".menu-panel, .agario-side-panel, #hotkeys, #exp-imp").css("background-image", "none");
                }
            },
            setHud() {
                this.setHudColors();
                this.setHudFont();
                this.setHudScale();
            },
            setHudColors() {
                var css =
                    ".hud-main-color,#top5-hud a,#target-panel-hud a:hover,#target-panel-hud a.active,#message-menu a{color:" +
                    defaultSettings.hudMainColor +
                    "}.hud," +
                    ".hud-b,#.emoji-picker{background-color:" +
                    defaultSettings.hudColor +
                    "}.hud,.hud-b,#top5-hud a:hover,#target-panel-hud a{color:" +
                    defaultSettings.hudTextColor +
                    "}.stats-hud-color{color:" +
                    defaultSettings.statsHudColor +
                    "}.time-hud-color{color:" +
                    defaultSettings.timeHudColor +
                    "}.top5-mass-color{color:" +
                    defaultSettings.top5MassColor +
                    "}#leaderboard-positions .me{color:" +
                    defaultSettings.lbMeColor +
                    "}#leaderboard-positions .teammate{color:" +
                    defaultSettings.lbTeammateColor2 +
                    "}";
                $(".top5-mass-bar").css("background-color", $("#hudMainColor")[0].value);
                this.addCustomCSS("hudCSS", css);
            },
            setHudFont() {
                this.setFont("hudFont", defaultSettings.hudFont);
                $("#overlays-hud").css({
                    "font-family": defaultSettings.hudFontFamily,
                    "font-weight": defaultSettings.hudFontWeight
                });
            },
            setHudScale() {
                var t = Math.round(20 * defaultSettings.hudScale);
                var e = Math.round(200 * defaultSettings.hudScale);
                var i = Math.floor(55 * defaultSettings.hudScale);
                var o = Math.floor(6 * defaultSettings.hudScale);
                var a = Math.floor(530 * defaultSettings.hudScale);
                var n = Math.floor(85 * defaultSettings.hudScale);
                var r = Math.floor(20 * defaultSettings.hudScale);
                $("#overlays-hud").css("font-size", t + "px");
                $("#time-hud").width(e);
                $("#leaderboard-hud").css("transform", "scale(" + defaultSettings.hudScale + ")");
                $("#top5-hud").css("transform", "scale(" + defaultSettings.hudScale + ")");
                $("#time-hud").css("top", a + "px");
                $("#pause-hud").css("top", n + "px");
                $("#target-hud").css("padding-top", r + "px");
            },
            setChat() {
                this.setChatColors();
                this.setChatScale();
            },
            setChatColors() {
                var css =
                    "#message,#messages li,.toast-success{background-color:" +
                    defaultSettings.messageColor +
                    "}#message,.message-text,.toast-success .message-text{color:" +
                    defaultSettings.messageTextColor +
                    "}.message-nick,.mute-user,.mute-user:hover,.toast-success .message-nick,.toast .mute-user,.toast .mute-user:hover{color:" +
                    defaultSettings.messageNickColor +
                    "}.message-time{color:" +
                    defaultSettings.messageTimeColor +
                    "}.toast-warning{background-color:" +
                    defaultSettings.commandsColor +
                    "}.command-text,.toast-warning .command-text{color:" +
                    defaultSettings.commandsTextColor +
                    "}.command-nick,.toast-warning .command-nick,.toast-warning .mute-user,.toast-warning .mute-user:hover{color:" +
                    defaultSettings.commandsNickColor +
                    "}.command-time{color:" +
                    defaultSettings.commandsTimeColor +
                    "}#chat-box{background-color:" +
                    defaultSettings.chatBoxColor +
                    "}";
                this.addCustomCSS("chatCSS", css);
            },
            setChatScale() {
                var message = Math.round(14 * defaultSettings.chatScale);
                var toastContainer = Math.round(280 * defaultSettings.chatScale);
                var messageBox = Math.round(350 * defaultSettings.chatScale);
                var chatBox = Math.round(300 * defaultSettings.chatScale);
                var userList = Math.floor(14 * defaultSettings.chatScale);
                $("#message-box, #messages, #toast-container, #chat-box").css("font-size", message + "px");
                $("#messages, #toast-container, #chat-box").width(toastContainer);
                $("#message-box").width(messageBox);
                $("#chat-box").height(chatBox);
                $(".user-list").css("padding-left", userList + "px");
                var css = "#toast-container{width:" + toastContainer + "px;font-size:" + message + "px}";
                this.addCustomCSS("chatScaleCSS", css);
            },
            setMiniMap() {
                this.setMiniMapFont();
                this.setMiniMapWidth();
                this.setMiniMapSectorsOpacity();
            },
            switchOnlineStatus() {
                if (defaultmapsettings.onlineStatus === true) {
                    window.changeOnline(1);
                } else {
                    window.changeOnline(0);
                }
            },
            setMiniMapFont() {
                this.setFont("miniMapFont", defaultSettings.miniMapFont);
                if (application) {
                    application.resetMiniMapSectors();
                }
            },
            setMiniMapWidth() {
                var t = defaultSettings.miniMapWidth / 200;
                defaultSettings.miniMapTop = Math.round(20 * t);
                $("#minimap-hud").css({
                    width: defaultSettings.miniMapWidth,
                    height: defaultSettings.miniMapWidth + defaultSettings.miniMapTop
                });
                if (application) {
                    application.resetMiniMapSectors();
                }
            },
            setMiniMapSectorsColor() {
                if (application) {
                    application.resetMiniMapSectors();
                }
            },
            setMiniMapSectorsOpacity() {
                $("#minimap-sectors").css("opacity", defaultSettings.miniMapSectorsOpacity);
            },
            setTheme() {
                this.setFonts();
                this.setBgColor();
                this.setCustomBackground();
                this.setCustomCursor();
                this.setMenu();
                this.setHud();
                this.setChat();
                this.setMiniMap();
            },
            setChatPosition() {
                if (defaultSettings.chatPos) {
                    toastr.remove();
                    toastr.options.positionClass = chatPositions[defaultSettings.chatPos].positionClass;
                }
            },
            init() {
                this.loadThemeSettings();
            }
        };
        window.legendmod5 = defaultmapsettings;
        var application = (window.application = {
            name: "LM express",
            version: "v1",
            privateMode: false,
            protocolMode: true,
            publicIP: "wss://wss.ogario.eu:3443",
            privateIP: null,
            updateInterval: 1000,
            updateTick: 0,
            updateMaxTick: 2,
            currentSector: "",
            miniMap: null,
            miniMapCtx: null,
            miniMapSectors: null,
            pi2: 2 * Math.PI,
            socket: null,
            cells: {},
            teamPlayers: [],
            parties: [],
            chatHistory: [],
            commandHistory: [],
            chatUsers: {},
            chatMutedUsers: {},
            chatMutedUserIDs: [],
            customSkinsCache: {},
            customSkinsMap: {},
            cacheQueue: [],
            cacheQueue2: [],
            cacheQueue3: [],
            cacheQueue4: [],
            cacheQueueSkinAnimated: [],
            deathLocations: [],
            playerID: null,
            playerMass: 0,
            selectedProfile: 0,
            selectedOldProfile: 0,
            lastDeath: 0,
            skipServerData: false,
            gameMode: ":ffa",
            region: "",
            partyToken: "",
            ws: "",
            serverIP: "",
            serverArena: "",
            tokenNeedToBtoa: false,
            serverToken: "",
            lastSentNick: "",
            lastSentClanTag: null,
            lastSentSkinURL: "",
            lastSentCustomColor: "",
            lastSentPartyToken: "",
            lastSentServerToken: "",
            lastMessageSentTime: Date.now(),
            rFps: 0,
            renderedFrames: 0,
            fpsLastRequest: null,
            statsHUD: null,
            leaderboardPositionsHUD: null,
            leaderboardDataHUD: null,
            activeParties: null,
            top5pos: null,
            top5totalMass: null,
            top5totalPlayers: null,
            top5limit: 5,
            timeHUD: null,
            questHUD: null,
            retryResp: 0,
            minimapText: "",
            canvasScale: 1,
            selectBiggestCell: true,
            noColors: false,
            skipStats: false,
            showQuest: false,
            showSplitInd: false,
            pause: false,
            spectatorFollow: false,
            targetID: 0,
            targetStatus: 0,
            targetNick: "",
            targetSkinURL: "",
            targeting: false,
            privateMiniMap: false,
            messageSound: null,
            commandSound: null,
            virusSound: null,
            virusSoundurl: null,
            FacebookIDs: null,
            feedInterval: null,
            blacklist: ["Senpa", "Admin", "xAzz", "obobemnai"],
            brokenSkins: {
                "https://raw.githubusercontent.com/Yahnych/vanilla_skins/master/agar/Guitarist.png": 1,
                "https://raw.githubusercontent.com/Yahnych/vanilla_skins/master/agar/Dancer.png": 1
            },
            boostsInfo: {
                mass_boost_3x_24h: {
                    price: 990,
                    name: "Mass 3X/24H"
                },
                mass_boost_3x_1h: {
                    price: 490,
                    name: "Mass 3X/1H"
                },
                mass_boost_2x_24h: {
                    price: 790,
                    name: "Mass 2X/24H"
                },
                mass_boost_2x_1h: {
                    price: 290,
                    name: "Mass 2X/1H"
                },
                xp_boost_3x_24h: {
                    price: 990,
                    name: "XP 3X/24H"
                },
                xp_boost_3x_1h: {
                    price: 490,
                    name: "XP 3X/1H"
                },
                xp_boost_2x_24h: {
                    price: 790,
                    name: "XP 2X/24H"
                },
                xp_boost_2x_1h: {
                    price: 290,
                    name: "XP 2X/1H"
                }
            },
            replayData: [],
            replays: {
                r: []
            },
            replayMode: false,
            getPlayerX() {
                return ogario.playerX + ogario.mapOffsetX;
            },
            getPlayerY() {
                return ogario.playerY + ogario.mapOffsetY;
            },
            getMass() {
                return legendmod.playerMass;
            },
            getghostX() {
                if (legendmod.playerPosition === 1 || legendmod.ghostCells.length === 0) {
                    this.ghostX = legendmod.playerX + legendmod.mapOffsetX;
                } else {
                    this.ghostX = legendmod.ghostCells[0].x + legendmod.mapOffsetX;
                }
                return this.ghostX;
            },
            getghostY() {
                if (legendmod.playerPosition === 1 || legendmod.ghostCells.length === 0) {
                    this.ghostY = legendmod.playerY + legendmod.mapOffsetY;
                } else {
                    this.ghostY = legendmod.ghostCells[0].y + legendmod.mapOffsetY;
                }
                return this.ghostY;
            },
            feed() {
                if (window.core && window.core.eject) {
                    window.core.eject();
                }
            },
            macroFeedPerm(on) {
                if (on) {
                    if (this.feedIntervalPerm) {
                        clearInterval(this.feedIntervalPerm);
                        this.feedIntervalPerm = null;
                        return;
                    }
                    var app = this;
                    this.feed();
                    this.feedIntervalPerm = setInterval(function () {
                        app.feed();
                    }, defaultmapsettings.macroFeeding);
                }
            },
            macrobotFeed(on) {
                if (on) {
                    if (this.feedInterval) return;
                    var app = this;
                    this.Botseject();
                    this.feedInterval = setInterval(function () {
                        app.Botseject();
                    }, defaultmapsettings.macroFeeding);
                } else if (this.feedInterval) {
                    clearInterval(this.feedInterval);
                    this.feedInterval = null;
                }
            },
            macroFeed(on) {
                if (on) {
                    if (this.feedInterval) return;
                    var app = this;
                    this.feed();
                    this.feedInterval = setInterval(function () {
                        app.feed();
                    }, defaultmapsettings.macroFeeding);
                } else if (this.feedInterval) {
                    clearInterval(this.feedInterval);
                    this.feedInterval = null;
                }
            },
            dance(on) {
                if (on) {
                    LM.dance = true;
                } else {
                    LM.dance = false;
                }
            },
            Botsplit() {
                if (window.core && window.core.Botsplit) window.core.Botsplit();
            },
            Botseject() {
                if (window.core && window.core.Botseject) window.core.Botseject();
            },
            doubleBotSplit() {
                var app = this;
                app.Botsplit();
                setTimeout(function () {
                    app.Botsplit();
                }, 40);
            },
            popBotSplit() {
                var app = this;
                app.Botsplit();
                setTimeout(function () {
                    app.Botsplit();
                }, 200);
            },
            splitBot16() {
                var app = this;
                app.Botsplit();
                setTimeout(function () {
                    app.Botsplit();
                }, 40);
                setTimeout(function () {
                    app.Botsplit();
                }, 80);
                setTimeout(function () {
                    app.Botsplit();
                }, 120);
            },
            split() {
                if (window.core && window.core.split) window.core.split();
            },
            doubleSplit() {
                var app = this;
                app.split();
                setTimeout(function () {
                    app.split();
                }, 40);
            },
            crazyDoubleSplit() {
                var app = this;
                window.lockPosition = true;
                app.split();
                setTimeout(function () {
                    app.split();
                    window.lockPosition = false;
                }, 40);
            },
            popSplit() {
                var app = this;
                app.split();
                setTimeout(function () {
                    app.split();
                }, 200);
            },
            tripleSplit() {
                var app = this;
                app.split();
                setTimeout(function () {
                    app.split();
                }, 40);
                setTimeout(function () {
                    app.split();
                }, 80);
            },
            split16() {
                var app = this;
                app.split();
                setTimeout(function () {
                    app.split();
                }, 40);
                setTimeout(function () {
                    app.split();
                }, 80);
                setTimeout(function () {
                    app.split();
                }, 120);
            },
            toggleSkins() {
                if (ogario.vanillaSkins && ogario.customSkins) {
                    ogario.vanillaSkins = false;
                } else if (!ogario.vannillaSkins && ogario.customSkins) {
                    ogario.vanillaSkins = true;
                    ogario.customSkins = false;
                } else {
                    ogario.vanillaSkins = true;
                    ogario.customSkins = true;
                }
            },
            toggleCells() {
                this.selectBiggestCell = !this.selectBiggestCell;
                ogario.selectBiggestCell = this.selectBiggestCell;
            },
            setShowTop5() {
                defaultmapsettings.showTop5 = !defaultmapsettings.showTop5;
                this.setTop5();
            },
            setTop5() {
                if (defaultmapsettings.showTop5) {
                    $("#top5-hud").show();
                } else {
                    $("#top5-hud").hide();
                }
            },
            setShowTargeting() {
                defaultmapsettings.showTargeting = !defaultmapsettings.showTargeting;
                this.setTargetingHUD();
            },
            setTargetingHUD() {
                if (defaultmapsettings.showTargeting) {
                    $("#target-hud, #target-panel-hud").show();
                } else {
                    $("#target-hud, #target-panel-hud").hide();
                }
            },
            setShowTime() {
                defaultmapsettings.showTime = !defaultmapsettings.showTime;
                if (defaultmapsettings.showTime) {
                    $("#time-hud").show();
                    this.displayTime();
                } else {
                    $("#time-hud").hide();
                }
            },
            setShowSplitRange() {
                defaultmapsettings.splitRange = !defaultmapsettings.splitRange;
                ogario.splitRange = defaultmapsettings.splitRange;
            },
            setShowGhostCellsInfo() {
                if (defaultmapsettings.showGhostCells === false || defaultmapsettings.showGhostCellsInfo === false) {
                    defaultmapsettings.showGhostCellsInfo = true;
                    defaultmapsettings.showGhostCells = true;
                } else {
                    defaultmapsettings.showGhostCellsInfo = false;
                    defaultmapsettings.showGhostCells = false;
                }
            },
            setAutoPlay() {
                if (legendmod.pause) {
                    application && application.setPause();
                }
                if (window.autoPlay === false) {
                    window.autoPlay = true;
                    $("#pause-hud").text("AI (Striker & Jimboy3100) SkyNet v0.06");
                    $("#pause-hud").show();
                } else {
                    window.autoPlay = false;
                    $("#pause-hud").text(textLanguage.pause);
                    $("#pause-hud").hide();
                }
            },
            setShowSplitInd() {
                this.showSplitInd = !this.showSplitInd;
                defaultmapsettings.splitRange = this.showSplitInd;
                defaultmapsettings.oppRings = this.showSplitInd;
                ogario.splitRange = defaultmapsettings.splitRange;
                ogario.oppRings = defaultmapsettings.oppRings;
            },
            setShowTeammatesInd() {
                defaultmapsettings.teammatesInd = !defaultmapsettings.teammatesInd;
            },
            setShowOppColors() {
                defaultmapsettings.oppColors = !defaultmapsettings.oppColors;
                ogario.oppColors = defaultmapsettings.oppColors;
            },
            setShowSkins() {
                this.noSkins = !this.noSkins;
                if (window.core && window.core.setSkins) {
                    window.core.setSkins(!this.noSkins);
                }
                ogario.showCustomSkins = !this.noSkins;
                this.displayChatInfo(!this.noSkins, "showSkinsMsg");
            },
            setTransparentSkins() {
                defaultmapsettings.transparentSkins = !defaultmapsettings.transparentSkins;
                ogario.transparentSkins = defaultmapsettings.transparentSkins;
            },
            setShowStats() {
                $("#stats-hud").toggle();
            },
            setShowFood() {
                ogario.showFood = !ogario.showFood;
            },
            setShowHUD() {
                $("#overlays-hud").toggle();
            },
            setShowGrid() {
                defaultmapsettings.showGrid = !defaultmapsettings.showGrid;
            },
            setShowMiniMapGuides() {
                defaultmapsettings.showMiniMapGuides = !defaultmapsettings.showMiniMapGuides;
            },
            setShowLb() {
                if (this.gameMode === ":teams") {
                    return;
                }
                $("#leaderboard-hud").toggle();
            },
            setShowBgSectors() {
                defaultmapsettings.showBgSectors = !defaultmapsettings.showBgSectors;
            },
            setHideSmallBots() {
                ogario.hideSmallBots = !ogario.hideSmallBots;
                this.displayChatInfo(!ogario.hideSmallBots, "hideSmallBotsMsg");
            },
            setShowNames() {
                defaultmapsettings.noNames = !defaultmapsettings.noNames;
            },
            setHideTeammatesNames() {
                defaultmapsettings.hideTeammatesNames = !defaultmapsettings.hideTeammatesNames;
            },
            setShowMass() {
                defaultmapsettings.showMass = !defaultmapsettings.showMass;
            },
            setShowMiniMap() {
                defaultmapsettings.showMiniMap = !defaultmapsettings.showMiniMap;
                this.setMiniMap();
            },
            setMiniMap() {
                if (defaultmapsettings.showMiniMap) {
                    $("#minimap-hud").show();
                } else {
                    $("#minimap-hud").hide();
                }
            },
            setShowQuest() {
                if (":ffa" === this.gameMode) {
                    this.showQuest = !this.showQuest;
                    this.setQuest();
                }
            },
            setShowFullSpectator() {
                if (window.fullSpectator) {
                    window.fullSpectator = false;
                    LM.flushSpecsData();
                } else if (!window.fullSpectator) {
                    window.fullSpectator = true;
                    LM.addSpect();
                }
            },
            setShowIngameSpectator() {
                if (window.ingameSpectator) {
                    window.ingameSpectator = false;
                    LM.flushSpecsData();
                } else if (!window.fullSpectator) {
                    window.ingameSpectator = true;
                    LM.addSpect();
                }
            },
            setQuest() {
                if (this.showQuest && ":ffa" === this.gameMode) {
                    $("#quest-hud").show();
                } else {
                    $("#quest-hud").hide();
                }
            },
            toggleAutoZoom() {
                ogario.autoZoom = !ogario.autoZoom;
                this.displayChatInfo(ogario.autoZoom, "autoZoomMsg");
            },
            resetZoom(on) {
                if (on) {
                    ogario.zoomResetValue = 1;
                    ogario.zoomValue = 1;
                } else {
                    ogario.zoomResetValue = 0;
                }
            },
            setZoom(value) {
                ogario.zoomValue = value;
            },
            toggleDeath() {
                this.lastDeath--;
                if (this.lastDeath < 0) {
                    this.lastDeath = this.deathLocations.length - 1;
                }
            },
            tryResp() {
                if (ogario.play || this.retryResp === 20) {
                    this.retryResp = 0;
                    return;
                }
                this.retryResp++;
                const app = this;
                setTimeout(() => {
                    if ($(".btn-play-guest").is(":visible")) {
                        $(".btn-play-guest").click();
                    } else {
                        $(".btn-play").click();
                    }
                    if (!ogario.play) {
                        app.tryResp();
                    }
                }, 500);
            },
            quickResp() {
                if (defaultmapsettings.quickResp) {
                    this.hideMenu();
                    this.gameServerConnect(this.ws);
                    ogario.play = false;
                    this.tryResp();
                }
            },
            autoResp() {
                if (!defaultmapsettings.autoResp) {
                    return;
                }
                this.setAutoResp();
                $("#overlays").stop().hide();
                if ($(".btn-play-guest").is(":visible")) {
                    $(".btn-play-guest").click();
                    return;
                }
                $(".btn-play").click();
            },
            setAutoResp() {
                if (defaultmapsettings.autoResp) {
                    if (!$("#skipStats").prop("checked")) {
                        $("#skipStats").click();
                        this.skipStats = true;
                    }
                }
            },
            toggleAutoResp() {
                defaultmapsettings.autoResp = !defaultmapsettings.autoResp;
                this.setAutoResp();
                this.displayChatInfo(defaultmapsettings.autoResp, "autoRespMsg");
            },
            copyLb() {
                var input = $("<input>");
                $("body").append(input);
                input.val($("#leaderboard-positions").text()).select();
                try {
                    document.execCommand("copy");
                } catch (ogarcopierlbcather) {}
                input.remove();
            },
            changeSpectatorMode() {
                this.spectatorFollow = !this.spectatorFollow;
                ogario.spectatorFollow = this.spectatorFollow;
                if (
                    this.spectatorFollow &&
                    spects.length > 0 &&
                    spects[0].staticX == null &&
                    spects[0].isSpectateEnabled === true
                ) {
                    spects[0].sendFreeSpectate();
                } else {
                    void 0;
                }
            },
            setPause() {
                if (window.autoPlay) {
                    if (application) application.setAutoPlay();
                }
                this.pause = !this.pause;
                ogario.pause = this.pause;
                if (this.pause) {
                    ogario.resetTargetPosition();
                    $("#pause-hud").show();
                } else {
                    $("#pause-hud").hide();
                }
            },
            multiboxswap() {
                this.hideMenu();
                if (!spects.length) {
                    addBox();
                } else if (!window.multiboxPlayerEnabledSaved) {
                    if (!legendmod.play) {
                        play();
                    }
                    window.multiboxPlayerEnabledSaved = window.multiboxPlayerEnabled;
                    window.multiboxPlayerEnabled = null;
                } else {
                    window.multiboxPlayerEnabled = window.multiboxPlayerEnabledSaved;
                    window.multiboxPlayerEnabledSaved = null;
                }
                if (spects.length && !legendmod.multiBoxPlayerExists) {
                    window.fullSpectator = false;
                    LM.flushSpecsData();
                    addBox();
                } else if (spects.length && !window.multiboxPlayerEnabledSaved && !window.multiboxPlayerEnabled) {
                    LM.flushSpecsData();
                    addBox();
                }
            },
            multiboxFollowMouse() {
                if (!window.multiboxFollowMouse) {
                    window.multiboxFollowMouse = true;
                } else {
                    window.multiboxFollowMouse = null;
                }
            },
            setCenteredLb() {
                if (defaultmapsettings.centeredLb) {
                    $("#leaderboard-hud").addClass("hud-text-center");
                } else {
                    $("#leaderboard-hud").removeClass("hud-text-center");
                }
            },
            setVanillaSkins() {
                if (defaultmapsettings.vanillaSkins) {
                    setTimeout(function () {
                        animateSkincheck();
                    }, window.preSetanimateSkincheck);
                } else {
                    application.flushSkinsMap();
                    window.preSetanimateSkincheck = 6000;
                }
            },
            setUniversalChat() {
                if (
                    defaultmapsettings.universalChat &&
                    $("#ao2t-hud").length &&
                    legendmod &&
                    legendmod.ws &&
                    legendmod.integrity
                ) {
                    $("#ao2t-hud").show();
                } else {
                    $("#ao2t-hud").hide();
                }
            },
            setAnimatedRainbowColor() {
                if (
                    defaultmapsettings.animatedRainbowColor &&
                    tcm2 &&
                    tcm2.f &&
                    typeof tcm2.f.override === "function"
                ) {
                    tcm2.f.override();
                } else {
                }
            },
            setFpsAtTop() {
                if (defaultmapsettings.fpsAtTop) {
                    $("#stats-hud").removeClass("hud-bottom").addClass("hud-top");
                } else {
                    $("#stats-hud").removeClass("hud-top").addClass("hud-bottom");
                }
            },
            setTweenMaxEffect() {
                if (defaultmapsettings.tweenMaxEffect) initTilt();
            },
            displayPartyBots() {
                setTimeout(function () {
                    $(".quick.quick-bots.ogicon-trophy").hide();
                }, 50);
            },
            setBlockPopups() {
                if (this.protocolMode) {
                    $("#block-warn").hide();
                    return;
                }
                if (defaultmapsettings.blockPopups) {
                    this.blockPopups();
                } else {
                    this.unblockPopups();
                }
            },
            blockPopups() {
                $("#openfl-content, #openfl-overlay").hide();
                $("#openfl-content, #openfl-overlay").addClass("block-popups");
                $("#freeCoins, #gifting, #openShopBtn, #dailyQuests").prop("disabled", true);
                $("#block-warn").show();
            },
            unblockPopups() {
                $("#openfl-overlay.disabler").click();
                $("#openfl-content, #openfl-overlay").hide();
                $("#openfl-content, #openfl-overlay").removeClass("block-popups");
                $("#freeCoins, #gifting, #openShopBtn, #dailyQuests").prop("disabled", false);
                $("#block-warn").hide();
            },
            tempUnblockPopups() {
                if (defaultmapsettings.blockPopups) {
                    this.unblockPopups();
                }
            },
            displayLeaderboard(position, data = "") {
                if (!this.leaderboardPositionsHUD) {
                    return;
                }
                this.leaderboardPositionsHUD.innerHTML = position;
                this.leaderboardDataHUD.innerHTML = data;
            },
            displayStats() {
                if (defaultmapsettings.showStats) {
                    var t = "";
                    if (window.multiboxPlayerEnabled && spects[window.multiboxPlayerEnabled - 1]) {
                        if (defaultmapsettings.showStatsMass && spects[window.multiboxPlayerEnabled - 1].playerMass) {
                            t += Languageletter49 + ": " + spects[window.multiboxPlayerEnabled - 1].playerMass + " | ";
                        }
                        if (spects[window.multiboxPlayerEnabled - 1].playerScore) {
                            t += Languageletter366 + ": " + spects[window.multiboxPlayerEnabled - 1].playerScore;
                        }
                        if (
                            defaultmapsettings.showStatsN16 &&
                            spects[window.multiboxPlayerEnabled - 1].playerSplitCells
                        ) {
                            t += " | " + spects[window.multiboxPlayerEnabled - 1].playerSplitCells + "/16";
                        }
                        if (defaultmapsettings.showStatsESTE && spects[window.multiboxPlayerEnabled - 1].BSTE) {
                            t += " | ◎◎➛◉: " + spects[window.multiboxPlayerEnabled - 1].BSTE;
                        }
                        if (defaultmapsettings.showStatsEMTE && spects[window.multiboxPlayerEnabled - 1].BMTE) {
                            t += " | ◎➛◉: " + spects[window.multiboxPlayerEnabled - 1].BMTE;
                        }
                        if (defaultmapsettings.showStatsMTE && spects[window.multiboxPlayerEnabled - 1].MTE) {
                            t += " | ◉➛◎: " + spects[window.multiboxPlayerEnabled - 1].MTE;
                        }
                        if (defaultmapsettings.showStatsSTE && spects[window.multiboxPlayerEnabled - 1].STE) {
                            t += " | ◉◉➛◎: " + spects[window.multiboxPlayerEnabled - 1].STE;
                        }
                        if (defaultmapsettings.showStatsTTE && spects[window.multiboxPlayerEnabled - 1].TTE) {
                            t += " | ◉➚◉: " + spects[window.multiboxPlayerEnabled - 1].TTE;
                        }
                        if (defaultmapsettings.showStatsPTE && spects[window.multiboxPlayerEnabled - 1].PTE) {
                            t += " | ➚◎➘: " + spects[window.multiboxPlayerEnabled - 1].PTE;
                        }
                        if (defaultmapsettings.showStatsFPS) {
                            t += " | ";
                        }
                    } else if (ogario.play) {
                        if (defaultmapsettings.showStatsMass && ogario.playerMass) {
                            t += Languageletter49 + ": " + ogario.playerMass + " | ";
                        }
                        if (ogario.playerScore) {
                            t += Languageletter366 + ": " + ogario.playerScore;
                        }
                        if (defaultmapsettings.showStatsN16 && ogario.playerSplitCells) {
                            t += " | " + ogario.playerSplitCells + "/16";
                        }
                        if (defaultmapsettings.showStatsESTE && ogario.BSTE) {
                            t += " | ◎◎➛◉: " + ogario.BSTE;
                        }
                        if (defaultmapsettings.showStatsEMTE && ogario.BMTE) {
                            t += " | ◎➛◉: " + ogario.BMTE;
                        }
                        if (defaultmapsettings.showStatsMTE && ogario.MTE) {
                            t += " | ◉➛◎: " + ogario.MTE;
                        }
                        if (defaultmapsettings.showStatsSTE && ogario.STE) {
                            t += " | ◉◉➛◎: " + ogario.STE;
                        }
                        if (defaultmapsettings.showStatsTTE && ogario.TTE) {
                            t += " | ◉➚◉: " + ogario.TTE;
                        }
                        if (defaultmapsettings.showStatsPTE && ogario.PTE) {
                            t += " | ➚◎➘: " + ogario.PTE;
                        }
                        if (defaultmapsettings.showStatsFPS) {
                            t += " | ";
                        }
                    }
                    if (defaultmapsettings.showStatsRender && defaultmapsettings.showStatsFPS) {
                        var color = "";
                        if (drawRender.averageRenderTime > 70) color = "color:red";
                        else if (drawRender.averageRenderTime > 50) color = "color:yellow";
                        else if (drawRender.averageRenderTime <= 50) color = "color:green";
                        t += "💻: <span style=" + color + ">" + drawRender.averageRenderTime + "%</span>";
                        if (defaultmapsettings.showStatsFPS) {
                            t += " | ";
                        }
                    }
                    if (defaultmapsettings.showStatsFPS) {
                        t += "FPS: " + drawRender.fps;
                        if (legendmod.integrity && drawRender.ping) t += " | PING: " + drawRender.ping;
                    }
                    this.statsHUD.innerHTML = t;
                    var app = this;
                    setTimeout(function () {
                        app.displayStats();
                    }, 250);
                } else $("#stats-hud").hide();
            },
            displayTime() {
                if (defaultmapsettings.showTime) {
                    var time = new Date().toLocaleString();
                    this.timeHUD.textContent = time;
                    var app = this;
                    setTimeout(function () {
                        app.displayTime();
                    }, 1000);
                } else $("#time-hud").hide();
            },
            displayParties() {
                let text = "";
                for (let length = 0; length < this.parties.length; length++) {
                    text +=
                        '<li><a href="https://agar.io/#' +
                        this.parties[e] +
                        "\" onclick=\"$('#party-token').val('" +
                        this.parties[e] +
                        "'); $('#join-party-btn-2').click();\">https://agar.io/#" +
                        this.parties[e] +
                        "</a></li>";
                }
                if (text === "") {
                    this.activeParties.className = "no-parties";
                } else {
                    this.activeParties.className = "";
                }
                this.activeParties.innerHTML = text;
            },
            displayTop5() {
                if (defaultmapsettings.top5skins != true) {
                    if (defaultmapsettings.showTop5) {
                        for (var t = "", e = 0, s = this.top5.length, o = 0; o < s; o++) {
                            e += this.top5[o].mass;
                            if (!(o >= defaultmapsettings.teamboardlimit && this.top5[o].mass > 1)) {
                                t = t + '<li style="height: 16px;"><span>' + (o + 1) + ". </span>";
                                defaultmapsettings.showTargeting &&
                                    (t +=
                                        '<a href="#" data-user-id="' +
                                        this.top5[o].id +
                                        '" class="set-target ogicon-target"></a> ');
                                this.w = this.top5[o].x;
                                this.u = this.top5[o].y;
                                var flag = false;
                                for (var et = 0; et < legendmod.ghostCells.length; et++) {
                                    if (
                                        legendmod.leaderboard[et] &&
                                        this.top5[o].nick === legendmod.leaderboard[et].nick
                                    ) {
                                        if (flag === false && window.predictedGhostCells[et]) {
                                            var w = window.predictedGhostCells[et].x;
                                            var u = window.predictedGhostCells[et].y;
                                            t =
                                                t +
                                                ('<span class="hud-main-color">[' +
                                                    this.calculateMapSector(
                                                        w + legendmod.mapOffsetX,
                                                        u + legendmod.mapOffsetY
                                                    ) +
                                                    "]</span>");
                                            flag = true;
                                        }
                                    }
                                }
                                if ((flag === false && this.top5[o].lbgpi >= 0) || !LM.integrity) {
                                    t =
                                        t +
                                        ('<span class="hud-main-color">[' +
                                            this.calculateMapSector(this.top5[o].x, this.top5[o].y) +
                                            "]</span>");
                                } else if (
                                    flag === false &&
                                    (this.calculateMapSector(this.top5[o].x, this.top5[o].y) === "C3" ||
                                        legendmod.gameMode === ":party")
                                ) {
                                    t =
                                        t +
                                        ('<span class="hud-main-color">[' +
                                            this.calculateMapSector(this.top5[o].x, this.top5[o].y) +
                                            "]</span>");
                                } else if (flag === false && this.top5[o].lbgpi === -2) {
                                    if (this.top5[o].temp === true) {
                                        t = t + ('<span class="hud-main-color">[' + "Temp. Socket" + "]</span>");
                                    } else {
                                        t =
                                            t +
                                            ('<span class="hud-main-color">[' +
                                                this.calculateMapSector(this.top5[o].x, this.top5[o].y) +
                                                "]</span>");
                                    }
                                }
                                t +=
                                    '<span class="top5-mass-color">[' +
                                    this.shortMassFormat(this.top5[o].mass) +
                                    "]</span> " +
                                    this.escapeHTML(this.top5[o].nick) +
                                    "</li>";
                            }
                            (this.top5pos.innerHTML = t),
                                ogario.play && ogario.playerMass && ((e += ogario.playerMass), s++),
                                (this.top5totalMass.textContent = this.shortMassFormat(e)),
                                (this.top5totalPlayers.textContent = s);
                        }
                    }
                } else {
                    if (defaultmapsettings.showTop5) {
                        var tempTime = new Date().getTime();
                        Object.getOwnPropertyNames(application.teamPlayers).forEach(function (element) {
                            if (
                                application.teamPlayers &&
                                application.teamPlayers[element] &&
                                application.teamPlayers[element].lbgpi === -2 &&
                                application.teamPlayers[element].mass > 1
                            ) {
                                if (
                                    application.teamPlayers[element].lastUpdatedTime &&
                                    application.teamPlayers[element].lastUpdatedTime - tempTime < 6000
                                ) {
                                    application.teamPlayers[element].mass = 1;
                                    application.teamPlayers[element].alive = false;
                                } else {
                                    application.top5.push(application.teamPlayers[element]);
                                }
                            }
                        });
                        var t = "";
                        var e = 0;
                        var s = this.top5.length;
                        var o = 0;
                        for (; o < s; o++) {
                            e = e + this.top5[o].mass;
                            if (!(o >= defaultmapsettings.teamboardlimit && this.top5[o].mass > 1)) {
                                var teamboardskin = this.customSkinsCache[this.top5[o].skin + "_cached2"];
                                if (!teamboardskin) {
                                    teamboardskin = new Image();
                                    teamboardskin.crossOrigin = "anonymous";
                                    teamboardskin.src = "https://www.legendmod.ml/banners/icon32croped.ico.gif";
                                }
                                t =
                                    t +
                                    ('<li><a href="#" id="pos-skin" class="set-target" data-user-id="' +
                                        this.top5[o].id +
                                        '" style="background-color: ' +
                                        this.top5[o].color +
                                        '; width: 30px; height:30px; display: inline-block;"><span style="position: absolute; margin-left: 2px; margin-top: 2px; width: 26px; height:26px; display: inline-block;" alt="">' +
                                        (teamboardskin.outerHTML || '<img src="' + teamboardskin.src + '" alt=""/>') +
                                        '</span></a><div style="margin-top: -30px; margin-left: 32px;">');
                                var flag = false;
                                for (var et = 0; et < legendmod.ghostCells.length; et++) {
                                    if (
                                        legendmod.leaderboard[et] &&
                                        this.top5[o].nick === legendmod.leaderboard[et].nick
                                    ) {
                                        if (flag === false && window.predictedGhostCells[et]) {
                                            var w = window.predictedGhostCells[et].x;
                                            var u = window.predictedGhostCells[et].y;
                                            t =
                                                t +
                                                ('<span class="hud-main-color">[' +
                                                    this.calculateMapSector(
                                                        w + legendmod.mapOffsetX,
                                                        u + legendmod.mapOffsetY
                                                    ) +
                                                    "]</span>");
                                            flag = true;
                                        }
                                    }
                                }
                                if ((flag === false && this.top5[o].lbgpi >= 0) || !LM.integrity) {
                                    t =
                                        t +
                                        ('<span class="hud-main-color">[' +
                                            this.calculateMapSector(this.top5[o].x, this.top5[o].y) +
                                            "]</span>");
                                } else if (
                                    flag === false &&
                                    (this.calculateMapSector(this.top5[o].x, this.top5[o].y) === "C3" ||
                                        legendmod.gameMode === ":party")
                                ) {
                                    t =
                                        t +
                                        ('<span class="hud-main-color">[' +
                                            this.calculateMapSector(this.top5[o].x, this.top5[o].y) +
                                            "]</span>");
                                } else if (flag === false && this.top5[o].lbgpi === -2) {
                                    if (this.top5[o].temp === true) {
                                        t = t + ('<span class="hud-main-color">[' + "Temp. Socket" + "]</span>");
                                    } else {
                                        t =
                                            t +
                                            ('<span class="hud-main-color">[' +
                                                this.calculateMapSector(this.top5[o].x, this.top5[o].y) +
                                                "]</span>");
                                    }
                                }
                                if (!window.externalScriptMassBar[o]) window.externalScriptMassBar[o] = "";
                                let shortMassFormat = this.shortMassFormat(this.top5[o].mass);
                                let playersNickName = this.escapeHTML(this.top5[o].nick);
                                let totalMass = this.top5
                                    .map((top5) => top5.mass)
                                    .reduce((accumulator, playerMass) => accumulator + playerMass);
                                t +=
                                    `<span class="top5-mass-color">
                                        [` +
                                    this.shortMassFormat(this.top5[o].mass) +
                                    `]
                                        <div style="color: ` +
                                    defaultSettings.hudTextColor +
                                    `; display: inline-block">` +
                                    playersNickName +
                                    `</div>
                                        <div class="top5-mass-bar-container">
                                            <div class="top5-mass-bar" style="width: ` +
                                    (this.top5[o].mass / totalMass) * 100 +
                                    `%; background-color:` +
                                    $("#hudMainColor")[0].value +
                                    `"></div>
                                        </div>
                                        </span>
                                    </div>`;
                            }
                        }
                        this.top5pos.innerHTML = t;
                        if (ogario.play && ogario.playerMass) {
                            e = e + ogario.playerMass;
                            s++;
                        }
                        this.top5totalMass.textContent = this.shortMassFormat(e);
                        this.top5totalPlayers.textContent = s;
                    }
                }
            },
            displayChatHistory(on) {
                if (on) {
                    this.clearChatHistory(true);
                    for (let length = 0; length < this.chatHistory.length; length++) {
                        $("#messages").append(
                            '<li><span class="message-nick">' +
                                this.chatHistory[length].nick +
                                ': </span><span class="message-text">' +
                                this.chatHistory[length].message +
                                "</span></li>"
                        );
                    }
                    return;
                }
                this.clearChatHistory(false);
            },
            clearChatHistory(on) {
                $("#messages").empty();
                if (on) {
                    toastr.clear();
                    if (defaultmapsettings.showChatBox) {
                        $("#chat-box .message").remove();
                        this.chatHistory.length = 0;
                    }
                }
            },
            displayChatInfo(on, info) {
                if (on) {
                    toastr.info(textLanguage[info + "A"]);
                } else {
                    toastr.error(textLanguage[info + "B"]);
                }
            },
            setDisableChat() {
                defaultmapsettings.hideChat = defaultmapsettings.disableChat;
                this.setHideChat();
            },
            hideChat() {
                defaultmapsettings.hideChat = !defaultmapsettings.hideChat;
                this.setHideChat();
                this.displayChatInfo(!defaultmapsettings.hideChat, "hideChatMsg");
            },
            setHideChat() {
                if (defaultmapsettings.hideChat) {
                    $("#message-box").hide();
                }
                this.setShowChatBox();
            },
            setShowChatBox() {
                if (!defaultmapsettings.hideChat && defaultmapsettings.showChatBox) {
                    $("#chat-box").show();
                } else {
                    $("#chat-box").hide();
                }
            },
            enterChatMessage() {
                var messageBox = $("#message-box");
                var message = $("#message");
                if (messageBox.is(":visible")) {
                    const value = message.val();
                    if (value.length) {
                        if (!LM.integrity && $("#clantag").val() === "") {
                            var view = application.createView(4 + 2 * value.length);
                            view.setUint8(0, 99);
                            view.setUint8(1, 0);
                            var length = 0;
                            for (; length <= value.length + 1; length++)
                                view.setUint16(2 + length, value.charCodeAt(length), true);
                            view.setUint8(length, 0);
                            legendmod.sendMessage(view);
                        }
                        this.sendChatMessage(101, value);
                        if (ogario.play) {
                            message.blur();
                            messageBox.hide();
                        }
                    } else {
                        message.blur();
                        messageBox.hide();
                    }
                    message.val("");
                } else {
                    messageBox.show();
                    message.focus();
                    message.val("");
                }
            },
            showMenu(value) {
                if (window.MC && window.MC.showNickDialog) {
                    $(".ogario-menu").show();
                    $(".menu-panel").hide();
                    if (!ogario.play && !this.skipStats) {
                        $("#stats").show();
                    } else {
                        $("#main-panel").show();
                    }
                    window.MC.showNickDialog(300);
                    if ($("#oferwallContainer").is(":visible")) window.closeOfferwall();
                    if ($("#videoContainer").is(":visible")) window.closeVideoContainer();
                    return;
                }
                if (value) {
                    $("#overlays").fadeIn(value);
                } else {
                    $("#overlays").show();
                }
            },
            hideMenu(value) {
                if (window.MC && window.MC.showNickDialog) {
                    $(".ogario-menu").hide();
                    return;
                }
                if (value) {
                    $("#overlays").fadeOut(value);
                } else {
                    $("#overlays").hide();
                }
            },
            escapeHTML(string) {
                return String(string).replace(/[&<>"'\/]/g, function (event) {
                    return escapeChar[event];
                });
            },
            checkSkinURL(url) {
                return url.replace("http:", "https:");
            },
            loadSettings() {
                let settings = null;
                if (window.localStorage.getItem("ogarioSettings") !== null) {
                    settings = JSON.parse(window.localStorage.getItem("ogarioSettings"));
                }
                for (const option in defaultmapsettings) {
                    if (defaultmapsettings.hasOwnProperty(option)) {
                        if (settings && settings.hasOwnProperty(option)) {
                            defaultmapsettings[option] = settings[option];
                        }
                        if (ogario.hasOwnProperty(option)) {
                            ogario[option] = defaultmapsettings[option];
                        }
                    }
                }
            },
            saveSettings(option, name) {
                window.localStorage.setItem(name, JSON.stringify(option));
            },
            exportSettings() {
                let options = {
                    ogarioCommands: chatCommand,
                    ogarioHotkeys: hotkeys,
                    ogarioPlayerProfiles: profiles,
                    ogarioSettings: defaultmapsettings,
                    ogarioThemeSettings: defaultSettings
                };
                for (const option in options) {
                    if (options.hasOwnProperty(option)) {
                        const checked = $("#export-" + option).prop("checked");
                        if (!checked) {
                            delete options[option];
                        }
                    }
                }
                options = JSON.stringify(options);
                $("#export-settings").val(options);
                $("#import-settings").val("");
                options = null;
            },
            importSettings() {
                $("#import-settings").blur();
                let importValue = $("#import-settings").val();
                if (importValue) {
                    importValue = JSON.parse(importValue);
                    for (const value in importValue) {
                        if (importValue.hasOwnProperty(value)) {
                            const checked = $("#import-" + value).prop("checked");
                            if (!checked) {
                                continue;
                            }
                            window.localStorage.setItem(value, JSON.stringify(importValue[value]));
                        }
                    }
                    window.location.reload();
                }
            },
            restoreSettings() {
                if (window.localStorage.getItem("ogarioSettings") !== null) {
                    window.localStorage.removeItem("ogarioSettings");
                    window.location.reload();
                }
            },
            setSettings(id, checked) {
                if (defaultmapsettings.hasOwnProperty(id) && null !== checked) {
                    defaultmapsettings[id] = checked;
                    if (ogario.hasOwnProperty(id)) {
                        ogario[id] = checked;
                    }
                    switch (id) {
                        case "autoResp":
                            this.setAutoResp();
                            break;
                        case "showMiniMap":
                            this.setMiniMap();
                            break;
                        case "showMiniMapGrid":
                            this.resetMiniMapSectors();
                            break;
                        case "disableChat":
                            this.setDisableChat();
                            break;
                        case "chatSounds":
                            this.setChatSoundsBtn();
                            break;
                        case "showChatBox":
                            this.setShowChatBox();
                            break;
                        case "showTop5":
                            this.setTop5();
                            break;
                        case "showTargeting":
                            this.setTargetingHUD();
                            break;
                        case "showTime":
                            this.displayTime();
                            $("#time-hud").show();
                            break;
                        case "centeredLb":
                            this.setCenteredLb();
                            break;
                        case "vanillaSkins":
                            this.setVanillaSkins();
                            break;
                        case "universalChat":
                            this.setUniversalChat();
                            break;
                        case "animatedRainbowColor":
                            this.setAnimatedRainbowColor();
                            break;
                        case "fpsAtTop":
                            this.setFpsAtTop();
                            break;
                        case "tweenMaxEffect":
                            this.setTweenMaxEffect();
                            break;
                        case "showStats":
                            this.displayStats();
                            $("#stats-hud").show();
                            break;
                        case "blockPopups":
                            this.setBlockPopups();
                            break;
                    }
                    this.saveSettings(defaultmapsettings, "ogarioSettings");
                }
            },
            profiling() {
                if (defaultmapsettings.profileNumber < 15) {
                    $("#skins-panel").css("width", "190px");
                } else if (defaultmapsettings.profileNumber < 20) {
                    $("#skins-panel").css("width", "280px");
                } else if (defaultmapsettings.profileNumber < 30) {
                    $("#skins-panel").css("width", "370px");
                } else if (defaultmapsettings.profileNumber < 35) {
                    $("#skins-panel").css("width", "460px");
                } else if (defaultmapsettings.profileNumber < 55) {
                    $("#skins-panel").css("width", "550px");
                }
                ogarhusettings();
            },
            loadProfiles() {
                if (null !== window.localStorage.getItem("ogarioPlayerProfiles")) {
                    profiles = JSON.parse(window.localStorage.getItem("ogarioPlayerProfiles"));
                    if (profiles.length < defaultmapsettings.profileNumber) {
                        for (var t = profiles.length; t < defaultmapsettings.profileNumber; t++) {
                            profiles.push({
                                nick: "Profile #" + (t + 1),
                                clanTag: "",
                                skinURL: "",
                                color: defaultSettings.mainColor
                            });
                        }
                    } else if (profiles.length > defaultmapsettings.profileNumber) {
                        var temp = profiles.length;
                        for (var t = 0; t < temp - defaultmapsettings.profileNumber; t++) {
                            console.log(t);
                            profiles.pop();
                        }
                    }
                } else {
                    for (var t = 0; t < defaultmapsettings.profileNumber; t++) {
                        profiles.push({
                            nick: "Profile #" + (t + 1),
                            clanTag: "",
                            skinURL: "",
                            color: defaultSettings.mainColor
                        });
                    }
                }
                application.saveSettings(profiles, "ogarioPlayerProfiles");
                setTimeout(function () {
                    application.profiling();
                }, 200);
                if (null !== window.localStorage.getItem("ogarioSelectedProfile")) {
                    this.selectedProfile = JSON.parse(window.localStorage.getItem("ogarioSelectedProfile"));
                }
                if (null !== window.localStorage.getItem("ogarioSelectedOldProfile")) {
                    this.selectedOldProfile = JSON.parse(window.localStorage.getItem("ogarioSelectedOldProfile"));
                }
                if (profiles[this.selectedProfile]) {
                    ogarcopythelb.nick = profiles[this.selectedProfile].nick;
                    ogarcopythelb.clanTag = profiles[this.selectedProfile].clanTag;
                    ogarcopythelb.skinURL = profiles[this.selectedProfile].skinURL;
                    ogarcopythelb.color = profiles[this.selectedProfile].color;
                }
            },
            marqueeSkins(t) {
                const scrollingText = document.createElement("div");
                scrollingText.className = "scrolling-text";
                scrollingText.style.position = "absolute";
                scrollingText.style.top = "50%";
                scrollingText.style.width = "100%";
                scrollingText.style.textAlign = "center";
                scrollingText.style.fontSize = "8px";
                scrollingText.style.whiteSpace = "nowrap";
                scrollingText.style.overflow = "hidden";
                scrollingText.style.color = "white";
                scrollingText.style.textShadow = "-1px 0 black, 0 1px black, 1px 0 black, 0 -1px black";
                var marquee = document.createElement("marquee");
                marquee.direction = "left";
                marquee.innerText = "MP4, video skin";
                scrollingText.appendChild(marquee);
                $("#" + t).append(scrollingText);
            },
            changeSkinPreview(e, t) {
                if (!t || !e) {
                    return;
                }
                if ("skin-preview" === t) {
                    if (e.src.includes(".mp4") || e.src.includes(".webm") || e.src.includes(".ogg")) {
                        $("#skin-preview").children().remove();
                        $("#skin-preview").removeClass("default");
                        $("#skin-preview").append(
                            '<a href="#" id="skin-popover" data-toggle="popover" title="" data-html="true" data-content="<video src=\'' +
                                e.src +
                                "' width='350'>\"></a>"
                        );
                        $("#skin-popover").append(
                            '<video id="videoskinpreview" src=\'' + e.src + "' width='350' controls>\"></video>"
                        );
                    } else {
                        $("#skin-preview").removeClass("default");
                        $("#skin-preview").append(
                            '<a href="#" id="skin-popover" data-toggle="popover" title="" data-html="true" data-content="<img src=\'' +
                                e.src +
                                "' width='500'>\"></a>"
                        );
                    }
                    $("#skin-popover").append($(e).fadeIn(1000));
                    $("#skin-popover").popover();
                } else {
                    if (e.src.includes(".mp4") || e.src.includes(".webm") || e.src.includes(".ogg")) {
                        $("#" + t).removeClass("default");
                        $("#" + t).append($(e).fadeIn(1000));
                    } else {
                        $("#" + t).removeClass("default");
                        $("#" + t).append($(e).fadeIn(1000));
                    }
                }
            },
            setSkinPreview(t, e) {
                if (t.includes && (t.includes(".mp4") || t.includes(".webm") || t.includes(".ogg"))) {
                    if (
                        ($("#" + e)
                            .empty()
                            .addClass("default"),
                        t && 0 !== t.length)
                    ) {
                        var app = this;
                        o = new Video();
                        o.crossOrigin = "anonymous";
                        o.referrerPolicy = "no-referrer";
                        o.referrer = "no-referrer";
                        o.src = t;
                        setTimeout(function () {
                            app.changeSkinPreview(o, e);
                            checkVideos3(o);
                        }, 500);
                    }
                } else {
                    checktypeImgVid = new Image();
                    if (
                        ($("#" + e)
                            .empty()
                            .addClass("default"),
                        t && 0 !== t.length)
                    ) {
                        var app = this,
                            o = checktypeImgVid;
                        o.crossOrigin = "anonymous";
                        o.referrerPolicy = "no-referrer";
                        o.referrer = "no-referrer";
                        o.src = t;
                        o.onload = function () {
                            app.changeSkinPreview(o, e);
                        };
                    }
                }
            },
            setProfile() {
                var t = (profiles.length + this.selectedProfile - 1) % profiles.length,
                    e = (this.selectedProfile + 1) % profiles.length;
                this.setSkinPreview(profiles[t].skinURL, "prev-profile");
                if (profiles[this.selectedProfile]) {
                    this.setSkinPreview(profiles[this.selectedProfile].skinURL, "skin-preview");
                }
                this.setSkinPreview(profiles[e].skinURL, "next-profile");
                this.saveSettings(this.selectedProfile, "ogarioSelectedProfile");
                this.saveSettings(this.selectedOldProfile, "ogarioSelectedOldProfile");
                if (profiles[this.selectedProfile]) {
                    $("#nick").val(profiles[this.selectedProfile].nick);
                    $("#clantag").val(profiles[this.selectedProfile].clanTag);
                    $("#skin").val(profiles[this.selectedProfile].skinURL);
                    $("#color").val(profiles[this.selectedProfile].color);
                    $(".skin").colorpicker("setValue", profiles[this.selectedProfile].color);
                }
                $("#skins a").removeClass("selected");
                $("#skins a[data-profile='" + this.selectedProfile + "']").addClass("selected");
            },
            eraseProfileboxShadow() {
                for (i = 0; i < profiles.length; i++) {
                    $("#profile-" + i).css("box-shadow", "");
                }
            },
            setProfileboxShadow() {
                for (i = 0; i < profiles.length; i++) {
                    $("#profile-" + i).css("box-shadow", "");
                }
                $("#profile-" + this.selectedProfile).css(
                    "box-shadow",
                    "0px 0px 20px" + profiles[this.selectedProfile].color
                );
                $("#profile-" + this.selectedOldProfile).css(
                    "box-shadow",
                    "0px 0px 20px" + profiles[this.selectedOldProfile].color
                );
            },
            prevProfile() {
                this.selectedOldProfile = this.selectedProfile;
                this.setPlayerSettings();
                (this.selectedProfile = (profiles.length + this.selectedProfile - 1) % profiles.length),
                    this.setProfile();
                if (defaultmapsettings.multiBoxShadow) {
                    this.setProfileboxShadow();
                } else {
                    this.eraseProfileboxShadow();
                }
            },
            nextProfile() {
                this.selectedOldProfile = this.selectedProfile;
                this.setPlayerSettings();
                (this.selectedProfile = (this.selectedProfile + 1) % profiles.length), this.setProfile();
                if (defaultmapsettings.multiBoxShadow) {
                    this.setProfileboxShadow();
                } else {
                    this.eraseProfileboxShadow();
                }
            },
            selectProfile(value) {
                this.selectedOldProfile = this.selectedProfile;
                this.setPlayerSettings();
                this.selectedProfile = parseInt(value);
                this.setProfile();
                if (defaultmapsettings.multiBoxShadow) {
                    this.setProfileboxShadow();
                } else {
                    this.eraseProfileboxShadow();
                }
            },
            addOption(id, name, text, checked) {
                $(id).append('<label><input type="checkbox" id="' + name + '" class="js-switch"> ' + text + "</label>");
                $("#" + name).prop("checked", checked);
            },
            addOptions(options, section) {
                if (options) {
                    $("#og-options").append(
                        '<div class="options-box ' +
                            section +
                            '"><h5 class="menu-main-color">' +
                            textLanguage[section] +
                            "</h5></div>"
                    );
                    for (var i = 0; i < options.length; i++) {
                        var option = options[i];
                        if (defaultmapsettings.hasOwnProperty(option)) {
                            $("." + section).append(
                                "<label>" +
                                    textLanguage[option] +
                                    ' <input type="checkbox" class="js-switch" id="' +
                                    option +
                                    '"></label>'
                            );
                            $("#" + option).prop("checked", defaultmapsettings[option]);
                        }
                    }
                }
            },
            addInputBox(id, name, holder, callback) {
                $(id).append(
                    '<div class="input-box"><span class="title-box">' +
                        textLanguage[name] +
                        '</span><input id="' +
                        name +
                        '" class="form-control" placeholder="' +
                        holder +
                        '" value="' +
                        defaultmapsettings[name] +
                        '" /></div>'
                );
                var app = this;
                $("#" + name).on("input", function () {
                    (defaultmapsettings[name] = this.value),
                        app[callback](),
                        app.saveSettings(defaultmapsettings, "ogarioSettings");
                });
            },
            addSliderBox(id, name, min, max, step, callback) {
                $(id).append(
                    '<div class="slider-box"><div class="box-label"><span class="value-label">' +
                        textLanguage[name] +
                        ': </span><span id="' +
                        name +
                        '-value" class="value">' +
                        defaultmapsettings[name] +
                        '</span></div><input id="' +
                        name +
                        '-slider" type="range" min="' +
                        min +
                        '" max="' +
                        max +
                        '" step="' +
                        step +
                        '" value="' +
                        defaultmapsettings[name] +
                        '"></div>'
                );
                var app = this;
                callback
                    ? $("#" + name + "-slider").on("input", function () {
                          var t = parseFloat($(this).val());
                          $("#" + name + "-value").text(t);
                          defaultmapsettings[name] = t;
                          if (ogario.hasOwnProperty(name)) ogario[name] = t;
                          app[callback]();
                          app.saveSettings(defaultmapsettings, "ogarioSettings");
                      })
                    : $("#" + name + "-slider").on("input", function () {
                          var t = parseFloat($(this).val());
                          $("#" + name + "-value").text(t);
                          defaultmapsettings[name] = t;
                          if (ogario.hasOwnProperty(name)) ogario[name] = t;
                          app.saveSettings(defaultmapsettings, "ogarioSettings");
                      });
            },
            setLang() {
                if (lang !== "pl") {
                    return;
                }
                if (window.i18n_dict && window.i18n_dict.en) {
                    for (var lang in window.i18n_dict.en) {
                        if (window.i18n_dict.en.hasOwnProperty(lang) && textLanguage.hasOwnProperty(lang)) {
                            window.i18n_dict.en[lang] = textLanguage[lang];
                        }
                    }
                }
            },
            setMenu() {
                const app = this;
                document.title = this.name;
                $("#mainPanel").before(
                    '<div id="exp-bar" class="agario-panel"><span class="ogicon-user"></span><div class="agario-exp-bar progress"><span class="progress-bar-text">agar.io level: <strong class="progress-bar-star3">0</strong></span><div class="progress-bar progress-bar-striped" style="width: 0%;"></div></div></div>' +
                        '<div id="exp-bar" class="agario-panel"><div class="agario-exp-bar progress"><span class="progress-bar-text">LM level: <strong class="progress-bar-star2">0</strong></span><div class="progress-bar progress-bar-striped2" style="width: 0%;"></div></div></div>' +
                        '<div id="main-menu" class="agario-panel"><ul class="menu-tabs"><li class="start-tab active"><a href="#main-panel" class="active ogicon-home" data-toggle="tab-tooltip" title="' +
                        textLanguage.start +
                        '"></a></li><li class="settings-tab"><a href="#og-settings" class="ogicon-cog" data-toggle="tab-tooltip" title="' +
                        textLanguage.settings +
                        '"></a></li><li class="theme-tab"><a href="#theme" class="ogicon-droplet" data-toggle="tab-tooltip" title="' +
                        textLanguage.theme +
                        '"></a></li><li class="hotkeys-tab"><a href="#" class="hotkeys-link ogicon-keyboard" data-toggle="tab-tooltip" title="' +
                        textLanguage.hotkeys +
                        '"></a></li><li class="music-tab"><a href="#music" class="ogicon-music" data-toggle="tab-tooltip" title="' +
                        textLanguage.sounds +
                        '"></a></li><li class="profile-tab"><a href="#profile" class="ogicon-user" data-toggle="tab-tooltip" title="' +
                        textLanguage.profile +
                        '"></a></li></ul><div id="main-panel" class="menu-panel"></div><div id="profile" class="menu-panel"></div><div id="og-settings" class="menu-panel"><div class="submenu-panel"></div></div><div id="theme" class="menu-panel"></div><div id="music" class="menu-panel"></div></div>'
                );
                $("#main-panel").append(
                    '<a href="#" class="quick quick-menu ogicon-menu"></a><a href="#" class="quick quick-bots ogicon-trophy" style="display: none;"></a><a href="#" class="quick quick-custom-skin ogicon-trophy"></a>' +
                        '<a href="#" class="quick quick-replay ogicon-file-play"></a>' +
                        '<a href="#" class="quick quick-skins ogicon-images"></a><div id="profiles"><div id="prev-profile"></div><div id="skin-preview"></div><div id="next-profile"></div></div>'
                );
                $("#mainPanel div[role=form]").appendTo($("#main-panel"));
                $("#main-panel div[role=form] .form-group:first").remove();
                $("#nick").before(
                    '<input id="clantag" class="form-control" placeholder="Tag, e.g  Lc" maxlength="10"><div class="input-group nick"></div>'
                );
                $("#nick").appendTo($(".nick"));
                $(".nick").append(
                    '<span class="input-group-btn"><button id="stream-mode" class="btn active ogicon-eye"></button></span>'
                );
                $(".nick").after(
                    '<div class="input-group skin"><input id="skin" class="form-control" placeholder="Manual direct skin URL" maxlength="150"><input type="hidden" id="color" value="' +
                        ogarcopythelb.color +
                        '" maxlength="7" /><span class="input-group-addon"><i></i></span><span class="input-group-btn"><button id="hide-url" class="btn active ogicon-eye" style="display: none"></button></span></div>'
                );
                $("#stream-mode").before(
                    '<button id="opennamechars" class="btn btn-info" style="background-color: transparent;" onclick="opennamechars();return false;"><i class="fa fa-language"></i></button>'
                );
                $("#opennamechars").tooltip({
                    title: "Design Nickname Font",
                    placement: "bottom"
                });
                $("#hide-url").before(
                    '<button id="openskinchanger" class="btn btn-info" style="background-color: transparent;" onclick="BeforeReportFakesSkin();return false;"><i class="fa fa-wpexplorer"></i></button>'
                );
                $("#openskinchanger").attr("placeholder", "Name").tooltip({
                    title: "Flag the Fake's Skin",
                    placement: "bottom"
                });
                $("#locationKnown, #locationUnknown").insertAfter($(".skin"));
                $("#region").before(
                    '<button class="btn btn-warning btn-server-info ogicon-cogs" style="display: none;"></button>'
                );
                $(".btn-spectate, .btn-logout").appendTo("#agario-main-buttons");
                $("#agario-main-buttons")
                    .addClass("clearfix")
                    .before(
                        '<div id="server-info" class="form-group clearfix"><input id="server-ws" class="form-control" placeholder="Server WS" style="display: none;">' +
                            '<button id="server-reconnect" class="btn btn-primary ogicon-redo2" style="display: none;"></button><input id="server-token" class="form-control" placeholder="Server token"><button id="server-join" class="btn btn-success" data-itr="page_join_party">Join</button></div>'
                    );
                $(".btn.btn-warning.btn-server-info.ogicon-cogs").after(
                    '<button id="server-reconnect" class="btn btn-success" style="display: inline-block; float: left; width: 11%; text-transform: capitalize;"><i class="fa fa-refresh"></i></button>'
                );
                $("#server-join").after(
                    '<div id="ogario-party" class="clearfix"><input id="party-token" class="form-control" placeholder="Party token"></div>'
                );
                $(".clearfix").show();
                $("#ogario-party").append(
                    '<button id="join-party-btn-2" class="btn btn-success" data-itr="page_join_party">Join</button><button id="create-party-btn-2" class="btn btn-primary" data-itr="page_create_party" style="display: none;">Create</button>'
                );
                $(
                    "#pre-join-party-btn:first, #join-party-btn:first, #create-party-btn:first, #leave-party-btn:first, #joinPartyToken:first, .party-icon-back:first"
                ).appendTo($("#ogario-party"));
                $("#settingsChoice, #options").appendTo($("#og-settings .submenu-panel"));
                $("#stats").appendTo($("#main-menu")).addClass("menu-panel");
                $("#statsContinue").attr("id", "statsContinue2");
                $("#mainPanel").empty().remove();
                $(".center-container").addClass("ogario-menu");
                $(".center-container").append(
                    '<div id="menu-footer" class="menu-main-color"> <a href="https://www.legendmod.ml" target="_blank">jimboy3100.github.io</a> | ' +
                        this.version +
                        ' <a href="https://www.legendmod.ml" class="release ogicon-info" target="_blank"></a></div>'
                );
                $("#leftPanel, #rightPanel").addClass("ogario-menu").removeAttr("id");
                $(
                    ".agario-profile-panel, .agario-panel-freecoins, .agario-panel-gifting, .agario-shop-panel, #dailyquests-panel"
                )
                    .appendTo($("#profile"))
                    .removeClass("agario-side-panel");
                $(".agario-profile-panel").after(
                    '<div id="block-warn">' +
                        textLanguage.blockWarn +
                        '<br><a href="#" id="unblock-popups">' +
                        textLanguage.unblockPopups +
                        "</a></div>"
                );
                $("#exp-bar").addClass("agario-profile-panel"), $(".left-container").empty();
                $("#tags-container").appendTo($("#profile"));
                $(".left-container").append(
                    '<div id="quick-menu" class="agario-panel agario-side-panel"><a href="https://www.legendmod.ml/skins/" class="quick-more-skins ogicon-grin" target="_blank" data-toggle="tab-tooltip" data-placement="left" title="' +
                        textLanguage.skins +
                        '"></a>' +
                        '<a id= "themesBtn" target="_blank" href="https://www.legendmod.ml/themes/" class="fa fa-tint" data-toggle="tab-tooltip" data-container="body" data-placement="left" title="" data-original-title="Themes"></a>' +
                        '<a id= "ModInfoQuick" class="fa fa-info" data-toggle="tab-tooltip" data-container="body" data-placement="left" title="" data-original-title="Mod Info & Templates" onclick="openhelper();return false;"></a>' +
                        '<a id= "ModReward" class="fa fa-gift " data-toggle="tab-tooltip" data-container="body" data-placement="left" title="" data-original-title="Reward day" onclick="LMrewardDay();return false;"></a>'
                );
                $(".left-container")
                    .append(`<div id="quick-bots" class="agario-panel agario-side-panel"><h2 id="botsInfo"></h2>									
					<h5 id="botsAuthor" class="main-color">Party bots</h5>
					<div id="botClient" style="margin-left:15px; margin-right:15px; font-family: Tahoma; color: rgb(255, 255, 255); z-index: 9999; border-radius: 5px; min-height: 16px; min-width: 200px; background-color: rgba(2, 0, 0, 0.4);">
					<div><b>Bot Count</b>: <span id="botCount" class="label label-info pull-right">Waiting</span></div>
					<b><div><b>ServerSlots</b>: <span id="slots" class="label label-info pull-right">Waiting</span></div>
					<b><div><b>Captcha tokens</b>: <span id="captchatokens" class="label label-info pull-right">0</span></div>
					</b></div>	
					<span id="statusTextBots">Status: <b id="userStatus">Disconnected</b></span>
					<span id="aiTextBots">Bots AI: <b id="botsAI">Disabled</b></span>
					<br>
					<input type="text" id="botsNameLM" placeholder="Bots Name" maxlength="15" spellcheck="false" style="display:inline-block;">
					<input type="number" id="botsAmount" placeholder="Bots Amount" min="1" max="190" spellcheck="false">
					<input type="text" id="botsRemoteIP" placeholder="ws://localhost:1337" maxlength="100" spellcheck="false">
					<br>
					<button id="connectBots" class="btn btn-success">Connect</button>
					<br>
					<button id="startBots" class="btn btn-primary btn" disabled>Start Bots</button>
					<button id="stopBots" class="btn btn-danger">Stop Bots</button>				
					<br><u><a href="https://github.com/jimboy3100/jimboy3100.github.io/tree/master/ExampleScripts/agario-bots2" target="_blank">Installation</a></u>	
					<u><a href="https://www.youtube.com/watch?v=rQMhxwIytro&feature=youtu.be" target="_blank">Tutorial video for PC node.js</a></u>	
					<u><a href="https://repl.it/@legendmod/party-bots" target="_blank">Repl.it VPS</a></u>	
					<u><a href="https://www.youtube.com/watch?v=xIupgFR7ZTY" target="_blank">Tutorial video for repl.it VPS</a></u>	
					<br>
					<div2><i>Tip:Connect more PC on the same Websocket, and keep them create tokens</i></div2>					
					</div>`);
                if (!this.protocolMode)
                    $("#quick-menu").prepend(
                        '<a href="#" class="quick-shop ogicon-cart" data-toggle="tab-tooltip" data-placement="left" title="' +
                            textLanguage.page_shop +
                            '"></a><a href="#" class="quick-free-coins ogicon-coin-dollar" data-toggle="tab-tooltip" data-placement="left" title="' +
                            textLanguage.page_menu_main_free_coins +
                            '"></a><a href="#" class="quick-free-gifts ogicon-gift" data-toggle="tab-tooltip" data-placement="left" title="' +
                            textLanguage.page_menu_main_gifts +
                            '"></a><a href="#" class="quick-quests ogicon-trophy" data-toggle="tab-tooltip" data-placement="left" title="' +
                            textLanguage.page_menu_main_dailyquests +
                            '"></a>'
                    );
                $(".party-dialog, .partymode-info").remove();
                $(".agario-party-6").appendTo($(".center-container"));
                $(".right-container").empty();
                $(".right-container").append('<div class="agario-party"></div>');
                $(".agario-party-6").appendTo($(".agario-party")).addClass("agario-panel agario-side-panel");
                $(".agario-party h4, #cancel-party-btn").remove();
                $(".agario-party .btn").addClass("btn-sm");
                $(".right-container").append(
                    '<div id="skins-panel" class="agario-panel agario-side-panel"><div id="skins"></div><a href="https://www.legendmod.ml/skins/" id="more-skins" class="btn btn-block btn-success" target="_blank">' +
                        textLanguage.moreSkins +
                        "</a></div>"
                );
                $(
                    ".btn-settings, .text-muted, .tosBox, .agario-promo, #agario-web-incentive, span[data-itr='page_option_dark_theme'], #options #darkTheme"
                ).remove();
                $("#advertisement, #adbg, #a320x250, #g320x250, #s320x250, #adsBottom").css("display", "none");
                $("#advertisement").removeClass("agario-panel"),
                    $("#adsBottom").css({
                        "z-index": "1",
                        opacity: "0",
                        bottom: "-100px"
                    });
                $("#noNames, #showMass").remove();
                $("#og-settings .submenu-panel").append('<div id="og-options"></div>');
                this.addOptions([], "animationGroup");
                this.addOptions(["autoZoom"], "zoomGroup");
                this.addOptions([], "boardGroup");
                this.addOptions(["quickResp", "autoResp", "spawnSpecialEffects"], "respGroup");
                this.addOptions(
                    ["noNames", "optimizedNames", "autoHideNames", "hideMyName", "hideTeammatesNames", "namesStroke"],
                    "namesGroup"
                );
                this.addOptions(
                    [
                        "showMass",
                        "optimizedMass",
                        "autoHideMass",
                        "hideMyMass",
                        "hideEnemiesMass",
                        "shortMass",
                        "virusSpikes",
                        "virMassShots",
                        "massStroke",
                        "virusSound",
                        "potionsDrinker"
                    ],
                    "massGroup"
                );
                this.addOptions(
                    [
                        "noSkins",
                        "customSkins",
                        "vanillaSkins",
                        "jellyPhisycs",
                        "suckAnimation",
                        "videoSkins",
                        "videoDestorted",
                        "videoSkinsMusic2",
                        "videoOthersSkinSoundLevelproportion"
                    ],
                    "skinsGroup"
                );
                this.addOptions(["autoHideFood", "autoHideFoodOnZoom", "rainbowFood"], "foodGroup");
                this.addOptions(
                    [
                        "noColors",
                        "myCustomColor",
                        "myTransparentSkin",
                        "transparentSkins",
                        "transparentCells",
                        "transparentViruses",
                        "virusGlow",
                        "cellContours",
                        "animatedRainbowColor"
                    ],
                    "transparencyGroup"
                );
                this.addOptions(
                    ["showGrid", "showOptimisedGrid", "showBgSectors", "showMapBorders", "borderGlow"],
                    "gridGroup"
                );
                this.addOptions(
                    [
                        "disableChat",
                        "chatSounds",
                        "chatEmoticons",
                        "showChatImages",
                        "showChatVideos",
                        "showChatBox",
                        "showChat",
                        "showChatMyOwn",
                        "showChatTranslation",
                        "coloredNicks",
                        "hidecountry"
                    ],
                    "chatGroup"
                );
                this.addOptions(
                    [
                        "rotateMap",
                        "showMiniMap",
                        "showMiniMapGrid",
                        "showMiniMapGuides",
                        "showExtraMiniMapGuides",
                        "showMiniMapGhostCells",
                        "oneColoredTeammates"
                    ],
                    "miniMapGroup"
                );
                this.addOptions(
                    [
                        "oppColors",
                        "oppRings",
                        "virColors",
                        "splitRange",
                        "qdsplitRange",
                        "sdsplitRange",
                        "virusesRange",
                        "cursorTracking",
                        "FBTracking",
                        "bubbleInd",
                        "bubbleCursorTracker",
                        "onlineStatus",
                        "teammatesInd",
                        "showGhostCells",
                        "showGhostCellsInfo"
                    ],
                    "helpersGroup"
                );
                this.addOptions(
                    ["stickyCell", "mouseSplit", "mouseFeed", "mouseWheelClick", "mouseCommand4", "mouseCommand5"],
                    "mouseGroup"
                );
                Settings.addPresetBox3("#mouseSplit", "mouseSplit2", hotkeysCommand, "preset", "changeleftCmd");
                $("#mouseSplit2 option[value=" + defaultmapsettings.leftClick + "]")
                    .prop("selected", "selected")
                    .change();
                Settings.addPresetBox3("#mouseFeed", "mouseFeed2", hotkeysCommand, "preset", "changerightCmd");
                $("#mouseFeed2 option[value=" + defaultmapsettings.rightClick + "]")
                    .prop("selected", "selected")
                    .change();
                Settings.addPresetBox3(
                    "#mouseWheelClick",
                    "mouseWheelClick2",
                    hotkeysCommand,
                    "preset",
                    "changemiddleCmd"
                );
                $("#mouseWheelClick2 option[value=" + defaultmapsettings.middleClick + "]")
                    .prop("selected", "selected")
                    .change();
                Settings.addPresetBox3("#mouseCommand4", "mouseCommand42", hotkeysCommand, "preset", "change4Cmd");
                $("#mouseCommand42 option[value=" + defaultmapsettings.mouse4Click + "]")
                    .prop("selected", "selected")
                    .change();
                Settings.addPresetBox3("#mouseCommand5", "mouseCommand52", hotkeysCommand, "preset", "change5Cmd");
                $("#mouseCommand52 option[value=" + defaultmapsettings.mouse5Click + "]")
                    .prop("selected", "selected")
                    .change();
                this.addOptions(
                    [
                        "showTop5",
                        "showTargeting",
                        "showLbData",
                        "centeredLb",
                        "fpsAtTop",
                        "tweenMaxEffect",
                        "top5skins"
                    ],
                    "hudGroup"
                );
                this.addOptions(
                    [
                        "showStats",
                        "showStatsMass",
                        "showStatsESTE",
                        "showStatsEMTE",
                        "showStatsMTE",
                        "showStatsSTE",
                        "showStatsTTE",
                        "showStatsPTE",
                        "showStatsN16",
                        "showStatsFPS",
                        "showStatsRender",
                        "gameOverStats",
                        "showTime",
                        "showDevConsole"
                    ],
                    "statsGroup"
                );
                this.addOptions(
                    [
                        "oneColoredSpectator",
                        "multiBoxShadow",
                        "multiKeepMoving",
                        "middleMultiViewWhenClose",
                        "middleMultiView"
                    ],
                    "multiBox"
                );
                this.addOptions([], "macroGroup");
                this.addOptions([], "profiles");
                if (!this.protocolMode) {
                    this.addOptions(["blockPopups"], "extrasGroup");
                } else {
                    $("#noSkins, #noColors, #skipStats, #showQuest").addClass("js-switch-vanilla");
                    $(".extrasGroup h5").after('<label class="skipStats">' + textLanguage.skipStats + " </label>");
                    $("#skipStats").appendTo($(".skipStats"));
                    $(".skipStats").after('<label class="showQuest">' + textLanguage.showQuest + " </label>");
                    $("#showQuest").appendTo($(".showQuest"));
                    $("#options").remove();
                    $("#settingsChoice").appendTo($(".extrasGroup")).addClass("select-wrapper");
                }
                this.addSliderBox(".animationGroup", "animation", 5, 200, 1);
                this.addSliderBox(".zoomGroup", "zoomSpeedValue2", -0.9, 0.9, 0.01);
                this.addSliderBox(".skinsGroup", "videoSkinSoundLevel", 0, 1, 0.01);
                this.addSliderBox(".boardGroup", "leaderboardlimit", 10, 30, 5);
                this.addSliderBox(".boardGroup", "teamboardlimit", 5, 40, 5);
                this.addSliderBox(".profiles", "profileNumber", 10, 54, 1);
                this.addSliderBox(".macroGroup", "macroFeeding", 1, 160, 1);
                $("#og-settings").append(
                    '<button class="btn btn-block btn-success btn-export">' + textLanguage.exportImport + "</button>"
                );
                $("#og-settings").append(
                    '<div class="restore-settings"><a href="#">' + textLanguage.restoreSettings + "</a></div>"
                );
                $("#music").append(
                    '<div class="agario-panel radio-panel"><h5 class="menu-main-color">Radio (' +
                        textLanguage.thanks +
                        ')</h5><audio src="" controls></audio><span class="playlist"><span class="ogicon-file-music"></span> <a href="" target="_blank">' +
                        textLanguage.playlist +
                        "</a></span></div>"
                );
                $("#music").append(
                    '<div class="agario-panel sounds-panel"><h5 class="menu-main-color">' +
                        textLanguage.sounds +
                        "</h5></div>"
                );
                $("#music").append(
                    '<div class="agario-panel ogario-yt-panel"><h5 class="menu-main-color">Legend Clan (tag: \u24c2)</h5><div class="g-ytsubscribe" data-channelid="UCoj-ZStcJ0jLMOSK7FOBTbA" data-layout="full" data-theme="dark" data-count="default"></div></div>'
                );
                this.addInputBox(".sounds-panel", "messageSound", "Sound URL", "setMessageSound");
                this.addInputBox(".sounds-panel", "commandSound", "Sound URL", "setCommandSound");
                this.addInputBox(".sounds-panel", "virusSoundurl", "Sound URL", "setvirusSound");
                $("body").append(
                    '<div id="overlays-hud" data-gamemode=":ffa"><div id="stats-hud" class="hud stats-hud-color"></div> <div id="top5-hud" class="hud"><h5 class="hud-main-color" style="font-size: 19px">Team<span class="team-top"></span></h5><ol id="top5-pos"></ol><div id="top5-total"><span class="hud-main-color ogicon-users"></span> ' +
                        textLanguage.totalPartyPlayers +
                        ': <span id="top5-total-players" class="top5-mass-color">0</span>   <span class="hud-main-color ogicon-pacman"></span> ' +
                        textLanguage.totalPartyMass +
                        ': <span id="top5-total-mass" class="top5-mass-color">0</span></div></div> <div id="time-hud" class="hud time-hud-color"></div> <div id="pause-hud" class="hud">' +
                        textLanguage.pause +
                        '</div> <div id="leaderboard-hud" class="hud-b"><h5 class="hud-main-color">' +
                        textLanguage.leaderboard +
                        '</h5><div id="leaderboard-data"></div><div id="leaderboard-positions"></div></div> <div id="btl-leaderboard-hud"><div class="hud hud-c"></div></div> <div id="minimap-hud" class="hud-b"><canvas id="minimap-sectors"></canvas><canvas id="minimap"></canvas></div><div id="target-hud" class="hud"><div id="target-player"><span id="target-skin"><img src="https://www.legendmod.ml/banners/static/img/blank.png" alt=""> </span><span id="target-nick"></span><span id="target-status" class="hud-main-color">' +
                        textLanguage.targetNotSet +
                        '</span></div><div id="target-summary"></div></div><div id="target-panel-hud" class="hud">' +
                        '<a href="#" id="set-debug" class="ogicon-location"></a>' +
                        '<a href="#" id="set-fullSpectator" class="ogicon-eye"  style="display: none"></a>' +
                        '<a href="#" id="set-ingameSpectator" class="ogicon-power"  style="display: none"></a>' +
                        '<a href="#" id="fullscreenBtn" onclick="toggleFullScreen();"  class="ogicon-display"></a>' +
                        '<a href="#" id="RotateLeft" onclick="rotateminimapsectors();"  class="ogicon-loop2"></a>' +
                        '<a href="#" id="Bino" onclick="legendmod.sendFreeSpectate()"  class="ogicon-pacman"></a>' +
                        '<a href="#" id="set-targeting" class="ogicon-target"></a>' +
                        '<a href="#" id="set-private-minimap" class="ogicon-location2"></a>' +
                        '<a href="#" id="cancel-targeting" class="ogicon-cancel-circle"></a>' +
                        '<a href="#" id="change-target" class="ogicon-arrow-right"></a></div>' +
                        '<div id="quest-hud" class="hud"></div> <div id="btl-hud" class="hud"></div></div>'
                );
                $("body").append('<ul id="messages"></ul>');
                $("body").append(
                    '<div id="message-box"><div id="chat-emoticons"></div><div id="message-menu"><a href="#" class="chat-sound-notifications ogicon-volume-high"></a><a href="#" class="chat-active-users ogicon-user-check"></a><a href="#" class="chat-muted-users ogicon-user-minus"></a><a href="#" class="show-chat-emoticons ogicon-smile"></a></div><input type="text" id="message" class="form-control" placeholder="' +
                        textLanguage.enterChatMsg +
                        '..." maxlength="80"></div>'
                );
                $("body").append('<div id="chat-box"></div>');
                if ($("#chat-emoticons").disMojiPicker) $("#chat-emoticons").disMojiPicker();
                var Opera = navigator.userAgent.match(/Opera|OPR\//) ? true : false;
                if (Opera) {
                    $("#chat-emoticons").click(
                        (emoji) => (document.getElementById("message").value += emoji.target.textContent)
                    );
                } else {
                    $("#chat-emoticons").picker((emoji) => (document.getElementById("message").value += emoji));
                }
                $("body").append(
                    '<div id="exp-imp"><div id="exp-imp-menu"><button id="close-exp-imp" class="btn btn-danger">' +
                        textLanguage.close +
                        '</button></div><div id="exp-imp-settings"></div></div>'
                );
                $("#exp-imp-settings").append(
                    "<h1>" + textLanguage.exportSettings + "</h1><h2>" + textLanguage.exportInfo + "</h2>"
                );
                this.addOption("#exp-imp-settings", "export-ogarioCommands", textLanguage.commands, true);
                this.addOption("#exp-imp-settings", "export-ogarioHotkeys", textLanguage.hotkeys, true);
                this.addOption("#exp-imp-settings", "export-ogarioPlayerProfiles", textLanguage.profiles, true),
                    this.addOption("#exp-imp-settings", "export-ogarioSettings", textLanguage.settings, true);
                this.addOption("#exp-imp-settings", "export-ogarioThemeSettings", textLanguage.theme, true);
                $("#exp-imp-settings").append(
                    '<textarea id="export-settings" class="form-control" rows="14" cols="100" spellcheck="false" readonly /><button id="export-settings-btn" class="btn btn-block btn-success">' +
                        textLanguage.exportSettings +
                        "</button>"
                );
                $("#exp-imp-settings").append(
                    "<h1>" + textLanguage.importSettings + "</h1><h2>" + textLanguage.importInfo + "</h2>"
                ),
                    this.addOption("#exp-imp-settings", "import-ogarioCommands", textLanguage.commands, true);
                this.addOption("#exp-imp-settings", "import-ogarioHotkeys", textLanguage.hotkeys, true);
                this.addOption("#exp-imp-settings", "import-ogarioPlayerProfiles", textLanguage.profiles, true);
                this.addOption("#exp-imp-settings", "import-ogarioSettings", textLanguage.settings, true);
                this.addOption("#exp-imp-settings", "import-ogarioThemeSettings", textLanguage.theme, true);
                $("#exp-imp-settings").append(
                    '<textarea id="import-settings" class="form-control" rows="14" cols="100" spellcheck="false" /><button id="import-settings-btn" class="btn btn-block btn-success">' +
                        textLanguage.importSettings +
                        "</button>"
                );
                if (Settings) Settings.setThemeMenu();
                var e = 0;
                for (; e < profiles.length; e++) {
                    $("#skins").append(
                        '<div class="skin-box"><a href="#profile-' +
                            e +
                            '" id="profile-' +
                            e +
                            '" data-profile="' +
                            e +
                            '"></a></div>'
                    );
                    this.setSkinPreview(profiles[e].skinURL, "profile-" + e);
                    if (e === this.selectedProfile) {
                        $("#profile-" + e).addClass("selected");
                    }
                }
            },
            setUI() {
                var app = this;
                $(document).on("click", ".menu-tabs a", function (event) {
                    event.preventDefault();
                    app.switchMenuTabs($(this), "menu-panel");
                });
                $(document).on("click", ".submenu-tabs a", function (event) {
                    event.preventDefault();
                    app.switchMenuTabs($(this), "submenu-panel");
                });
                $(document).on("click", ".quick-menu", function (event) {
                    event.preventDefault();
                    defaultmapsettings.showQuickMenu = !defaultmapsettings.showQuickMenu;
                    app.saveSettings(defaultmapsettings, "ogarioSettings");
                    app.setShowQuickMenu();
                });
                $(document).on("click", ".quick-bots", function (event) {
                    event.preventDefault();
                    defaultmapsettings.showQuickBots = !defaultmapsettings.showQuickBots;
                    app.saveSettings(defaultmapsettings, "ogarioSettings");
                    app.setShowQuickBots();
                });
                $(document).on("click", ".quick-replay", function (event) {
                    event.preventDefault();
                    BeforeReplay();
                });
                $(document).on("click", ".quick-skins", function (event) {
                    event.preventDefault();
                    defaultmapsettings.showSkinsPanel = !defaultmapsettings.showSkinsPanel;
                    app.saveSettings(defaultmapsettings, "ogarioSettings");
                    app.setShowSkinsPanel();
                });
                $(document).on(`click`, `#buy-boost`, (event) => {
                    event.preventDefault();
                    buyBoost($("#s-boost").val());
                });
                $(document).on(`click`, `#use-boost`, (event) => {
                    event.preventDefault();
                    useBoost($("#s-boost").val());
                });
                $(document).on("click", "#onlineStatus", (event) => {
                    setTimeout(() => {
                        Settings.switchOnlineStatus();
                    }, 500);
                });
                $(document).on(`click`, `#potions`, (event) => {
                    event.preventDefault();
                    var id = event.target.parentNode.id;
                    if (id && LM.user.potionsStatus.hasOwnProperty(id)) {
                        var potion = LM.user.potionsStatus[id];
                        if (potion.status === 1) {
                            window.brewPotion(potion.slot);
                        } else if (potion.status === 3 || (potion.status === 2 && potion.expires - Date.now() < 0)) {
                            window.openPotion(potion.slot);
                        }
                    }
                });
                $(document).on(`click`, `#player-skins`, (event) => {
                    event.preventDefault();
                    window.changeSkin(event.target.getAttribute("alt"));
                });
                $(document).on("change", "#region", function () {
                    app.region = this.value;
                });
                $(document).on("change", "#gamemode", function () {
                    var dummy = this.value;
                    if (":party" !== dummy) {
                        app.leaveParty();
                    }
                    app.gameMode = ogario.gameMode = dummy;
                    app.setQuest();
                });
                $(document).on("change", "#quality", function () {
                    app.getQuality(this.value);
                    ogarhusettings();
                });
                $(`#skin`).popover({
                    html: true,
                    placement: `bottom`,
                    trigger: "manual",
                    animation: false
                });
                $(document).on(`input click`, `#skin`, function () {
                    const value = this.value;
                    app.setSkinPreview(value, `skin-preview`);
                    app.setSkinPreview(value, `profile-` + app.selectedProfile);
                });
                $(document).on(`click`, ".skin .example-url a", function (event) {
                    event.preventDefault();
                    $(`#skin`).val(this.href).click();
                });
                $(document).on(`click`, `#overlays`, () => {
                    if (!$(`.skin:hover`).length && !$(".skin-switch:hover").length) {
                        $(`#skin`).popover(`hide`);
                    }
                });
                $(document).on(`click`, `.vanilla-skin-preview`, () => {
                    if ($("#player-skins").is(":visible")) {
                        $("#player-skins").hide();
                    } else {
                        $("#player-skins").show();
                    }
                });
                $(document).on(`click`, `.agario-profile-picture`, () => {
                    if ($("#user-stats").is(":visible")) {
                        $("#user-stats").hide();
                    } else {
                        $("#user-stats").show();
                    }
                });
                $(document).on(`click`, `#close-stats`, () => {
                    $("#user-stats").hide();
                });
                $(document).on("input", "#skin", function () {
                    var hexInputVal = this.value;
                    app.setSkinPreview(hexInputVal, "skin-preview");
                    app.setSkinPreview(hexInputVal, "profile-" + app.selectedProfile);
                });
                $(document).on("click", "#skins a", function (event) {
                    event.preventDefault();
                    app.selectProfile($(this).attr("data-profile"));
                });
                $(document).on("click", "#prev-profile", function () {
                    app.prevProfile();
                });
                $(document).on("click", "#next-profile", function () {
                    app.nextProfile();
                });
                $(document).on("click", "#stream-mode", function () {
                    defaultmapsettings.streamMode = !defaultmapsettings.streamMode;
                    app.saveSettings(defaultmapsettings, "ogarioSettings");
                    app.setStreamMode();
                });
                $(document).on("click", "#hide-url", function () {
                    defaultmapsettings.hideSkinUrl = !defaultmapsettings.hideSkinUrl;
                    app.saveSettings(defaultmapsettings, "ogarioSettings");
                    app.setHideSkinUrl();
                });
                $(document).on("click", ".btn-server-info", function () {
                    $("#server-info").toggle();
                });
                $(document).on("click", "#server-connect", function () {
                    app.gameServerConnect($("#server-ws").val());
                });
                $(document).on("click", "#server-reconnect", function () {
                    app.gameServerReconnect();
                });
                $(document).on("click", "#server-join", function () {
                    app.gameServerJoin($("#server-token").val());
                });
                $(document).on("change", "#og-options input[type='checkbox']", function () {
                    var template = $(this);
                    app.setSettings(template.attr("id"), template.prop("checked"));
                });
                $(document).on("change", ".js-switch-vanilla", function () {
                    var template = $(this);
                    var p = template.attr("id");
                    if (void 0 !== app[p]) {
                        app[p] = template.prop("checked");
                    }
                });
                $(document).on("click", "#og-settings .restore-settings a", function (result) {
                    result.preventDefault();
                    app.restoreSettings();
                });
                $(document).on("click", "#og-settings .btn-export", function (result) {
                    result.preventDefault();
                    app.exportSettings();
                    $("#exp-imp").fadeIn(500);
                    $("#exp-imp-settings, #export-settings").perfectScrollbar("update");
                });
                $(document).on("click", "#close-exp-imp", function (event) {
                    event.preventDefault();
                    $("#exp-imp").fadeOut(500);
                });
                $(document).on("focus", "#export-settings", function () {
                    $(this).select();
                }),
                    $(document).on("click", "#export-settings-btn", function (event) {
                        event.preventDefault();
                        app.exportSettings();
                    });
                $(document).on("click", "#import-settings-btn", function (result) {
                    result.preventDefault();
                    app.importSettings();
                });
                $(document).on("click", "#unblock-popups", function (result) {
                    result.preventDefault();
                    app.unblockPopups();
                });
                $(document).on("click", "#openfl-overlay.disabler", function () {
                    if (defaultmapsettings.blockPopups) {
                        app.blockPopups();
                    }
                });
                $(document).on("click", "#openfl-content", function () {
                    if (defaultmapsettings.blockPopups) {
                        var container = $(this);
                        setTimeout(function () {
                            if (!container.is(":visible")) {
                                app.blockPopups();
                            }
                        }, 1000);
                    }
                });
                $(document).on("click", ".quick-shop", function (event) {
                    event.preventDefault();
                    app.unblockPopups();
                    if (window.MC && window.MC.openShop) {
                        window.MC.openShop();
                    }
                });
                $(document).on("click", ".quick-free-coins", function (event) {
                    event.preventDefault();
                    app.unblockPopups();
                    if (window.MC && window.MC.showFreeCoins) {
                        window.MC.showFreeCoins();
                    }
                });
                $(document).on("click", ".quick-free-gifts", function (event) {
                    event.preventDefault();
                    app.unblockPopups();
                    if (window.MC && window.MC.showGifting) {
                        window.MC.showGifting();
                    }
                });
                $(document).on("click", ".quick-quests", function (event) {
                    event.preventDefault();
                    app.unblockPopups();
                    if (window.MC && window.MC.showQuests) {
                        window.MC.showQuests();
                    }
                });
                $(document).on("click", "#set-debug", function (event) {
                    event.preventDefault();
                    app.setDebug();
                });
                $(document).on("click", "#set-fullSpectator", function (event) {
                    event.preventDefault();
                    app.setFullSpectator();
                });
                $(document).on("click", "#set-ingameSpectator", function (event) {
                    event.preventDefault();
                    app.setIngameSpectator();
                });
                $(document).on("click", "#set-targeting", function (event) {
                    event.preventDefault();
                    app.setTargeting();
                });
                $(document).on("click", "#cancel-targeting", function (event) {
                    event.preventDefault();
                    app.cancelTargeting();
                });
                $(document).on("click", "#set-private-minimap", function (event) {
                    event.preventDefault();
                    app.setPrivateMiniMap();
                });
                $(document).on("click", "#change-target", function (result) {
                    result.preventDefault();
                    app.changeTarget();
                });
                $(document).on("click", ".team-top-limit", function (event) {
                    event.preventDefault();
                    var template = $(this);
                    var param = parseInt(template.attr("data-limit"));
                    if (param) {
                        app.setTop5limit(param);
                        app.displayTop5();
                        $(".team-top").text(param);
                        $(".team-top-limit").removeClass("active");
                        template.addClass("active");
                    }
                });
                $(document).on("click", "#top5-pos .set-target", function (event) {
                    event.preventDefault();
                    app.setTarget(parseInt($(this).attr("data-user-id")));
                });
                $(document).on("click", ".mute-user", function (event) {
                    event.preventDefault();
                    app.muteChatUser(parseInt($(this).attr("data-user-id")));
                });
                $(document).on("click", ".btn-mute-user", function () {
                    var template = $(this);
                    app.muteChatUser(parseInt(template.attr("data-user-id")));
                    template
                        .removeClass("btn-red btn-mute-user")
                        .addClass("btn-green btn-unmute-user")
                        .text(textLanguage.unmute);
                });
                $(document).on("click", ".btn-unmute-user", function () {
                    var template = $(this);
                    app.unmuteChatUser(parseInt(template.attr("data-user-id")));
                    template
                        .removeClass("btn-green btn-unmute-user")
                        .addClass("btn-red btn-mute-user")
                        .text(textLanguage.mute);
                });
                $(document).on("click", ".chat-sound-notifications", function (result) {
                    result.preventDefault();
                    defaultmapsettings.chatSounds = !defaultmapsettings.chatSounds;
                    app.saveSettings(defaultmapsettings, "ogarioSettings");
                    app.setChatSoundsBtn();
                });
                $(document).on("click", ".chat-active-users", function (event) {
                    event.preventDefault();
                    app.displayChatActiveUsers();
                });
                $(document).on("click", ".chat-muted-users", function (event) {
                    event.preventDefault();
                    app.displayChatMutedUsers();
                });
                $(document).on("click", ".show-chat-emoticons", function (result) {
                    result.preventDefault();
                    var template = $(this);
                    var p = $("#chat-emoticons");
                    p.toggle();
                    if (p.is(":visible")) {
                        template.addClass("active");
                    } else {
                        template.removeClass("active");
                        $("#message").focus();
                    }
                });
                $(document).on("click", "#chat-emoticons .emoticon", function () {
                    var d = $(this).attr("alt");
                    var e = $("#message");
                    var n = e.val();
                    if (n.length + d.length <= 80) {
                        e.val(n + d);
                    }
                    e.focus();
                });
                this.statsHUD = document.getElementById("stats-hud");
                this.activeParties = document.getElementById("active-parties");
                this.top5pos = document.getElementById("top5-pos");
                this.top5totalMass = document.getElementById("top5-total-mass");
                this.top5totalPlayers = document.getElementById("top5-total-players");
                this.leaderboardPositionsHUD = document.getElementById("leaderboard-positions");
                this.leaderboardDataHUD = document.getElementById("leaderboard-data");
                this.timeHUD = document.getElementById("time-hud");
                this.questHUD = document.getElementById("quest-hud");
                $("#canvas").bind("contextmenu", function () {
                    return false;
                });
                $(document).on("mouseup", ".btn", function () {
                    $(this).blur();
                });
                $("[data-toggle='tab-tooltip']").tooltip({
                    trigger: "hover"
                });
                $(".submenu-panel, #chat-box, #exp-imp-settings, #export-settings, #import-settings").perfectScrollbar({
                    suppressScrollX: true
                });
                Array.prototype.slice.call(document.querySelectorAll(".js-switch")).forEach(function (remove) {
                    new Switchery(remove, {
                        color: defaultSettings.menuMainColor,
                        size: "small"
                    });
                });
                $("input[type='range']").rangeslider({
                    polyfill: false
                });
                toastr.options = {
                    newestOnTop: false,
                    positionClass: "toast-bottom-left",
                    timeOut: 15000
                };
            },
            switchMenuTabs(t, e) {
                var i = t.parent();
                if ("menu-panel" === e) {
                    if (t.hasClass("hotkeys-link")) return;
                    i.hasClass("profile-tab") && this.setBlockPopups();
                }
                t.addClass("active"),
                    i.addClass("active"),
                    i.siblings().removeClass("active"),
                    i.siblings().find("a").removeClass("active");
                var o = t.attr("href");
                if ("submenu-panel" === e) {
                    var a = $(o).parent().attr("id");
                    $("#" + a + " .submenu-panel")
                        .not(o)
                        .css("display", "none");
                } else {
                    try {
                        $(".menu-panel").not(o).css("display", "none");
                    } catch (error) {}
                }
                try {
                    $(o).fadeIn(1000);
                } catch (error) {}
                ogarhusettings();
                $(".submenu-panel").perfectScrollbar("update");
            },
            getDefaultSettings() {
                this.skipStats = $("#skipStats").prop("checked");
                this.showQuest = $("#showQuest").prop("checked");
                ogario.showCustomSkin = !defaultmapsettings.noSkins;
                if (null !== window.localStorage.getItem("scale_setting")) {
                    var parseScaleSettings = JSON.parse(window.localStorage.getItem("scale_setting"));
                    this.setCanvasScale(parseScaleSettings);
                } else {
                    var quality = $("#quality").val();
                    this.getQuality(quality);
                }
                if (null !== window.localStorage.getItem("location")) {
                    this.region = window.localStorage.getItem("location");
                    $("#region").val(this.region);
                    if (window.MC && window.MC.setRegion) window.MC.setRegion(this.region);
                } else {
                    this.region = $("#region").val();
                }
                this.setParty();
                if (":party" === this.gameMode && window.location.hash) $("#join-party-btn-2").click();
                Array.prototype.slice.call(document.querySelectorAll(".js-switch-vanilla")).forEach(function (remove) {
                    new Switchery(remove, {
                        color: defaultSettings.menuMainColor,
                        size: "small"
                    });
                });
                $("#nick").val(ogarcopythelb.nick).blur();
                $("#noNames").prop("checked", !defaultmapsettings.noNames);
                $("#showMass").prop("checked", defaultmapsettings.showMass);
                this.unlockButtons();
                this.setAutoResp();
                this.setQuest();
            },
            getQuality(value) {
                const ration = "devicePixelRatio" in window;
                var defaultValue = 1;
                if (ration) {
                    defaultValue = window.devicePixelRatio;
                }
                switch (value) {
                    case "High":
                        this.setCanvasScale(1);
                        break;
                    case "Medium":
                        this.setCanvasScale(0.9);
                        break;
                    case "Low":
                        this.setCanvasScale(0.75);
                        break;
                    case "VeryLow":
                        this.setCanvasScale(0.5);
                        break;
                    default:
                        this.setCanvasScale(defaultValue);
                }
            },
            setCanvasScale(value) {
                this.canvasScale = value;
                ogario.canvasScale = value;
            },
            setStreamMode() {
                if (defaultmapsettings.streamMode) {
                    defaultmapsettings.streamModeFlag = true;
                    $("#stream-mode").addClass("ogicon-eye-blocked");
                    $("#clantag, #nick, #skin").foggy();
                } else {
                    $("#stream-mode").removeClass("ogicon-eye-blocked");
                    if (defaultmapsettings.streamModeFlag) {
                        defaultmapsettings.streamModeFlag = null;
                        $("#clantag, #nick, #skin").foggy(false);
                    }
                }
            },
            setHideSkinUrl() {
                if (defaultmapsettings.hideSkinUrl) {
                    $("#hide-url").addClass("ogicon-eye-blocked");
                    $("#skin").addClass("hide-url");
                } else {
                    $("#hide-url").removeClass("ogicon-eye-blocked");
                    $("#skin").removeClass("hide-url");
                }
            },
            setShowQuickMenu() {
                if (defaultmapsettings.showQuickMenu) {
                    $("#quick-menu").fadeIn(500);
                } else {
                    $("#quick-menu").fadeOut(500);
                }
                if (defaultmapsettings.showQuickBots) {
                    $("#quick-bots").hide();
                }
            },
            setShowQuickBots() {
                if (defaultmapsettings.showQuickBots) {
                    $("#quick-bots").fadeIn(500);
                } else {
                    $("#quick-bots").fadeOut(500);
                }
                if (defaultmapsettings.showQuickBots) {
                    $("#quick-menu").hide();
                }
            },
            setShowSkinsPanel() {
                if (defaultmapsettings.showSkinsPanel) {
                    $("#skins-panel").fadeIn(500);
                } else {
                    $("#skins-panel").fadeOut(500);
                }
            },
            unlockButtons() {
                $(".btn-play, .btn-play-guest, .btn-login-play, .btn-spectate").prop("disabled", false);
            },
            setMainButtons() {
                var app = this;
                $(document).on("click", ".btn-play, .btn-play-guest", function () {
                    app.onPlay();
                });
                $(document).on("click", ".btn-spectate", function () {
                    app.onSpectate();
                });
                $(document).on("click", "#create-party-btn-2", function () {
                    app.onCreate();
                });
                $(document).on("click", "#join-party-btn-2", function () {
                    app.skipServerData = true;
                    app.joinParty();
                    app.onJoin();
                });
                $("#closePartyAlert").click(function () {
                    $("#helloContainer").attr("data-party-state", "0");
                });
                $(document).on("click", "#statsContinue2", function () {
                    $("#stats, #main-panel").toggle();
                });
            },
            play() {
                if (window.noOgarioSocket) {
                    console.log("New Socket 3 data sent");
                    if (window.noOgarioSocket) {
                        var temp = {
                            com: "sendPlayerSkinURL",
                            nick: ogarcopythelb.nick,
                            token: application.serverToken,
                            tag: ogarcopythelb.clanTag,
                            skin: ogarcopythelb.skinURL,
                            color: ogarcopythelb.color,
                            id: window.unescape(window.encodeURIComponent(application.lastSentNick)),
                            x: application.getPlayerX(),
                            y: application.getPlayerY(),
                            mass: application.getMass()
                        };
                        if (Socket3 && Socket3.readyState === 1) {
                            Socket3.send(
                                JSON.stringify({
                                    toH: $("#server-token").val() + "3",
                                    msg: temp
                                })
                            );
                        }
                    }
                }
                this.setPlayerSettings();
                this.setParty();
                if (this.isSocketOpen()) this.sendPartyData();
                else {
                    this.connect();
                    var app = this;
                    setTimeout(function () {
                        app.sendPartyData();
                    }, 1000);
                }
            },
            onPlay() {
                this.play();
                this.hideMenu();
                if (window.addKeyListeners) {
                    window.addKeyListeners();
                }
                if (defaultmapsettings.autoHideFood) {
                    ogario.showFood = true;
                }
            },
            onSpectate() {
                this.onJoin();
                this.sendPlayerJoin();
                this.hideMenu();
                if (window.addKeyListeners) {
                    window.addKeyListeners();
                }
                if (defaultmapsettings.autoHideFood) {
                    ogario.showFood = false;
                }
            },
            join() {
                this.setParty();
                this.setPlayerSettings();
                this.sendPartyData();
                this.sendPlayerDeath();
            },
            onJoin() {
                this.setParty();
                if (this.isSocketOpen()) this.join();
                else {
                    this.connect();
                    var app = this;
                    setTimeout(function () {
                        app.join();
                        app.sendPlayerJoin();
                    }, 1000);
                }
            },
            create() {
                this.setParty();
                if (this.partyToken) this.onJoin();
                else {
                    var app = this;
                    setTimeout(function () {
                        app.create();
                    }, 100);
                }
            },
            onCreate() {
                this.setParty();
                if (this.partyToken) {
                    this.onJoin();
                    return;
                }
                const app = this;
                setTimeout(() => {
                    app.create();
                }, 100);
            },
            onPlayerSpawn() {
                ogario.play = true;
                if (ogario.playerColor) {
                    this.sendPlayerSpawn();
                    this.cacheCustomSkin(ogarcopythelb.nick, ogario.playerColor, ogarcopythelb.skinURL);
                    return;
                }
                const app = this;
                setTimeout(() => {
                    app.onPlayerSpawn();
                }, 100);
                if (defaultmapsettings.spawnSpecialEffects) {
                    setTimeout(function () {
                        ogario.spawnX = ogario.playerX;
                        ogario.spawnY = ogario.playerY;
                        LM.drawCommander = true;
                    }, 110);
                }
                LegendModSpawn();
            },
            onPlayerDeath() {
                pauseVideos();
                ogario.play = false;
                ogario.playerColor = null;
                ogario.foodIsHidden = false;
                ogario.playerMass = 0;
                ogario.playerScore = 0;
                ogario.playerSplitCells = 0;
                this.sendPlayerDeath();
                this.updateDeathLocations(ogario.playerX, ogario.playerY);
                this.unlockButtons();
                resetonkeydown();
                this.autoResp();
            },
            findOwnedVanillaSkin() {
                let player;
                if (legendflags.includes(LowerCase(ogarcopythelb.nick))) {
                    core.registerSkin(
                        ogarcopythelb.nick,
                        null,
                        "https://www.legendmod.ml/agario/live/flags/" + LowerCase(ogarcopythelb.nick) + ".png",
                        null
                    );
                } else if (window.FreskinsMap && window.FreskinsMap.includes(LowerCase(ogarcopythelb.nick))) {
                    for (player = 0; player < window.FreeSkins.length; player++) {
                        if (LowerCase(ogarcopythelb.nick) === window.FreeSkins[player].id) {
                            core.registerSkin(
                                ogarcopythelb.nick,
                                null,
                                "https://configs-web.agario.miniclippt.com/live/" +
                                    window.agarversion +
                                    window.FreeSkins[player].image,
                                null
                            );
                        }
                    }
                } else if (
                    !ogarcopythelb.skinURL &&
                    defaultmapsettings.vanillaSkins &&
                    window.UserVanillaSkin &&
                    window.EquippableSkins &&
                    !application.customSkinsMap[ogarcopythelb.nick]
                ) {
                    if (window.UserVanillaSkin.includes("skin_custom")) {
                        application.customSkinsMap[ogarcopythelb.nick] = window.UserVanillaSkin;
                        application.loadSkin(application.customSkinsCache, window.UserVanillaSkin);
                    } else {
                        for (player = 0; player < window.EquippableSkins.length; player++) {
                            if (
                                window.EquippableSkins[player].productId === "skin_" + window.UserVanillaSkin &&
                                window.EquippableSkins[player].image !== "uses_spine"
                            ) {
                                window.lastusednameforskin = ogarcopythelb.nick;
                                application.customSkinsMap[ogarcopythelb.nick] =
                                    "https://configs-web.agario.miniclippt.com/live/" +
                                    window.agarversion +
                                    window.EquippableSkins[player].image;
                                application.loadSkin(
                                    application.customSkinsCache,
                                    "https://configs-web.agario.miniclippt.com/live/" +
                                        window.agarversion +
                                        window.EquippableSkins[player].image
                                );
                            }
                        }
                    }
                } else {
                    if (!window.EquippableSkins && !window.findOwnedVanillaSkinOnce) {
                        window.findOwnedVanillaSkinOnce = true;
                        setTimeout(function () {
                            application.findOwnedVanillaSkin();
                        }, 4000);
                    }
                }
            },
            setPlayerSettings() {
                var nick = $("#nick").val();
                var tag = $("#clantag").val();
                var skin = $("#skin").val();
                var color = $("#color").val();
                ogarcopythelb.nick = nick;
                ogarcopythelb.clanTag = tag.trim();
                ogarcopythelb.skinURL = this.checkSkinURL(skin.trim());
                if (7 === color.length) {
                    ogarcopythelb.color = color;
                }
                if (ogarcopythelb.clanTag.length > 0) {
                    ogario.clanTag = ogarcopythelb.clanTag;
                }
                if (profiles[this.selectedProfile]) {
                    profiles[this.selectedProfile].nick = ogarcopythelb.nick;
                    profiles[this.selectedProfile].clanTag = ogarcopythelb.clanTag;
                    profiles[this.selectedProfile].skinURL = ogarcopythelb.skinURL;
                    profiles[this.selectedProfile].color = ogarcopythelb.color;
                }
                this.saveSettings(profiles, "ogarioPlayerProfiles");
                this.findOwnedVanillaSkin();
            },
            loadSkin(img, url, animated) {
                var app = this;
                if (!url.includes("4.0") && !url.includes("4.1") && !url.includes("4.2") && !url.includes("4.3")) {
                    if (
                        url &&
                        url.includes &&
                        (url.includes(".mp4") || url.includes(".webm") || url.includes(".ogv"))
                    ) {
                        img[url] = new Video();
                    } else {
                        img[url] = new Image();
                    }
                    img[url].crossOrigin = "anonymous";
                    img[url].referrerPolicy = "no-referrer";
                    img[url].referrer = "no-referrer";
                    (img[url].onload = function () {
                        if (
                            this.complete &&
                            this.width &&
                            this.height &&
                            this.width <= 2000 &&
                            this.width > 0 &&
                            this.height <= 2000 &&
                            this.height > 0
                        ) {
                            if (animated === "animatedSkins") {
                                app.cacheQueueSkinAnimated.push(url);
                                if (1 === app.cacheQueueSkinAnimated.length)
                                    app.cacheSkinAnimated(app.customSkinsCache, animated);
                                app.cacheQueue2.push(url);
                                if (1 === app.cacheQueue2.length) app.cacheSkin2(app.customSkinsCache);
                            } else if (animated !== "fbSkin") {
                                app.cacheQueue.push(url);
                                if (1 === app.cacheQueue.length) app.cacheSkin(app.customSkinsCache, animated);
                                app.cacheQueue2.push(url);
                                if (1 === app.cacheQueue2.length) app.cacheSkin2(app.customSkinsCache);
                                if (animated === true) app.cacheQueue3.push(url);
                                if (1 === app.cacheQueue3.length) app.cacheSkin3(app.customSkinsCache);
                            } else if (animated === "fbSkin") {
                                app.cacheQueue4.push(url);
                                if (1 === app.cacheQueue4.length) app.cacheSkin4(app.customSkinsCache);
                            }
                        }
                    }),
                        (img[url].onerror = function () {
                            if (url && url.includes(window.EnvConfig.config_url)) {
                                url = "https://www.legendmod.ml/vanillaskins/" + url.split("/").pop();
                                application.customSkinsMap[window.lastusednameforskin] = url;
                                application.loadSkin(img, url);
                                return url;
                            } else if (url && url.includes("https://www.legendmod.ml/vanillaskins/")) {
                                url = "https://www.legendmod.ml/nextvanillaskins/" + url.split("/").pop();
                                application.customSkinsMap[window.lastusednameforskin] = url;
                                application.loadSkin(img, url);
                                return url;
                            }
                        });
                    img[url].src = url;
                }
            },
            checkgraphics() {
                if (defaultSettings.graphics === "high") {
                    application.graphics = 1;
                } else if (defaultSettings.graphics === "medium") {
                    application.graphics = 2;
                } else if (defaultSettings.graphics === "low") {
                    application.graphics = 4;
                } else if (defaultSettings.graphics === "very_low") {
                    application.graphics = 8;
                }
            },
            cacheSkin(skinCache, animated) {
                if (0 !== this.cacheQueue.length) {
                    var e = this.cacheQueue.shift();
                    if (e && !this.customSkinsCache[e + "_cached"]) {
                        var depth = 512;
                        this.checkgraphics();
                        if (application.graphics) {
                            depth = depth / application.graphics;
                        }
                        var i = document.createElement("canvas");
                        i.width = depth;
                        i.height = depth;
                        var $ = i.getContext("2d");
                        $.beginPath();
                        $.arc(depth / 2, depth / 2, depth / 2, 0, 2 * Math.PI, false);
                        $.clip();
                        try {
                            if (!animated) {
                                $.drawImage(this.customSkinsCache[e], 0, 0, depth, depth);
                            } else {
                                $.drawImage(
                                    this.customSkinsCache[e],
                                    0,
                                    0,
                                    this.customSkinsCache[e].width / 2,
                                    this.customSkinsCache[e].height,
                                    0,
                                    0,
                                    depth,
                                    depth
                                );
                            }
                        } catch (error) {}
                        this.customSkinsCache[e + "_cached"] = new Image();
                        this.customSkinsCache[e + "_cached"].src = i.toDataURL();
                        i = null;
                        this.cacheSkin(this.customSkinsCache, animated);
                    }
                }
            },
            cacheSkin2(skinCache) {
                if (0 !== this.cacheQueue2.length) {
                    var e = this.cacheQueue2.shift();
                    if (e && !this.customSkinsCache[e + "_cached2"]) {
                        const depth = 64;
                        let i = document.createElement("canvas");
                        i.width = depth;
                        i.height = depth;
                        const $ = i.getContext("2d");
                        $.beginPath();
                        $.arc(depth / 2, depth / 2, depth / 2, 0, 2 * Math.PI, false);
                        $.clip();
                        try {
                            $.drawImage(this.customSkinsCache[e], 0, 0, depth, depth);
                        } catch (error) {}
                        this.customSkinsCache[e + "_cached2"] = new Image();
                        this.customSkinsCache[e + "_cached2"].src = i.toDataURL();
                        i = null;
                        this.cacheSkin2(this.customSkinsCache);
                    }
                }
            },
            cacheSkin3(skinCache) {
                if (0 !== this.cacheQueue3.length) {
                    const e = this.cacheQueue3.shift();
                    if (e && !this.customSkinsCache[e + "_cached3"]) {
                        let depth = 512;
                        this.checkgraphics();
                        if (application.graphics) {
                            depth = depth / application.graphics;
                        }
                        let i = document.createElement("canvas");
                        i.width = depth;
                        i.height = depth;
                        const $ = i.getContext("2d");
                        $.beginPath();
                        $.arc(depth / 2, depth / 2, depth / 2, 0, 2 * Math.PI, false);
                        $.clip();
                        try {
                            $.drawImage(
                                this.customSkinsCache[e],
                                this.customSkinsCache[e].width / 2,
                                0,
                                this.customSkinsCache[e].width / 2,
                                this.customSkinsCache[e].height,
                                0,
                                0,
                                depth,
                                depth
                            );
                        } catch (error) {}
                        this.customSkinsCache[e + "_cached3"] = new Image();
                        this.customSkinsCache[e + "_cached3"].src = i.toDataURL();
                        i = null;
                        this.cacheSkin3(this.customSkinsCache);
                    }
                }
            },
            cacheSkin4(skinCache) {
                if (0 !== this.cacheQueue4.length) {
                    var e = this.cacheQueue4.shift();
                    if (e && !this.customSkinsCache[e + "_cached4"]) {
                        let depth = 512;
                        this.checkgraphics();
                        if (application.graphics) {
                            depth = depth / application.graphics;
                        }
                        let i = document.createElement("canvas");
                        i.width = depth;
                        i.height = depth;
                        const $ = i.getContext("2d");
                        $.beginPath();
                        $.arc(depth / 2, depth / 2, depth / 2, 0, 2 * Math.PI, false);
                        $.clip();
                        try {
                            $.drawImage(
                                this.customSkinsCache[e],
                                this.customSkinsCache[e].width / 2,
                                0,
                                this.customSkinsCache[e].width / 2,
                                this.customSkinsCache[e].height,
                                0,
                                0,
                                depth,
                                depth
                            );
                        } catch (error) {}
                        this.customSkinsCache[e + "_cached4"] = new Image();
                        this.customSkinsCache[e + "_cached4"].src = i.toDataURL();
                        i = null;
                        this.cacheSkin4(this.customSkinsCache);
                    }
                }
            },
            cacheSkinAnimated(skinCache, animated) {
                if (0 !== this.cacheQueueSkinAnimated.length) {
                    const e = this.cacheQueueSkinAnimated.shift();
                    if (e && !this.customSkinsCache[e + "_cached" + skinCache]) {
                        let depth = 512;
                        this.checkgraphics();
                        if (application.graphics) {
                            depth = depth / application.graphics;
                        }
                        let i = document.createElement("canvas");
                        i.width = depth;
                        i.height = depth;
                        const $ = i.getContext("2d");
                        $.beginPath();
                        $.arc(depth / 2, depth / 2, depth / 2, 0, 2 * Math.PI, false);
                        $.clip();
                        try {
                            $.drawImage(this.customSkinsCache[e], 0, 0, depth, depth);
                        } catch (error) {}
                        this.customSkinsCache[e + "_cached" + skinCache] = new Image();
                        this.customSkinsCache[e + "_cached" + skinCache].src = i.toDataURL();
                        i = null;
                        this.cacheSkinAnimated(this.customSkinsCache, animated);
                    }
                }
            },
            getCachedSkin(skinCache, skinMap) {
                if (skinCache[skinMap + "_cached3"]) {
                    const today = new Date();
                    if (today.getSeconds() < 30) {
                        return skinCache[skinMap + "_cached"] &&
                            skinCache[skinMap + "_cached"].complete &&
                            skinCache[skinMap + "_cached"].width
                            ? skinCache[skinMap + "_cached"]
                            : null;
                    } else if (today.getSeconds() >= 30) {
                        return skinCache[skinMap + "_cached3"] &&
                            skinCache[skinMap + "_cached3"].complete &&
                            skinCache[skinMap + "_cached3"].width
                            ? skinCache[skinMap + "_cached3"]
                            : null;
                    }
                }
                return skinCache[skinMap + "_cached"] &&
                    skinCache[skinMap + "_cached"].complete &&
                    skinCache[skinMap + "_cached"].width
                    ? skinCache[skinMap + "_cached"]
                    : null;
            },
            cacheCustomSkin(nick, color, skinUrl) {
                if (skinUrl) {
                    const s = ":party" === this.gameMode ? nick + color : nick;
                    if ((s && (this.customSkinsMap[s] = skinUrl), this.customSkinsCache.hasOwnProperty(skinUrl)))
                        return;
                    this.loadSkin(this.customSkinsCache, skinUrl);
                }
            },
            checkSkinsMap(nick, color) {
                const mode = ":party" === this.gameMode ? nick + color : nick;
                return !!this.customSkinsMap.hasOwnProperty(mode);
            },
            getCustomSkin(nick, color) {
                if (
                    ":party" === this.gameMode &&
                    this.customSkinsMap[nick + "#000000"] &&
                    this.customSkinsMap[nick + "#000000"].includes("configs-web.agario.miniclippt.com/live/")
                ) {
                    color = "#000000";
                }
                if (!this.checkSkinsMap(nick, color)) return null;
                var mode = ":party" === this.gameMode ? nick + color : nick;
                return this.getCachedSkin(this.customSkinsCache, this.customSkinsMap[mode]);
            },
            calculateMapSector(t, xgh2, closeExpr = false) {
                if (!ogario.mapOffsetFixed) {
                    return "";
                }
                const GearType = closeExpr ? ogario.mapOffsetX + LM.mapOffset : LM.mapOffset;
                const closingExpr = closeExpr ? ogario.mapOffsetY + LM.mapOffset : LM.mapOffset;
                let n = Math.floor((xgh2 + closingExpr) / (LM.mapSize / defaultSettings.sectorsY));
                let r = Math.floor((t + GearType) / (LM.mapSize / defaultSettings.sectorsX));
                window.calculateMapSector =
                    n < 0 ? 0 : n >= defaultSettings.sectorsY ? defaultSettings.sectorsY - 1 : n;
                r = r < 0 ? 0 : r >= defaultSettings.sectorsX ? defaultSettings.sectorsX - 1 : r;
                String.fromCharCode(n + 65) + (r + 1);
                return (
                    (n = n < 0 ? 0 : n >= defaultSettings.sectorsY ? defaultSettings.sectorsY - 1 : n),
                    (r = r < 0 ? 0 : r >= defaultSettings.sectorsX ? defaultSettings.sectorsX - 1 : r),
                    String.fromCharCode(n + 65) + (r + 1)
                );
            },
            shortMassFormat(value) {
                return value < 1000 ? value : Math.round(value / 100) / 10 + "k";
            },
            updateDeathLocations(t, e) {
                if (ogario.mapOffsetFixed) {
                    this.deathLocations.push({
                        x: t + ogario.mapOffsetX,
                        y: e + ogario.mapOffsetY
                    });
                    if (6 == this.deathLocations.length) {
                        this.deathLocations.shift();
                    }
                    this.lastDeath = this.deathLocations.length - 1;
                }
            },
            drawMiniMap() {
                if (ogario.mapOffsetFixed) {
                    const t = defaultSettings.miniMapWidth;
                    const e = defaultSettings.miniMapTop;
                    const s = t + e;
                    const o = t - 18;
                    const a = e + 9.5;
                    if (this.miniMap) {
                        this.miniMapCtx.clearRect(0, 0, t, s);
                    } else {
                        this.miniMap = document.getElementById("minimap");
                        this.miniMapCtx = this.miniMap.getContext("2d");
                        this.miniMapCtx.ogarioCtx = true;
                        this.miniMap.width = t;
                        this.miniMap.height = s;
                    }
                    if (this.miniMap.width !== t) {
                        this.miniMap.width = t;
                        this.miniMap.height = s;
                    }
                    const n = o / LM.mapSize;
                    const r = ogario.mapOffsetX + LM.mapOffset;
                    const l = ogario.mapOffsetY + LM.mapOffset;
                    if (
                        (this.drawSelectedCell(this.miniMapCtx),
                        (this.w = ogario.playerX),
                        (this.u = ogario.playerY),
                        (this.currentSector = this.calculateMapSector(this.w, this.u, true)),
                        (this.miniMapCtx.font =
                            defaultSettings.miniMapFontWeight +
                            " " +
                            (e - 6) +
                            "px " +
                            defaultSettings.miniMapFontFamily),
                        (this.miniMapCtx.fillStyle = defaultSettings.miniMapMyCellColor),
                        (this.miniMapCtx.globalAlpha = 1),
                        (this.miniMapCtx.fillStyle = defaultSettings.miniMapSectorColor),
                        this.miniMapCtx.fillText(this.currentSector, defaultSettings.miniMapWidth - 32, e),
                        this.miniMapSectors ||
                            this.drawMiniMapSectors(defaultSettings.sectorsX, defaultSettings.sectorsY, o, s, a),
                        this.miniMapCtx.save(),
                        this.miniMapCtx.translate(9.5, a),
                        ":battleroyale" === this.gameMode &&
                            drawRender &&
                            drawRender.drawBattleAreaOnMinimap(this.miniMapCtx, o, o, n, r, l),
                        defaultmapsettings.showMiniMapGhostCells)
                    ) {
                        var h = ogario.ghostCells;
                        this.miniMapCtx.beginPath();
                        var c = 0;
                        for (; c < h.length; c++) {
                            if (!h[c].inView) {
                                var u = ~~((h[c].x + r) * n);
                                var d = ~~((h[c].y + l) * n);
                                this.miniMapCtx.moveTo(u, d);
                                this.miniMapCtx.arc(u, d, ~~(h[c].size * n), 0, this.pi2, false);
                            }
                        }
                        this.miniMapCtx.fillStyle = defaultSettings.miniMapGhostCellsColor;
                        this.miniMapCtx.globalAlpha = defaultSettings.miniMapGhostCellsAlpha;
                        this.miniMapCtx.shadowColor = defaultSettings.miniMapGhostCellsColor;
                        this.miniMapCtx.shadowBlur = 10;
                        this.miniMapCtx.shadowOffsetX = 0;
                        this.miniMapCtx.shadowOffsetY = 0;
                        this.miniMapCtx.fill();
                        this.miniMapCtx.globalAlpha = 1;
                        this.miniMapCtx.shadowBlur = 0;
                    }
                    if (defaultmapsettings.showMiniMapGuides) {
                        u = Math.round((ogario.playerX + r) * n);
                        d = Math.round((ogario.playerY + l) * n);
                        this.miniMapCtx.lineWidth = 1;
                        this.miniMapCtx.strokeStyle = defaultSettings.miniMapGuidesColor;
                        this.miniMapCtx.beginPath();
                        this.miniMapCtx.moveTo(u, 0);
                        this.miniMapCtx.lineTo(u, o - 1);
                        this.miniMapCtx.moveTo(0, d);
                        this.miniMapCtx.lineTo(o - 1, d);
                        this.miniMapCtx.stroke();
                    }
                    if (defaultmapsettings.showExtraMiniMapGuides) {
                        u = Math.round((ogario.playerX + r) * n);
                        d = Math.round((ogario.playerY + l) * n);
                        this.miniMapCtx.beginPath();
                        this.miniMapCtx.lineWidth = "1";
                        this.miniMapCtx.strokeStyle = defaultSettings.miniMapSectorColor;
                        var miniax =
                            legendmod.canvasWidth / (legendmod.mapMaxX - legendmod.mapMinX) / legendmod.viewScale;
                        var miniay =
                            legendmod.canvasHeight / (legendmod.mapMaxY - legendmod.mapMinY) / legendmod.viewScale;
                        var minidaxx = application.miniMapSectors.width * miniax;
                        var minidayy = application.miniMapSectors.width * miniay;
                        var fixminidaxx = u - minidaxx / 2;
                        var fixminidayy = d - minidayy / 2;
                        this.miniMapCtx.rect(fixminidaxx, fixminidayy, minidaxx, minidayy);
                        this.miniMapCtx.stroke();
                    }
                    if (application.top5) {
                        for (var temp = 0; temp < application.top5.length; temp++) {
                            if (application.top5[temp].nick === LM.arrowFB[0].nick) {
                                LM.arrowFB[0].isIncluded = true;
                            }
                        }
                    }
                    if (LM.arrowFB[0].visible && !LM.arrowFB[0].isIncluded) {
                        this.miniMapCtx.save();
                        this.miniMapCtx.beginPath();
                        this.miniMapCtx.arc(
                            (LM.arrowFB[0].x + r) * n,
                            (LM.arrowFB[0].y + l) * n,
                            defaultSettings.miniMapMyCellSize,
                            0,
                            this.pi2,
                            false
                        );
                        this.miniMapCtx.closePath();
                        this.miniMapCtx.lineWidth = defaultSettings.miniMapMyCellStrokeSize;
                        this.miniMapCtx.strokeStyle = "white";
                        this.miniMapCtx.stroke();
                        this.miniMapCtx.fillStyle = "blue";
                        this.miniMapCtx.fill();
                        this.miniMapCtx.font = `${defaultSettings.miniMapNickFontWeight} ${defaultSettings.miniMapNickSize}px ${defaultSettings.miniMapNickFontFamily}`;
                        this.miniMapCtx.textAlign = "center";
                        this.miniMapCtx.textBaseline = "bottom";
                        if (defaultSettings.miniMapNickStrokeSize > 0) {
                            this.miniMapCtx.lineWidth = defaultSettings.miniMapNickStrokeSize;
                            this.miniMapCtx.strokeStyle = defaultSettings.miniMapNickStrokeColor;
                            this.miniMapCtx.strokeText(
                                "🔹" + LM.arrowFB[0].nick + "🔹",
                                (LM.arrowFB[0].x + r) * n,
                                (LM.arrowFB[0].y + l) * n - (defaultSettings.miniMapTeammatesSize * 2 + 2.5)
                            );
                        }
                        this.miniMapCtx.fillStyle = defaultSettings.miniMapNickColor;
                        this.miniMapCtx.fillText(
                            "🔹" + LM.arrowFB[0].nick + "🔹",
                            (LM.arrowFB[0].x + r) * n,
                            (LM.arrowFB[0].y + l) * n - (defaultSettings.miniMapTeammatesSize * 2 + 2.5)
                        );
                        this.miniMapCtx.restore();
                    }
                    if (
                        (this.miniMapCtx.beginPath(),
                        this.miniMapCtx.arc(
                            (ogario.playerX + r) * n,
                            (ogario.playerY + l) * n,
                            defaultSettings.miniMapMyCellSize,
                            0,
                            this.pi2,
                            false
                        ),
                        this.miniMapCtx.closePath(),
                        defaultSettings.miniMapMyCellStrokeSize > 0 &&
                            ((this.miniMapCtx.lineWidth = defaultSettings.miniMapMyCellStrokeSize),
                            (this.miniMapCtx.strokeStyle = defaultSettings.miniMapMyCellStrokeColor),
                            this.miniMapCtx.stroke()),
                        (this.miniMapCtx.fillStyle = defaultSettings.miniMapMyCellColor),
                        this.miniMapCtx.fill(),
                        this.teamPlayers.length)
                    ) {
                        c = 0;
                        for (; c < this.teamPlayers.length; c++) {
                            this.teamPlayers[c].drawPosition(
                                this.miniMapCtx,
                                LM.mapOffset,
                                n,
                                this.privateMiniMap,
                                this.targetID,
                                application.teamPlayers[c].color
                            );
                        }
                    }
                    if (this.deathLocations.length > 0) {
                        u = Math.round((this.deathLocations[this.lastDeath].x + LM.mapOffset) * n);
                        d = Math.round((this.deathLocations[this.lastDeath].y + LM.mapOffset) * n);
                        var f = Math.max(defaultSettings.miniMapMyCellSize - 2, 4);
                        this.miniMapCtx.lineWidth = 1;
                        this.miniMapCtx.strokeStyle =
                            this.deathLocations.length - 1 === this.lastDeath
                                ? defaultSettings.miniMapDeathLocationColor
                                : "#FFFFFF";
                        this.miniMapCtx.beginPath();
                        this.miniMapCtx.moveTo(u - f, d);
                        this.miniMapCtx.lineTo(u + f, d);
                        this.miniMapCtx.moveTo(u, d - f);
                        this.miniMapCtx.lineTo(u, d + f);
                        this.miniMapCtx.stroke();
                    }
                    this.miniMapCtx.restore();
                }
            },
            drawMiniMapSectors(x, y, size, height, scale) {
                this.miniMapSectors = document.getElementById("minimap-sectors");
                const ctx = this.miniMapSectors.getContext("2d");
                ctx.ogarioCtx = true;
                this.miniMapSectors.width = size;
                this.miniMapSectors.height = height;
                ctx.fillStyle = "#FFFFFF";
                this.dTok(ctx, size - 1);
                drawRender.drawSectors(
                    ctx,
                    ogario.mapOffsetFixed,
                    x,
                    y,
                    0.5,
                    scale,
                    size - 0.5,
                    height - 9.5,
                    defaultSettings.miniMapSectorsColor,
                    defaultSettings.miniMapSectorsColor,
                    1,
                    false
                );
            },
            resetMiniMapSectors() {
                this.miniMapSectors = null;
            },
            drawSelectedCell(ctx) {
                if (
                    ogario.play &&
                    ogario.playerSplitCells > 1 &&
                    (defaultmapsettings.splitRange ||
                        defaultmapsettings.oppColors ||
                        defaultmapsettings.oppRings ||
                        defaultmapsettings.showStatsSTE)
                ) {
                    ctx.fillStyle = "#FFFFFF";
                    ctx.globalAlpha = this.selectBiggestCell ? 0.6 : 0.3;
                    ctx.beginPath();
                    ctx.arc(48, 15, 6, 0, this.pi2, false);
                    ctx.closePath();
                    ctx.fill();
                    ctx.globalAlpha = this.selectBiggestCell ? 0.3 : 0.6;
                    ctx.beginPath();
                    ctx.arc(60, 15, 4, 0, this.pi2, false);
                    ctx.closePath();
                    ctx.fill();
                }
            },
            dTok(ctx, size) {
                ctx.font =
                    defaultSettings.miniMapFontWeight +
                    " " +
                    (defaultSettings.miniMapTop - 6) +
                    "px " +
                    defaultSettings.miniMapFontFamily;
                ctx.textAlign = "right";
                ctx.textBaseline = "top";
            },
            setVirusColor(size) {
                const floor = Math.floor((size * size) / 100);
                if (floor > 183) {
                    return "#C80000";
                }
                return defaultSettings.virusColor;
            },
            setVirusStrokeColor(size) {
                if (ogario.play && ogario.playerMaxMass !== 0) {
                    const floor = Math.floor((size * size) / 100);
                    const biggestCell = floor / (this.selectBiggestCell ? ogario.playerMaxMass : ogario.playerMinMass);
                    if (biggestCell > 0.76) {
                        return "#FFDC00";
                    }
                    return "#C80000";
                }
                return defaultSettings.virusStrokeColor;
            },
            setAutoHideCellInfo(t) {
                return t <= 40 || (ogario.viewScale < 0.5 && t < 550 && t < 25 / ogario.viewScale);
            },
            setParty() {
                let value = $("#party-token").val();
                this.gameMode = ogario.gameMode = $("#gamemode").val();
                this.setQuest();
                if (this.gameMode !== ":party" || !value) {
                    return;
                }
                let newValue = value;
                if (value.indexOf("#") !== -1) {
                    value = value.split("#");
                    newValue = value[1];
                }
                if (this.partyToken !== newValue) {
                    this.partyToken = newValue;
                    this.flushSkinsMap();
                    this.flushChatData();
                    this.cancelTargeting();
                }
            },
            createParty() {
                $("#create-party-btn").click();
            },
            joinParty() {
                const value = $("#party-token").val();
                if (!value) {
                    return;
                }
                $("#pre-join-party-btn").click();
                $(".party-token").val(value);
                $("#join-party-btn").click();
            },
            leaveParty() {
                $("#party-token, .party-token").val("");
                $("#leave-party-btn").click();
            },
            closeParty() {
                $("#party-token, .party-token").val("");
                $(".party-icon-back").click();
            },
            flushData() {
                this.flushPartyData();
                this.flushSkinsMap();
                this.flushChatData();
                this.cancelTargeting();
                ogario.play = false;
                ogario.playerColor = null;
            },
            flushPartyData() {
                this.teamPlayers = [];
                this.parties = [];
                this.lastSentNick = "";
                this.lastSentClanTag = null;
                this.lastSentSkinURL = "";
                this.lastSentCustomColor = "";
                this.lastSentPartyToken = "";
                this.lastSentServerToken = "";
            },
            flushCells() {
                this.cells = {};
            },
            flushSkinsMap() {
                if (window.temporaryRecordedProtocol && RecordedArenasSpecifications[window.temporaryRecordedProtocol])
                    window.RecordedArenasSpecifications[window.temporaryRecordedProtocol].push(
                        JSON.stringify(this.customSkinsMap)
                    );
                this.customSkinsMap = {};
            },
            flushChatData() {
                this.chatUsers = {};
            },
            getWS(ws) {
                if (ws) {
                    this.ws = ws;
                    this.createServerToken();
                    this.updateServerInfo();
                    if (-1 === this.ws.indexOf("agario.miniclippt")) {
                    }
                }
            },
            recreateWS(token) {
                if (!token) return null;
                this.tokenNeedToBtoa = false;
                var text = null;
                if (token.includes("replay")) {
                    $("#region").val("Private");
                    master.setRegion("Private");
                    deleteGamemode(true);
                    text = "wss://imsolo.pro.replay:2000";
                    window.replayToken = token;
                    var specialReplay;
                    if (token.includes("replay^")) {
                        specialReplay = token.split("^")[1];
                    }
                    setTimeout(function () {
                        $("#server-token").val(window.replayToken);
                        window.replayToken = null;
                        playReplayLM(specialReplay);
                    }, 500);
                } else if (/^[a-zA-Z0-9=+\/]{12,}$/.test(token)) {
                    var atobToken = token;
                    if (!text && atobToken.search(/agar\.io/) === -1) {
                        text = "wss://" + atobToken;
                        return text;
                    }
                    if (/[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}:[0-9]{1,4}/.test(atobToken)) {
                        text = "wss://ip-" + atobToken.replace(/\./g, "-").replace(":", ".agar.io:");
                    }
                } else if (!text && /^[a-z0-9]{5,}$/.test(token)) {
                    const parts = fromLong(parseInt(token, 36));
                    const server = parts.slice(1, 5).join("-");
                    const region = awsRegions[parts[0]];
                    text = `wss://web-arenas-live-v25-0.agario.miniclippt.com/${region}/${server}`;
                } else if (!token.includes("s://")) {
                    this.tokenNeedToBtoa = true;
                    text = "wss://" + token;
                } else {
                    this.tokenNeedToBtoa = true;
                    text = token;
                }
                console.log(text);
                return text;
            },
            createServerToken() {
                this.tokenNeedToBtoa = false;
                var matchOld = this.ws.match(/ip-\d+/);
                var matchNew = this.ws.match(/live-arena-([\w\d]+(\.tech)?)\.agar\.io/);
                var matchNew2 = this.ws.match(/livec-arena-([\w\d]+(\.tech)?)\.agar\.io\:[\w\d]+/);
                var matchNew3 = this.ws.includes("agario.miniclippt.com");
                const serverFormat30072024 = this.ws.match(
                    /web-arenas-live-v25-0\.agario\.miniclippt\.com\/(.+)\/(\d+-\d+-\d+-\d+)/
                );
                var text = null;
                if (matchOld) {
                    matchOld = this.ws
                        .replace(".agar.io", "")
                        .replace(/-/g, ".")
                        .match(/[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}:[0-9]{1,4}/);
                    if (matchOld) {
                        this.serverIP = matchOld[0];
                        text = this.serverIP;
                    }
                }
                if (
                    this.ws.search(/wss?:\/\//) > -1 &&
                    this.ws.search(/agar\.io/) === -1 &&
                    this.ws.search(/agario/) === -1
                ) {
                    text = this.ws.match(/wss?:\/\/(.+)/)[1];
                    this.tokenNeedToBtoa = true;
                    this.serverIP = text;
                }
                if (!text && serverFormat30072024) {
                    const [, region, ip] = serverFormat30072024;
                    const arr = [awsRegions.indexOf(region)].concat(ip.split("-").map((n) => parseInt(n)));
                    this.serverArena = toLong(arr).toString(36).padStart(7, "0");
                    text = this.serverArena;
                }
                if (!text && matchNew3) {
                    this.serverArena = this.ws.split("/")[3];
                    text = this.serverArena;
                }
                if (!text && matchNew) {
                    this.serverArena = matchNew[1];
                    text = this.serverArena;
                }
                if (!text && matchNew2) {
                    this.serverArena = matchNew2[0];
                    text = this.serverArena;
                }
                if (text) {
                    if (this.serverToken !== text) {
                        this.serverToken = text;
                        this.flushData();
                        this.flushCells();
                    }
                    this.partyToken = "";
                    const matchPartyId = this.ws.match(/party_id=([A-Z0-9]{6})/);
                    if (matchPartyId) {
                        this.partyToken = matchPartyId[1];
                        changeUrl("/#" + window.encodeURIComponent(this.partyToken));
                    }
                }
            },
            updateServerInfo() {
                $("#server-ws").val(this.ws),
                    $("#server-token").val(this.serverToken),
                    $("#party-token, .party-token").val(this.partyToken);
            },
            gameServerConnect(ws) {
                if (!ws) {
                    return;
                }
                this.skipServerData = true;
                window.core && window.core.connect && window.core.connect(ws);
            },
            gameServerReconnect() {
                if (!legendmod.integrity) {
                    if ($("#gamemode option:selected").next().length > 0) {
                        $("#gamemode option:selected").next().prop("selected", "selected").change();
                    } else {
                        $("#gamemode option:first").prop("selected", "selected").change();
                    }
                } else if (legendmod.integrity) {
                    if (window.master && window.master.reconnect) window.master.reconnect();
                }
            },
            gameServerJoin(token) {
                const ws = this.recreateWS(token);
                if (ws) {
                    this.skipServerData = true;
                    this.gameServerConnect(ws);
                }
            },
            connect() {
                this.closeConnection();
                this.flushData();
                this.setParty();
                if (this.privateMode && this.privateIP) {
                    this.socket = new WebSocket(this.privateIP);
                } else {
                    this.socket = new WebSocket(this.publicIP);
                }
                this.socket.ogarioWS = true;
                this.socket.binaryType = "arraybuffer";
                var app = this;
                this.socket.onopen = () => {
                    var buf = app.createView(3);
                    buf.setUint8(0, 0);
                    buf.setUint16(1, 401, true);
                    app.sendBuffer(buf);
                    buf.setUint8(0, 5);
                    buf.setUint16(1, 20, true);
                    app.sendBuffer(buf);
                    app.sendPartyData();
                };
                this.socket.onmessage = function (buf) {
                    app.handleMessage(buf);
                };
                this.socket.onclose = function (buf) {};
                this.socket.onerror = function (buf) {
                    console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " Socket error", buf);
                    window.noOgarioSocket = true;
                };
            },
            Socket3connect(srv) {
                if (Socket3) {
                    Socket3.closeAndOpen();
                } else {
                    Socket3enabler(window.legendmod.ws);
                }
            },
            SLGconnect(srv) {
                if (window.SLG3NumberTries < 2) {
                    if (window.SLGconnected == null) {
                        window.SLGconnected = true;
                        this.SLGconnect2(srv);
                    } else {
                        if (window.SLGsocket) {
                            window.SLGsocket.closeAndOpen();
                        }
                    }
                }
            },
            SLGconnect2(srv) {
                this.closeSLGConnection();
                var room = $("#server-token").val();
                this.roomc = ogarcopythelb.clanTag;
                window.SLGsocket = new WebSocket("wss://cloud.achex.ca/JIMBOY3200" + room);
                window.SLGsocket.binaryType = "arraybuffer";
                app = this;
                window.SLGsocket.onopen = function () {
                    window.SLG3NumberTries = 0;
                    window.SLGsocket.send(
                        JSON.stringify({
                            auth: "JIM2" + customLMID,
                            password: "legendmod2"
                        })
                    );
                    window.SLGsocket.send(
                        JSON.stringify({
                            joinHub: $("#server-token").val()
                        })
                    );
                };
                window.SLGsocket.onmessage = function (e) {
                    application.handleSLGMessage(e);
                };
                window.SLGsocket.onclose = function (e) {
                    if (window.SLG3NumberTries < 2) {
                        application.SLGconnect2(legendmod.ws);
                    }
                };
                window.SLGsocket.onerror = function (e) {
                    window.SLG3NumberTries++;
                };
                window.SLGsocket.closeAndOpen = function (e) {
                    window.SLGsocket.onclose = function (e) {};
                    if (window.SLG3NumberTries < 2) {
                        application.SLGconnect2(legendmod.ws);
                    }
                };
            },
            closeConnection() {
                if (this.socket) {
                    this.socket.onmessage = null;
                    try {
                        this.socket.close();
                    } catch (ogarcloseconlabel) {}
                    this.socket = null;
                }
                if (window.SLGsocket) {
                    window.SLGsocket.onmessage = null;
                    try {
                        window.SLGsocket.close();
                    } catch (ogarcloseconlabel) {}
                    window.SLGsocket = null;
                }
                if (window.Socket3) {
                    window.Socket3.onmessage = null;
                    try {
                        window.Socket3.close();
                    } catch (ogarcloseconlabel) {}
                    window.Socket3 = null;
                }
            },
            closeSLGConnection() {
                if (window.SLGsocket) {
                    window.SLGsocket.onmessage = null;
                    try {
                        window.SLGsocket.close();
                    } catch (ogarcloseconlabel) {}
                    window.SLGsocket = null;
                }
            },
            reconnect() {
                this.setParty();
                var app = this;
                setTimeout(function () {
                    app.connect();
                }, 1000);
            },
            switchServerMode() {
                if (this.privateIP) {
                    this.privateMode = !this.privateMode;
                    if (this.isSocketOpen()) {
                        this.closeConnection();
                        toastr.error("Zamkni\u0119to po\u0142\u0105czenie z serwerem!");
                    }
                    if (this.privateMode) {
                        toastr.info("Prze\u0142\u0105czono na serwer prywatny!");
                        $(".party-panel").show();
                    } else {
                        toastr.info("Prze\u0142\u0105czono na serwer publiczny!");
                        $("#active-parties").empty();
                        $(".party-panel").hide();
                    }
                    this.onJoin();
                    if (ogario.play) {
                        this.onPlayerSpawn();
                    }
                }
            },
            isSocketOpen() {
                return null !== this.socket && this.socket.readyState === this.socket.OPEN;
            },
            isSLGSocketOpen() {
                var state = false;
                if (window.SLGsocket) {
                    state = window.SLGsocket.readyState === window.SLGsocket.OPEN;
                }
                return state;
            },
            writeUint32(data, value) {
                for (; !![]; ) {
                    if ((value & -128) === 0) {
                        data.push(value);
                        return;
                    } else {
                        data.push((value & 127) | 128);
                        value = value >>> 7;
                    }
                }
            },
            createView(value) {
                return new DataView(new ArrayBuffer(value));
            },
            strToBuff(offset, str) {
                var view = this.createView(1 + 2 * str.length);
                view.setUint8(0, offset);
                for (var length = 0; length < str.length; length++)
                    view.setUint16(1 + 2 * length, str.charCodeAt(length), true);
                return view;
            },
            sendBuffer(value) {
                this.socket.send(value.buffer);
            },
            sendSLG(i, t) {
                if (this.isSLGSocketOpen()) {
                    var s = this.packSLG(i);
                    if (s != null) {
                        var temp = s + t;
                        console.log(temp);
                        SLGsocket.send(
                            JSON.stringify({
                                toH: $("#server-token").val(),
                                msg: temp
                            })
                        );
                    }
                }
            },
            handleMessage(message) {
                this.readMessage(new DataView(message.data));
            },
            handleSLGMessage(message) {
                var temp = message.data;
                temp = JSON.parse(temp);
                this.SLGSimpleHandler(temp.msg);
            },
            readMessage(message) {
                switch (message.getUint8(0)) {
                    case 0:
                        this.playerID = message.getUint32(1, true);
                        break;
                    case 1:
                        this.sendPlayerUpdate();
                        break;
                    case 20:
                        this.updateTeamPlayer(message);
                        break;
                    case 30:
                        this.updateTeamPlayerPosition(message);
                        break;
                    case 96:
                        break;
                    case 100:
                        this.readChatMessage(message);
                }
            },
            SLGHandler(message) {
                var packet = this.unpackSLG(message);
                if (packet == null) return;
                switch (message.charAt(0)) {
                    case "R":
                        this.getSuperLegendSDATA(packet);
                        break;
                    case "Q":
                        break;
                }
            },
            SLGSimpleHandler(message) {
                if (message == null) {
                    return;
                } else {
                    const ids = window.decodeURIComponent(escape(message.t));
                    const id = this.checkPlayerNick(ids);
                    if (null != id) {
                        this.teamPlayers[id].lbgpi = parseInt(message.s);
                    }
                }
            },
            packSLG(message) {
                message += this.packInt(this.playerID, 4);
                return message;
            },
            unpackSLG(message) {
                message = message.slice(1);
                return message;
            },
            getSLGID(message) {
                message = message.slice(0, 2);
                return this.unpackInt(message);
            },
            getSLGVal(message) {
                message = message.slice(2);
                return message;
            },
            sendPlayerState(state) {
                if (this.isSocketOpen()) {
                    var view = this.createView(1);
                    view.setUint8(0, state);
                    this.sendBuffer(view);
                }
            },
            sendPlayerSpawn() {
                this.sendPlayerState(1);
            },
            sendPlayerDeath() {
                this.sendPlayerState(2);
            },
            sendPlayerJoin() {
                this.sendPlayerState(3);
            },
            sendPlayerData(offset, name, str) {
                if (this[name] !== null && this[name] === str) {
                    return;
                }
                if (this.isSocketOpen()) {
                    this.sendBuffer(this.strToBuff(offset, str));
                    this[name] = str;
                }
            },
            sendPlayerNick() {
                this.sendPlayerData(10, "lastSentNick", ogarcopythelb.nick);
            },
            sendPlayerClanTag() {
                this.sendPlayerData(11, "lastSentClanTag", ogarcopythelb.clanTag);
            },
            sendPlayerSkinURL() {
                this.sendPlayerData(12, "lastSentSkinURL", ogarcopythelb.skinURL);
            },
            sendPlayerCustomColorn() {
                this.sendPlayerData(13, "lastSentCustomColor", ogarcopythelb.color);
            },
            sendPlayerColor() {
                if (this.isSocketOpen() && ogario.playerColor) {
                    this.sendBuffer(this.strToBuff(14, ogario.playerColor));
                }
            },
            sendPartyToken() {
                this.setParty();
                this.sendPlayerData(15, "lastSentPartyToken", this.partyToken);
            },
            sendServerToken() {
                var serverToken = this.tokenNeedToBtoa ? btoa(this.serverToken) : this.serverToken;
                this.sendPlayerData(16, "lastSentServerToken", serverToken);
            },
            sendServerJoin() {
                this.sendServerToken();
                this.sendPlayerJoin();
            },
            sendServerRegion() {
                if (this.region) {
                    var region = this.region.split("-");
                    if (this.isSocketOpen()) {
                        this.sendBuffer(this.strToBuff(17, region[0]));
                    }
                }
            },
            sendServerGameMode() {
                var gamemode = "FFA";
                switch (this.gameMode) {
                    case ":battleroyale":
                        gamemode = "BTR";
                        break;
                    case ":teams":
                        gamemode = "TMS";
                        break;
                    case ":experimental":
                        gamemode = "EXP";
                        break;
                    case ":party":
                        gamemode = "PTY";
                }
                if (this.isSocketOpen()) {
                    this.sendBuffer(this.strToBuff(18, gamemode));
                }
            },
            sendServerData() {
                if (this.skipServerData) {
                    this.skipServerData = false;
                    return;
                }
                this.region = $("#region").val();
                this.gameMode = $("#gamemode").val();
                this.sendServerRegion();
                this.sendServerGameMode();
            },
            sendPartyData() {
                this.sendPlayerClanTag();
                this.sendPartyToken();
                this.sendServerToken();
                this.sendPlayerNick();
                if (
                    !$("#server-token").val().includes("replay") &&
                    window.RecordedArenasSpecifications[window.temporaryRecordedProtocol]
                ) {
                    window.RecordedArenasSpecifications[window.temporaryRecordedProtocol][3] = application.lastSentNick;
                }
            },
            sendPlayerUpdate() {
                if (this.isSocketOpen() && ogario.play && this.playerID && ogario.playerColor) {
                    function encode(str) {
                        for (let length = 0; length < str.length; length++) {
                            view.setUint16(offset, str.charCodeAt(length), true);
                            offset += 2;
                        }
                        view.setUint16(offset, 0, true);
                        offset += 2;
                    }
                    let text = 41;
                    text += ogarcopythelb.nick.length * 2;
                    text += ogarcopythelb.skinURL.length * 2;
                    var view = this.createView(text);
                    view.setUint8(0, 20);
                    view.setUint32(1, this.playerID, true);
                    var offset = 5;
                    encode(ogarcopythelb.nick);
                    encode(ogarcopythelb.skinURL);
                    encode(ogarcopythelb.color);
                    encode(ogario.playerColor);
                    this.sendBuffer(view);
                }
            },
            sendPlayerPosition() {
                if (this.isSocketOpen() && (ogario.play || LM.playerCellsMulti.length) && this.playerID) {
                    const view = this.createView(17);
                    view.setUint8(0, 30);
                    view.setUint32(1, this.playerID, true);
                    view.setInt32(5, this.getPlayerX(), true);
                    view.setInt32(9, this.getPlayerY(), true);
                    if (typeof ogario.playerMass !== "undefined") {
                        view.setUint32(13, ogario.playerMass, true);
                    } else {
                        view.setUint32(13, this.playerMass, true);
                    }
                    this.sendBuffer(view);
                }
            },
            packInt(x, m) {
                var s = "";
                if (m === 2) {
                    s += String.fromCharCode(x);
                } else {
                    var p = x / Math.pow(2, 16);
                    var r = x % Math.pow(2, 16);
                    s += String.fromCharCode(Math.floor(p));
                    s += String.fromCharCode(Math.floor(r));
                }
                return s;
            },
            packFloat(x, m) {
                if (m === 2) {
                    x = Math.floor(x * 100000);
                } else {
                    x = Math.floor(x * 1000000000);
                }
                return this.packInt(x, m);
            },
            unpackInt(s) {
                var x = 0;
                if (s.length === 1) {
                    x += s.charCodeAt(0);
                } else {
                    x += s.charCodeAt(0) * Math.pow(2, 16);
                    x += s.charCodeAt(1);
                }
                return x;
            },
            unpackFloat(s) {
                let x = this.unpackInt(s);
                if (s.length === 1) {
                    x = x / 100000;
                } else {
                    x = x / 1000000000;
                }
                return x;
            },
            getrel(x, axis) {
                var v = window.legendmod;
                if (axis === 0) return x / (v.mapMaxX - v.mapMinX);
                else return x / (v.mapMaxY - v.mapMinY);
            },
            getreal(x, axis) {
                var v = window.legendmod;
                if (axis === 0) return x * (v.mapMaxX - v.mapMinX) + v.mapMinX;
                else return x * (v.mapMaxY - v.mapMinY) + v.mapMinY;
            },
            sendSLGQinfo() {
                let z;
                let i;
                var msg = "";
                var vlen = window.legendmod.viruses.length;
                msg += this.packInt(vlen, 2);
                for (i = 0; i < vlen; i++) {
                    z = window.legendmod.viruses[i];
                    msg += this.packInt(z.id, 4);
                    msg += this.packFloat(this.getrel(z.x, 0), 4);
                    msg += this.packFloat(this.getrel(z.y, 1), 4);
                    msg += this.packInt(~~z.size, 2);
                }
                var cmsg = "";
                var clen = 0;
                var cells = window.legendmod.cells;
                for (i = 0; i < cells.length; i++) {
                    z = cells[i];
                    if (!z.isVirus) {
                        cmsg += this.packInt(z.id, 4);
                        cmsg += this.packFloat(this.getrel(z.x, 0), 4);
                        cmsg += this.packFloat(this.getrel(z.y, 1), 4);
                        cmsg += this.packInt(~~z.size, 2);
                        clen++;
                    }
                }
                msg += this.packInt(clen, 2);
                msg += cmsg;
                this.sendSLG("Q", msg);
                var today = new Date();
                var time =
                    today.getHours() +
                    ":" +
                    today.getMinutes() +
                    ":" +
                    today.getSeconds() +
                    ":" +
                    today.getMilliseconds();
            },
            getSLGQinfo(t) {
                let di;
                let fx;
                let fy;
                let ds;
                let x;
                let y;
                let cellUpdateSLGCells;
                var ids = this.getSLGID(t);
                var id = this.checkPlayerID(ids);
                console.log(t);
                if (null == id) return;
                let msg = this.getSLGVal(t);
                const vlen = this.unpackInt(msg.slice(0, 1));
                msg = msg.slice(1);
                const temp = [];
                for (var i = 0; i < vlen; i++) {
                    di = this.unpackInt(msg.slice(0, 2));
                    fx = this.unpackFloat(msg.slice(2, 4));
                    fy = this.unpackFloat(msg.slice(4, 6));
                    ds = this.unpackInt(msg.slice(6, 7));
                    msg = msg.slice(7);
                    x = this.getreal(fx, 0);
                    y = this.getreal(fy, 1);
                    cellUpdateSLGCells = new ogarbasicassembly(
                        di,
                        x,
                        y,
                        ds,
                        null,
                        false,
                        true,
                        false,
                        defaultmapsettings.shortMass,
                        defaultmapsettings.virMassShots
                    );
                    cellUpdateSLGCells.time = this.time;
                    cellUpdateSLGCells.isVirus = true;
                    temp.push(cellUpdateSLGCells);
                    if (!cellUpdateSLGCells.isInView()) {
                        if (legendmod.indexedCells.hasOwnProperty(e)) {
                            cellUpdateSLGCells = legendmod.indexedCells[e];
                        } else {
                            legendmod.indexedCells.push(cellUpdateSLGCells);
                        }
                    }
                }
                this.teamPlayers[id].dvirs = temp;
                var clen = this.unpackInt(msg.slice(0, 1));
                msg = msg.slice(1);
                var tempx = [];
                var cells = window.legendmod.cells;
                for (var i = 0; i < clen; i++) {
                    di = this.unpackInt(msg.slice(0, 2));
                    fx = this.unpackFloat(msg.slice(2, 4));
                    fy = this.unpackFloat(msg.slice(4, 6));
                    ds = this.unpackInt(msg.slice(6, 7));
                    msg = msg.slice(7);
                    x = this.getreal(fx, 0);
                    y = this.getreal(fy, 1);
                    cellUpdateSLGCells = new ogarbasicassembly(
                        di,
                        x,
                        y,
                        ds,
                        null,
                        false,
                        true,
                        false,
                        defaultmapsettings.shortMass,
                        defaultmapsettings.virMassShots
                    );
                    cellUpdateSLGCells.isVirus = false;
                    temp.push(cellUpdateSLGCells);
                    if (!cellUpdateSLGCells.isInView()) {
                        if (legendmod.indexedCells.hasOwnProperty(e)) {
                            cellUpdateSLGCells = legendmod.indexedCells[e];
                        } else {
                            legendmod.indexedCells.push(cellUpdateSLGCells);
                        }
                    }
                }
                this.teamPlayers[id].dcells = tempx;
                var today = new Date();
                var time =
                    today.getHours() +
                    ":" +
                    today.getMinutes() +
                    ":" +
                    today.getSeconds() +
                    ":" +
                    today.getMilliseconds();
                console.log("Package Received:", ids, id, time);
            },
            sendSocket3Info(type, message) {
                if (Socket3 && Socket3.readyState === 1) {
                    var temp = {
                        com: "info",
                        com2: type,
                        id: window.unescape(window.encodeURIComponent(application.lastSentNick)),
                        x: message
                    };
                    Socket3.send(
                        JSON.stringify({
                            toH: $("#server-token").val() + "3",
                            msg: temp
                        })
                    );
                }
            },
            sendSocket3Position() {
                if (ogario.play && window.noOgarioSocket && Socket3 && Socket3.readyState === 1) {
                    var temp = {
                        com: "pos",
                        id: window.unescape(window.encodeURIComponent(application.lastSentNick)),
                        x: application.getPlayerX(),
                        y: application.getPlayerY(),
                        mass: application.getMass()
                    };
                    Socket3.send(
                        JSON.stringify({
                            toH: $("#server-token").val() + "3",
                            msg: temp
                        })
                    );
                }
            },
            sendSuperLegendSDATA() {
                if (ogario.play && this.playerID) {
                    var s = "";
                    s += window.legendmod.bgpi;
                    this.sendSLG("R", s);
                }
            },
            sendSimpleLegendSDATA() {
                if (ogario.play && this.playerID) {
                    var t = window.unescape(window.encodeURIComponent(application.lastSentNick));
                    var s = window.legendmod.bgpi;
                    if (this.isSLGSocketOpen()) {
                        if (ogarcopythelb.clanTag !== this.roomc) {
                            console.log("Sending failed. Reconnecting required..");
                            if (window.SLGsocket) {
                                window.SLGsocket.closeAndOpen();
                            }
                            return;
                        }
                        if (s != null) {
                            temp = {
                                t: t,
                                s: s
                            };
                            if (SLGsocket && SLGsocket.readyState === 1) {
                                SLGsocket.send(
                                    JSON.stringify({
                                        toH: $("#server-token").val(),
                                        msg: temp
                                    })
                                );
                            }
                        }
                    }
                }
            },
            getSuperLegendSDATA(t) {
                var ids = this.getSLGID(t);
                var id = this.checkPlayerID(ids);
                if (null != id) {
                    var s = this.getSLGVal(t);
                    var lbgpi = s.slice(0, 1);
                    this.teamPlayers[id].lbgpi = parseInt(lbgpi);
                }
            },
            checkPlayerID(id) {
                if (id) {
                    for (let length = 0; length < this.teamPlayers.length; length++) {
                        if (this.teamPlayers[length].id === id) {
                            return length;
                        }
                    }
                }
                return null;
            },
            checkPlayerNick(nick) {
                if (nick)
                    for (var length = 0; length < this.teamPlayers.length; length++)
                        if (this.teamPlayers[length].nick === nick) return length;
                return null;
            },
            checkPlayerChat(message) {
                if (message)
                    for (var length = 0; length < this.teamPlayers.length; length++)
                        if (this.teamPlayers[length].id === message) return length;
                return null;
            },
            updateTeamPlayer(message) {
                function encode() {
                    var text = "";
                    for (;;) {
                        var string = message.getUint16(offset, true);
                        if (0 === string) {
                            break;
                        }
                        text = text + String.fromCharCode(string);
                        offset = offset + 2;
                    }
                    return (offset = offset + 2), text;
                }
                var id = message.getUint32(1, true);
                var offset = 5;
                var nick = encode();
                var skinUrl = this.checkSkinURL(encode());
                var customColor = encode();
                var defaultColor = encode();
                var skinName = ":party" === this.gameMode ? nick + defaultColor : nick;
                var userId = this.checkPlayerID(id);
                if (null !== userId) {
                    this.teamPlayers[userId].nick = nick;
                    this.teamPlayers[userId].skinID = skinName;
                    this.teamPlayers[userId].skinURL = skinUrl;
                    this.teamPlayers[userId].setColor(defaultColor, customColor);
                } else {
                    const map = new minimapCell(id, nick, skinName, skinUrl);
                    map.setColor(defaultColor, customColor);
                    this.teamPlayers.push(map);
                }
                if (!animatedskins[nick] || !defaultmapsettings.vanillaSkins) {
                    this.cacheCustomSkin(nick, defaultColor, skinUrl);
                }
            },
            updateTeamPlayerPosition(message) {
                var e = message.getUint32(1, true),
                    i = this.checkPlayerID(e);
                if (null !== i) {
                    var s = message.getInt32(5, true),
                        o = message.getInt32(9, true),
                        a = message.getUint32(13, true);
                    if (a > 249999) return;
                    var n = this.teamPlayers[i];
                    (n.x = s),
                        (n.y = o),
                        (n.mass = a),
                        (n.alive = true),
                        (n.updateTime = Date.now()),
                        this.targeting &&
                            this.targetID &&
                            e === this.targetID &&
                            this.updateTarget(n.nick, n.skinURL, s, o, n.mass, n.color, n.lbgpi);
                }
            },
            dematrix(mat) {
                return !mat[0] && !mat[1] ? 0 : mat[0] && !mat[1] ? 1 : mat[0] && mat[1] ? 2 : 3;
            },
            setvnr(b) {
                window.legendmod.setrot = 1;
                window.legendmod.rotcnt = 0;
                var mat = window.legendmod.vector[window.legendmod.vnr];
                if ((b === 0 || b === 3) && (window.legendmod.bgpi === 1 || window.legendmod.bgpi === 2))
                    mat[0] = !mat[0];
                if ((b === 1 || b === 2) && (window.legendmod.bgpi === 0 || window.legendmod.bgpi === 3))
                    mat[0] = !mat[0];
                if ((b === 0 || b === 1) && (window.legendmod.bgpi === 2 || window.legendmod.bgpi === 3))
                    mat[1] = !mat[1];
                if ((b === 2 || b === 3) && (window.legendmod.bgpi === 1 || window.legendmod.bgpi === 0))
                    mat[1] = !mat[1];
                window.legendmod.vnr = this.dematrix(mat);
            },
            settechvnr(b) {
                if (b === 0) {
                    window.legendmod.vector[window.legendmod.vnr][1] = 0;
                    window.legendmod.vector[window.legendmod.vnr][0] = 0;
                }
                if (b === 1) {
                    window.legendmod.vector[window.legendmod.vnr][1] = 0;
                    window.legendmod.vector[window.legendmod.vnr][0] = 1;
                }
                if (b === 2) {
                    window.legendmod.vector[window.legendmod.vnr][1] = 1;
                    window.legendmod.vector[window.legendmod.vnr][0] = 0;
                }
                if (b === 3) {
                    window.legendmod.vector[window.legendmod.vnr][1] = 1;
                    window.legendmod.vector[window.legendmod.vnr][0] = 1;
                }
            },
            updatevnr() {
                var mm = 0;
                var max = 4;
                for (var i = 0; i < this.teamPlayers.length; i++) {
                    var k = this.teamPlayers[i];
                    if (k.mass > mm) {
                        if (k.lbgpi <= 3 && k.lbgpi >= 0) {
                            mm = k.mass;
                            max = k.lbgpi;
                        }
                    }
                }
                if (
                    window.legendmod.gameMode !== ":party" &&
                    mm > 0 &&
                    (!window.legendmod.play || mm > window.legendmod.playerMass) &&
                    max <= 3 &&
                    window.legendmod.bgpi <= 3 &&
                    !window.legendmod.setrot
                ) {
                    if (!spects.length) {
                        this.setvnr(max);
                        console.log(
                            "\x1b[32m%s\x1b[34m%s\x1b[0m",
                            consoleMsgLM,
                            " Map fixed with LM players. POS:",
                            max
                        );
                    } else if (!window.announceSpectNotifOnce) {
                        window.announceSpectNotifOnce = true;
                        toastr.warning(
                            "<b>[" +
                                Premadeletter123 +
                                "]:</b> " +
                                "Rotation can work only before the creation of Multi-Viewports"
                        );
                    }
                }
            },
            updateTeamPlayers() {
                this.sendPlayerPosition();
                this.sendSimpleLegendSDATA();
                this.chatUsers = {};
                this.top5 = [];
                this.updatevnr();
                if (window.legendmod.delstate >= 0) {
                    window.legendmod.delstate += 1;
                    if (window.legendmod.delstate > 3) window.legendmod.delstate = -1;
                }
                var t = 0;
                for (; t < this.teamPlayers.length; t++) {
                    var e = this.teamPlayers[t];
                    if ((e.alive && Date.now() - e.updateTime >= 2000) || 0 === e.mass) {
                        e.alive = false;
                        if (this.targeting && this.targetID && e.id === this.targetID) {
                            this.setTargetStatus(2);
                        }
                    }
                    if (e.alive) {
                        this.top5.push({
                            id: e.id,
                            nick: e.nick,
                            x: e.x,
                            y: e.y,
                            mass: e.mass,
                            color: e.color,
                            skin: e.skinURL,
                            lbgpi: e.lbgpi
                        });
                        if (!this.isChatUserMuted(e.id)) {
                            this.addChatUser(e.id, e.nick);
                        }
                    }
                }
                this.top5.sort(function (row, conf) {
                    return conf.mass - row.mass;
                });
                this.displayTop5();
            },
            updateParties(t) {
                this.parties = [];
                for (var e = t.getUint8(1), i = 2, s = 0; s < e; s++) {
                    for (var o = ""; ; ) {
                        var a = t.getUint16(i, true);
                        if (0 === a) break;
                        (o += String.fromCharCode(a)), (i += 2);
                    }
                    (i += 2), this.parties.push(o);
                }
            },
            readChatMessage(t) {
                if (!defaultmapsettings.disableChat) {
                    var time = new Date().toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1");
                    var caseof = t.getUint8(1);
                    var plId = t.getUint32(2, true);
                    var o = t.getUint32(6, true);
                    if (!(this.isChatUserMuted(plId) || (0 !== o && o !== this.playerID && plId !== this.playerID))) {
                        for (var msg = "", n = 10; n < t.byteLength; n += 2) {
                            var r = t.getUint16(n, true);
                            if (0 === r) break;
                            msg += String.fromCharCode(r);
                        }
                        var pattern = /.*s[^a-z]*e[^a-z]*n[^a-z]*p[^a-z]*a.*/i;
                        var pattern2 = /.*m[^a-z]*i[^a-z]*s[^a-z]*t[^a-z]*i.*/i;
                        var pattern3 = "𝕊𝕖𝕟𝕡𝕒.𝕚𝕠";
                        if (!pattern.test(msg) && !pattern2.test(msg) && !msg.includes(pattern3)) {
                            if (legendmod.integrity || !LM.chatableServer) {
                                this.displayChatMessage(time, caseof, plId, msg);
                            } else if (!legendmod.integrity && $("#clantag").val() !== "") {
                                this.displayChatMessage(time, caseof, plId, msg);
                            }
                        } else {
                        }
                    }
                }
            },
            sendChatMessage(type, message) {
                if (
                    !(
                        Date.now() - this.lastMessageSentTime < 500 ||
                        0 === message.length ||
                        0 === ogarcopythelb.nick.length
                    ) &&
                    this.isSocketOpen()
                ) {
                    message = ogarcopythelb.nick + ": " + message;
                    var view = this.createView(10 + 2 * message.length);
                    view.setUint8(0, 100),
                        view.setUint8(1, type),
                        view.setUint32(2, this.playerID, true),
                        view.setUint32(6, 0, true);
                    for (var length = 0; length < message.length; length++)
                        view.setUint16(10 + 2 * length, message.charCodeAt(length), true);
                    this.sendBuffer(view), (this.lastMessageSentTime = Date.now());
                }
            },
            prepareCommand(command) {
                return command.replace("%currentSector%", this.currentSector);
            },
            sendCommand(command) {
                var prepareCommand = this.prepareCommand(chatCommand["comm" + command]);
                this.sendChatMessage(102, prepareCommand);
                if (!LM.integrity && $("#clantag").val() === "") {
                    var view = application.createView(4 + 2 * prepareCommand.length);
                    view.setUint8(0, 99);
                    view.setUint8(1, 0);
                    var length = 0;
                    for (; length <= prepareCommand.length + 1; length++)
                        view.setUint16(2 + length, prepareCommand.charCodeAt(length), true);
                    view.setUint8(length, 0);
                    legendmod.sendMessage(view);
                }
            },
            addChatUser(id, name) {
                this.chatUsers[id] = name;
            },
            getChatUserNick(id) {
                if (this.chatUsers.hasOwnProperty(id)) {
                    return this.chatUsers[id];
                }
                return "";
            },
            muteChatUser(id) {
                if (id && !this.isChatUserMuted(id)) {
                    var User = this.getChatUserNick(id);
                    this.chatMutedUsers[id] = User;
                    this.chatMutedUserIDs.push(id);
                    toastr.error(
                        textLanguage.userMuted.replace("%user%", "<strong>" + this.escapeHTML(User) + "</strong>") +
                            ' <button data-user-id="' +
                            id +
                            '" class="btn btn-xs btn-green btn-unmute-user">' +
                            textLanguage.unmute +
                            "</button>"
                    );
                }
            },
            unmuteChatUser(id) {
                if (id) {
                    var User = this.chatMutedUserIDs.indexOf(id);
                    if (-1 != User) {
                        this.chatMutedUserIDs.splice(User, 1);
                        toastr.info(
                            textLanguage.userUnmuted.replace(
                                "%user%",
                                "<strong>" + this.escapeHTML(this.chatMutedUser[id]) + "</strong>"
                            )
                        );
                        delete this.chatMutedUser[id];
                    }
                }
            },
            isChatUserMuted(id) {
                if (this.chatMutedUserIDs.indexOf(id) !== -1) {
                    return true;
                }
                return false;
            },
            parseMessage(string) {
                var isImage =
                    /\[img\](https?:\/\/i\.(?:imgur|hizliresim)\.com\/\w{6,8}\.(?:jpg|jpeg|png|gif)\??\d*)\[\/img\]/i;
                if (isImage.test(string))
                    return defaultmapsettings.showChatImages
                        ? '<img src="' +
                              string.match(isImage)[1].replace("http:", "https:") +
                              '" style="width:100%;border:none;">'
                        : "";
                var url = /\[yt\]([\w-]{11})\[\/yt\]/i;
                if (url.test(string))
                    return defaultmapsettings.showChatVideos
                        ? '<iframe type="text/html" width="100%" height="auto" src="https://www.youtube.com/embed/' +
                              string.match(url)[1] +
                              '?autoplay=1&amp;vq=tiny" frameborder="0" />'
                        : "";
                let escapedHtml = this.escapeHTML(string);
                if (defaultmapsettings.chatEmoticons) {
                    escapedHtml = this.parseEmoticons(escapedHtml);
                }
                return escapedHtml;
            },
            parseEmoticons(string) {
                return String(string)
                    .replace(/\&lt\;3/g, "<3")
                    .replace(
                        /(O\:\)|3\:\)|8\=\)|\:\)|\;\)|\=\)|\:D|X\-D|\=D|\:\(|\;\(|\:P|\;P|\:\*|\$\)|\<3|\:o|\(\:\||\:\||\:\\|\:\@|\|\-\)|\^\_\^|\-\_\-|\$\_\$|\(poop\)|\(fuck\)|\(clap\)|\(ok\)|\(victory\)|\(y\)|\(n\)|\(angry\)|\(clown\)|\(crazy\)|\(devil\)|\(devil2\)|\(fb\)|\(google\)|\(ghost\)|\(heel\)|\(kiss\)|\(lipstick\)|\(rage\)|\(teacher\)|\(together\)|\(toothy\)|\(evil\)|\(baby\)|\(wow\))/g,
                        function (string) {
                            return (
                                '<img src="https://www.legendmod.ml/banners/emoticons/' +
                                emoticonicons[string] +
                                '" alt="' +
                                string +
                                '" class="emoticon">'
                            );
                        }
                    );
            },
            displayChatMessage(time, caseof, plId, msg) {
                var mcolor = "";
                if (0 !== msg.length) {
                    var a = msg.split(": ", 1).toString();
                    n = this.parseMessage(msg.replace(a + ": ", ""));
                    if (defaultmapsettings.coloredNicks) {
                        if (legendmod.cellcolors[a]) {
                            mcolor = legendmod.cellcolors[a];
                        } else {
                            application.teamPlayers.forEach((found) => {
                                if (found.nick === a) {
                                    mcolor = found.color;
                                }
                            });
                        }
                    }
                    if (!(0 === a.length || fancyCount2(a) > 15 || 0 === n.length)) {
                        var r = "";
                        if (
                            (0 != plId &&
                                plId != this.playerID &&
                                (this.addChatUser(plId, a),
                                (r =
                                    '<a href="#" data-user-id="' +
                                    plId +
                                    '" class="mute-user ogicon-user-minus"></a> ')),
                            (a = this.escapeHTML(a)),
                            101 === caseof)
                        ) {
                            if (defaultmapsettings.showChatBox)
                                return (
                                    $("#chat-box").append(
                                        '<div class="message"><span class="message-time">[' +
                                            time +
                                            "] </span>" +
                                            r +
                                            '<span class="message-nick" style = "color:' +
                                            mcolor +
                                            '">' +
                                            a +
                                            ': </span><span class="message-text">' +
                                            n +
                                            "</span></div>"
                                    ),
                                    $("#chat-box").perfectScrollbar("update"),
                                    $("#chat-box").animate(
                                        {
                                            scrollTop: $("#chat-box").prop("scrollHeight")
                                        },
                                        500
                                    ),
                                    void (defaultmapsettings.chatSounds && this.playSound(this.messageSound))
                                );
                            defaultmapsettings.hideChat ||
                                (toastr.success(
                                    '<span class="message-nick" style = "color:' +
                                        mcolor +
                                        '">' +
                                        a +
                                        ': </span><span class="message-text">' +
                                        n +
                                        "</span>" +
                                        r
                                ),
                                defaultmapsettings.chatSounds && this.playSound(this.messageSound)),
                                this.chatHistory.push({
                                    nick: a,
                                    message: n,
                                    time: Date.now()
                                }),
                                this.chatHistory.length > window.chatLimit && this.chatHistory.shift();
                        } else if (102 === caseof) {
                            if (defaultmapsettings.showChatBox)
                                return (
                                    $("#chat-box").append(
                                        '<div class="message command"><span class="command-time">[' +
                                            time +
                                            "] </span>" +
                                            r +
                                            '<span class="command-nick" style = "color:' +
                                            mcolor +
                                            '">' +
                                            a +
                                            ': </span><span class="command-text">' +
                                            n +
                                            "</span></div>"
                                    ),
                                    $("#chat-box").perfectScrollbar("update"),
                                    $("#chat-box").animate(
                                        {
                                            scrollTop: $("#chat-box").prop("scrollHeight")
                                        },
                                        500
                                    ),
                                    void (defaultmapsettings.chatSounds && this.playSound(this.commandSound))
                                );
                            defaultmapsettings.hideChat ||
                                (toastr.warning(
                                    '<span class="command-nick" style = "color:' +
                                        mcolor +
                                        '">' +
                                        a +
                                        ': </span><span class="command-text">' +
                                        n +
                                        "</span>" +
                                        r
                                ),
                                defaultmapsettings.chatSounds && this.playSound(this.commandSound)),
                                this.commandHistory.push({
                                    nick: a,
                                    message: n,
                                    time: Date.now()
                                }),
                                this.commandHistory.length > 15 && this.commandHistory.shift();
                        } else $("#messages").append(msg);
                    }
                }
            },
            displayUserList(users, activeUser, html, isMute, o) {
                var text = "";
                if (Object.keys(users).length) {
                    for (var user in ((text += '<ol class="user-list">'), users))
                        users.hasOwnProperty(user) &&
                            (text +=
                                "<li><strong>" +
                                this.escapeHTML(users[user]) +
                                '</strong> <button data-user-id="' +
                                user +
                                '" class="btn btn-xs ' +
                                html +
                                '">' +
                                isMute +
                                "</button></li>");
                    text += "</ol>";
                } else text += textLanguage.none;
                toastr[o](text, activeUser, {
                    closeButton: true,
                    tapToDismiss: false
                });
            },
            displayChatActiveUsers() {
                this.displayUserList(
                    this.chatUsers,
                    textLanguage.activeUsers,
                    "btn-red btn-mute-user",
                    textLanguage.mute,
                    "info"
                );
            },
            displayChatMutedUsers() {
                this.displayUserList(
                    this.chatMutedUsers,
                    textLanguage.mutedUsers,
                    "btn-green btn-unmute-user",
                    textLanguage.unmute,
                    "error"
                );
            },
            preloadChatSounds() {
                this.setMessageSound();
                this.setCommandSound();
                this.setvirusSound();
            },
            setChatSoundsBtn() {
                if (defaultmapsettings.chatSounds) {
                    $(".chat-sound-notifications").removeClass("ogicon-volume-mute2").addClass("ogicon-volume-high");
                } else {
                    $(".chat-sound-notifications").removeClass("ogicon-volume-high").addClass("ogicon-volume-mute2");
                }
            },
            setMessageSound() {
                this.messageSound = this.setSound(defaultmapsettings.messageSound);
            },
            setCommandSound() {
                this.commandSound = this.setSound(defaultmapsettings.commandSound);
            },
            setvirusSound() {
                this.virusSoundurl = this.setSound(defaultmapsettings.virusSoundurl);
            },
            setSound(audio) {
                if (!audio) {
                    return null;
                }
                return new Audio(audio);
            },
            playSound(audio) {
                if (audio && audio.play) {
                    audio.pause();
                    audio.currentTime = 0;
                    var nopromise = {
                        catch: new Function()
                    };
                    (audio.play() || nopromise).catch(function () {});
                }
            },
            setFBIDs() {
                this.FacebookIDs = defaultmapsettings.FacebookIDs;
                return this.FacebookIDs;
            },
            setDebug() {
                if (defaultmapsettings.debug) {
                    defaultmapsettings.debug = false;
                } else {
                    defaultmapsettings.debug = true;
                }
            },
            setFullSpectator() {
                if (window.fullSpectator) {
                    window.fullSpectator = false;
                    LM.flushSpecsData();
                } else {
                    window.fullSpectator = true;
                    LM.addSpect();
                }
            },
            setIngameSpectator() {
                if (window.ingameSpectator) {
                    window.ingameSpectator = false;
                    LM.flushSpecsData();
                } else {
                    window.ingameSpectator = true;
                    LM.addSpect();
                }
            },
            setTargeting() {
                if (this.targetID) {
                    this.targeting = !this.targeting;
                    ogario.targeting = this.targeting;
                    this.setTargetingInfo();
                }
            },
            setTargetingInfo() {
                if (this.targeting) {
                    $("#set-targeting").addClass("active");
                    $("#target-status").show();
                    if (this.targetStatus != 2) {
                        $("#target-summary").show();
                    }
                } else {
                    $("#set-targeting").removeClass("active");
                    $("#target-summary, #target-status").hide();
                }
            },
            cancelTargeting() {
                this.setTargetStatus(0);
            },
            setPrivateMiniMap() {
                if (!this.targetID) {
                    return;
                }
                this.privateMiniMap = !this.privateMiniMap;
                if (this.privateMiniMap) {
                    $("#set-private-minimap").addClass("active");
                } else {
                    $("#set-private-minimap").removeClass("active");
                }
            },
            setTarget(id) {
                const userId = this.checkPlayerID(id);
                if (userId !== null) {
                    const teamPlayer = this.teamPlayers[userId];
                    this.targetID = teamPlayer.id;
                    this.updateTarget(
                        teamPlayer.nick,
                        teamPlayer.skinURL,
                        teamPlayer.x,
                        teamPlayer.y,
                        teamPlayer.mass,
                        teamPlayer.color
                    );
                    if (!teamPlayer.alive) {
                        this.setTargetStatus(2);
                        return;
                    }
                    this.setTargetStatus(1);
                } else {
                    this.setTargetStatus(0);
                }
            },
            setTargetStatus(type) {
                switch (type) {
                    case 0:
                        this.targetStatus = 0;
                        this.targetID = 0;
                        this.targetNick = "";
                        this.targetSkinURL = "";
                        this.targeting = false;
                        ogario.targeting = false;
                        this.privateMiniMap = false;
                        $("#target-skin, #target-nick, #target-summary").hide();
                        $("#target-hud").hide();
                        $("#target-status").show().text(textLanguage.targetNotSet);
                        $("#target-panel-hud a").removeClass("active");
                        break;
                    case 1:
                        this.targetStatus = 1;
                        if (!this.targeting) {
                            this.targeting = true;
                            ogario.targeting = true;
                            $("#target-hud").show();
                            this.setTargetingInfo();
                        }
                        $("#target-skin, #target-nick, #target-status, #target-summary").show();
                        break;
                    case 2:
                        this.targetStatus = 2;
                        $("#target-summary").hide();
                        $("#target-hud").show();
                        $("#target-status")
                            .show()
                            .text("[" + Languageletter369 + "]");
                        ogario.resetTargetPosition();
                }
            },
            changeTarget() {
                var targetId = this.checkPlayerID(this.targetID);
                for (target = null, length = 0; length < this.teamPlayers.length; length++)
                    if (this.teamPlayers[length].alive) {
                        if (null === targetId) {
                            targetId = length;
                            break;
                        }
                        if (length < targetId && null === target) target = length;
                        else if (length > targetId) {
                            target = length;
                            break;
                        }
                    }
                if (target !== null) {
                    targetId = target;
                }
                if (targetId !== null) {
                    this.setTarget(this.teamPlayers[targetId].id);
                } else {
                    this.setTargetStatus(0);
                }
            },
            writeVarint(value) {
                let bytes = [];
                while (value > 127) {
                    bytes.push((value & 127) | 128);
                    value >>>= 7;
                }
                bytes.push(value);
                return bytes;
            },
            generateStrictFooter(name, colorHex) {
                const colorInt = parseInt(colorHex.replace(/^#/, ""), 16) || 14703104;
                const timestamp = 1766099274;
                const safeName = name.replace(/[^\x20-\x7E]/g, "").substring(0, 15) || "test";
                const xml =
                    '<?xml version="1.0" encoding="UTF-8"?>\n' +
                    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
                    '<plist version="1.0">\n' +
                    "<dict>\n" +
                    "\t<key>name</key>\n" +
                    "\t<string>" +
                    safeName +
                    "</string>\n" +
                    "\t<key>color</key>\n" +
                    "\t<integer>" +
                    colorInt +
                    "</integer>\n" +
                    "\t<key>indexedSubscriptions</key>\n" +
                    "\t<array/>\n" +
                    "\t<key>creationDate</key>\n" +
                    "\t<integer>" +
                    timestamp +
                    "</integer>\n" +
                    "</dict>\n" +
                    "</plist>";
                let xmlBytes = [];
                for (let i = 0; i < xml.length; i++) {
                    xmlBytes.push(xml.charCodeAt(i) & 0xff);
                }
                const xmlLenVarint = this.writeVarint(xmlBytes.length);
                let footerField = [18];
                footerField.push(...xmlLenVarint);
                footerField.push(...xmlBytes);
                return footerField;
            },
            uploadCustomSkin(imageUint8Array, skinName, skinColorHex) {
                console.log(
                    "[LM] Upload Started. Name: " + skinName + " Image Size: " + imageUint8Array.length + " bytes"
                );
                if (imageUint8Array.length > 102400) {
                    toastr.error("<b>[STRICT]:</b> Image is over 100KB! Disconnect risk too high.");
                    return;
                }
                const xmlPart = this.generateStrictFooter(skinName, skinColorHex);
                const imageLenVarint = this.writeVarint(imageUint8Array.length);
                const imagePart = [10];
                imagePart.push(...imageLenVarint);
                const skinObjContentSize = imagePart.length + imageUint8Array.length + xmlPart.length;
                const skinObjLenVarint = this.writeVarint(skinObjContentSize);
                const totalPayloadSize = 3 + 2 + skinObjLenVarint.length + skinObjContentSize;
                const totalPayloadVarint = this.writeVarint(totalPayloadSize);
                let packet = [];
                packet.push(8, 1, 18);
                packet.push(...totalPayloadVarint);
                packet.push(8, 150, 1);
                packet.push(178, 9);
                packet.push(...skinObjLenVarint);
                packet.push(...imagePart);
                for (let i = 0; i < imageUint8Array.length; i++) {
                    packet.push(imageUint8Array[i]);
                }
                packet.push(...xmlPart);
                if (window.core && window.core.proxyMobileData) {
                    window.core.proxyMobileData(packet);
                    console.log("%c[LM] SUCCESS: Sent " + packet.length + " bytes to 102 Proxy.", "color: #00FF00;");
                    toastr.success("<b>[SERVER]:</b> Skin Data Uploaded! Account Deduct: 90 DNA.");
                } else {
                    console.error("Mod internal error: proxyMobileData missing.");
                }
            },
            setupSkinUploadInterface() {
                if ($("#custom-skin-uploader").length === 0) {
                    const panelHTML = `
                    <div id="custom-skin-uploader" class="agario-panel agario-side-panel" style="display:none; padding: 15px; width: 350px; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 10000; border-radius: 8px; background-color: #00243e; border: 2px solid #01d9cc;">
                        <div class="clearfix" style="margin-bottom: 10px;">
                            <div id="close-custom-skin" style="float: right; cursor: pointer; font-weight: bold; color: #fff;">✕</div>
                            <center><h5 class="menu-main-color" style="margin: 0; font-size: 16px;">Custom Skin Uploader</h5></center>
                        </div>
                        <div style="display: flex; gap: 5px; margin-bottom: 15px;">
                            <input id="legendSkinName" class="form-control" placeholder="Skin Name" style="width: 70%;" maxlength="15">
                            <div class="input-group color-picker" style="width: 30%;">
                                <input id="legendSkinColor" type="hidden" value="#FFFF00">
                                <span class="input-group-addon" style="cursor:pointer;"><i style="background-color: #FFFF00;"></i></span>
                            </div>
                        </div>
                        <div style="text-align: center; margin-bottom: 15px;">
                            <canvas id="legendCanvas" width="512" height="512" style="width: 150px; height: 150px; border-radius: 50%; border: 3px solid #333; background-color: #000;"></canvas>
                        </div>
                        <label for="legendUploadInput" class="btn btn-primary btn-block" style="margin-bottom: 10px;">📂 Choose Image</label>
                        <input type="file" id="legendUploadInput" accept="image/*" style="display:none;" />
                        <button id="legendSaveBtn" class="btn btn-success btn-block" disabled>Upload & Buy (90 DNA)</button>
                        <div id="legendStatus" style="font-size: 11px; margin-top: 5px; color: #aaa; text-align: center;">Ready</div>
                    </div>`;
                    $("body").append(panelHTML);
                    $("#custom-skin-uploader .color-picker")
                        .colorpicker({ format: "hex" })
                        .on("changeColor.colorpicker", function (e) {
                            $("#legendSkinColor").val(e.color.toHex());
                            $("#legendCanvas").css("border-color", e.color.toHex());
                        });
                }
                const panel = $("#custom-skin-uploader");
                const saveBtn = $("#legendSaveBtn");
                const status = $("#legendStatus");
                const app = this;
                let processedBuffer = null;
                const processAndFormat = (src) => {
                    const img = new Image();
                    img.crossOrigin = "Anonymous";
                    img.onload = () => {
                        const canvas = document.getElementById("legendCanvas");
                        const ctx = canvas.getContext("2d");
                        ctx.clearRect(0, 0, 512, 512);
                        ctx.drawImage(img, 0, 0, 512, 512);
                        canvas.toBlob((blob) => {
                            const reader = new FileReader();
                            reader.onload = () => {
                                processedBuffer = new Uint8Array(reader.result);
                                const kb = (processedBuffer.length / 1024).toFixed(1);
                                if (processedBuffer.length > 102400) {
                                    status.text("Too Big: " + kb + "KB (Limit 100KB)").css("color", "red");
                                    saveBtn.prop("disabled", true).css("opacity", 0.5);
                                } else {
                                    status.text("PNG Ready: " + kb + "KB").css("color", "#0f0");
                                    saveBtn.prop("disabled", false).css({ opacity: 1, cursor: "pointer" });
                                }
                            };
                            reader.readAsArrayBuffer(blob);
                        }, "image/png");
                    };
                    img.src = src;
                };
                saveBtn.off("click").on("click", () => {
                    const name = $("#legendSkinName").val() || "test";
                    const color = $("#legendSkinColor").val() || "#FFFF00";
                    if (processedBuffer) {
                        app.uploadCustomSkin(processedBuffer, name, color);
                    }
                });
                $("#legendUploadInput").on("change", (e) => {
                    const file = e.target.files[0];
                    if (file) processAndFormat(URL.createObjectURL(file));
                });
                $(".quick-custom-skin").on("click", (e) => {
                    e.preventDefault();
                    panel.fadeIn(200);
                    const currentUrl = $("#skin").val();
                    if (currentUrl && currentUrl.length > 5) processAndFormat(currentUrl);
                });
                $("#close-custom-skin").on("click", () => panel.fadeOut(200));
            },
            init() {
                this.loadSettings();
                this.loadProfiles();
                this.setLang();
                this.setMenu();
                this.setUI();
                this.setupSkinUploadInterface();
                if (Settings) {
                    Settings.setTheme();
                    Settings.setChatPosition();
                }
                this.setShowQuickMenu();
                this.setShowSkinsPanel();
                this.setProfile();
                this.setMainButtons();
                this.setStreamMode();
                this.setHideSkinUrl();
                this.setMiniMap();
                this.setAutoResp();
                this.setDisableChat();
                this.setShowChatBox();
                this.setTop5();
                this.setTargetingHUD();
                this.setQuest();
                this.displayTime();
                this.setCenteredLb();
                this.setVanillaSkins();
                this.setFpsAtTop();
                this.setTweenMaxEffect();
                this.displayStats();
                this.setBlockPopups();
                this.preloadChatSounds();
                this.setChatSoundsBtn();
                this.setFBIDs();
                if (defaultmapsettings.multiBoxShadow) {
                    this.setProfileboxShadow();
                }
                var app = this;
                setInterval(function () {
                    app.drawMiniMap();
                }, 33);
                setInterval(function () {
                    if (typeof repeatSendingSpecialSkins === "function") {
                        repeatSendingSpecialSkins();
                    }
                }, 10000);
                setInterval(function () {
                    app.updateTeamPlayers();
                }, this.updateInterval);
            }
        });
        function irenderfromagario() {
            (this.txt = ""),
                (this.txtCanvas = null),
                (this.txtCtx = null),
                (this.color = "#FFFFFF"),
                (this.stroke = false),
                (this.strokeWidth = 2),
                (this.strokeColor = "#000000"),
                (this.font = "700 16px Ubuntu"),
                (this.fontFamily = "Ubuntu"),
                (this.fontWeight = 700),
                (this.fontSize = 16),
                (this.margin = 3),
                (this.scale = 1),
                (this.quality = 1),
                (this.measuredWidth = 0),
                (this.redraw = false),
                (this.remeasure = false),
                (this.setTxt = function (ogariosettxtsetter) {
                    if (this.txt !== ogariosettxtsetter) {
                        this.txt = ogariosettxtsetter;
                        this.redraw = true;
                        this.remeasure = true;
                    }
                }),
                (this.setColor = function (ogariocolorsetter) {
                    this.color !== ogariocolorsetter && ((this.color = ogariocolorsetter), (this.redraw = true));
                }),
                (this.setStroke = function (ogariostrokesetter) {
                    this.stroke !== ogariostrokesetter && ((this.stroke = ogariostrokesetter), (this.redraw = true));
                }),
                (this.setStrokeWidth = function (ogariostrokewidthsetter) {
                    this.stroke &&
                        this.strokeWidth !== ogariostrokewidthsetter &&
                        ((this.strokeWidth = ogariostrokewidthsetter), (this.redraw = true), (this.remeasure = true));
                }),
                (this.setStrokeColor = function (ogariostrokecolorsetter) {
                    this.stroke &&
                        this.strokeColor !== ogariostrokecolorsetter &&
                        ((this.strokeColor = ogariostrokecolorsetter), (this.redraw = true));
                }),
                (this.setFont = function () {
                    this.font = this.fontWeight + " " + this.fontSize + "px " + this.fontFamily;
                }),
                (this.setFontFamily = function (ogariofontfamilysetter) {
                    if (this.fontFamily !== ogariofontfamilysetter) {
                        this.fontFamily = ogariofontfamilysetter;
                        this.setFont();
                        this.redraw = true;
                        this.remeasure = true;
                    }
                }),
                (this.setFontWeight = function (ogariofontweightsetter) {
                    if (this.fontWeight !== ogariofontweightsetter) {
                        this.fontWeight = ogariofontweightsetter;
                        this.setFont();
                        this.redraw = true;
                        this.remeasure = true;
                    }
                }),
                (this.setFontSize = function (ogariofontsizesetter) {
                    if (this.fontSize !== ogariofontsizesetter) {
                        this.fontSize = ogariofontsizesetter;
                        this.margin = ~~(0.2 * ogariofontsizesetter);
                        this.setFont();
                        this.redraw = true;
                    }
                }),
                (this.setScale = function (ogarioscalesetter) {
                    if (this.scale !== ogarioscalesetter) {
                        this.scale = ogarioscalesetter;
                        this.redraw = true;
                    }
                }),
                (this.createCanvas = function () {
                    this.txtCanvas ||
                        ((this.txtCanvas = document.createElement("canvas")),
                        (this.txtCtx = this.txtCanvas.getContext("2d")),
                        (this.txtCtx.ogarioCtx = true));
                }),
                (this.setDrawing = function (
                    ogarsetDrawinglabel1,
                    ogarsetDrawinglabel2,
                    ogarsetDrawinglabel3,
                    ogarsetDrawinglabel4,
                    ogarsetDrawinglabel5,
                    ogarsetDrawinglabel6
                ) {
                    this.setColor(ogarsetDrawinglabel1);
                    this.setFontFamily(ogarsetDrawinglabel2);
                    this.setFontWeight(ogarsetDrawinglabel3);
                    this.setStroke(ogarsetDrawinglabel4);
                    this.setStrokeWidth(ogarsetDrawinglabel5);
                    this.setStrokeColor(ogarsetDrawinglabel6);
                }),
                (this.measureWidth = function () {
                    return (
                        this.remeasure &&
                            ((this.txtCtx.font = this.fontWeight + " 10px " + this.fontFamily),
                            (this.measuredWidth = this.txtCtx.measureText(this.txt).width),
                            (this.remeasure = false)),
                        ~~((this.fontSize / 10) * this.measuredWidth) + 2 * this.strokeWidth
                    );
                }),
                (this.measureWidthCustom = function (customTxt) {
                    return (
                        customTxt &&
                            this.remeasure &&
                            ((this.txtCtx.font = this.fontWeight + " 10px " + this.fontFamily),
                            (this.measuredWidth = this.txtCtx.measureText(customTxt).width),
                            (this.remeasure = false)),
                        ~~((this.fontSize / 10) * this.measuredWidth) + 2 * this.strokeWidth
                    );
                }),
                (this.drawTxt = function (customTxt) {
                    return (
                        this.createCanvas(),
                        this.redraw &&
                            ((this.redraw = false),
                            (this.txtCanvas.width = this.measureWidthCustom(customTxt)),
                            (this.txtCanvas.width = this.measureWidth()),
                            (this.txtCanvas.height = this.fontSize + this.margin * 2),
                            (this.txtCtx.font = this.font),
                            (this.txtCtx.globalAlpha = 1),
                            (this.txtCtx.lineWidth = this.strokeWidth),
                            (this.txtCtx.strokeStyle = this.strokeColor),
                            (this.txtCtx.fillStyle = this.color),
                            customTxt &&
                                this.stroke &&
                                this.txtCtx.strokeText(
                                    customTxt,
                                    this.strokeWidth,
                                    ~~(this.fontSize - this.margin * 0.5)
                                ),
                            !customTxt &&
                                this.stroke &&
                                this.txtCtx.strokeText(
                                    this.txt,
                                    this.strokeWidth,
                                    ~~(this.fontSize + this.margin * 0.5)
                                ),
                            customTxt &&
                                this.txtCtx.fillText(
                                    customTxt,
                                    this.strokeWidth,
                                    ~~(this.fontSize - this.margin * 0.5)
                                ),
                            !customTxt &&
                                this.txtCtx.fillText(
                                    this.txt,
                                    this.strokeWidth,
                                    ~~(this.fontSize + this.margin * 0.5)
                                )),
                        this.txtCanvas
                    );
                });
        }
        function ogarbasicassembly(id, e, s, size, color, isFood, isVirus, isPlayer, shortMass, virusMassShots) {
            this.points = [];
            this.pointsVel = [];
            this.maxPointRad = 0;
            this.oldAlpha = 0;
            this.id = id;
            this.x = e;
            this.y = s;
            this.targetX = e;
            this.targetY = s;
            this.color = color;
            this.oppColor = null;
            this.size = size;
            this.targetSize = size;
            this.alpha = 1;
            this.nick = "";
            this.targetNick = "";
            this.nickCanvas = null;
            this.mass = 0;
            this.lastMass = 0;
            this.kMass = 0;
            this.massCanvas = null;
            this.mergeCanvas = null;
            this.chatCanvas = null;
            this.massTxt = "";
            this.margin = 0;
            this.scale = 1;
            this.nickScale = 1;
            this.massScale = 1;
            this.virMassScale = 3;
            this.strokeScale = 1;
            this.fontSize = 26;
            this.nickSize = 26;
            this.lastNickSize = 0;
            this.massSize = 26;
            this.virMassSize = 26;
            this.nickStrokeSize = 3;
            this.massStrokeSize = 3;
            this.isFood = isFood;
            this.isVirus = isVirus;
            this.isPlayerCell = isPlayer;
            this.shortMass = shortMass;
            this.virMassShots = virusMassShots;
            this.rescale = false;
            this.redrawNick = true;
            this.redrawMass = true;
            this.redrawMerge = true;
            this.redrawChat = true;
            this.optimizedNames = false;
            this.optimizedMass = false;
            this.strokeNick = false;
            this.strokeMass = false;
            this.removed = false;
            this.redrawed = 0;
            this.time = 0;
            this.skin = null;
            this.pi2 = 2 * Math.PI;
            this.virusColor = null;
            this.virusStroke = null;
            this.updateNumPoints = function () {
                var numPoints = (this.size * drawRender.scale) | 0;
                numPoints = Math.max(numPoints, 5);
                numPoints = Math.min(numPoints, 120);
                if (this.isVirus) numPoints = 100;
                while (this.points.length > numPoints) {
                    var i = (Math.random() * this.points.length) | 0;
                    this.points.splice(i, 1);
                    this.pointsVel.splice(i, 1);
                }
                if (this.points.length === 0 && numPoints != 0) {
                    this.points.push({
                        x: this.x,
                        y: this.y,
                        rl: this.size,
                        parent: this
                    });
                    this.pointsVel.push(Math.random() - 0.5);
                }
                while (this.points.length < numPoints) {
                    var i = (Math.random() * this.points.length) | 0;
                    var point = this.points[i];
                    var vel = this.pointsVel[i];
                    this.points.splice(i, 0, {
                        x: point.x,
                        y: point.y,
                        rl: point.rl,
                        parent: this
                    });
                    this.pointsVel.splice(i, 0, vel);
                }
            };
            this.sqDist = function (a, b) {
                return (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
            };
            this.movePoints = function () {
                var pointsVel = this.pointsVel.slice();
                var len = this.points.length;
                for (var i = 0; i < len; ++i) {
                    var prevVel = pointsVel[(i - 1 + len) % len];
                    var nextVel = pointsVel[(i + 1) % len];
                    var newVel = (this.pointsVel[i] + Math.random() - 0.5) * 0.7;
                    newVel = Math.max(Math.min(newVel, 10), -10);
                    this.pointsVel[i] = (prevVel + nextVel + 8 * newVel) / 10;
                }
                this.maxPointRad = 0;
                for (var i = 0; i < len; ++i) {
                    var curP = this.points[i];
                    var curRl = curP.rl;
                    var prevRl = this.points[(i - 1 + len) % len].rl;
                    var nextRl = this.points[(i + 1) % len].rl;
                    var self = this;
                    var affected;
                    if (LM.quadtree) {
                        affected = LM.quadtree.some(
                            {
                                x: curP.x - 5,
                                y: curP.y - 5,
                                w: 10,
                                h: 10
                            },
                            function (item) {
                                return item.parent != self && this.sqDist(item, curP) <= 25;
                            }.bind(this)
                        );
                    }
                    if (affected) {
                        this.pointsVel[i] = Math.min(this.pointsVel[i], 0);
                        this.pointsVel[i] -= 1;
                    }
                    curRl += this.pointsVel[i];
                    curRl = Math.max(curRl, 0);
                    curRl = (9 * curRl + this.size) / 10;
                    curP.rl = (prevRl + this.size + 8 * curRl) / 10;
                    var angle = (2 * Math.PI * i) / len;
                    var rl = curP.rl;
                    if (rl > this.maxPointRad) this.maxPointRad = rl;
                    if (this.isVirus && i % 2 === 0) {
                        rl += 5;
                    }
                    curP.x = this.x + Math.cos(angle) * rl;
                    curP.y = this.y + Math.sin(angle) * rl;
                }
            };
            this.update = function (x, y, mass, isVirus, isPlayer, nick) {
                this.x = x;
                this.y = y;
                this.isVirus = isVirus;
                this.isPlayerCell = isPlayer;
                this.setMass(mass);
                this.setNick(nick);
            };
            this.removeCell = function () {
                this.removed = true;
                var cells = LM.cells.indexOf(this);
                if (cells !== -1) {
                    LM.cells.splice(cells, 1);
                    if (defaultmapsettings.virusesRange) {
                        cells = LM.viruses.indexOf(this);
                        if (cells !== -1) {
                            LM.viruses.splice(cells, 1);
                        }
                    }
                } else {
                    cells = LM.food.indexOf(this);
                    if (cells !== -1) {
                        LM.food.splice(cells, 1);
                    }
                }
                cells = LM.foodMulti.indexOf(this);
                if (cells !== -1) {
                    LM.foodMulti.splice(cells, 1);
                }
                cells = LM.playerCells.indexOf(this);
                if (cells !== -1) {
                    LM.removePlayerCell = true;
                    LM.playerCells.splice(cells, 1);
                    cells = LM.playerCellIDs.indexOf(this.id);
                    if (cells !== -1) {
                        LM.playerCellIDs.splice(cells, 1);
                    }
                }
                if (this.redrawed) {
                    LM.removedCells.push(this);
                }
                delete LM.indexedCells[this.id];
            };
            this.moveCell = function () {
                var time = LM.time - this.time;
                var delay = time / defaultmapsettings.animation;
                if (delay < 0) {
                    delay = 0;
                } else if (delay > 1) {
                    delay = 1;
                }
                this.x += (this.targetX - this.x) * delay;
                this.y += (this.targetY - this.y) * delay;
                if (!defaultmapsettings.suckAnimation) {
                    this.size += (this.targetSize - this.size) * delay;
                } else {
                    this.size += (this.targetSize - this.size) * (time / 800);
                    if (this.size < 0) this.size = 0;
                }
                this.alpha = delay;
                if (!this.removed) {
                    this.time = LM.time;
                    return;
                }
                if (delay === 1) {
                    var removedCells = LM.removedCells.indexOf(this);
                    if (removedCells !== -1) {
                        LM.removedCells.splice(removedCells, 1);
                    }
                }
            };
            this.isInView = function () {
                return (
                    !(this.id <= 0) &&
                    !(
                        this.x + this.size + 40 < LM.viewX - LM.canvasWidth / 2 / LM.scale ||
                        this.y + this.size + 40 < LM.viewY - LM.canvasHeight / 2 / LM.scale ||
                        this.x - this.size - 40 > LM.viewX + LM.canvasWidth / 2 / LM.scale ||
                        this.y - this.size - 40 > LM.viewY + LM.canvasHeight / 2 / LM.scale
                    )
                );
            };
            this.isInV = function () {
                if (
                    this.x + this.size < LM.camMinX ||
                    this.y + this.size < LM.camMinY ||
                    this.x - this.size > LM.camMaxX ||
                    this.y - this.size > LM.camMaxY
                ) {
                    return false;
                }
                return true;
            };
            this.setMass = function (mass) {
                this.size = mass;
                if (mass <= 40) {
                    return false;
                }
                if (!this.massCanvas) {
                    this.massCanvas = new irenderfromagario();
                    return false;
                }
                if (!window.legendmod5.optimizedMass && window.ExternalScripts && !this.mergeCanvas) {
                    this.mergeCanvas = new irenderfromagario();
                    return false;
                }
                if (!this.chatCanvas) {
                    this.chatCanvas = new irenderfromagario();
                    return false;
                }
                this.mass = ~~((mass * mass) / 100);
                this.redrawMass = true;
                if (this.isVirus) {
                    if (this.mass <= 200) {
                        this.virusColor = defaultSettings.virusColor;
                        this.virusStroke = defaultSettings.virusStrokeColor;
                    } else if (this.mass > 220) {
                        this.virusColor = defaultSettings.mVirusColor;
                        this.virusStroke = defaultSettings.mVirusStrokeColor;
                    }
                    if (this.virMassShots) {
                        this.mass = ~~((200 - this.mass) / 14);
                    }
                    if (defaultmapsettings.virusSound && this.lastMass && this.mass < this.lastMass) {
                        void application.playSound(application.virusSoundurl);
                    }
                    this.massTxt = this.mass.toString();
                }
                this.massTxt = this.mass.toString();
                if (this.shortMass && this.mass >= 1000) {
                    this.kMass = Math.round(this.mass / 100) / 10;
                    this.massTxt = this.kMass + "k";
                    return true;
                }
                if (this.optimizedMass) {
                    this.redrawMass = Math.abs((this.mass - this.lastMass) / this.mass) >= 0.02 || this.rescale;
                }
                return true;
            };
            this.setNick = function (nick) {
                this.nick = nick;
                if (!nick || this.isVirus) {
                    return false;
                }
                if (!this.nickCanvas) {
                    this.nickCanvas = new irenderfromagario();
                    return false;
                }
                return true;
            };
            this.setScale = function (scale, nickScale, massScale, virusScale, strokeScale) {
                var scale = Math.ceil(scale * 10) / 10;
                this.rescale = false;
                if (this.scale != scale) {
                    this.scale = scale;
                    this.rescale = true;
                }
                this.nickScale = nickScale;
                this.massScale = massScale;
                this.virMassScale = virusScale;
                this.strokeScale = strokeScale;
            };
            this.setFontSize = function () {
                if (this.isVirus) {
                    this.massSize = Math.ceil(this.virMassSize * this.scale * this.virMassScale);
                    return;
                }
                this.fontSize = Math.max(this.size * 0.3, 26) * this.scale;
                this.nickSize = ~~(this.fontSize * this.nickScale);
                this.massSize = ~~(this.fontSize * 0.5 * this.massScale);
                if (this.optimizedNames) {
                    this.redrawNick =
                        Math.abs((this.nickSize - this.lastNickSize) / this.nickSize) >= 0.3 || this.rescale;
                    return;
                }
                this.redrawNick = true;
            };
            this.setStrokeSize = function () {
                if (this.strokeNick && !this.isVirus) {
                    this.nickStrokeSize = ~~(this.nickSize * 0.1 * this.strokeScale);
                }
                if (this.strokeMass) {
                    this.massStrokeSize = ~~(this.massSize * 0.1 * this.strokeScale);
                }
            };
            this.setDrawing = function () {
                this.optimizedNames = defaultmapsettings.optimizedNames;
                this.optimizedMass = defaultmapsettings.optimizedMass;
                this.shortMass = defaultmapsettings.shortMass;
                this.virMassShots = defaultmapsettings.virMassShots;
                this.strokeNick = defaultmapsettings.namesStroke;
                this.strokeMass = defaultmapsettings.massStroke;
            };
            this.setDrawingScale = function () {
                this.setScale(
                    ogario.viewScale,
                    defaultSettings.namesScale,
                    defaultSettings.massScale,
                    defaultSettings.virMassScale,
                    defaultSettings.strokeScale
                );
                this.setFontSize();
                this.setStrokeSize();
                this.margin = 0;
            };
            this.drawNick = function (ctx) {
                if (!this.nick || !this.nickCanvas || this.isVirus) {
                    return;
                }
                var nickCanvas = this.nickCanvas;
                nickCanvas.setDrawing(
                    defaultSettings.namesColor,
                    defaultSettings.namesFontFamily,
                    defaultSettings.namesFontWeight,
                    this.strokeNick,
                    this.nickStrokeSize,
                    defaultSettings.namesStrokeColor
                );
                nickCanvas.setTxt(this.nick);
                if (this.redrawNick) {
                    nickCanvas.setFontSize(this.nickSize);
                    this.lastNickSize = this.nickSize;
                }
                nickCanvas.setScale(this.scale);
                var nickImg = nickCanvas.drawTxt();
                var w = ~~(nickImg.width / this.scale);
                var h = ~~(nickImg.height / this.scale);
                this.margin = ~~(h / 2);
                try {
                    ctx.drawImage(nickImg, ~~this.x - ~~(w / 2), ~~this.y - this.margin, w, h);
                } catch (e) {}
            };
            this.drawChat = function (context) {
                if (this.chatCanvas && !(this.size <= 40)) {
                    var chatCanvas = this.chatCanvas;
                    chatCanvas.setDrawing(
                        defaultSettings.massColor,
                        defaultSettings.massFontFamily,
                        defaultSettings.massFontWeight,
                        this.strokeMass,
                        this.massStrokeSize,
                        defaultSettings.massStrokeColor
                    );
                    chatCanvas.setFontSize(this.massSize / 2);
                    chatCanvas.setScale(this.scale);
                    var customTxt;
                    var temp;
                    for (var i = 0; i < application.chatHistory.length; i++) {
                        if (
                            application.chatHistory[i].nick === this.nick &&
                            Date.now() - application.chatHistory[i].time < 15000
                        ) {
                            if (
                                !application.chatHistory[i].message.includes("emoticon") &&
                                !application.chatHistory[i].message.includes("<img src") &&
                                !application.chatHistory[i].message.includes("DosAttack") &&
                                !application.chatHistory[i].message.includes("DosFight") &&
                                !application.chatHistory[i].message.includes("DosRun") &&
                                !application.chatHistory[i].message.includes("https://agar.io/sip=151.80.91.73:1511") &&
                                this.nick != ""
                            ) {
                                if (
                                    application.chatHistory[i].nick === $("#nick").val() ||
                                    application.chatHistory[i].nick === application.lastSentNick
                                ) {
                                    if (
                                        application.chatHistory[i].message.split("&")[1] &&
                                        application.chatHistory[i].message.split("&")[1].split(";")[0]
                                    ) {
                                        application.chatHistory[i].message
                                            .replace(application.chatHistory[i].message.split("&")[1].split(";")[0], "")
                                            .replace("&;", "")
                                            .replace("/", "")
                                            .replace("'", "")
                                            .replace("!", "")
                                            .replace("%", "")
                                            .replace("(", "")
                                            .replace(")", "");
                                    }
                                    if (defaultmapsettings.showChatMyOwn) {
                                        temp = Date.now() - application.chatHistory[i].time;
                                        customTxt = application.chatHistory[i].message;
                                    }
                                } else {
                                    temp = Date.now() - application.chatHistory[i].time;
                                    customTxt = application.chatHistory[i].message;
                                }
                            }
                        }
                    }
                    for (var i = 0; i < application.commandHistory.length; i++) {
                        if (
                            application.commandHistory[i].nick === this.nick &&
                            Date.now() - application.commandHistory[i].time < 15000
                        ) {
                            if (this.nick != "") {
                                if (
                                    application.commandHistory[i].nick === $("#nick").val() ||
                                    application.commandHistory[i].nick === application.lastSentNick
                                ) {
                                    if (defaultmapsettings.showChatMyOwn) {
                                        if (temp > Date.now() - application.commandHistory[i].time || !temp) {
                                            temp = Date.now() - application.commandHistory[i].time;
                                            customTxt = application.commandHistory[i].message;
                                        }
                                    }
                                } else {
                                    if (temp > Date.now() - application.commandHistory[i].time || !temp) {
                                        temp = Date.now() - application.commandHistory[i].time;
                                        customTxt = application.commandHistory[i].message;
                                    }
                                }
                            }
                        }
                    }
                    if (customTxt) {
                        if (this.redrawChat) {
                            chatCanvas.setTxt(customTxt);
                        }
                        var data = chatCanvas.drawTxt(customTxt);
                        var width = ~~(data.width / this.scale);
                        var height = ~~(data.height / this.scale);
                        var textureY = this.margin === 0 ? ~~(this.y + (height * 1) / 2) : ~~this.y - 4 * this.margin;
                        if (temp < 2000) {
                            context.globalAlpha = temp / 2000;
                        } else if (temp > 13000) {
                            temp = 15000 - temp;
                            context.globalAlpha = temp / 2000;
                        }
                        if (width > 1 && height > 1) {
                            try {
                                context.drawImage(data, ~~(this.x - width / 2), textureY, width, height);
                            } catch (e) {}
                        }
                    }
                }
            };
            this.drawMerge = function (context) {
                if (this.mergeCanvas && !(this.size <= 40)) {
                    var mergeCanvas = this.mergeCanvas;
                    mergeCanvas.setDrawing(
                        defaultSettings.massColor,
                        defaultSettings.massFontFamily,
                        defaultSettings.massFontWeight,
                        this.strokeMass,
                        this.massStrokeSize,
                        defaultSettings.massStrokeColor
                    );
                    mergeCanvas.setFontSize(this.massSize);
                    mergeCanvas.setScale(this.scale);
                    if (
                        window.ExternalScripts &&
                        !defaultmapsettings.optimizedMass &&
                        window.playerCellsId &&
                        this.isPlayerCell &&
                        !this.isVirus
                    ) {
                        CellTimerTrigger();
                        if (window.playerCellsId[this.id] === undefined) {
                            window.playerCellsId[this.id] = {};
                            window.playerCellsId[this.id].historyMass = [];
                            window.playerCellsId[this.id].historyX = [];
                            window.playerCellsId[this.id].historyY = [];
                        } else {
                            window.playerCellsId[this.id].historyMass.unshift(this.mass);
                            if (window.playerCellsId[this.id].historyMass.length > 500) {
                                window.playerCellsId[this.id].historyMass.pop();
                            }
                            window.playerCellsId[this.id].historyX.unshift(this.x);
                            if (window.playerCellsId[this.id].historyX.length > 500) {
                                window.playerCellsId[this.id].historyX.pop();
                            }
                            window.playerCellsId[this.id].historyY.unshift(this.y);
                            if (window.playerCellsId[this.id].historyY.length > 500) {
                                window.playerCellsId[this.id].historyY.pop();
                            }
                        }
                        if (
                            window.legendmod.playerCells.length > 1 &&
                            window.playerCellsId[this.id].mergeTime &&
                            window.playerCellsId[this.id].mergeTime > 1
                        ) {
                            var customTxt = Math.round(window.playerCellsId[this.id].mergeTime);
                            if (this.redrawMerge) {
                                mergeCanvas.setTxt(customTxt);
                            }
                            var data = mergeCanvas.drawTxt(customTxt);
                            var width = ~~(data.width / this.scale);
                            var height = ~~(data.height / this.scale);
                            var textureY = this.margin === 0 ? ~~(this.y + height * 2) : ~~this.y - 4 * this.margin;
                            if (width > 1 && height > 1) {
                                try {
                                    context.drawImage(data, ~~(this.x - width / 2), textureY, width, height);
                                } catch (e) {}
                            }
                        }
                    }
                }
            };
            this.drawMass = function (context) {
                if (this.massCanvas && !(this.size <= 40)) {
                    var massCanvas = this.massCanvas;
                    massCanvas.setDrawing(
                        defaultSettings.massColor,
                        defaultSettings.massFontFamily,
                        defaultSettings.massFontWeight,
                        this.strokeMass,
                        this.massStrokeSize,
                        defaultSettings.massStrokeColor
                    );
                    if (this.redrawMass) {
                        massCanvas.setTxt(this.massTxt);
                        this.lastMass = this.mass;
                    }
                    massCanvas.setFontSize(this.massSize);
                    massCanvas.setScale(this.scale);
                    var data = massCanvas.drawTxt();
                    var width = ~~(data.width / this.scale);
                    var height = ~~(data.height / this.scale);
                    var textureY = this.margin === 0 ? ~~(this.y - height / 2) : ~~this.y + this.margin;
                    if (width > 1 && height > 1) {
                        try {
                            context.drawImage(data, ~~(this.x - width / 2), textureY, width, height);
                        } catch (e) {}
                    }
                }
            };
            this.createStrokeVirusPath = function (shadowXpos, shadowYpos, zeroSizeMax, pixelSizeTargetMax) {
                const nAngelsOfVirus = ~~(zeroSizeMax * defaultSettings.virusSpikesRatio);
                const GROUPSIZE = this.pi2 / nAngelsOfVirus;
                const degreeStep = GROUPSIZE / 2;
                const ctxfx = new Path2D();
                const radiusX = zeroSizeMax - pixelSizeTargetMax;
                const tileHeight = radiusX + pixelSizeTargetMax;
                const n = this.pi2 + GROUPSIZE;
                for (let i = 0, j = degreeStep; i <= n; j = (i = i + GROUPSIZE) + degreeStep) {
                    ctxfx.lineTo(~~(shadowXpos + radiusX * Math.sin(i)), ~~(shadowYpos + radiusX * Math.cos(i)));
                    ctxfx.lineTo(~~(shadowXpos + tileHeight * Math.sin(j)), ~~(shadowYpos + tileHeight * Math.cos(j)));
                }
                return ctxfx;
            };
            this.drawSpecialSkinDancer = function (style, y) {
                let tempcolor;
                if (LM.gameMode !== ":party") {
                    if (
                        defaultmapsettings.videoSkins &&
                        application.customSkinsMap[this.targetNick] !== "https://dkyriak.github.io/VideoFloRidaLow.mp4"
                    ) {
                        application.customSkinsMap[this.targetNick] = "https://dkyriak.github.io/VideoFloRidaLow.mp4";
                        node2 = application.customSkinsMap[this.targetNick];
                        if (ogarcopythelb.nick === this.targetNick) {
                            ogarcopythelb.skinURL = node2;
                        }
                    }
                } else {
                    if (
                        defaultmapsettings.videoSkins &&
                        application.customSkinsMap[this.targetNick + this.color] !==
                            "https://dkyriak.github.io/VideoFloRidaLow.mp4"
                    ) {
                        application.customSkinsMap[this.targetNick + this.color] =
                            "https://dkyriak.github.io/VideoFloRidaLow.mp4";
                        node2 = application.customSkinsMap[this.targetNick + this.color];
                        if (ogarcopythelb.nick === this.targetNick) {
                            ogarcopythelb.skinURL = node2;
                        }
                    }
                }
                var startWaves;
                if (!this.drawSpecialSkinDancerEnabled) {
                    this.drawSpecialSkinDancerEnabled = Date.now();
                    startWaves = true;
                } else if (Date.now() - this.drawSpecialSkinDancerEnabled > 15000) {
                    this.drawSpecialSkinDancerEnabled = Date.now();
                    startWaves = true;
                }
                if (LM.Waves && LM.Waves.length === 0 && startWaves) {
                    tempcolor = this.color;
                    if (application.teamPlayers.length > 0) {
                        c = 0;
                        for (; c < application.teamPlayers.length; c++) {
                            if (application.teamPlayers[c].nick === this.targetNick)
                                tempcolor = application.teamPlayers[c].color;
                        }
                    }
                    LM.sendWaves(this.x, this.y, tempcolor, this.size + 760, this.targetNick, true);
                } else if (LM.Waves && LM.Waves.length > 0) {
                    tempcolor = this.color;
                    if (application.teamPlayers.length > 0) {
                        c = 0;
                        for (; c < application.teamPlayers.length; c++) {
                            if (application.teamPlayers[c].nick === this.targetNick)
                                tempcolor = application.teamPlayers[c].color;
                        }
                    }
                    if (this.mass && this.mass >= 1560 && defaultmapsettings.qdsplitRange) {
                        LM.changeWaves(this.x, this.y, tempcolor, 2 * this.size + 760, this.targetNick, true);
                    } else {
                        LM.changeWaves(this.x, this.y, tempcolor, this.size + 760, this.targetNick, true);
                    }
                }
            };
            this.drawImageSpecialSkin = function (imageSpecial, b, c, d, e, style) {
                var tempImgSp = eval("window." + imageSpecial);
                if (!tempImgSp) {
                    loadIconSpecialSkins(imageSpecial);
                } else {
                    if (tempImgSp.complete) style.drawImage(tempImgSp, b, c, d, e);
                }
            };
            this.drawSpecialSkin = function (style, y) {
                if (
                    SpecialEffectPlayers[this.targetNick] &&
                    SpecialEffectPlayers[this.targetNick].split &&
                    SpecialEffectPlayers[this.targetNick].split(";")
                ) {
                    var temp = SpecialEffectPlayers[this.targetNick].split(";");
                    for (var i = 0; i < temp.length; i++) {
                        if (!this.SpecialEffect) this.SpecialEffect = temp[i];
                        else if (this.SpecialEffect !== temp[i]) this.SpecialEffect2 = temp[i];
                    }
                    if (this.SpecialEffect === "Hat" || this.SpecialEffect2 === "Hat") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsHat3",
                            this.x - (1 / 2) * y,
                            this.y - (3 / 2) * y,
                            y,
                            y,
                            style
                        );
                    } else if (this.SpecialEffect === "JellyFish" || this.SpecialEffect2 === "JellyFish") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsJellyFish",
                            this.x - (1 / 3) * y,
                            this.y - (3 / 2) * y,
                            y,
                            y,
                            style
                        );
                    } else if (this.SpecialEffect === "King" || this.SpecialEffect2 === "King") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsCrown",
                            this.x - (1 / 4) * y,
                            this.y - (5.3 / 4) * y,
                            y / 2,
                            y / 2,
                            style
                        );
                    }
                    if (this.SpecialEffect === "Smoke" || this.SpecialEffect2 === "Smoke") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsSmoke",
                            this.x - (2 / 3) * y,
                            this.y - (4 / 3) * y,
                            y,
                            y,
                            style
                        );
                    } else if (this.SpecialEffect === "USA" || this.SpecialEffect2 === "USA") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsUSA",
                            this.x - (5 / 7) * y,
                            this.y - (1 / 2) * y,
                            y * 2,
                            y * 2,
                            style
                        );
                    } else if (this.SpecialEffect === "SunGlasses" || this.SpecialEffect2 === "SunGlasses") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsSunGlasses",
                            this.x - 0.85 * y,
                            this.y - 1.1 * y,
                            y * 1.7,
                            y * 1.4,
                            style
                        );
                    } else if (this.SpecialEffect === "Moderator" || this.SpecialEffect2 === "Moderator") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsModerator",
                            this.x - 0.333 * y,
                            this.y - 1.325 * y,
                            y / 1.5,
                            y / 6,
                            style
                        );
                    } else if (this.SpecialEffect === "Turtle" || this.SpecialEffect2 === "Turtle") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsTurtle",
                            this.x - 0.999 * y,
                            this.y - 0.81 * y,
                            y / 0.5,
                            y / 0.5,
                            style
                        );
                    } else if (this.SpecialEffect === "Shiro" || this.SpecialEffect2 === "Shiro") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsShiro",
                            this.x + 0.05 * y,
                            this.y - 1.2 * y,
                            y,
                            y,
                            style
                        );
                    } else if (this.SpecialEffect === "Bird" || this.SpecialEffect2 === "Bird") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsBird",
                            this.x - 0 * y,
                            this.y - 1.3 * y,
                            y / 1,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "AbsolutVodka" || this.SpecialEffect2 === "AbsolutVodka") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsAbsolutVodka",
                            this.x + 0.1 * y,
                            this.y + 0.15 * y,
                            y / 1.5,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "Chemistry" || this.SpecialEffect2 === "Chemistry") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsChemistry",
                            this.x + 0.3 * y,
                            this.y - 1.1 * y,
                            y / 2,
                            y / 2,
                            style
                        );
                    } else if (this.SpecialEffect === "Japan" || this.SpecialEffect2 === "Japan") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsJapan",
                            this.x - 0.8 * y,
                            this.y - 1 * y,
                            y / 0.5,
                            y / 0.5,
                            style
                        );
                    } else if (this.SpecialEffect === "Japan2" || this.SpecialEffect2 === "Japan2") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsJapan2",
                            this.x - 0.5 * y,
                            this.y + 0.47 * y,
                            y / 1,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "Byzantium" || this.SpecialEffect2 === "Byzantium") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsByzantium",
                            this.x + 0.6 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Close" || this.SpecialEffect2 === "Close") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsClose",
                            this.x + 0.6 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Earth" || this.SpecialEffect2 === "Earth") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsEarth",
                            this.x + 0.65 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "FootStep" || this.SpecialEffect2 === "FootStep") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsFootStep",
                            this.x + 0.6 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Forward" || this.SpecialEffect2 === "Forward") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsForward",
                            this.x + 0.65 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Forever" || this.SpecialEffect2 === "Forever") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsFriendsForever",
                            this.x + 0.65 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Forever2" || this.SpecialEffect2 === "Forever2") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsFriendsForever2",
                            this.x + 0.6 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Forever3" || this.SpecialEffect2 === "Forever3") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsFriendsForever3",
                            this.x + 0.65 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Police" || this.SpecialEffect2 === "Police") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsPolice",
                            this.x + 0.65 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Police2" || this.SpecialEffect2 === "Police2") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsPolice2",
                            this.x + 0.65 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Unrest" || this.SpecialEffect2 === "Unrest") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsUnrest",
                            this.x + 0.65 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Eagle" || this.SpecialEffect2 === "Eagle") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsEagle",
                            this.x + 0.65 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "BobMarley" || this.SpecialEffect2 === "BobMarley") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsBobMarley",
                            this.x + 0.6 * y,
                            this.y + 0.6 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Einstein" || this.SpecialEffect2 === "Einstein") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsEinstein",
                            this.x + 0.65 * y,
                            this.y + 0.65 * y,
                            y / 2.5,
                            y / 2.5,
                            style
                        );
                    } else if (this.SpecialEffect === "DeadTable" || this.SpecialEffect2 === "DeadTable") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsDeadTable",
                            this.x + 0.7 * y,
                            this.y + 0.7 * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "Kebab" || this.SpecialEffect2 === "Kebab") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsKebab",
                            this.x + 0.4 * y,
                            this.y - 1 * y,
                            y / 2,
                            y / 2,
                            style
                        );
                    } else if (this.SpecialEffect === "Meditation" || this.SpecialEffect2 === "Meditation") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsMeditation",
                            this.x + 0.4 * y,
                            this.y - 1 * y,
                            y / 2,
                            y / 2,
                            style
                        );
                    } else if (this.SpecialEffect === "Splash" || this.SpecialEffect2 === "Splash") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsSplash",
                            this.x - 1.15 * y,
                            this.y - 1.3 * y,
                            y / 0.36,
                            y / 0.36,
                            style
                        );
                    } else if (this.SpecialEffect === "Butterfly" || this.SpecialEffect2 === "Butterfly") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsButterfly",
                            this.x - 1 * y,
                            this.y - 0.6 * y,
                            y / 2,
                            y / 4,
                            style
                        );
                    } else if (this.SpecialEffect === "Mouse" || this.SpecialEffect2 === "Mouse") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsMouse",
                            this.x + 0.5 * y,
                            this.y - 0.1 * y,
                            y / 3,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "Sword" || this.SpecialEffect2 === "Sword") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsSword",
                            this.x - 0.8 * y,
                            this.y - (3 / 5) * y,
                            y * 1.6,
                            y * 1.6,
                            style
                        );
                    }
                    if (this.SpecialEffect === "Mask" || this.SpecialEffect2 === "Mask") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsMask",
                            this.x - (1 / 2) * y,
                            this.y + (1 / 4) * y,
                            y,
                            y,
                            style
                        );
                    } else if (this.SpecialEffect === "Heart" || this.SpecialEffect2 === "Heart") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsHeart",
                            this.x - (1 / 2) * y,
                            this.y + (1 / 3) * y,
                            y,
                            y,
                            style
                        );
                    }
                    if (this.SpecialEffect === "Vip" || this.SpecialEffect2 === "Vip") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsVip",
                            this.x - (1 / 8) * y,
                            this.y - (5.3 / 4) * y,
                            y / 5,
                            y / 5,
                            style
                        );
                    } else if (this.SpecialEffect === "Ddev" || this.SpecialEffect2 === "Ddev") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsDdev",
                            this.x - (1 / 8) * y,
                            this.y - (4.6 / 4) * y,
                            y / 3,
                            y / 5,
                            style
                        );
                    } else if (this.SpecialEffect === "Youtube" || this.SpecialEffect2 === "Youtube") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsYoutube",
                            this.x - (1 / 6) * y,
                            this.y - (5.3 / 4) * y,
                            y / 3,
                            y / 3,
                            style
                        );
                    } else if (this.SpecialEffect === "LegendHeroes" || this.SpecialEffect2 === "LegendHeroes") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsLegendclan",
                            this.x - 0.95 * y,
                            this.y - (5.3 / 4) * y,
                            y / 0.5,
                            y / 4,
                            style
                        );
                    } else if (this.SpecialEffect === "LegendClan" || this.SpecialEffect2 === "LegendClan") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsLegendclan2",
                            this.x - (1 / 3) * y,
                            this.y - (5.3 / 4) * y,
                            y / 1.5,
                            y / 6,
                            style
                        );
                    } else if (this.SpecialEffect === "BabyBoss" || this.SpecialEffect2 === "BabyBoss") {
                        if (this.mass < 3000) {
                            this.drawImageSpecialSkin(
                                "iconSpecialSkinEffectsBabyBoss",
                                this.x - 0.95 * y,
                                this.y - 1.2 * y,
                                y / 1.5,
                                y / 1.5,
                                style
                            );
                        } else {
                            this.drawImageSpecialSkin(
                                "iconSpecialSkinEffectsBabyBoss1",
                                this.x - 0.95 * y,
                                this.y - 1.2 * y,
                                y / 1.5,
                                y / 1.5,
                                style
                            );
                        }
                    } else if (this.SpecialEffect === "Gladiator" || this.SpecialEffect2 === "Gladiator") {
                        var d = new Date();
                        var n = d.getSeconds();
                        style.filter = "hue-rotate(-" + n / 60 + "turn)";
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsGladiator",
                            this.x - 0.85 * y,
                            this.y - 1.2 * y,
                            y / 1.5,
                            y / 1.5,
                            style
                        );
                    } else if (this.SpecialEffect === "Hero" || this.SpecialEffect2 === "Hero") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsHero",
                            this.x - 0.35 * y,
                            this.y - 1.35 * y,
                            y / 1.5,
                            y / 1.5,
                            style
                        );
                    } else if (this.SpecialEffect === "Hero1" || this.SpecialEffect2 === "Hero1") {
                        var d = new Date();
                        var n = d.getSeconds();
                        var e;
                        if (n < 30) {
                            e = n / 30;
                        } else {
                            n = 60 - n;
                            e = n / 30;
                        }
                        style.save();
                        style.globalAlpha = e;
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsHero1",
                            this.x - 0.1 * y,
                            this.y - 1.35 * y,
                            y / 1,
                            y / 1,
                            style
                        );
                        style.restore();
                    } else if (this.SpecialEffect === "Hero2" || this.SpecialEffect2 === "Hero2") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsHero2",
                            this.x - 0.3 * y,
                            this.y - 1.48 * y,
                            y / 2,
                            y / 2,
                            style
                        );
                    } else if (this.SpecialEffect === "Key" || this.SpecialEffect2 === "Key") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsKey",
                            this.x + 0.4 * y,
                            this.y - 1.15 * y,
                            y / 2,
                            y / 2,
                            style
                        );
                    } else if (this.SpecialEffect === "MetalOfHonor" || this.SpecialEffect2 === "MetalOfHonor") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsMetalOfHonor",
                            this.x - 0.25 * y,
                            this.y + 0.8 * y,
                            y / 2,
                            y / 2,
                            style
                        );
                    } else if (this.SpecialEffect === "PeaceMaker" || this.SpecialEffect2 === "PeaceMaker") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsPeaceMaker",
                            this.x - 0.6 * y,
                            this.y - 1.2 * y,
                            y / 2,
                            y / 2,
                            style
                        );
                    } else if (this.SpecialEffect === "Survivor" || this.SpecialEffect2 === "Survivor") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsSurvivor",
                            this.x - 0.6 * y,
                            this.y - 1.2 * y,
                            y / 2,
                            y / 1.5,
                            style
                        );
                    } else if (this.SpecialEffect === "Tiger" || this.SpecialEffect2 === "Tiger") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsTiger",
                            this.x - 1.1 * y,
                            this.y - 1.3 * y,
                            y / 1.5,
                            y / 1.5,
                            style
                        );
                    } else if (this.SpecialEffect === "PanicAtDisco" || this.SpecialEffect2 === "PanicAtDisco") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsPanicAtDisco",
                            this.x - 1 * y,
                            this.y - 1 * y,
                            y / 1,
                            y / 4,
                            style
                        );
                        this.drawSpecialSkinDancer(style, y);
                    } else if (
                        this.targetNick.includes("The Dying Light") ||
                        this.SpecialEffect === "RedArrow" ||
                        this.SpecialEffect2 === "RedArrow"
                    ) {
                        style.drawImage(cimg5, this.x - 2 * y, this.y - 2 * y, 2 * 2 * y, 2 * 2 * y);
                    } else if (this.SpecialEffect === "HappyNewYear" || this.SpecialEffect2 === "HappyNewYear") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsHappyNewYear",
                            this.x + 0.2 * y,
                            this.y + 0.3 * y,
                            y / 1.5,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "Coffee" || this.SpecialEffect2 === "Coffee") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsCoffee",
                            this.x + 0.2 * y,
                            this.y + 0.3 * y,
                            y / 1.5,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "ThanksGivings" || this.SpecialEffect2 === "ThanksGivings") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsThanksGivings",
                            this.x + 0.2 * y,
                            this.y + 0.3 * y,
                            y / 1.5,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "ChristmasTree" || this.SpecialEffect2 === "ChristmasTree") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsChristmasTree",
                            this.x + 0.4 * y,
                            this.y + 0.2 * y,
                            y / 1.5,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "SantaHat" || this.SpecialEffect2 === "SantaHat") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsSantaHa",
                            this.x - 1.05 * y,
                            this.y + 1.5 * y,
                            y / 1.5,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "Flag4July" || this.SpecialEffect2 === "Flag4July") {
                        this.drawImageSpecialSkin(
                            "iconSpecialSkinEffectsUSAFlag4July",
                            this.x - 0.9 * y,
                            this.y + 1.1 * y,
                            y / 1.5,
                            y / 1,
                            style
                        );
                    } else if (this.SpecialEffect === "WhiteArrow" || this.SpecialEffect2 === "WhiteArrow") {
                        var today = new Date();
                        try {
                            if (!window.testAnimatCells) {
                                if (!window.testAnimCell) {
                                    var ab = today.getTime() / 1000;
                                    if (!window.abam) {
                                        window.abam = ab;
                                    }
                                    if (!window.abah) {
                                        window.abah = today.getHours();
                                    }
                                    ab = ab - window.abam;
                                    if (today.getHours() === window.abah && ab < 5) {
                                        style.drawImage(
                                            cimg5,
                                            this.x - (1.5 + 2 * ab) * y,
                                            this.y - (1.5 + 2 * ab) * y,
                                            (1.5 + 2 * ab) * 2 * y,
                                            (1.5 + 2 * ab) * 2 * y
                                        );
                                    } else {
                                        window.testAnimatCells = true;
                                    }
                                }
                            } else {
                                style.drawImage(cimg2, this.x - 2 * y, this.y - 2 * y, 2 * 2 * y, 2 * 2 * y);
                            }
                        } catch (e) {}
                    }
                }
            };
            (this.drawCircle = function (ctx, x, y, radius, color) {
                ctx.beginPath();
                ctx.fillStyle = color;
                ctx.arc(x, y, radius, 0, 2 * Math.PI);
                ctx.fill();
            }),
                (this.draw = function (style, cellMoved) {
                    if ((LM.hideSmallBots && this.size <= 36) || this.invisible === true) {
                        return;
                    }
                    style.save();
                    this.redrawed++;
                    if (cellMoved) {
                        this.moveCell();
                    }
                    if (this.removed) {
                        style.globalAlpha *= 1 - this.alpha;
                    }
                    var value = style.globalAlpha;
                    var s = false;
                    var y = this.isFood ? this.size + defaultSettings.foodSize : this.size;
                    if (LM.ws.includes("replay") && window.replayGreyScale) {
                        style.filter = "grayscale(100%)";
                    } else if (LM.ws.includes("replay") && window.replaySepia) {
                        style.filter = "sepia(100%)";
                    } else if (LM.ws.includes("replay") && window.replayHueRotate) {
                        style.filter = "hue-rotate(90deg)";
                    }
                    var node = null;
                    if (defaultmapsettings.customSkins && LM.showCustomSkins) {
                        node = application.getCustomSkin(this.targetNick, this.color);
                    }
                    var node2;
                    if (defaultmapsettings.videoSkins) {
                        if (LM.gameMode != ":party") {
                            node2 = application.customSkinsMap[this.targetNick];
                        } else {
                            node2 = application.customSkinsMap[this.targetNick + this.color];
                        }
                    }
                    if (defaultmapsettings.transparentCells && defaultSettings.cellsAlpha < 0.99) {
                        style.globalAlpha *= defaultSettings.cellsAlpha;
                        s = true;
                    }
                    var color2 = this.color;
                    if (LM.play || LM.playerCellsMulti.length) {
                        if (this.isPlayerCell || this.playerCellsMulti) {
                            if (defaultmapsettings.myCustomColor && ogarcopythelb.color && LM.gameMode != ":teams") {
                                this.color = ogarcopythelb.color;
                            }
                        } else {
                            if (
                                defaultmapsettings.oppColors &&
                                !defaultmapsettings.oppRings &&
                                !this.isFood &&
                                !defaultmapsettings.cellContours &&
                                LM.gameMode != ":teams"
                            ) {
                                this.color = this.oppColor;
                            }
                        }
                    }
                    if (!node) style.beginPath();
                    if (defaultmapsettings.jellyPhisycs && this.points.length) {
                        var point = this.points[0];
                        style.moveTo(point.x, point.y);
                        for (var i = 0; i < this.points.length; ++i) {
                            var point = this.points[i];
                            style.lineTo(point.x, point.y);
                        }
                    } else if (defaultmapsettings.jellyPhisycs && this.isVirus) {
                        style.lineJoin = "miter";
                        var pointCount = 120;
                        var incremental = this.pi2 / pointCount;
                        style.moveTo(this.x, this.y + this.size + 3);
                        for (var i = 1; i < pointCount; i++) {
                            var angle = i * incremental;
                            var dist = this.size - 3 + (i % 2 === 0) * 6;
                            style.lineTo(this.x + dist * Math.sin(angle), this.y + dist * Math.cos(angle));
                        }
                        style.lineTo(this.x, this.y + this.size + 3);
                    } else {
                        if (!node) {
                            if (
                                this.isVirus ||
                                (node2 &&
                                    (node2.includes(".mp4") || node2.includes(".webm") || node2.includes(".ogv"))) ||
                                defaultmapsettings.cellContours ||
                                defaultmapsettings.transparentCells ||
                                defaultmapsettings.transparentSkins ||
                                ((this.isPlayerCell || this.playerCellsMulti) && defaultmapsettings.myTransparentSkin)
                            ) {
                                style.arc(this.x, this.y, y, 0, this.pi2, false);
                                if (
                                    !this.isVirus &&
                                    !defaultmapsettings.cellContours &&
                                    !(
                                        node2 &&
                                        (node2.includes(".mp4") || node2.includes(".webm") || node2.includes(".ogv"))
                                    )
                                ) {
                                    style.fillStyle = color2;
                                    style.fill();
                                }
                                if (!this.isVirus && defaultmapsettings.cellContours) {
                                    style.lineWidth = 20;
                                    style.strokeStyle = color2;
                                    style.stroke();
                                }
                            } else {
                                this.drawCircle(style, this.x, this.y, y, color2);
                            }
                        }
                    }
                    if (!node) style.closePath();
                    if (!node && this.size <= 38 && this.nick === "" && !this.isVirus && !this.isPlayerCell) {
                        if (defaultmapsettings.jellyPhisycs) {
                            style.fillStyle = this.color;
                            style.fill();
                        }
                        style.restore();
                        return;
                    }
                    if (this.isVirus) {
                        if (defaultmapsettings.transparentViruses && defaultSettings.virusAlpha < 0.99) {
                            style.globalAlpha *= defaultSettings.virusAlpha;
                            s = true;
                        }
                        if (defaultmapsettings.virColors && LM.play) {
                            style.fillStyle = application.setVirusColor(y);
                            style.strokeStyle = application.setVirusStrokeColor(y);
                        } else {
                            style.fillStyle = this.virusColor;
                            style.strokeStyle = this.virusStroke;
                        }
                        style.fill();
                        if (s) {
                            style.globalAlpha = value;
                            s = false;
                        }
                        style.lineWidth = defaultSettings.virusStrokeSize;
                        if (defaultmapsettings.virusGlow) {
                            style.shadowBlur = defaultSettings.virusGlowSize;
                            style.shadowColor = defaultSettings.virusGlowColor;
                        }
                        if (defaultmapsettings.virusSpikes) {
                            style.stroke(
                                this.createStrokeVirusPath(
                                    this.x,
                                    this.y,
                                    this.size - 2,
                                    defaultSettings.virusSpikesSize
                                )
                            );
                        } else {
                            style.stroke();
                        }
                        if (defaultmapsettings.showMass) {
                            this.setDrawing();
                            this.setDrawingScale();
                            this.setMass(this.size);
                            this.drawMass(style);
                        }
                        style.restore();
                        return;
                    }
                    if (defaultmapsettings.cellContours) {
                    } else if (node) {
                        if (!window.drawRender.cellsColored[color2]) {
                            window.drawRender.preDrawCellsColors(color2);
                        } else {
                            style.drawImage(
                                window.drawRender.cellsColored[color2],
                                this.x - this.size,
                                this.y - this.size,
                                this.size * 2,
                                this.size * 2
                            );
                        }
                    } else if (defaultmapsettings.jellyPhisycs && this.points.length) {
                        style.fillStyle = color2;
                        style.fill();
                    }
                    if (s) {
                        style.globalAlpha = value;
                        s = false;
                    }
                    if (
                        defaultmapsettings.multiBoxShadow &&
                        this.targetNick != null &&
                        (this.targetNick === profiles[application.selectedOldProfile].nick ||
                            this.targetNick === profiles[application.selectedProfile].nick) &&
                        LM.playerCellsMulti &&
                        legendmod.playerCellsMulti.length
                    ) {
                        if (legendmod.play && legendmod.playerCellsMulti) {
                            if (this.targetNick === profiles[application.selectedOldProfile].nick) {
                                style.shadowBlur = 40;
                                style.shadowColor = profiles[application.selectedOldProfile].color;
                            } else if (this.targetNick === profiles[application.selectedProfile].nick) {
                                style.shadowBlur = 40;
                                style.shadowColor = profiles[application.selectedProfile].color;
                            }
                        }
                    }
                    if (defaultmapsettings.customSkins && LM.showCustomSkins) {
                        if (node) {
                            if (
                                (defaultmapsettings.transparentSkins &&
                                    !(this.isPlayerCell && !defaultmapsettings.myTransparentSkin)) ||
                                (this.isPlayerCell &&
                                    defaultmapsettings.myTransparentSkin &&
                                    defaultSettings.skinsAlpha < 0.99)
                            ) {
                                style.globalAlpha *= defaultSettings.skinsAlpha;
                            }
                            if (legendmod.gameMode != ":teams") {
                                if (defaultmapsettings.jellyPhisycs) {
                                    var lineWidth = Math.max(~~(y / 50), 10);
                                    style.save();
                                    style.clip();
                                    this.maxPointRad && (y = this.maxPointRad);
                                    try {
                                        style.drawImage(
                                            node,
                                            this.x - y - lineWidth,
                                            this.y - y - lineWidth,
                                            2 * y + lineWidth * 2,
                                            2 * y + lineWidth * 2
                                        );
                                    } catch (e) {}
                                    style.globalCompositeOperation = "luminosity";
                                    style.lineWidth = lineWidth;
                                    style.strokeStyle = color2;
                                    style.stroke();
                                    style.globalCompositeOperation = "";
                                    style.restore();
                                } else {
                                    try {
                                        style.drawImage(node, this.x - y, this.y - y, 2 * y, 2 * y);
                                    } catch (e) {}
                                }
                                if (defaultmapsettings.FBTracking) {
                                    var nodeFb = application.customSkinsMap[this.targetNick + "facebookskin"];
                                    if (nodeFb && application.customSkinsCache[nodeFb + "_cached4"]) {
                                        var temp = nodeFb + "_cached4";
                                        var nodeFB = application.customSkinsCache[temp];
                                        try {
                                            style.drawImage(nodeFB, this.x - (1 / 2) * y, this.y - y, y, y);
                                        } catch (e) {}
                                    }
                                }
                            }
                        } else {
                            if (defaultmapsettings.videoSkins) {
                                if (node2) {
                                    if (node2.includes(".mp4") || node2.includes(".webm") || node2.includes(".ogv")) {
                                        checkVideos(node2, this.targetNick);
                                        try {
                                            style.save();
                                            style.clip();
                                            if (defaultmapsettings.videoDestorted) {
                                                var temp =
                                                    window.videoSkinPlayer[node2].videoWidth /
                                                    window.videoSkinPlayer[node2].videoHeight;
                                                style.drawImage(
                                                    window.videoSkinPlayer[node2],
                                                    this.x - y,
                                                    this.y - y * temp,
                                                    2 * y,
                                                    2 * y * temp
                                                );
                                            } else {
                                                style.drawImage(
                                                    window.videoSkinPlayer[node2],
                                                    this.x - y,
                                                    this.y - y,
                                                    2 * y,
                                                    2 * y
                                                );
                                            }
                                            style.restore();
                                        } catch (e) {}
                                    }
                                }
                            }
                            if (
                                dyinglight1load === "yes" &&
                                node == null &&
                                this.targetNick.includes(LM.playerNick) === false &&
                                !this.isFood &&
                                this.mass > 12
                            ) {
                                try {
                                    style.drawImage(cimgDyingLight, this.x - y, this.y - y, 2 * y, 2 * y);
                                } catch (e) {}
                            }
                        }
                        this.drawSpecialSkin(style, y);
                    }
                    if (
                        defaultmapsettings.teammatesInd &&
                        !this.isPlayerCell &&
                        y <= 800 &&
                        window.teammatenicks &&
                        this.targetNick != "" &&
                        window.teammatenicks.includes(this.targetNick)
                    ) {
                        drawRender.drawTeammatesInd(style, this.x, this.y, y);
                    }
                    if ((defaultmapsettings.noNames && !defaultmapsettings.showMass) || cellMoved) {
                    } else {
                        var recursive = false;
                        if (
                            !(
                                !this.isPlayerCell &&
                                (recursive = application.setAutoHideCellInfo(y)) &&
                                defaultmapsettings.autoHideNames &&
                                defaultmapsettings.autoHideMass
                            )
                        ) {
                            this.setDrawing();
                            this.setDrawingScale();
                            if (defaultSettings.textAlpha != 1) {
                                style.globalAlpha *= defaultSettings.textAlpha;
                            }
                            if (
                                !(
                                    defaultmapsettings.noNames ||
                                    (recursive && defaultmapsettings.autoHideNames) ||
                                    (this.isPlayerCell && defaultmapsettings.hideMyName) ||
                                    (node && defaultmapsettings.hideTeammatesNames)
                                )
                            ) {
                                if (this.setNick(this.targetNick)) {
                                    this.drawNick(style);
                                }
                            }
                            if (
                                !(
                                    !defaultmapsettings.showMass ||
                                    (recursive && defaultmapsettings.autoHideMass) ||
                                    (this.isPlayerCell && defaultmapsettings.hideMyMass) ||
                                    (defaultmapsettings.hideEnemiesMass && !this.isPlayerCell && !this.isVirus)
                                )
                            ) {
                                if (this.setMass(this.size)) {
                                    this.drawMass(style);
                                    if (window.ExternalScripts && !window.legendmod5.optimizedMass) {
                                        this.drawMerge(style);
                                    }
                                    if (defaultmapsettings.showChat) {
                                        this.drawChat(style);
                                    }
                                }
                            }
                        }
                    }
                    style.restore();
                });
        }
        window.legendmod1 = ogarbasicassembly;
        if (null !== localStorage.getItem("ogarioProtocolVersion")) {
            master.protocolVersion = localStorage.getItem("ogarioProtocolVersion");
        }
        var LM = {
            integrity: true,
            quadtree: null,
            updateQuadtree: function (cells) {
                var w = drawRender.canvasWidth / drawRender.scale;
                var h = drawRender.canvasHeight / drawRender.scale;
                var x = this.viewX - w / 2;
                var y = this.viewY - h / 2;
                this.quadtree = new PointQuadTree(x, y, w, h, 32);
                for (var i = 0; i < cells.length; ++i) {
                    var cell = cells[i];
                    for (var n = 0; n < cell.points.length; ++n) {
                        this.quadtree.insert(cell.points[n]);
                    }
                }
            },
            isFreeSpectate: false,
            isSpectateEnabled: false,
            ws: null,
            socket: null,
            protocolKey: null,
            clientKey: null,
            connectionOpened: false,
            accessTokenSent: false,
            clientVersion: master.clientVersion,
            protocolVersion: master.protocolVersion,
            clientVersionString: master.clientVersionString,
            xsupportprotoversion: master.xsupportprotoversion,
            time: Date.now(),
            serverTime: 0,
            serverTimeDiff: 0,
            mapSize: 14142,
            mapOffset: 7071,
            mapMinX: -7071,
            mapMinY: -7071,
            mapMaxX: 7071,
            mapMaxY: 7071,
            mapOffsetX: 0,
            mapOffsetY: 0,
            mapOffsetFixed: false,
            viewMinX: 0,
            viewMinY: 0,
            viewMaxX: 0,
            viewMaxY: 0,
            camMaxX: 0,
            camMaxY: 0,
            camMinX: 0,
            camMinY: 0,
            canvasWidth: 0,
            canvasHeight: 0,
            canvasScale: 1,
            indexedCells: {},
            cells: [],
            removedCells: [],
            food: [],
            viruses: [],
            cellcolors: [],
            playerCells: [],
            playerCellIDs: [],
            playerCellsMulti: [],
            fbOnline: [],
            arrowFB: [{}],
            Waves: [],
            ghostCells: [],
            playerX: 0,
            playerY: 0,
            playerXMulti: 0,
            playerYMulti: 0,
            playerSize: 0,
            playerMass: 0,
            totalPlayerMassBigFFA: 0,
            totalPlayerMass: 0,
            playerMaxMass: 0,
            playerMinMass: 0,
            playerScore: 0,
            playerSplitCells: 0,
            playerColor: null,
            playerNick: "",
            playerPosition: 0,
            leaderboard: [],
            botNicks: [],
            biggerSTEDCellsCache: [],
            biggerSTECellsCache: [],
            biggerCellsCache: [],
            smallerCellsCache: [],
            STECellsCache: [],
            STEDCellsCache: [],
            SSCellsCache: [],
            STE: 0,
            autoZoom: false,
            zoomValue: 0.1,
            viewX: 0,
            viewY: 0,
            scale: 1,
            viewScale: 1,
            clientX: 0,
            clientY: 0,
            cursorX: 0,
            cursorY: 0,
            targetX: 0,
            targetY: 0,
            targetDistance: 0,
            cRadius: 10,
            cAngle: 4,
            cAngle1: 0,
            cAngle2: 0,
            cAlpha: 1,
            drawCommander: 0,
            battleRoyale: {
                state: 0,
                players: 0,
                startTime: 0,
                shrinkTime: 0,
                timeLeft: 0,
                x: 0,
                y: 0,
                radius: 0,
                targetX: 0,
                targetY: 0,
                targetRadius: 0,
                maxRadius: 11313,
                rank: [],
                playerRank: 0,
                joined: false
            },
            play: false,
            pause: false,
            targeting: false,
            removePlayerCell: false,
            showCustomSkins: true,
            showFood: true,
            foodIsHidden: false,
            selectBiggestCell: true,
            hideSmallBots: false,
            pressedKeys: {},
            dance: false,
            chatableServer: false,
            connect(t) {
                var app = this;
                setTimeout(function () {
                    application.Socket3connect(t);
                    if (defaultmapsettings.rotateMap) {
                        application.SLGconnect(t);
                    }
                    pauseVideos();
                    if (typeof Universalchatfix === "function") {
                        Universalchatfix();
                        preEmbPassword();
                    }
                }, 100);
                window.legendmod.vnr = 0;
                window.legendmod.bgpi = 4;
                window.legendmod.lbgpi = 4;
                window.legendmod.vector = [
                    [0, 0],
                    [1, 0],
                    [1, 1],
                    [0, 1]
                ];
                window.legendmod.setrot = false;
                window.legendmod.delstate = -1;
                this.closeConnection();
                this.flushCellsData();
                this.protocolKey = null;
                this.clientKey = null;
                this.accessTokenSent = false;
                this.connectionOpened = false;
                this.mapOffsetFixed = false;
                this.leaderboard = [];
                this.ws = t;
                this.integrity = this.ws.indexOf("agario.miniclippt") > -1;
                if (window.userBots.startedBots) window.connectionBots.send(new Uint8Array([1]).buffer);
                window.userBots.isAlive = false;
                window.userBots.macroFeedInterval = null;
                this.socket = new WebSocket(t);
                this.socket.binaryType = "arraybuffer";
                this.socket.onopen = function () {
                    app.onOpen();
                };
                this.socket.onmessage = function (t) {
                    app.onMessage(t);
                };
                this.socket.onerror = function (t) {
                    app.onError(t);
                };
                this.socket.onclose = function (t) {
                    app.onClose(t);
                };
                application.getWS(this.ws);
                application.sendServerJoin();
                application.sendServerData();
                application.displayLeaderboard("");
                application.displayPartyBots();
                application.setUniversalChat();
                application.setAnimatedRainbowColor();
                if (window.master && window.master.onConnect) {
                    window.master.onConnect();
                }
                this.play = false;
                this.totalPlayerMass = parseInt(localStorage.getItem("totalPlayerMass"));
                if (this.totalPlayerMass === "NaN" || !this.totalPlayerMass) this.totalPlayerMass = 0;
                if (this.ws.includes("imsolo.pro:2102")) {
                    this.totalPlayerMassBigFFA = parseInt(localStorage.getItem("totalPlayerMassBigFFA"));
                    if (this.totalPlayerMassBigFFA === "NaN" || !this.totalPlayerMassBigFFA)
                        this.totalPlayerMassBigFFA = 0;
                }
                this.replayfunctions();
            },
            onOpen() {
                this.time = Date.now();
                if (!window.customProtol) window.customProtol = 6;
                if (!window.customClient) window.customClient = 1;
                var view = this.createView(5);
                view.setUint8(0, 254);
                if (!this.integrity) {
                    view.setUint32(1, window.customProtol, true);
                    window.gameBots.protocolVersion = window.customProtol;
                } else {
                    view.setUint32(1, this.protocolVersion, true);
                    window.gameBots.protocolVersion = master.protocolVersion;
                }
                this.sendMessage(view);
                view = this.createView(5);
                view.setUint8(0, 255);
                if (!this.integrity) {
                    view.setUint32(1, window.customClient, true);
                    window.gameBots.clientVersion = window.customClient;
                    if (LM.ws.includes("cellz.io")) {
                        this.sendMessage(view);
                        view.setUint8(0, 80);
                    }
                } else {
                    view.setUint32(1, this.clientVersion, true);
                    window.gameBots.clientVersion = this.clientVersion;
                    if (!this.pingInterval) this.pingInterval = setInterval(ReqPing, 5000);
                }
                this.sendMessage(view);
                this.connectionOpened = true;
            },
            onMessage(message) {
                message = new DataView(message.data);
                if (this.protocolKey) {
                    message = this.shiftMessage(message, this.protocolKey ^ this.clientVersion);
                }
                this.handleMessage(message);
            },
            onError(t) {
                console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " Game server socket error");
                this.flushCellsData();
                if (window.master && window.master.onDisconnect) {
                    window.master.onDisconnect();
                }
            },
            onClose(t) {
                console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " Game server socket close");
                this.flushCellsData();
                if (window.master && window.master.onDisconnect) {
                    window.master.onDisconnect();
                }
            },
            replayfunctions() {
                if (window.replayTimeOuts.length && !this.ws.includes("replay")) {
                    for (var i = 0; i < window.replayTimeOuts; i++) {
                        clearTimeout(window.replayTimeOuts[i]);
                    }
                    window.replayTimeOuts = [];
                } else if (!this.ws.includes("replay") && $("#pause-hud").text() === "Loading...") {
                    $("#pause-hud").text(textLanguage.pause);
                    $("#pause-hud").hide();
                }
                if (
                    !$("#server-token").val().includes("replay") &&
                    !$("#server-token").val().includes("imsolo.pro:2109/")
                ) {
                    if (window.RecordedArenasSpecifications[$("#server-token").val()]) {
                        for (var i = 1; i < 10; i++) {
                            if (!window.RecordedArenasSpecifications[$("#server-token").val() + "(" + i + ")"]) {
                                window.temporaryRecordedProtocol = $("#server-token").val() + "(" + i + ")";
                                break;
                            } else {
                            }
                        }
                    } else {
                        window.temporaryRecordedProtocol = $("#server-token").val();
                    }
                    window.catholicCalculator = 0;
                    window.RecordedProtocol[window.temporaryRecordedProtocol] = [];
                    window.RecordedProtocolArenas.push(window.temporaryRecordedProtocol);
                    window.RecordedArenasSpecifications[window.temporaryRecordedProtocol] = [
                        Date.now(),
                        application.gameMode,
                        application.region,
                        $("#nick").val()
                    ];
                }
            },
            closeConnection() {
                if (this.socket) {
                    this.socket.onopen = null;
                    this.socket.onmessage = null;
                    this.socket.onerror = null;
                    this.socket.onclose = null;
                    try {
                        this.socket.close();
                    } catch (error) {}
                    this.socket = null;
                    this.ws = null;
                }
            },
            isSocketOpen() {
                return this.socket !== null && this.socket.readyState === this.socket.OPEN;
            },
            createView(t) {
                return new DataView(new ArrayBuffer(t));
            },
            sendBuffer(data) {
                this.socket.send(data.buffer);
            },
            sendMessage(message) {
                if (this.connectionOpened && this.integrity) {
                    if (!this.clientKey) {
                        return;
                    }
                    message = this.shiftMessage(message, this.clientKey);
                    this.clientKey = this.shiftKey(this.clientKey);
                }
                this.sendBuffer(message);
            },
            sendAction(action) {
                if (!this.isSocketOpen()) {
                    return;
                }
                const view = this.createView(1);
                view.setUint8(0, action);
                this.sendMessage(view);
            },
            sendSpectate() {
                this.isSpectateEnabled = true;
                this.sendAction(1);
            },
            sendFreeSpectate() {
                this.isFreeSpectate = !this.isFreeSpectate;
                this.sendAction(18);
            },
            sendBotEject() {
                this.sendAction(23);
            },
            sendBotSplit() {
                this.sendAction(22);
            },
            sendEject() {
                this.sendPosition();
                this.sendAction(21);
            },
            sendSplit() {
                this.sendPosition();
                this.sendAction(17);
            },
            sendFBIDS(data) {
                if (data) {
                    var friendsIDs = "";
                    var pIDs = application.FacebookIDs.split(",");
                    for (let length = 0; length < pIDs.length; length++) {
                        if (friendsIDs.length === 0) {
                            friendsIDs += pIDs[length].split(":")[0];
                        } else {
                            friendsIDs += "|" + pIDs[length].split(":")[0];
                        }
                    }
                    for (let length = 0; length < data.length; length++) {
                        if (friendsIDs.length === 0) {
                            friendsIDs += data[length].id;
                        } else {
                            friendsIDs += "|" + data[length].id;
                        }
                    }
                    friendsIDs = unescape(encodeURIComponent(friendsIDs));
                    const view = this.createView(2 + friendsIDs.length);
                    view.setUint8(0, 5);
                    for (let length = 0; length < friendsIDs.length; length++) {
                        view.setUint8(1 + length, friendsIDs.charCodeAt(length));
                    }
                    view.setUint8(friendsIDs.length + 1, 0);
                    this.sendMessage(view);
                }
            },
            sendNick(nick) {
                var self = this;
                this.playerNick = nick;
                var sendSpawn = function (token) {
                    nick = window.unescape(window.encodeURIComponent(self.playerNick));
                    var view = self.createView(1 + nick.length + 1 + token.length + 1);
                    var pos = 1;
                    for (let length = 0; length < nick.length; length++, pos++)
                        view.setUint8(pos, nick.codePointAt(length));
                    pos++;
                    for (let length = 0; length < token.length; length++, pos++)
                        view.setUint8(pos, token.codePointAt(length));
                    self.sendMessage(view);
                };
                var sendSpawnPrivateServer = function () {
                    var token = "0";
                    nick = window.unescape(window.encodeURIComponent(self.playerNick));
                    var view = self.createView(1 + nick.length + 1 + token.length + 1);
                    var pos = 1;
                    for (let length = 0; length < nick.length; length++, pos++)
                        view.setUint8(pos, nick.codePointAt(length));
                    pos++;
                    for (let length = 0; length < token.length; length++, pos++)
                        view.setUint8(pos, token.codePointAt(length));
                    self.sendMessage(view);
                };
                if (!LM.integrity) {
                    sendSpawnPrivateServer();
                    return;
                } else if (LM.integrity) {
                    sendSpawn("0");
                }
                setTimeout(function () {
                    if (!window.cookieCaptchaOK && LM.integrity) {
                        legendmod.sendNick2(self.playerNick);
                    }
                }, 1800);
            },
            sendTimeOutTokenForBots() {
                if (document.getElementById("userStatus").innerText === "Connected" && window.RequestedTokens > 1) {
                    setTimeout(function () {
                        legendmod.sendTimeOutTokenForBots();
                        if (!window.sendTimeOutTokenBots) {
                            console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " bots started again");
                            legendmod.sendTokenForBots();
                        }
                    }, 10000);
                } else {
                    window.sendFirstTimeTokenBots = false;
                }
            },
            sendSpawn2(temp) {
                var token = temp;
                window.botsSpawncodeNum++;
                window.botsSpawncode[window.botsSpawncodeNum] = token;
                if (document.getElementById("userStatus").innerText === "Connected" && window.RequestedTokens > 1) {
                    window.RequestedTokens--;
                    $("#captchatokens").html(parseInt($("#captchatokens").html()) + 1);
                    legendmod.sendTokenForBots();
                }
                window.connectionBots.send(
                    JSON.stringify({
                        message: "botscode",
                        msg: JSON.stringify(token)
                    })
                );
            },
            sendTokenForBots() {
                for (var i = 0; i < window.captchaOpenedWindow; i++) {
                    if (legendmod.integrity && window.capthaWindow[i] && !window.capthaWindow[i].closed) {
                        window.capthaWindow[i].ProcessParentMessage("doCaptcha");
                    } else if (legendmod.integrity && window.capthaWindow[i] && window.capthaWindow[i].closed) {
                        createCaptchaWindow(i);
                    }
                }
            },
            sendNick2(nick) {
                (this.playerNick = nick), (nick = window.unescape(window.encodeURIComponent(nick)));
                window.Bufferdata = nick;
                var view = this.createView(1 + nick.length);
                view.setUint8(0, 0);
                for (var length = 0; length < nick.length; length++) view.setUint8(length + 1, nick.charCodeAt(length));
                this.sendMessage(view);
            },
            sendPosition(cell, target2, specialcommand) {
                var cursorX, cursorY;
                if (this.isSocketOpen() && this.connectionOpened && (this.clientKey || !legendmod.integrity)) {
                    if (window.multiboxPlayerEnabled && !window.multiboxFollowMouse && !window.autoPlay) {
                        if (defaultmapsettings.multiKeepMoving) {
                            cursorX = this.viewXTrue + this.distX;
                            cursorY = this.viewYTrue + this.distY;
                        }
                    } else if (LM.dance || window.followStraight) {
                        let d = ~~((Date.now() / 40) % 8),
                            distance = 50000;
                        if (window.followStraight) {
                            if (this.cursorX - this.playerX > 0 && this.cursorY - this.playerY > 0) d = 3;
                            else if (this.cursorX - this.playerX < 0 && this.cursorY - this.playerY > 0) d = 5;
                            else if (this.cursorX - this.playerX < 0 && this.cursorY - this.playerY < 0) d = 7;
                            else if (this.cursorX - this.playerX > 0 && this.cursorY - this.playerY < 0) d = 1;
                            else if (this.cursorX - this.playerX < 0) d = 6;
                            else if (this.cursorX - this.playerX > 0) d = 2;
                            else if (this.cursorY - this.playerY > 0) d = 4;
                            else if (this.cursorY - this.playerY < 0) d = 0;
                        }
                        switch (d) {
                            case 7:
                                cursorX = this.playerX - distance;
                                cursorY = this.playerY - distance;
                                break;
                            case 6:
                                cursorX = this.playerX - distance;
                                cursorY = this.playerY;
                                break;
                            case 5:
                                cursorX = this.playerX - distance;
                                cursorY = this.playerY + distance;
                                break;
                            case 4:
                                cursorX = this.playerX;
                                cursorY = this.playerY + distance;
                                break;
                            case 3:
                                cursorX = this.playerX + distance;
                                cursorY = this.playerY + distance;
                                break;
                            case 2:
                                cursorX = this.playerX + distance;
                                cursorY = this.playerY;
                                break;
                            case 1:
                                cursorX = this.playerX + distance;
                                cursorY = this.playerY - distance;
                                break;
                            case 0:
                                cursorX = this.playerX;
                                cursorY = this.playerY - distance;
                                break;
                            default:
                                console.log(d);
                                break;
                        }
                        cursorX = window.legendmod.vector[window.legendmod.vnr][0] ? this.translateX(cursorX) : cursorX;
                        cursorY = window.legendmod.vector[window.legendmod.vnr][1] ? this.translateY(cursorY) : cursorY;
                    } else {
                        if (!window.autoPlay) {
                            if (window.lockPosition) {
                                console.log("LockPosition enabled");
                                return false;
                            }
                            cursorX = window.legendmod.vector[window.legendmod.vnr][0]
                                ? this.translateX(this.cursorX)
                                : this.cursorX;
                            cursorY = window.legendmod.vector[window.legendmod.vnr][1]
                                ? this.translateY(this.cursorY)
                                : this.cursorY;
                            if ((!this.play && this.targeting) || this.pause) {
                                cursorX = this.targetX;
                                cursorY = this.targetY;
                            }
                        } else if (!specialcommand) {
                            if (cell) {
                                cursorX = window.legendmod.vector[window.legendmod.vnr][0]
                                    ? this.translateX(cell.x)
                                    : cell.x;
                                cursorY = window.legendmod.vector[window.legendmod.vnr][1]
                                    ? this.translateY(cell.y)
                                    : cell.y;
                            } else {
                                return false;
                            }
                        }
                        this.distX = cursorX - this.viewXTrue;
                        this.distY = cursorY - this.viewYTrue;
                    }
                    var view = this.createView(13);
                    view.setUint8(0, 16);
                    view.setInt32(1, cursorX, true);
                    view.setInt32(5, cursorY, true);
                    view.setUint32(9, this.protocolKey, true);
                    this.sendMessage(view);
                }
                if (window.userBots.startedBots && window.userBots.isAlive) {
                    window.userBots.mouseX = this.cursorX - window.userBots.offsetX;
                    window.userBots.mouseY = this.cursorY - window.userBots.offsetY;
                    window.connectionBots.send(
                        window.buffers.mousePosition(window.userBots.mouseX, window.userBots.mouseY)
                    );
                }
            },
            sendAccessToken(shapes, options, oW) {
                if (!legendmod.integrity) {
                    return;
                }
                if (LM.accessTokenSent) {
                    return;
                }
                if (!oW) {
                    oW = 102;
                }
                var curr = shapes.length;
                var count = this.clientVersionString.length;
                var data = [oW, 8, 1, 18];
                application.writeUint32(data, curr + count + 23);
                data.push(8, 10, 82);
                application.writeUint32(data, curr + count + 18);
                data.push(8, options, 18, count + 8, 8, 5, 18, count);
                var prev = 0;
                for (; prev < count; prev++) {
                    data.push(this.clientVersionString.charCodeAt(prev));
                }
                data.push(24, 0, 32, 0, 26);
                application.writeUint32(data, curr + 3);
                data.push(10);
                application.writeUint32(data, curr);
                prev = 0;
                for (; prev < curr; prev++) {
                    data.push(shapes.charCodeAt(prev));
                }
                data = new Uint8Array(data);
                var raw_basefont = new DataView(data.buffer);
                this.sendMessage(raw_basefont);
            },
            sendFbToken(token) {
                this.sendAccessToken(token, 2);
            },
            sendGplusToken(token) {
                this.sendAccessToken(token, 4);
            },
            sendRecaptcha(token) {
                var view = this.createView(2 + token.length);
                view.setUint8(0, 86);
                for (var length = 0; length < token.length; length++)
                    view.setUint8(1 + length, token.charCodeAt(length));
                view.setUint8(token.length + 1, 0);
                this.sendMessage(view);
            },
            setClientVersion(version, string) {
                if (window.disableIntegrity != true) {
                    this.clientVersion = version;
                    this.clientVersionString = string;
                    var tempooo;
                    if (window.getLatestconfigVersion) tempooo = "v" + window.getLatestconfigVersion;
                    console.log(
                        "\x1b[32m%s\x1b[34m%s\x1b[0m",
                        consoleMsgLM,
                        " Versions: client:",
                        version,
                        string,
                        "x-proto:",
                        this.xsupportprotoversion,
                        "protocol:",
                        this.protocolVersion,
                        "config:",
                        tempooo,
                        "configId:",
                        window.getLatestID
                    );
                } else {
                    this.clientVersion = 0;
                    this.clientVersionString = string;
                    console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " Client version:", version, string);
                }
            },
            generateClientKey(ip, options) {
                if (!ip.length || !options.byteLength) {
                    return null;
                }
                var x = null;
                var suggestedValue = 1540483477;
                var parsedUrl = new URL(ip);
                var ipCheck = parsedUrl.hostname + parsedUrl.pathname.replace(/\/$/g, "");
                var newLength = ipCheck.length + options.byteLength;
                var uint8Arr = new Uint8Array(newLength);
                var value = 0;
                for (; value < ipCheck.length; value++) {
                    uint8Arr[value] = ipCheck.charCodeAt(value);
                }
                uint8Arr.set(options, ipCheck.length);
                var dataview = new DataView(uint8Arr.buffer);
                var type = newLength - 1;
                var value = (((type - 4) & -4) + 4) | 0;
                var newValue = type ^ 255;
                var offset = 0;
                for (; type > 3; ) {
                    x = Math.imul(dataview.getInt32(offset, true), suggestedValue) | 0;
                    newValue =
                        (Math.imul((x >>> 24) ^ x, suggestedValue) | 0) ^ (Math.imul(newValue, suggestedValue) | 0);
                    type = type - 4;
                    offset = offset + 4;
                }
                switch (type) {
                    case 3:
                        newValue = (uint8Arr[value + 2] << 16) ^ newValue;
                        newValue = (uint8Arr[value + 1] << 8) ^ newValue;
                        break;
                    case 2:
                        newValue = (uint8Arr[value + 1] << 8) ^ newValue;
                        break;
                    case 1:
                        break;
                    default:
                        x = newValue;
                        break;
                }
                if (x != newValue) {
                    x = Math.imul(uint8Arr[value] ^ newValue, suggestedValue) | 0;
                }
                newValue = x >>> 13;
                x = newValue ^ x;
                x = Math.imul(x, suggestedValue) | 0;
                newValue = x >>> 15;
                x = newValue ^ x;
                window.generatedClientKey = x;
                return x;
            },
            shiftKey: function (key) {
                if (window.disableIntegrity != true) {
                    var suggestedValue = 1540483477;
                    key = Math.imul(key, suggestedValue) | 0;
                    key = (Math.imul((key >>> 24) ^ key, suggestedValue) | 0) ^ 114296087;
                    key = Math.imul((key >>> 13) ^ key, suggestedValue) | 0;
                    return (key >>> 15) ^ key;
                } else {
                    return 0;
                }
            },
            shiftMessage: function (view, key, write) {
                if (window.disableIntegrity != true) {
                    var length = 0;
                    if (!write) {
                        for (; length < view.byteLength; length++) {
                            view.setUint8(length, view.getUint8(length) ^ ((key >>> ((length % 4) * 8)) & 255));
                        }
                    } else {
                        for (; length < view.length; length++) {
                            view.writeUInt8(view.readUInt8(length) ^ ((key >>> ((length % 4) * 8)) & 255), length);
                        }
                    }
                    return view;
                } else {
                    return view;
                }
            },
            pingTimer() {
                if (!this.pingUsed) {
                    this.pingUsed = 0;
                }
                if (!this.pingArray) {
                    this.pingArray = [];
                }
                if (this.pingTime) {
                    this.ping = Date.now() - this.pingTime;
                }
                this.pingTime = Date.now();
                this.pingUsed++;
                this.pingArray.push(this.ping);
                if (this.pingUsed === 99) {
                    console.log("standardDeviation", this.pingArray.stDev());
                    this.pingArray = [];
                    this.pingUsed = 0;
                }
            },
            decompressMessage(message) {
                const buffer = window.buffer.Buffer;
                const messageBuffer = new buffer(message.buffer);
                const readMessage = new buffer(messageBuffer.readUInt32LE(1));
                LZ4.decodeBlock(messageBuffer.slice(5), readMessage);
                return readMessage;
            },
            handleMessage(data) {
                if (
                    !$("#server-token").val().includes("replay") &&
                    !$("#server-token").val().includes("imsolo.pro:2109/")
                ) {
                    window.RecordedProtocol[window.temporaryRecordedProtocol][window.catholicCalculator] = data;
                    window.catholicCalculator++;
                }
                var encode = function () {
                    for (var text = ""; ; ) {
                        var i = data.getUint8(s++);
                        if (0 === i) break;
                        text += String.fromCharCode(i);
                    }
                    return text;
                };
                var s = 0;
                var opcode = data.getUint8(s++);
                switch ((54 === opcode && (opcode = 53), opcode)) {
                    case 5:
                        window.testobjectsOpcode5 = data;
                        this.fbOnline = [];
                        for (; s < data.byteLength; ) {
                            let user = {};
                            user.id = data.getUint32(s, true);
                            s += 4;
                            user.fbId = window.decodeURIComponent(window.escape(encode()));
                            for (i = 0; i <= this.leaderboard.length - 1; i++) {
                                if (this.leaderboard[i].id === user.id) {
                                    user.nick = this.leaderboard[i].nick;
                                }
                            }
                            if (!application.customSkinsMap[user.nick + "facebookskin"]) {
                                application.customSkinsMap[user.nick + "facebookskin"] =
                                    `https://graph.facebook.com/${user.fbId}/picture?type=square&width=720&height=720`;
                                application.loadSkin(
                                    application.customSkinsCache,
                                    `https://graph.facebook.com/${user.fbId}/picture?type=square&width=720&height=720`,
                                    "fbSkin"
                                );
                            }
                            this.fbOnline.push(user);
                        }
                        break;
                    case 17:
                        window.testobjectsOpcode17 = data;
                        var x = data.getFloat32(s, true);
                        if (
                            (defaultmapsettings.middleMultiView || window.middleMultiViewFlag) &&
                            legendmod.multiBoxPlayerExists
                        ) {
                        } else if (!window.multiboxPlayerEnabled) {
                            this.viewX = window.legendmod.vector[window.legendmod.vnr][0] ? this.translateX(x) : x;
                        }
                        this.viewXTrue = window.legendmod.vector[window.legendmod.vnr][0] ? this.translateX(x) : x;
                        s += 4;
                        var y = data.getFloat32(s, true);
                        if (
                            (defaultmapsettings.middleMultiView || window.middleMultiViewFlag) &&
                            legendmod.multiBoxPlayerExists
                        ) {
                        } else if (!window.multiboxPlayerEnabled) {
                            this.viewY = window.legendmod.vector[window.legendmod.vnr][1] ? this.translateY(y) : y;
                        }
                        this.viewYTrue = window.legendmod.vector[window.legendmod.vnr][1] ? this.translateY(y) : y;
                        s += 4;
                        this.scale = data.getFloat32(s, true);
                        break;
                    case 18:
                        window.testobjectsOpcode18 = data;
                        if (this.protocolKey) {
                            this.protocolKey = this.shiftKey(this.protocolKey);
                        }
                        this.flushCellsData();
                        break;
                    case 20:
                        this.flushCellsData();
                        break;
                    case 32:
                        window.testobjectsOpcode32 = data;
                        this.playerCellIDs.push(data.getUint32(s, true));
                        if (!this.play) {
                            this.play = true;
                            this.isSpectateEnabled = false;
                            application.hideMenu();
                            this.playerColor = null;
                            application.onPlayerSpawn();
                            window.userBots.isAlive = true;
                            if (window.userBots.startedBots)
                                window.connectionBots.send(new Uint8Array([5, Number(window.userBots.isAlive)]).buffer);
                        }
                        break;
                    case 50:
                        window.testobjectsOpcode50 = data;
                        this.pieChart = [];
                        var a = data.getUint32(s, true);
                        s += 4;
                        for (var n = 0; n < a; n++) this.pieChart.push(data.getFloat32(s, true)), (s += 7);
                        drawRender.drawPieChart();
                        break;
                    case 53:
                        window.testobjectsOpcode53 = data;
                        this.leaderboard = [];
                        this.friends = this.fbOnline.length;
                        this.playerPosition = 0;
                        if (data.getUint8(0) === 54) {
                            const pos = data.getUint16(s, true);
                            s += 2;
                        }
                        for (let position = 0; s < data.byteLength; ) {
                            var flags = data.getUint8(s++);
                            let nick = "";
                            let id = 0;
                            let isFriend = false;
                            let isFBFriend = false;
                            position++;
                            if (flags & 2) {
                                nick = window.decodeURIComponent(window.escape(encode()));
                            }
                            if (flags & 4) {
                                id = data.getUint32(s, true);
                                s += 4;
                            }
                            if (flags & 8) {
                                nick = this.playerNick;
                                id = "isPlayer";
                                this.playerPosition = position;
                            }
                            if (flags & 16) {
                                isFriend = true;
                                this.friends++;
                            }
                            let friend = LM.fbOnline.find((element) => {
                                return element.id === id;
                            });
                            friend != undefined ? (isFBFriend = friend.fbId) : (isFBFriend = false);
                            this.leaderboard.push({
                                nick: nick,
                                id: id,
                                isFriend: isFriend,
                                isFBFriend: isFBFriend
                            });
                        }
                        this.handleLeaderboard();
                        break;
                    case 49:
                        window.testobjectsOpcode49 = data;
                        this.leaderboard = [];
                        var count = data.getUint32(s, true);
                        s += 4;
                        for (i = 0; i < count; ++i) {
                            var isMe = !!data.getUint32(s, true);
                            s += 4;
                            if (isMe) {
                                isMe = "isPlayer";
                            }
                            let nick = window.decodeURIComponent(window.escape(encode()));
                            var temp;
                            if (nick.includes("}")) {
                                temp = nick.split("}")[0].split("{")[1];
                                nick = nick.split("}")[1];
                            }
                            if (!application.customSkinsMap[nick] && temp) {
                                core.registerSkin(
                                    nick,
                                    null,
                                    "https://dkyriak.github.io/imsolo/" + temp + ".png",
                                    null
                                );
                                application.customSkinsMap[nick + "'s imsolo.pro bot"] =
                                    "https://dkyriak.github.io/imsolo/" + temp + ".png";
                            }
                            this.leaderboard.push({
                                id: isMe,
                                nick: nick
                            });
                        }
                        this.handleLeaderboard();
                        break;
                    case 54:
                        console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " opcode: ", data.getUint8(0));
                        window.testobjectsOpcode54 = data;
                        break;
                    case 69:
                        window.testobjectsOpcode65 = data;
                        var u = data.getUint16(s, true);
                        (s += 2), (this.ghostCells = []);
                        var max = 0;
                        var mmax = 0;
                        for (n = 0; n < u; n++) {
                            var d = data.getInt32(s, true);
                            s += 4;
                            var f = data.getInt32(s, true);
                            s += 4;
                            var m = data.getUint32(s, true);
                            s += 5;
                            var g = ~~Math.sqrt(100 * m);
                            this.ghostCells.push({
                                x: window.legendmod.vector[window.legendmod.vnr][0] ? this.translateX(d) : d,
                                y: window.legendmod.vector[window.legendmod.vnr][1] ? this.translateY(f) : f,
                                size: g,
                                mass: m,
                                inView: this.isInView(d, f, g)
                            });
                            if (m > mmax) {
                                mmax = m;
                                max = n;
                            }
                        }
                        if (this.ghostCells[0]) {
                            window.legendmod.bgpi = this.calculatebgpi(this.ghostCells[0].x, this.ghostCells[0].y);
                        } else {
                            window.legendmod.bgpi = 4;
                        }
                        break;
                    case 85:
                        window.testobjectsOpcode85 = data;
                        console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " Captcha requested");
                        if (window.smartbotslimited && legendmod5.autoResp) {
                            core.connect(legendmod.ws);
                            setTimeout(function () {
                                application.autoResp();
                            }, 2000);
                        } else {
                            if (window.captchawidget && grecaptcha) {
                                grecaptcha.reset(window.captchawidget);
                            }
                            window.agarCaptcha.requestCaptcha();
                        }
                        break;
                    case 87:
                        console.log("case 87");
                        window.testobjectsOpcode87 = data;
                        window.agarCaptcha.requestCaptchaV3("play", function (a) {
                            var b = this.createView(2 + a.length);
                            b.setUint8(0, 88);
                            for (var c = 0; c < a.length; c++) b.setUint8(1 + c, a.charCodeAt(c));
                            b.setUint8(a.length + 1, 0);
                            this.sendMessage(b);
                        });
                        break;
                    case 99:
                        window.testobjectsOpcode99 = data;
                        var flag = data.getUint8(s++);
                        var color2 = this.rgb2Hex(data.getUint8(s++), data.getUint8(s++), data.getUint8(s++));
                        var name = window.decodeURIComponent(window.escape(encode()));
                        var message = window.decodeURIComponent(window.escape(encode()));
                        var server = !!(flags & 128),
                            admin = !!(flags & 64),
                            mod = !!(flag & 32);
                        if (server && name !== "SERVER") name = "[SERVER] " + name;
                        if (name === "SERVER") name = "[SERVER]";
                        if (admin) name = "[ADMIN] " + name;
                        if (mod) name = "[MOD] " + name;
                        var time = new Date().toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1");
                        var caseof = 101;
                        if (name === "SERVER") {
                            caseof = 102;
                        }
                        if (name.includes("}")) {
                            name = name.split("}")[1];
                        }
                        if (message.includes("E = split bots")) {
                            message = "For bot commands look at Hotkeys";
                        }
                        this.chatableServer = true;
                        if (message != "WWW.IMSOLO.PRO " && message != "WWW.IMSOLO.PRO" && $("#clantag").val() === "") {
                            application.displayChatMessage(time, caseof, 1000, name + ": " + message);
                        }
                        break;
                    case 102:
                        var msg = new buffer.Buffer(data.buffer.slice(1));
                        this.onMobileData(msg);
                        if (data.byteLength < 20) {
                        }
                        if (data.buffer.byteLength > 1000) {
                            window.testobjects = data;
                            var sampleBytes = new Uint8Array(window.testobjects.buffer);
                            var enc = new TextDecoder();
                            window.testobjects2 = enc.decode(sampleBytes);
                            try {
                                var temp = window.testobjects2.split("").pop().split("R")[0].replace("", "");
                                if (temp && temp.includes("Uskin_custom")) {
                                    window.UserVanillaSkin = EnvConfig.custom_skins_url + temp.substring(1) + ".png";
                                } else if (temp) {
                                    temp = temp.replace("skin_", "").replace(/\W+/g, "");
                                    window.UserVanillaSkin = temp;
                                }
                                window.agarioUID = window.testobjects2.split("$")[1].substr(0, 36);
                                window.agarioID = window.testobjects2
                                    .split("$")[1]
                                    .split("")[1]
                                    .split("")[0]
                                    .replace(/\s/g, "");
                                window.agarioLEVEL = window.testobjects2
                                    .split("$")[1]
                                    .split("(")[0]
                                    .slice(-1)
                                    .charCodeAt();
                                setLevelProgressBar();
                                application.findOwnedVanillaSkin();
                                if (!window.callEveryFullHourCoinDig) {
                                    window.callEveryFullHourCoinDig = true;
                                    callEveryFullHourCoinDigger();
                                }
                            } catch (error) {}
                            window.googlePic = "https" + window.testobjects2.split("https")[1].split("H")[0] + "H";
                            if (window.agarioUID != undefined) {
                                localStorage.setItem("agarioUID", window.agarioUID);
                                localStorage.setItem("agarioID", window.agarioID);
                                $("#UserProfileUUID1").val(agarioUID);
                            } else {
                                window.agarioUID = localStorage.getItem("agarioUID");
                                window.agarioID = localStorage.getItem("agarioID");
                            }
                            if (window.agarioUID && UIDcontroller && !window.checkOneTheUID) {
                                window.checkOneTheUID = true;
                                UIDfunction();
                            }
                            if (window.testobjects2.split('" ')[1]) {
                                window.agarioEncodedUID = window.testobjects2.split('" ')[1].split("=")[0] + "%3D";
                            } else if (window.testobjects2.split('" \x01')[1]) {
                                window.agarioEncodedUID = window.testobjects2.split('" \x01')[1].split("=")[0] + "%3D";
                            }
                        }
                        const node = new Node(data, s);
                        var key_or_value = node.readFlag();
                        if (key_or_value === 1) {
                            node.setContentType();
                        }
                        key_or_value = node.readFlag();
                        if (key_or_value === 2) {
                            node.setUncompressedSize();
                        }
                        key_or_value = node.readFlag();
                        if (key_or_value === 1) {
                            var option = node.readUint32();
                            var response = node.readFlag();
                            var response_2 = node.readUint32();
                            for (var ai = 0; ai < data.length; ai++) console.log(data.getUint8(ai));
                            switch (option) {
                                case 1:
                                    window.testobjects1021 = node;
                                    break;
                                case 10:
                                    window.testobjects10210 = node;
                                    break;
                                case 11:
                                    window.testobjects10211 = node;
                                    break;
                                case 12:
                                    window.testobjects10212 = node;
                                    break;
                                case 13:
                                    window.testobjects10213 = node;
                                    break;
                                case 14:
                                    window.testobjects10214 = node;
                                    break;
                                case 15:
                                    window.testobjects10215 = node;
                                    break;
                                case 16:
                                    window.testobjects10216 = node;
                                    break;
                                case 20:
                                    window.testobjects10220 = node;
                                    if (response === 20) {
                                    }
                                    break;
                                case 21:
                                    window.testobjects10221 = node;
                                    break;
                                case 22:
                                    window.testobjects10222 = node;
                                    break;
                                case 30:
                                    window.testobjects10230 = node;
                                    break;
                                case 31:
                                    window.testobjects10231 = node;
                                    break;
                                case 32:
                                    window.testobjects10232 = node;
                                    break;
                                case 33:
                                    window.testobjects10233 = node;
                                    break;
                                case 34:
                                    window.testobjects10234 = node;
                                    break;
                                case 40:
                                    window.testobjects10240 = node;
                                    break;
                                case 41:
                                    window.testobjects10241 = node;
                                    break;
                                case 42:
                                    window.testobjects10242 = node;
                                    break;
                                case 44:
                                    window.testobjects10244 = node;
                                    break;
                                case 45:
                                    window.testobjects10245 = node;
                                    break;
                                case 47:
                                    window.testobjects10247 = node;
                                    break;
                                case 50:
                                    window.testobjects10250 = node;
                                    break;
                                case 54:
                                    window.testobjects10254 = node;
                                    break;
                                case 55:
                                    window.testobjects10255 = node;
                                    break;
                                case 60:
                                    window.testobjects10260 = node;
                                    break;
                                case 61:
                                    window.testobjects10261 = node;
                                    break;
                                case 62:
                                    window.testobjects10262 = node;
                                    LegendModDeath();
                                    break;
                                case 63:
                                    window.testobjects10263 = node;
                                    break;
                                case 64:
                                    window.testobjects10264 = node;
                                    break;
                                case 65:
                                    window.testobjects10265 = node;
                                    break;
                                case 66:
                                    window.testobjects10266 = node;
                                    break;
                                case 67:
                                    window.testobjects10267 = node;
                                    break;
                                case 68:
                                    window.testobjects10268 = node;
                                    break;
                                case 69:
                                    window.testobjects10269 = node;
                                    break;
                                case 70:
                                    window.testobjects10270 = node;
                                    break;
                                case 71:
                                    window.testobjects10271 = node;
                                    break;
                                case 72:
                                    window.testobjects10272 = node;
                                    break;
                                case 73:
                                    window.testobjects10273 = node;
                                    break;
                                case 74:
                                    window.testobjects10274 = node;
                                    break;
                                case 75:
                                    window.testobjects10275 = node;
                                    break;
                                case 76:
                                    window.testobjects10276 = node;
                                    break;
                                case 77:
                                    window.testobjects10277 = node;
                                    break;
                                case 78:
                                    window.testobjects10278 = node;
                                    break;
                                case 79:
                                    window.testobjects10279 = node;
                                    break;
                                case 80:
                                    window.testobjects10280 = node;
                                    break;
                                case 81:
                                    window.testobjects10281 = node;
                                    break;
                                case 82:
                                    window.testobjects10282 = node;
                                    break;
                                case 83:
                                    window.testobjects10283 = node;
                                    break;
                                case 90:
                                    window.testobjects10290 = node;
                                    break;
                                case 100:
                                    window.testobjects102100 = node;
                                    break;
                                case 101:
                                    window.testobjects102101 = node;
                                    break;
                                case 102:
                                    window.testobjects102102 = node;
                                    break;
                                case 103:
                                    window.testobjects102103 = node;
                                    break;
                                case 104:
                                    window.testobjects102104 = node;
                                    break;
                                case 105:
                                    window.testobjects102105 = node;
                                    break;
                                case 110:
                                    window.testobjects102110 = node;
                                    break;
                                case 111:
                                    window.testobjects102111 = node;
                                    break;
                                case 112:
                                    window.testobjects102112 = node;
                                    break;
                                case 113:
                                    window.testobjects102113 = node;
                                    break;
                                case 114:
                                    window.testobjects102114 = node;
                                    break;
                                case 115:
                                    window.testobjects102115 = node;
                                    break;
                                case 116:
                                    window.testobjects102116 = node;
                                    break;
                                case 117:
                                    window.testobjects102116 = node;
                                    break;
                                case 118:
                                    window.testobjects102116 = node;
                                    break;
                                case 120:
                                    window.testobjects102120 = node;
                                    break;
                                case 121:
                                    window.testobjects102121 = node;
                                    var bytes = [
                                        8, 1, 18, 21, 8, 110, 242, 6, 16, 10, 14, 112, 111, 116, 105, 111, 110, 83, 107,
                                        105, 112, 66, 114, 101, 119
                                    ];
                                    window.core.proxyMobileData(bytes);
                                    break;
                                case 122:
                                    window.testobjects102122 = node;
                                    break;
                                case 123:
                                    window.testobjects102123 = node;
                                    break;
                                case 124:
                                    window.testobjects102124 = node;
                                    break;
                                case 125:
                                    window.testobjects102125 = node;
                                    break;
                                case 130:
                                    window.testobjects102130 = node;
                                    break;
                                case 131:
                                    window.testobjects102131 = node;
                                    var sampleBytes = new Uint8Array(window.testobjects102131.view.buffer);
                                    var enc = new TextDecoder();
                                    window.testobjects102131DEC = enc.decode(sampleBytes);
                                    window.testobjects102131DEC2 = window.testobjects102131DEC.split("")[0];
                                    var matchNew = window.testobjects102131DEC2.split("$");
                                    window.RecordPlayers = [];
                                    for (var i = 1; i < matchNew.length; i++) {
                                        window.RecordPlayers[i] = {};
                                        window.RecordPlayers[i].uid = matchNew[i].split("")[0];
                                        if (matchNew[i].split("")[1])
                                            window.RecordPlayers[i].id = matchNew[i]
                                                .split("")[1]
                                                .split("")[0]
                                                .replace("", "")
                                                .replace("", "");
                                        if (matchNew[i].split("")[1] && matchNew[i].split("")[1].split("")[1])
                                            window.RecordPlayers[i].level = matchNew[i]
                                                .split("")[1]
                                                .split("")[1]
                                                .split('"')[0];
                                        if (matchNew[i].split("")[1] && matchNew[i].split("")[1].split('"')[1])
                                            window.RecordPlayers[i].country = matchNew[i]
                                                .split("")[1]
                                                .split('"')[1]
                                                .split("(")[0]
                                                .replace("", "");
                                        if (matchNew[i].split("")[1])
                                            window.RecordPlayers[i].socialid = matchNew[i].split("")[1].split("")[0];
                                        if (matchNew[i].split(" ")[1])
                                            window.RecordPlayers[i].icon = matchNew[i]
                                                .split(" ")[1]
                                                .split("")[0]
                                                .split("%")[0]
                                                .split('"')[0];
                                        else if (matchNew[i].split("")[1])
                                            window.RecordPlayers[i].icon = matchNew[i]
                                                .split("")[1]
                                                .split("")[0]
                                                .substr(1)
                                                .split('"')[0];
                                    }
                                    userLeaguesInfoResponse();
                                    break;
                                case 132:
                                    window.testobjects102132 = node;
                                    break;
                                case 141:
                                    window.testobjects102141 = node;
                                    break;
                                case 142:
                                    window.testobjects102142 = node;
                                    break;
                                case 143:
                                    window.testobjects102143 = node;
                                    break;
                                case 145:
                                    window.testobjects102145 = node;
                                    break;
                                case 146:
                                    window.testobjects102146 = node;
                                    break;
                                case 147:
                                    window.testobjects102147 = node;
                                    break;
                                case 150:
                                    window.testobjects102150 = node;
                                    break;
                                case 151:
                                    window.testobjects102151 = node;
                                    break;
                                case 152:
                                    window.testobjects102152 = node;
                                    break;
                                case 160:
                                    window.testobjects102160 = node;
                                    break;
                                case 170:
                                    window.testobjects102170 = node;
                                    break;
                                case 171:
                                    window.testobjects102171 = node;
                                    break;
                                case 180:
                                    window.testobjects102180 = node;
                                    break;
                                case 181:
                                    window.testobjects102181 = node;
                                    break;
                                case 182:
                                    window.testobjects102182 = node;
                                    break;
                                case 183:
                                    window.testobjects102183 = node;
                                    break;
                                case 184:
                                    window.testobjects102184 = node;
                                    break;
                                case 185:
                                    window.testobjects102185 = node;
                                    break;
                                case 186:
                                    window.testobjects102186 = node;
                                    break;
                                default:
                                    window.testobjects102default = node;
                                    break;
                            }
                        }
                        break;
                    case 103:
                        window.testobjectsOpcode103 = data;
                        this.accessTokenSent = true;
                        if (window.master.context === "facebook") {
                            this.sendFBIDS(window.master.fbUsers);
                        }
                        break;
                    case 104:
                        console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " Logout forced");
                        logout();
                        window.testobjectsOpcode104 = data;
                        break;
                    case 112:
                        console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " opcode: ", data.getUint8(0));
                        window.testobjectsOpcode112 = data;
                        break;
                    case 114:
                        console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " opcode: ", data.getUint8(0));
                        window.testobjectsOpcode114 = data;
                        break;
                    case 160:
                        window.testobjectsOpcode160 = data;
                        let num = 0;
                        let friendX = 0,
                            friendY = 0,
                            friendNick = null;
                        for (; s < data.byteLength; ) {
                            num++;
                            friendX = data.getUint16(s, true);
                            if (friendX > 32250) {
                                friendX -= 65500;
                            }
                            s += 2;
                            friendY = data.getUint16(s, true);
                            if (friendY > 32250) {
                                friendY -= 65500;
                            }
                            s += 2;
                            if (s < data.byteLength) {
                                friendNick = window.decodeURIComponent(window.escape(encode()));
                            } else {
                                friendNick = "";
                            }
                            this.arrowFB[0].visible = true;
                            this.arrowFB[0].x = friendX;
                            this.arrowFB[0].y = friendY;
                            this.arrowFB[0].nick = friendNick != "" ? friendNick : this.arrowFB[0].nick;
                        }
                        break;
                    case 161:
                        window.testobjectsOpcode161 = data;
                        this.arrowFB[0].visible = false;
                        break;
                    case 128:
                        console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " opcode: ", data.getUint8(0));
                        console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " client outdated");
                        window.testobjectsOpcode128 = data;
                        break;
                    case 176:
                        window.testobjectsOpcode176 = data;
                        this.battleRoyale.startTime = data.getUint32(s, true);
                        break;
                    case 177:
                        window.testobjectsOpcode177 = data;
                        this.battleRoyale.joined = true;
                        break;
                    case 178:
                        window.testobjectsOpcode178 = data;
                        this.battleRoyale.players = data.getUint16(s, true);
                        s += 2;
                        var y = data.getUint16(s, true);
                        (s += 2),
                            y || ((this.battleRoyale.state = 0), (this.battleRoyale.joined = false)),
                            3 & y &&
                                ((this.battleRoyale.state = data.getUint8(s++)),
                                (this.battleRoyale.x = data.getInt32(s, true)),
                                (s += 4),
                                (this.battleRoyale.y = data.getInt32(s, true)),
                                (s += 4),
                                (this.battleRoyale.radius = data.getUint32(s, true)),
                                (s += 4),
                                (this.battleRoyale.shrinkTime = 1000 * data.getUint32(s, true)),
                                (s += 4),
                                this.battleRoyale.shrinkTime &&
                                    ((this.battleRoyale.timeLeft = ~~(
                                        (this.battleRoyale.shrinkTime - Date.now() + this.serverTimeDiff) /
                                        1000
                                    )),
                                    this.battleRoyale.timeLeft < 0 && (this.battleRoyale.timeLeft = 0))),
                            2 & y &&
                                ((this.battleRoyale.targetX = data.getInt32(s, true)),
                                (s += 4),
                                (this.battleRoyale.targetY = data.getInt32(s, true)),
                                (s += 4),
                                (this.battleRoyale.targetRadius = data.getUint32(s, true)));
                        this.handleLeaderboard();
                        break;
                    case 179:
                        window.testobjectsOpcode179 = data;
                        y = data.getUint8(s);
                        window.decodeURIComponent(escape(encode()));
                        y || window.decodeURIComponent(escape(encode()));
                        break;
                    case 180:
                        window.testobjectsOpcode181 = data;
                        this.battleRoyale.joined = false;
                        this.battleRoyale.rank = [];
                        this.battleRoyale.playerRank = data.getUint32(s, true);
                        s += 8;
                        var profiles = data.getUint16(s, true);
                        s += 2;
                        for (n = 0; n < profiles; n++) {
                            var ogarcopythelb = window.decodeURIComponent(escape(encode()));
                            v = data.getUint32(s, true);
                            s += 4;
                            this.battleRoyale.rank.push({
                                place: v,
                                name: ogarcopythelb
                            });
                        }
                        var temp =
                            "<b>[" + Premadeletter123 + ']:</b> <font color="yellow"><b>Battle Royal Ranks:</b></font>';
                        for (var i = 0; i < legendmod.battleRoyale.rank.length; i++) {
                            temp +=
                                "<br>" +
                                legendmod.battleRoyale.rank[i].place +
                                ". " +
                                legendmod.battleRoyale.rank[i].name;
                        }
                        temp +=
                            "<br>" +
                            'Your rank: <font color="yellow"><b>' +
                            legendmod.battleRoyale.playerRank +
                            "</b></font>";
                        toastr.info(temp);
                        break;
                    case 226:
                        window.testobjectsOpcode226 = data;
                        var extraOptions = data.getUint16(1, !![]);
                        data = this.createView(3);
                        data.setUint8(0, 227);
                        data.setUint16(1, extraOptions);
                        this.sendMessage(data);
                        break;
                    case 241:
                        window.testobjectsOpcode241 = data;
                        this.protocolKey = data.getUint32(s, true);
                        console.log(
                            "\x1b[32m%s\x1b[34m%s\x1b[0m",
                            consoleMsgLM,
                            " Received protocol key:",
                            this.protocolKey
                        );
                        window.generatedProtocolKey = this.protocolKey;
                        var key = new Uint8Array(data.buffer, (s += 4));
                        this.clientKey = this.generateClientKey(this.ws, key);
                        if (window.master && window.master.login) {
                            window.master.login();
                        }
                        break;
                    case 242:
                        window.testobjectsOpcode242 = data;
                        this.serverTime = 1000 * data.getUint32(s, true);
                        this.serverTimeDiff = Date.now() - this.serverTime;
                        break;
                    case 255:
                        window.testobjectsOpcode255 = data;
                        this.handleSubmessage(data);
                        break;
                    case 16:
                        this.updateCells(new window.buffer.Buffer(data.buffer), s);
                        break;
                    case 64:
                        var message = new window.buffer.Buffer(data.buffer);
                        this.viewMinX = message.readDoubleLE(s);
                        s += 8;
                        this.viewMinY = message.readDoubleLE(s);
                        s += 8;
                        this.viewMaxX = message.readDoubleLE(s);
                        s += 8;
                        this.viewMaxY = message.readDoubleLE(s);
                        this.setMapOffset(this.viewMinX, this.viewMinY, this.viewMaxX, this.viewMaxY);
                        if (
                            ~~(this.viewMaxX - this.viewMinX) === LM.mapSize &&
                            ~~(this.viewMaxY - this.viewMinY) === LM.mapSize
                        ) {
                            window.userBots.offsetX = (this.viewMinX + this.viewMaxX) / 2;
                            window.userBots.offsetY = (this.viewMinY + this.viewMaxY) / 2;
                        }
                        break;
                    default:
                        console.log("\x1b[32m%s\x1b[34m%s\x1b[0m", consoleMsgLM, " Unknown opcode:", data.getUint8(0));
                }
            },
            onMobileData: function (msg) {
                if (msg == null) {
                    return;
                }
                const response = window.decodeMobileData(msg);
                this.unpackageMessage(response);
            },
            unpackageMessage: function (r) {
                var type = r.uncompressedData.type;
                if (defaultmapsettings.showDevConsole) console.log(r);
                switch (type) {
                    case 11:
                        this.user = {
                            coins: 0,
                            dna: 0,
                            trophy: 0,
                            boosts: {},
                            rushBoosts: {},
                            skins: {},
                            skinPieces: {},
                            potions: {},
                            potionsStatus: {},
                            skipBrew: {}
                        };
                        var u = r.uncompressedData.loginResponseField;
                        if (window.coinsTimer) clearTimeout(window.coinsTimer);
                        window.coinsTimer = setTimeout(() => {
                            window.autocoins();
                        }, 3000);
                        window.localStorage.setItem("getLatestID", u.latestConfiguration);
                        this.updateWalletInfo(u.userWallet);
                        this.displayActiveBoosts(u.userBoosts);
                        this.user.stats = u.userStats;
                        this.displayStats(u.userStats);
                        this.updateEvents(u.userTimedEvents);
                        this.displayActiveQuests(u.userActiveQuests);
                        this.createSkinsHTML();
                        this.updateUserSettings(u.userSettings);
                        this.updateUserInfo(u.userInfo);
                        this.updatePotions(u.userPotions);
                        break;
                    case 20:
                        var u = r.uncompressedData.disconnectField;
                        this.disconnectMessage(u.reason);
                        window.loggedIn = false;
                        window.logout && window.logout();
                        break;
                    case 22:
                        console.log("returnMessage = r.get_noProperResponseField();");
                        break;
                    case 31:
                        if (window.agarpingstarted) drawRender.ping = Date.now() - window.agarpingstarted;
                        break;
                    case 33:
                        console.log("returnMessage = r.get_configurationChangeField();");
                        break;
                    case 62:
                        var u = r.uncompressedData.gameOverField;
                        this.displayStats(u.userStats);
                        var exp = 100,
                            i = u.xpLevelUpdates[0];
                        if (i.finalLevel != 100) exp = ~~((i.finalXpForLevel * 100) / this.agarExp(i.finalLevel));
                        $(".progress-bar-striped").width(exp + "%");
                        $(".progress-bar-star3").text(i.finalLevel);
                        $(".progress-bar-star").text(i.finalLevel);
                        this.updateProducts(u.productUpdates);
                        if (u.potionInfo && u.potionInfo.newUserPotion) {
                            this.newPotion(u.potionInfo.newUserPotion);
                        }
                        if (defaultmapsettings.gameOverStats) {
                            this.showSessionStats(u.gameSessionStats);
                        }
                        break;
                    case 71:
                        console.log("returnMessage = r.get_softPurchaseResponseField();");
                        break;
                    case 74:
                        console.log("returnMessage = r.get_inappPurchaseResponseField();");
                        break;
                    case 75:
                        console.log("returnMessage = r.get_walletUpdatesField();");
                        break;
                    case 76:
                        console.log("returnMessage = r.get_purchaseWalletUpdatesField();");
                        break;
                    case 78:
                        console.log("returnMessage = r.get_offerBundleResponseField();");
                        break;
                    case 81:
                        var u = r.uncompressedData.updateUserSettingsResponseField;
                        this.updateUserSettings(u.updatedUserSettings);
                        break;
                    case 83:
                        console.log("returnMessage = r.get_userStatsResponseField();");
                        break;
                    case 101:
                        console.log("returnMessage = r.get_claimGiftsResponseField();");
                        break;
                    case 105:
                        console.log("returnMessage = r.get_facebookInvitationRewardUpdatesField();");
                        break;
                    case 111:
                        var u = r.uncompressedData.activateTimedEventResponseField;
                        this.updateProducts(u.productUpdates);
                        this.updateEvents([u.userTimedEvent]);
                        break;
                    case 113:
                        var u = r.uncompressedData.activateBoostResponseField;
                        this.updateWalletInfo([u.productUpdates[0].userWalletItem]);
                        this.displayActiveBoosts([u.userBoostItem]);
                        break;
                    case 115:
                        var u = r.uncompressedData.activateQuestResponseField;
                        this.updateProducts(u.productUpdates);
                        this.displayActiveQuests([u.userQuest]);
                        break;
                    case 116:
                        console.log("returnMessage = r.get_userTimedEventUpdatesField();");
                        break;
                    case 121:
                        console.log("returnMessage = r.get_openPotionForProductResponseField();");
                        break;
                    case 123:
                        var u = r.uncompressedData.brewPotionForSlotResponseField;
                        this.updatePotions(u.userPotions);
                        break;
                    case 125:
                        var u = r.uncompressedData.openPotionForSlotResponseField;
                        this.updateProducts(u.productUpdates);
                        this.updatePotions(u.userPotions);
                        break;
                    case 131:
                        console.log("returnMessage = r.get_userLeaguesInfoResponseField();");
                        break;
                    case 132:
                        console.log("returnMessage = r.get_userLeaguesPassUpdateField();");
                        break;
                    case 151:
                        console.log("returnMessage = r.get_userSkinsCreateResponseField();");
                        break;
                    case 170:
                        var u = r.uncompressedData.actionCountersUpdateField,
                            prev = this.user.actionCounters;
                        if (u.potionsObtained > prev.potionsObtained)
                            toastr.info("<b>[" + Premadeletter123 + "]:</b> New potion");
                        if (u.questsCompleted > prev.questsCompleted)
                            toastr.info("<b>[" + Premadeletter123 + "]:</b> Quest completed");
                        if (u.skinsCreated > prev.skinsCreated)
                            toastr.info("<b>[" + Premadeletter123 + "]:</b> Skin created");
                        break;
                    case 184:
                        console.log("returnMessage = r.get_activateRewardLinkResponseField();");
                        break;
                    case 186:
                        console.log("returnMessage = r.get_genericVideoAdRewardTokenResponseField();");
                        break;
                    default:
                        console.log("unknown type", type);
                }
            },
            disconnectMessage(type) {
                switch (type) {
                    case 1:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Incompatible client");
                        break;
                    case 2:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Packet not authorized");
                        break;
                    case 3:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Login elsewhere");
                        break;
                    case 4:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Server offline");
                        break;
                    case 5:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. User banned");
                        break;
                    case 6:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Ping error");
                        break;
                    case 7:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Unknown game type");
                        break;
                    case 8:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Too many operations");
                        break;
                    case 9:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Unreachable realm");
                        break;
                    case 10:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. User deleted");
                        break;
                    case 11:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Not authorized by realm");
                        break;
                    case 12:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Bad request");
                        break;
                    case 13:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Reset by peer");
                        break;
                    case 14:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Invalid token");
                        break;
                    case 15:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Expired token");
                        break;
                    case 16:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. State transfer error");
                        break;
                    default:
                        toastr.error("<b>[" + Premadeletter123 + "]:</b> User disconnected. Unknown error: " + type);
                }
            },
            updateProducts(prod) {
                for (var i = 0; i < prod.length; i++) {
                    this.updateWalletInfo([prod[i].userWalletItem]);
                }
            },
            updateWalletInfo(items) {
                for (var i = 0; i < items.length; i++) {
                    var type = items[i].type;
                    switch (type) {
                        case 1:
                            var name = items[i].productId;
                            switch (name) {
                                case "coin":
                                    this.user.coins = items[i].amount;
                                    $("#coins").html(`💰` + this.user.coins);
                                    break;
                                case "dna":
                                    this.user.dna = items[i].amount;
                                    $("#dna").html(`🧬` + this.user.dna);
                                    break;
                                case "create_skin_token_for_vip_weekly":
                                    break;
                                default:
                                    console.log("unknown item", items[i]);
                            }
                            break;
                        case 2:
                            this.user.boosts[items[i].productId] = items[i].amount;
                            $('#s-boost option[value="' + items[i].productId + '"]').text(
                                " (" +
                                    items[i].amount +
                                    ") " +
                                    " [" +
                                    application.boostsInfo[items[i].productId].price +
                                    "]  " +
                                    application.boostsInfo[items[i].productId].name
                            );
                            break;
                        case 3:
                            var skin = this.getLink(items[i].productId);
                            if (skin) {
                                var url = this.urlReplaces.hasOwnProperty(skin[0])
                                        ? this.urlReplaces[skin[0]]
                                        : skin[0],
                                    pID = items[i].productId;
                                if (pID.includes("_level_") && this.user.skins.hasOwnProperty(skin[0])) {
                                    if (
                                        Number(pID[pID.length - 1]) <
                                        Number(this.user.skins[skin[0]].productId[pID.length - 1])
                                    ) {
                                        pID = this.user.skins[skin[0]].productId;
                                    }
                                }
                                this.user.skins[skin[0]] = {
                                    amount: items[i].amount,
                                    type: skin[1],
                                    url: url,
                                    productId: pID
                                };
                            } else {
                            }
                            break;
                        case 4:
                            if (items[i].amount > 0) window.activateQuest();
                            break;
                        case 5:
                            this.user.rushBoosts[items[i].productId] = items[i].amount;
                            break;
                        case 6:
                            this.user.potions[items[i].productId] = items[i].amount;
                            break;
                        case 7:
                            this.user.trophy = items[i].amount;
                            $("#trophy").html(`🏅` + this.user.trophy);
                            break;
                        case 8:
                            this.user.skinPieces[items[i].productId] = items[i].amount;
                            break;
                        case 9:
                            this.user.skipBrew[items[i].productId] = items[i].amount;
                            break;
                        case 10:
                            break;
                        case 11:
                            var skin = this.getLink(items[i].productId),
                                url = this.urlReplaces.hasOwnProperty(skin[0]) ? this.urlReplaces[skin[0]] : skin[0];
                            if (skin)
                                this.user.skins[skin[0]] = {
                                    amount: items[i].amount,
                                    type: skin[1],
                                    url: url,
                                    productId: items[i].productId
                                };
                            break;
                        case 12:
                            break;
                        case 13:
                            var name = items[i].productId;
                            switch (name) {
                                case "arena_event_token":
                                    break;
                                case "season_token":
                                    break;
                                default:
                                    console.log("unknown item", items[i]);
                            }
                            break;
                        case 14:
                            break;
                        default:
                            console.log("unknown item", items[i]);
                    }
                }
            },
            showSessionStats(u) {
                toastr.info(
                    "<b>[" +
                        Premadeletter123 +
                        "]:</b><br> " +
                        '<b class="message-nick">Final mass:</b> ' +
                        u.finalMass +
                        "<br>" +
                        '<b class="message-nick">Final position:</b> ' +
                        u.finalPosition +
                        "<br>" +
                        '<b class="message-nick">Food eaten:</b> ' +
                        u.foodEaten +
                        "<br>" +
                        '<b class="message-nick">Highest mass:</b> ' +
                        u.highestMass +
                        "<br>" +
                        '<b class="message-nick">Longest time alive:</b> ' +
                        u.longestTimeAlive +
                        "<br>" +
                        '<b class="message-nick">Mass consumed:</b> ' +
                        u.massConsumed +
                        "<br>" +
                        '<b class="message-nick">Normal cells eaten:</b> ' +
                        u.normalCellsEaten +
                        "<br>" +
                        '<b class="message-nick">Players eaten:</b> ' +
                        u.playersEaten +
                        "<br>" +
                        '<b class="message-nick">Time on leaderboard:</b> ' +
                        u.timeInLeaderboard +
                        "<br>" +
                        '<b class="message-nick">Total time:</b> ' +
                        u.timeTotal +
                        "<br>" +
                        '<b class="message-nick">Top position:</b> ' +
                        u.topPosition +
                        "<br>" +
                        '<b class="message-nick">Viruses eaten:</b> ' +
                        u.virusesEaten
                );
            },
            updateEvents(event) {
                if (event.length === 0) window.questActivationReq();
                for (var i = 0; i < event.length; i++) {
                    var e = event[i],
                        type = e.eventId,
                        timer = e.nextAvailableInSeconds * 1000;
                    switch (type) {
                        case "dailyQuest":
                            if (window.dailyQuestTimer) clearTimeout(window.dailyQuestTimer);
                            window.dailyQuestTimer = setTimeout(() => {
                                window.questActivationReq();
                            }, timer);
                            break;
                        case "hourlyBonus":
                            if (window.coinsTimer) clearTimeout(window.coinsTimer);
                            window.coinsTimer = setTimeout(() => {
                                window.autocoins();
                            }, timer);
                            break;
                        case "potionSkipBrew":
                            console.log("can open after", timer / 60000);
                            break;
                        default:
                            console.log("unknown event", e);
                    }
                }
            },
            newPotion(s) {
                if (window.autobrewTimer) clearTimeout(window.autobrewTimer);
                window.autobrewTimer = setTimeout(() => {
                    LM.autobrew();
                }, 3000);
                var t = s.productId,
                    r = s.secondsRemaining,
                    potion = "potion" + s.slot,
                    time = new Date(Date.now() + r * 1000),
                    expire = time.toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1");
                this.user.potionsStatus[potion] = {
                    type: t,
                    status: s.status,
                    expires: time,
                    slot: s.slot
                };
                $(`#${potion} img`).attr("src", `https://www.legendmod.ml/banners/${t}.png`);
                if (s.status === 1) {
                    if (defaultmapsettings.autobrewing && this.user.brewingEnd < Date.now()) window.brewPotion(s.slot);
                    $(`#${potion} img`).css("border-color", "red");
                    $(`#${potion} div`).css("border-color", "red");
                    $(`#${potion} div`).text("brew");
                }
                this.user.emptySlots -= 1;
            },
            updatePotions(slots) {
                var empty = ["potion1", "potion2", "potion3"];
                this.user.brewedSlots = 0;
                if (window.autobrewTimer) clearTimeout(window.autobrewTimer);
                window.autobrewTimer = setTimeout(() => {
                    LM.autobrew();
                }, 3000);
                for (var i = 0; i < slots.length; i++) {
                    var s = slots[i],
                        t = s.productId,
                        r = s.secondsRemaining,
                        potion = "potion" + s.slot,
                        time = new Date(Date.now() + r * 1000),
                        expire = time.toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1"),
                        index = empty.indexOf(potion);
                    if (index > -1) empty.splice(index, 1);
                    this.user.potionsStatus[potion] = {
                        type: t,
                        status: s.status,
                        expires: time,
                        slot: s.slot
                    };
                    $(`#${potion} img`).attr("src", `https://www.legendmod.ml/banners/${t}.png`);
                    if (s.status === 1) {
                        $(`#${potion} img`).css("border-color", "red");
                        $(`#${potion} div`).css("border-color", "red");
                        $(`#${potion} div`).text("brew");
                    } else if (s.status === 2) {
                        this.user.brewingEnd = time;
                        if (window.autobrewTimer) clearTimeout(window.autobrewTimer);
                        window.autobrewTimer = setTimeout(() => {
                            LM.autobrew();
                        }, r * 1000);
                        $(`#${potion} img`).css("border-color", "yellow");
                        $(`#${potion} div`).css("border-color", "yellow");
                        $(`#${potion} div`).text(expire);
                    } else if (s.status === 3) {
                        this.user.brewedSlots++;
                        $(`#${potion} img`).css("border-color", "green");
                        $(`#${potion} div`).css("border-color", "green");
                        $(`#${potion} div`).text("open");
                    }
                }
                this.user.emptySlots = empty.length;
                empty.forEach((potion) => {
                    $(`#${potion} img`).attr("src", `https://www.legendmod.ml/banners/potion_empty.png`);
                    $(`#${potion} img`).css("border-color", "grey");
                    $(`#${potion} div`).css("border-color", "grey");
                    $(`#${potion} div`).text("empty");
                });
            },
            autobrew() {
                if (
                    defaultmapsettings.autobrewing &&
                    (window.master.context === "facebook" || window.master.context === "google")
                ) {
                    for (var potion of Object.values(LM.user.potionsStatus)) {
                        if (potion.status === 1) {
                            window.brewPotion(potion.slot);
                            break;
                        }
                    }
                }
            },
            getPotionForOpen() {
                if (window.master.context === "facebook" || window.master.context === "google") {
                    for (var potion of Object.values(LM.user.potionsStatus)) {
                        if (potion.status === 3 || (potion.status === 2 && this.user.brewingEnd < Date.now())) {
                            window.openPotion(potion.slot);
                            break;
                        }
                    }
                }
            },
            updateUserSettings(s) {
                for (var i = 0; i < s.length; i++) {
                    var key = s[i].key;
                    switch (key) {
                        case 1:
                            var skin = this.getLink(s[i].valueString);
                            if (skin && skin[0]) {
                                url = this.urlReplaces.hasOwnProperty(skin[0]) ? this.urlReplaces[skin[0]] : skin[0];
                                $(".vanilla-skin-preview").attr("src", url);
                            }
                            break;
                        case 2:
                            break;
                        case 3:
                            break;
                        case 4:
                            break;
                        case 5:
                            break;
                        case 6:
                            break;
                        case 7:
                            break;
                        case 8:
                            break;
                        case 9:
                            break;
                        case 10:
                            break;
                        case 11:
                            break;
                        case 12:
                            break;
                        case 13:
                            this.user.showOnline = s[i].valueInt32;
                            break;
                        default:
                            console.log("unknown settings", s[i]);
                    }
                }
            },
            urlReplaces: {},
            getImg(url, name, callback) {
                const app = this;
                var img = new Image();
                img.crossOrigin = "anonymous";
                img.setAttribute("alt", name);
                img.onload = function () {
                    if (this.complete && this.width && this.height) {
                        callback(img);
                    }
                };
                img.onerror = function () {
                    if (url.includes("configs-web.agario.miniclippt")) {
                        var newURL = "https://www.legendmod.ml/vanillaskins/" + url.split("/").pop();
                        app.urlReplaces[url] = newURL;
                        app.user.skins[url].url = newURL;
                        app.getImg(newURL, name, callback);
                        return newURL;
                    } else if (url.includes('jimboy3100.github.io/vanillaskins/"')) {
                        if (!application.brokenSkins.hasOwnProperty(url)) {
                            application.brokenSkins[url] = 1;
                            application.messageToDiscord("Unknown skin: ", url);
                        }
                        return url;
                    }
                };
                img.src = url;
            },
            getLink(link) {
                var type = "premium";
                if (link != null) {
                    if (link.includes && link.includes("custom_")) {
                        type = "custom";
                        return ["https://configs.agario.miniclippt.com/live/custom_skins/" + link + ".png", type];
                    } else if (link.includes && link.includes("_level_")) {
                        type = "potion";
                        var link1 = link.replace("skin_", "");
                        link1 = link1.replace("_level_1", "").replace("_level_2", "").replace("_level_3", "");
                        link1 = link1.charAt(0).toUpperCase() + link1.slice(1);
                        link1 = makeUpperCaseAfterUnderline(link1);
                        return [
                            "https://configs-web.agario.miniclippt.com/live/" + window.agarversion + link1 + ".png",
                            type
                        ];
                    } else if (window.LMAgarGameConfiguration != undefined) {
                        for (var player = 0; player < window.EquippableSkins.length; player++) {
                            if (
                                window.EquippableSkins[player].productId === link &&
                                window.EquippableSkins[player].image != "uses_spine"
                            ) {
                                return [
                                    "https://configs-web.agario.miniclippt.com/live/" +
                                        window.agarversion +
                                        window.EquippableSkins[player].image,
                                    type
                                ];
                            }
                        }
                    }
                }
            },
            createSkinsHTML() {
                const s = this.user.skins;
                $("#player-skins").html(``);
                var callback = function (img) {
                    img.style = "display:inline-block;width:100px;height:100px;border-radius: 50px;";
                    $("#player-skins").append(img);
                };
                for (var [key, value] of Object.entries(s)) {
                    this.getImg(value.url, value.productId, callback);
                }
            },
            displayActiveBoosts(items) {
                for (var i = 0; i < items.length; i++) {
                    var item = items[i];
                    if (item.productId[0] === "x") {
                        $("#xp-active").html(
                            `${application.boostsInfo[item.productId].name} expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                        );
                    } else if (item.productId[0] === "m") {
                        $("#mass-active").html(
                            `${application.boostsInfo[item.productId].name} expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                        );
                    }
                }
            },
            displayActiveQuests(items) {
                if (items.length === 0) window.questActivationReq();
                for (var i = 0; i < items.length; i++) {
                    var item = items[i],
                        type = item.type;
                    switch (type) {
                        case "normal_cells_eaten":
                            $("#quest-active").html(
                                `Eat ${item.goal} cells. Expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                            );
                            break;
                        case "viruses_eaten":
                            $("#quest-active").html(
                                `Eat ${item.goal} viruses. Expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                            );
                            break;
                        case "food_eaten":
                            $("#quest-active").html(
                                `Eat ${item.goal} dots. Expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                            );
                            break;
                        case "highest_mass":
                            $("#quest-active").html(
                                `Reach ${item.goal} mass. Expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                            );
                            break;
                        case "top_position":
                            $("#quest-active").html(
                                `Reach TOP-${item.goal} position. Expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                            );
                            break;
                        case "time_total":
                            $("#quest-active").html(
                                `Survive ${item.goal / 60} minutes. Expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                            );
                            break;
                        default:
                            $("#quest-active").html(
                                `${type} : ${item.goal}. Expires at ${new Date(Date.now() + item.expiresInSeconds * 1000).toTimeString().replace(/^(\d{2}:\d{2}).*/, "$1")}`
                            );
                    }
                }
            },
            displayStats(s) {
                window.LMscore = Math.trunc(s.allTimeScore / 2000000);
                if (window.LMscore > 40) {
                    PremiumUsersLMscore();
                }
                $(".progress-bar-striped2").width(window.LMscore + "%");
                $(".progress-bar-star2").text(window.LMscore);
                $("#stats-content").html(`
All time score     : ${s.allTimeScore}<br/>
Games played      : ${s.gamesPlayed}<br/>
Highest mass      : ${s.highestMass}<br/>
Longest time alive : ${(s.longestTimeAlive / 3600).toFixed(3)} H<br/>
Mass consumed     : ${s.massConsumed}<br/>
Most cells eaten   : ${s.mostCellsEaten}
      `);
            },
            updateUserInfo(i) {
                var exp = 100;
                if (i.level != 100) exp = ~~((i.xp * 100) / this.agarExp(i.level));
                $(".progress-bar-striped").width(exp + "%");
                $(".progress-bar-star3").text(i.level);
                $(".progress-bar-star").text(i.level);
                this.user.actionCounters = i.actionCounters;
                $("#user-info").html(`
Account age     : ${~~(i.accountAge / 3600 / 24)}D<br/>
Potions obtained : ${i.actionCounters.potionsObtained}<br/>
Quests completed      : ${i.actionCounters.questsCompleted}<br/>
Skins created : ${i.actionCounters.skinsCreated}<br/>
Country     : ${i.latestCountryCode}<br/>
Game name     : ${i.displayName}<br/>
      `);
            },
            agarExp(q) {
                var s = {};
                var i = 0,
                    exp = 0;
                for (i = 1; i <= q; i++) {
                    exp += i * 100;
                }
                exp -= 500;
                if (q <= 4) {
                    exp = q === 1 ? 50 : q === 2 ? 125 : q === 3 ? 250 : 500;
                }
                return exp;
            },
            handleSubmessage(message) {
                var e = 0;
                switch ((message = this.decompressMessage(message)).readUInt8(e++)) {
                    case 16:
                        this.updateCells(message, e);
                        break;
                    case 64:
                        this.viewMinX = message.readDoubleLE(e);
                        e += 8;
                        this.viewMinY = message.readDoubleLE(e);
                        e += 8;
                        this.viewMaxX = message.readDoubleLE(e);
                        e += 8;
                        this.viewMaxY = message.readDoubleLE(e);
                        this.setMapOffset(this.viewMinX, this.viewMinY, this.viewMaxX, this.viewMaxY);
                        if (
                            ~~(this.viewMaxX - this.viewMinX) === LM.mapSize &&
                            ~~(this.viewMaxY - this.viewMinY) === LM.mapSize
                        ) {
                            window.userBots.offsetX = (this.viewMinX + this.viewMaxX) / 2;
                            window.userBots.offsetY = (this.viewMinY + this.viewMaxY) / 2;
                        }
                        break;
                    default:
                        console.log(
                            "\x1b[32m%s\x1b[34m%s\x1b[0m",
                            consoleMsgLM,
                            " Unknown sub opcode:",
                            message.readUInt8(0)
                        );
                }
            },
            handleLeaderboard() {
                window.teammatenicks = [];
                window.teammatelegendmodnicks = [];
                if (application.top5) {
                    for (i = 0; i < application.top5.length; i++) {
                        window.teammatelegendmodnicks.push(application.top5[i].nick);
                    }
                }
                window.teammatenicks = window.teammatelegendmodnicks;
                if (window.agartoolteammatenicks != undefined) {
                    window.teammatenicks = window.teammatenicks.concat(window.agartoolteammatenicks);
                }
                let text = "";
                let teamText = "";
                this.playerPositionMulti = null;
                for (
                    var temp = 0;
                    temp < this.leaderboard.length && defaultmapsettings.leaderboardlimit != temp;
                    temp++
                ) {
                    var html = "<span>";
                    if (this.leaderboard[temp].id === "isPlayer") {
                        html = '<span class="me">';
                    } else if (
                        LM.multiBoxPlayerExists &&
                        this.leaderboard[temp].nick === profiles[application.selectedOldProfile].nick &&
                        this.leaderboard[temp].nick != ""
                    ) {
                        html = '<span class="me">';
                    } else {
                        if (
                            ogarcopythelb.clanTag.length &&
                            0 != window.teammatenicks.includes(this.leaderboard[temp].nick)
                        ) {
                            html = '<span class="teammate">';
                        } else if (this.leaderboard[temp].isFriend) {
                            html = '<span class="teammate">';
                        }
                    }
                    teamText +=
                        html + (temp + 1) + ". " + application.escapeHTML(this.leaderboard[temp].nick) + "</span>";
                }
                if (LM.multiBoxPlayerExists) {
                    for (var temp = 0; temp < this.leaderboard.length; temp++) {
                        if (
                            this.leaderboard[temp].nick === profiles[application.selectedOldProfile].nick &&
                            profiles[application.selectedOldProfile].nick !=
                                profiles[application.selectedProfile].nick &&
                            this.leaderboard[temp].nick != ""
                        ) {
                            this.playerPositionMulti = temp;
                        }
                    }
                }
                var tempPositionText = null;
                var tempPositionText2 = null;
                if (this.playerPositionMulti && this.playerPositionMulti > defaultmapsettings.leaderboardlimit) {
                    tempPositionText =
                        '<span class="me">' +
                        (this.playerPositionMulti + 1) +
                        ". " +
                        application.escapeHTML(this.leaderboard[this.playerPositionMulti].nick) +
                        "</span>";
                }
                if (this.playerPosition > defaultmapsettings.leaderboardlimit) {
                    tempPositionText2 =
                        '<span class="me">' +
                        this.playerPosition +
                        ". " +
                        application.escapeHTML(this.playerNick) +
                        "</span>";
                }
                if (!tempPositionText) {
                    if (tempPositionText2) teamText += tempPositionText2;
                } else if (tempPositionText) {
                    if (this.playerPositionMulti && this.playerPositionMulti + 1 > this.playerPosition) {
                        teamText += tempPositionText2;
                        teamText += tempPositionText;
                    } else if (this.playerPositionMulti && this.playerPositionMulti + 1 < this.playerPosition) {
                        teamText += tempPositionText;
                        teamText += tempPositionText2;
                    } else if (this.playerPositionMulti && this.playerPositionMulti + 1 === this.playerPosition) {
                        teamText += tempPositionText2;
                    }
                }
                if (legendmod.gameMode != ":battleroyale" && LM.ws && LM.integrity) {
                    let counter = 0;
                    let key = "nick";
                    let counterNicks = 0;
                    var botcounter = 0;
                    var howmanytypesofbots = 0;
                    var ArrayLeaderboardCount = findOcc(legendmod.leaderboard, key);
                    ArrayLeaderboardCount.forEach((element) => {
                        botcounter = element.occurrence;
                        if (botcounter > 2) {
                            counterNicks += botcounter;
                            howmanytypesofbots++;
                            legendmod.botNicks[counter] = element;
                            counter++;
                        }
                    });
                    if (botcounter === 0) legendmod.botNicks = [];
                    var totalRealPlayers = ArrayLeaderboardCount.length - howmanytypesofbots;
                    if (counterNicks > 0) {
                        teamText +=
                            '<span class="me">' +
                            Languageletter313 +
                            ": " +
                            totalRealPlayers +
                            " Bots: " +
                            counterNicks +
                            "</span>";
                    } else {
                        teamText += '<span class="me">' + Premadeletter130 + ": " + this.leaderboard.length + "</span>";
                    }
                    if (defaultmapsettings.FBTracking && legendmod.friends && legendmod.friends > 0) {
                        teamText += '<span class="teammate">' + "Friends" + ": " + legendmod.friends + "</span>";
                    }
                } else if (legendmod.gameMode === ":battleroyale") {
                    teamText = "<span>";
                    if (legendmod.battleRoyale.shrinkTime - Date.now() / 1000 > 0) {
                        teamText += "<span>Shrink time: " + legendmod.battleRoyale.timeLeft + "</span>";
                    }
                    teamText += '<span class="me">' + "Players: " + legendmod.battleRoyale.players + "</span>";
                    teamText += "</span>";
                }
                if (defaultmapsettings.showLbData) {
                    for (
                        var l2ngth = 0;
                        l2ngth < this.ghostCells.length && l2ngth < defaultmapsettings.leaderboardlimit;
                        l2ngth++
                    ) {
                        var w = this.ghostCells[l2ngth].x;
                        var u = this.ghostCells[l2ngth].y;
                        text +=
                            '<span class="lb-data" id= "' +
                            "leaderboardtargeting" +
                            l2ngth +
                            '" style="pointer-events: auto;" onclick="window.legendmod.targetingLead(' +
                            l2ngth +
                            ');">';
                        text +=
                            '<span class="top5-mass-color">[' +
                            application.shortMassFormat(this.ghostCells[l2ngth].mass) +
                            "]</span>";
                        (text +=
                            '<span class="hud-main-color">[' +
                            application.calculateMapSector(w + legendmod.mapOffsetX, u + legendmod.mapOffsetY) +
                            "]</span>"),
                            (text += "</span>");
                    }
                }
                application.displayLeaderboard(teamText, text);
                if (
                    defaultmapsettings.vanillaSkins === true &&
                    window.customskinsname != null &&
                    application.customSkinsMap[window.customskinsname] == null &&
                    window.customskinsarray[window.customskinsname] &&
                    window.customskinsarray[window.customskinsname].customskinsurl != null
                ) {
                    for (i = 0; i <= this.leaderboard.length - 1; i++) {
                        if (this.leaderboard[i].nick === window.customskinsname) {
                            application.customSkinsMap[window.customskinsname] =
                                window.customskinsarray[window.customskinsname].customskinsurl;
                            application.loadSkin(
                                application.customSkinsCache,
                                window.customskinsarray[window.customskinsname].customskinsurl,
                                window.customskinsarray[window.customskinsname].customskinanimated
                            );
                            window.customskinsname = null;
                            window.customskinsarray[window.customskinsname] == null;
                        }
                    }
                }
                for (var e = 0; e < legendmod.ghostCells.length; e++) {
                    window.predictedGhostCells[e] = {};
                    window.predictedGhostCells[e] = legendmod.ghostCells[e];
                    if (legendmod.leaderboard[e]) {
                        window.predictedGhostCells[e].id = legendmod.leaderboard[e].id;
                        window.predictedGhostCells[e].nick = legendmod.leaderboard[e].nick;
                        window.predictedGhostCells[e].isFriend = legendmod.leaderboard[e].isFriend;
                    }
                }
            },
            targetingLead(o) {
                window.targetingLeadX = legendmod.ghostCells[o].x;
                window.targetingLeadY = legendmod.ghostCells[o].y;
                legendmod.drawCommander2 = true;
            },
            showBotNicks() {
                console.log(legendmod.botNicks);
            },
            flushCellsData() {
                this.indexedCells = {};
                this.cells = [];
                this.playerCells = [];
                this.playerCellsMulti = [];
                this.playerCellIDs = [];
                this.ghostCells = [];
                this.food = [];
                this.foodMulti = [];
                this.viruses = [];
                this.flushSpecsData();
            },
            flushSpecsData() {
                this.isSpectateEnabled = false;
                this.isFreeSpectate = false;
                if (window.spects) {
                    window.spects.forEach((spect) => {
                        spect.closeConnection();
                    });
                    window.spects = [];
                }
            },
            setMapOffset(left, top, right, bottom) {
                var temp, temp2;
                if ($("#server-token").val().includes("replay^")) {
                    temp = $("#server-token").val().replace("replay^", "").split("(")[0].split(".lm")[0];
                    if (temp.length === 7) {
                        temp2 = true;
                    }
                }
                if (this.integrity || temp2) {
                    this.mapSize = 14142;
                    this.mapOffset = this.mapSize / 2;
                } else if (!this.integrity) {
                    this.mapSize = Math.abs(left - right);
                    this.mapOffset = 0;
                }
                if (!this.mapOffsetFixed) {
                    if (!this.integrity || (right - left > this.mapSize - 142 && bottom - top > this.mapSize - 142)) {
                        if (this.integrity || temp2) {
                            this.mapOffsetX = this.mapOffset - right;
                            this.mapOffsetY = this.mapOffset - bottom;
                            this.mapMinX = ~~(-this.mapOffset - this.mapOffsetX);
                            this.mapMinY = ~~(-this.mapOffset - this.mapOffsetY);
                            this.mapMaxX = ~~(this.mapOffset - this.mapOffsetX);
                            this.mapMaxY = ~~(this.mapOffset - this.mapOffsetY);
                        } else {
                            this.mapOffsetX = this.mapSize / 2;
                            this.mapOffsetY = this.mapSize / 2;
                            this.mapMinX = left;
                            this.mapMinY = top;
                            this.mapMaxX = right;
                            this.mapMaxY = bottom;
                        }
                        this.mapMidX = (this.mapMaxX + this.mapMinX) / 2;
                        this.mapMidY = (this.mapMaxY + this.mapMinY) / 2;
                        this.mapOffsetFixed || ((this.viewX = (right + left) / 2), (this.viewY = (bottom + top) / 2));
                        this.mapOffsetFixed = true;
                    }
                }
                this.addSpect();
            },
            addSpect() {
                if (
                    ($("#nick").val().includes("?") && $("#clantag").val() === window.clanTagLc) ||
                    window.proLicenceUID
                ) {
                    $("#set-fullSpectator").show();
                    $("#set-ingameSpectator").show();
                    if (window.fullSpectator && spects.length === 0) {
                        addFullSpectator();
                    } else if (window.ingameSpectator && spects.length === 0) {
                        addSpectator();
                    }
                } else {
                    $("#set-fullSpectator").hide();
                    $("#set-ingameSpectator").hide();
                }
            },
            isInView(x, y, size) {
                var x2s = this.canvasWidth / 2 / this.scale;
                var y2s = this.canvasHeight / 2 / this.scale;
                if (
                    x + size < this.viewX - x2s ||
                    y + size < this.viewY - y2s ||
                    x - size > this.viewX + x2s ||
                    y - size > this.viewY + y2s
                ) {
                    return false;
                } else {
                    return true;
                }
            },
            vanillaskins(y, g) {
                if (application.customSkinsMap[y] === undefined) {
                    if (LM.gameMode === ":party") {
                        y = y + "#000000";
                    }
                    if (legendflags.includes(LowerCase(y))) {
                        core.registerSkin(
                            y,
                            null,
                            "https://www.legendmod.ml/agario/live/flags/" + LowerCase(y) + ".png",
                            null
                        );
                    } else if (window.FreskinsMap && window.FreskinsMap.includes(LowerCase(y))) {
                        for (var player = 0; player < window.FreeSkins.length; player++) {
                            if (LowerCase(y) === window.FreeSkins[player].id) {
                                core.registerSkin(
                                    y,
                                    null,
                                    "https://configs-web.agario.miniclippt.com/live/" +
                                        window.agarversion +
                                        window.FreeSkins[player].image,
                                    null
                                );
                            }
                        }
                    } else if (
                        g != null &&
                        g.includes &&
                        g.includes("%custom_") &&
                        !legendflags.includes(LowerCase(y))
                    ) {
                        var g1 = g.replace("%custom_", "skin_custom_");
                        core.registerSkin(y, null, EnvConfig.custom_skins_url + g1 + ".png", null);
                    } else if (
                        g != null &&
                        g.includes &&
                        g.includes("_level_") &&
                        !legendflags.includes(LowerCase(y))
                    ) {
                        var g1 = g.replace("%", "");
                        g1 = g1.replace("_level_1", "").replace("_level_2", "").replace("_level_3", "");
                        g1 = g1.charAt(0).toUpperCase() + g1.slice(1);
                        g1 = makeUpperCaseAfterUnderline(g1);
                        var customskinanimated = true;
                        core.registerSkin(
                            y,
                            null,
                            "https://configs-web.agario.miniclippt.com/live/" + window.agarversion + g1 + ".png",
                            customskinanimated
                        );
                    } else if (
                        g != null &&
                        defaultmapsettings.vanillaSkins === true &&
                        window.LMAgarGameConfiguration != undefined
                    ) {
                        for (var player = 0; player < window.EquippableSkins.length; player++) {
                            if (
                                window.EquippableSkins[player].productId === "skin_" + g.replace("%", "") &&
                                window.EquippableSkins[player].image != "uses_spine"
                            ) {
                                window.lastusednameforskin = y;
                                if (!application.customSkinsMap[y] || LM.gameMode != ":party") {
                                    application.customSkinsMap[y] =
                                        "https://configs-web.agario.miniclippt.com/live/" +
                                        window.agarversion +
                                        window.EquippableSkins[player].image;
                                    application.loadSkin(
                                        application.customSkinsCache,
                                        "https://configs-web.agario.miniclippt.com/live/" +
                                            window.agarversion +
                                            window.EquippableSkins[player].image
                                    );
                                }
                            }
                        }
                    }
                }
            },
            translateX(x) {
                return this.mapMaxX - (x - this.mapMinX);
            },
            translateY(x) {
                return this.mapMaxY - (x - this.mapMinY);
            },
            untranslateX(x) {
                return 0 - (x - this.mapMaxX + this.mapMinX);
            },
            untranslateY(x) {
                return 0 - (x - this.mapMaxY + this.mapMinY);
            },
            calculatebgpi(x, y) {
                var ofs = 150;
                var calc =
                    (x < this.mapMidX + ofs && x > this.mapMidX - ofs) ||
                    (y < this.mapMidY + ofs && y > this.mapMidY - ofs)
                        ? 4
                        : x >= this.mapMidX && y < this.mapMidY
                          ? 0
                          : x < this.mapMidX && y < this.mapMidY
                            ? 1
                            : x < this.mapMidX && y >= this.mapMidY
                              ? 2
                              : 3;
                if (
                    (window.legendmod.lbgpi === 4 || calc === 4 || window.legendmod.lbgpi === calc) &&
                    window.legendmod.delstate < 0
                ) {
                    window.legendmod.lbgpi = calc;
                    return calc;
                } else if (window.legendmod.lbgpi != calc) {
                    window.legendmod.delstate = 0;
                    window.legendmod.lbgpi = calc;
                    return 4;
                } else {
                    window.legendmod.lbgpi = calc;
                    return 4;
                }
            },
            isInViewCustom3(x, y, size) {
                var randomNum = 0;
                var distance = size + randomNum;
                return !(
                    x + distance < legendmod.camMinMultiX ||
                    y + distance < legendmod.camMinMultiY ||
                    x - distance > legendmod.camMaxMultiX ||
                    y - distance > legendmod.camMaxMultiY
                );
            },
            megaFFAscore() {
                if (this.integrity) {
                    this.totalPlayerMass += this.playerMass;
                }
                if (this.ws.includes("imsolo.pro:2102")) {
                    this.totalPlayerMassBigFFA += this.playerMass;
                    var temp = 20000 * 25 * 60 * 60;
                    if (this.totalPlayerMassBigFFA > temp && !window.proLicenceUID) {
                        this.totalPlayerMassBigFFA = 0;
                        window.proLicenceUID = "MegaFFA";
                        localStorage.setItem("proLicenceUID", window.proLicenceUID);
                        var dateNow = parseInt(
                            new Date().toISOString().slice(0, new Date().toISOString().indexOf("T")).replace(/-/g, "")
                        );
                        localStorage.setItem("PremiumLimitedDateStart", dateNow);
                        var tempdateNow = dateNow.toString();
                        var tempdateNow2 = parseInt(tempdateNow.slice(6, 8));
                        if (tempdateNow2 < 24) {
                            tempdateNow2 += 7;
                        } else {
                            tempdateNow2 += 77;
                        }
                        tempdateNow2 += "th";
                        toastr
                            .warning(
                                "<b>[" +
                                    Premadeletter123 +
                                    "]:</b> <span style='text-shadow: 0px 0px 10px #0DA9C7;background: transparent url(https://www.legendmod.ml/banners/particles.gif);'>Congratulations</span> for your score on FFA PowerUp.<br>  Your licence is stored as Giveaway Premium until <font color='blue'><b>" +
                                    tempdateNow2 +
                                    "</font></b> of this month. Thank you for using our mod!"
                            )
                            .css("width", "350px");
                    }
                    localStorage.setItem("totalPlayerMassBigFFA", this.totalPlayerMassBigFFA);
                }
            },
            sendWaves(x1, y1, color1, length, sender, moreAnimation) {
                var wave = {
                    x: x1,
                    y: y1
                };
                wave.time = Date.now();
                wave.color = color1;
                wave.wavelength = length;
                wave.sender = sender;
                wave.moreAnimation = moreAnimation;
                this.Waves.push(wave);
            },
            changeWaves(x1, y1, color1, length, sender, moreAnimation) {
                if (this.Waves && this.Waves[0] && this.Waves[0].sender === sender) {
                    this.Waves[0].x = x1;
                    this.Waves[0].y = y1;
                    this.Waves[0].color = color1;
                    this.Waves[0].wavelength = length;
                    this.Waves[0].moreAnimation = moreAnimation;
                }
            },
            updateCells(view, offset) {
                this.megaFFAscore();
                var encode = function () {
                    for (var text = ""; ; ) {
                        var string = view.readUInt8(offset++);
                        if (0 === string) break;
                        text += String.fromCharCode(string);
                    }
                    return text;
                };
                this.time = Date.now();
                this.removePlayerCell = false;
                var eatEventsLength = view.readUInt16LE(offset);
                offset += 2;
                for (var length = 0; length < eatEventsLength; length++) {
                    var eaterID = this.indexedCells[view.readUInt32LE(offset)],
                        victimID = this.indexedCells[view.readUInt32LE(offset + 4)];
                    if (((offset += 8), eaterID && victimID)) {
                        victimID.targetX = eaterID.x;
                        victimID.targetY = eaterID.y;
                        victimID.targetSize = victimID.size;
                        victimID.time = this.time;
                        victimID.removeCell();
                    }
                }
                for (length = 0; ; ) {
                    var id = view.readUInt32LE(offset);
                    if (((offset += 4), 0 === id)) break;
                    var x = view.readInt32LE(offset);
                    if (window.legendmod.vector[window.legendmod.vnr][0]) x = this.translateX(x);
                    offset += 4;
                    var y = view.readInt32LE(offset);
                    if (window.legendmod.vector[window.legendmod.vnr][1]) y = this.translateY(y);
                    offset += 4;
                    var size = view.readUInt16LE(offset);
                    offset += 2;
                    var flags = view.readUInt8(offset++),
                        extendedFlags = 0;
                    128 & flags && (extendedFlags = view.readUInt8(offset++));
                    var color = null;
                    var skin = null;
                    var name = "";
                    var accountID = null;
                    var isAgitated = false;
                    var isOwnEjected = false;
                    var isOtherEjected = false;
                    if (2 & flags) {
                        var r = view.readUInt8(offset++);
                        var g = view.readUInt8(offset++);
                        var b = view.readUInt8(offset++);
                        color = this.rgb2Hex(~~(0.9 * r), ~~(0.9 * g), ~~(0.9 * b));
                    }
                    if (4 & flags) {
                        skin = encode();
                    }
                    if (8 & flags) {
                        name = window.decodeURIComponent(escape(encode()));
                        if (!LM.integrity && name.includes("}")) {
                            name = name.split("}")[1];
                        }
                        if (legendmod && legendmod.gameMode && legendmod.gameMode != ":teams") {
                            this.vanillaskins(name, skin);
                        }
                    }
                    if (16 & flags) {
                    }
                    if (32 & flags) {
                    }
                    if (64 & flags) {
                    }
                    const isVirus = flags & 1;
                    var isFood = extendedFlags & 1;
                    const isFriend = extendedFlags & 2;
                    if (!LM.integrity) {
                        if (size < 21) isFood = 1;
                    }
                    if (!isVirus && !isFood && name != "" && this.gameMode != ":teams" && this.gameMode != ":party") {
                        if (LM.cellcolors[name]) {
                            color = LM.cellcolors[name];
                        } else {
                            application.teamPlayers.forEach((found) => {
                                if (found.nick === name && found.nick != profiles[application.selectedProfile].nick) {
                                    color = found.color;
                                }
                            });
                        }
                        if (!LM.cellcolors[name] && color) LM.cellcolors[name] = color;
                    }
                    var invisible;
                    if (LM.playerCellsMulti.length && LM.multiBoxPlayerExists && LM.integrity) {
                        invisible = this.isInViewCustom3(x, y, size);
                    }
                    cellUpdateCells = null;
                    if (this.indexedCells.hasOwnProperty(id)) {
                        cellUpdateCells = this.indexedCells[id];
                    } else {
                        cellUpdateCells = new ogarbasicassembly(
                            id,
                            x,
                            y,
                            size,
                            color,
                            isFood,
                            isVirus,
                            false,
                            defaultmapsettings.shortMass,
                            defaultmapsettings.virMassShots
                        );
                        cellUpdateCells.time = this.time;
                        cellUpdateCells.spectator = false;
                        if (!isFood) {
                            if (isVirus && defaultmapsettings.virusesRange) {
                                this.viruses.push(cellUpdateCells);
                            }
                            this.cells.push(cellUpdateCells);
                            if (
                                this.playerCellIDs.indexOf(id) != -1 &&
                                this.playerCells.indexOf(cellUpdateCells) === -1
                            ) {
                                cellUpdateCells.isPlayerCell = true;
                                if (this.gameMode === ":teams") {
                                    this.playerColor = color;
                                } else {
                                    if (
                                        profiles[application.selectedProfile].color &&
                                        defaultmapsettings.myCustomColor &&
                                        profiles[application.selectedProfile].color
                                    ) {
                                        color = profiles[application.selectedProfile].color;
                                    }
                                    this.playerColor = color;
                                    cellUpdateCells.color = color;
                                }
                                this.playerCells.push(cellUpdateCells);
                            }
                        } else if (isFood) {
                            this.food.push(cellUpdateCells);
                        }
                        this.indexedCells[id] = cellUpdateCells;
                    }
                    cellUpdateCells.invisible = invisible;
                    if (cellUpdateCells.isPlayerCell) {
                        name = this.playerNick;
                        if (this.ws.includes("replay")) {
                            name = window.RecordedArenasSpecifications[legendmod.playingReplayServer][3];
                        }
                    }
                    if (name) {
                        cellUpdateCells.targetNick = name;
                    }
                    if (name === "℄🌀JustWatchPro" || name === "℄🌀Ꭵᑎᖴᗝᖇᗰᗩ丅Ꭵᗝᑎ") {
                        if (name === "℄🌀JustWatchPro")
                            cellUpdateCells.targetNick = "℄🌀Let's fight for glory. Let's fight for our kids";
                        if (name === "℄🌀Ꭵᑎᖴᗝᖇᗰᗩ丅Ꭵᗝᑎ") cellUpdateCells.targetNick = "℄🌀Avoid (Anti ,Corners, Random)";
                        if (
                            !application.customSkinsMap[cellUpdateCells.targetNick] &&
                            application.customSkinsMap[name]
                        ) {
                            application.customSkinsMap[cellUpdateCells.targetNick] = application.customSkinsMap[name];
                            application.loadSkin(application.customSkinsCache, application.customSkinsMap[name]);
                        }
                    }
                    cellUpdateCells.targetX = x;
                    cellUpdateCells.targetY = y;
                    cellUpdateCells.targetSize = size;
                    cellUpdateCells.isFood = isFood;
                    cellUpdateCells.isVirus = isVirus;
                    if (skin) {
                        cellUpdateCells.skin = skin;
                    }
                    if (extendedFlags & 4) {
                        accountID = view.readUInt32LE(offset);
                        offset += 4;
                        cellUpdateCells.accID = accountID;
                        let friend = LM.fbOnline.find((element) => {
                            return element.id === accountID;
                        });
                        friend != undefined ? (cellUpdateCells.fbID = friend.fbId) : void 0;
                    }
                    if (extendedFlags & 2) {
                        cellUpdateCells.isFriend = isFriend;
                    }
                }
                eatEventsLength = view.readUInt16LE(offset);
                offset += 2;
                for (length = 0; length < eatEventsLength; length++) {
                    var id = view.readUInt32LE(offset);
                    offset += 4;
                    cell = this.indexedCells[id];
                    if (cell) {
                        cell.removeCell();
                    }
                }
                if (this.removePlayerCell && !this.playerCells.length) {
                    this.play = false;
                    application.onPlayerDeath();
                    if (!LM.multiBoxPlayerExists) {
                        application.showMenu(300);
                    } else {
                        if (!window.multiboxPlayerEnabled) {
                            application.multiboxswap();
                        } else {
                            if (!window.multiboxPlayerEnabledSaved) {
                                window.multiboxPlayerEnabledSaved = window.multiboxPlayerEnabled;
                                window.multiboxPlayerEnabled = null;
                            } else {
                                window.multiboxPlayerEnabled = window.multiboxPlayerEnabledSaved;
                                window.multiboxPlayerEnabledSaved = null;
                            }
                            application.multiboxswap();
                        }
                    }
                    window.userBots.isAlive = false;
                    if (window.userBots.startedBots)
                        window.connectionBots.send(new Uint8Array([5, Number(window.userBots.isAlive)]).buffer);
                }
                if (window.autoPlay && legendmod.play) {
                    calcTarget();
                }
                if (defaultmapsettings.reverseTrick) reverseTrick.check();
            },
            color2Hex(number) {
                var color = number.toString(16);
                return 1 === color.length ? "0" + color : color;
            },
            rgb2Hex(r, g, b) {
                return "#" + this.color2Hex(r) + this.color2Hex(g) + this.color2Hex(b);
            },
            sortCells() {
                this.cells.sort(function (row, conf) {
                    return row.size === conf.size ? row.id - conf.id : row.size - conf.size;
                });
            },
            calculatePlayerMassAndPosition() {
                var size = 0;
                var targetSize = 0;
                var x = 0;
                var y = 0;
                playersLength = this.playerCells.length;
                for (let length = 0; length < playersLength; length++) {
                    var n = this.playerCells[length];
                    size += n.size;
                    targetSize += n.targetSize * n.targetSize;
                    x += n.x / playersLength;
                    y += n.y / playersLength;
                }
                if (
                    (defaultmapsettings.middleMultiView || window.middleMultiViewFlag) &&
                    legendmod.multiBoxPlayerExists
                ) {
                } else if (!window.multiboxPlayerEnabled) {
                    this.viewX = x;
                    this.viewY = y;
                }
                this.viewXTrue = x;
                this.viewYTrue = y;
                this.playerSize = size;
                this.playerMass = ~~(targetSize / 100);
                this.recalculatePlayerMass();
            },
            recalculatePlayerMass() {
                if (
                    ((this.playerScore = Math.max(this.playerScore, this.playerMass)),
                    defaultmapsettings.virColors ||
                        defaultmapsettings.splitRange ||
                        defaultmapsettings.oppColors ||
                        defaultmapsettings.oppRings ||
                        defaultmapsettings.showStatsSTE)
                ) {
                    var cells = this.playerCells;
                    var CellLength = cells.length;
                    cells.sort(function (cells, CellLength) {
                        return cells.size === CellLength.size ? cells.id - CellLength.id : cells.size - CellLength.size;
                    });
                    this.playerMinMass = ~~((cells[0].size * cells[0].size) / 100);
                    this.playerMaxMass = ~~((cells[CellLength - 1].size * cells[CellLength - 1].size) / 100);
                    this.playerSplitCells = CellLength;
                }
                var mass;
                if (window.multiboxPlayerEnabled && spects[window.multiboxPlayerEnabled - 1]) {
                    mass = this.selectBiggestCell
                        ? spects[window.multiboxPlayerEnabled - 1].playerMaxMass
                        : spects[window.multiboxPlayerEnabled - 1].playerMinMass;
                } else {
                    mass = this.selectBiggestCell ? this.playerMaxMass : this.playerMinMass;
                }
                this.STE = Math.floor((mass * defaultmapsettings.dominatedRate) / 2);
                this.MTE = Math.floor(mass * defaultmapsettings.dominatiedRate);
                this.BMTE = Math.ceil(mass * defaultmapsettings.dominationRate);
                this.BSTE = Math.ceil(mass * defaultmapsettings.dominationRate * 2);
                this.TTE = Math.ceil(mass / 6);
                this.PTE = Math.floor(mass * 0.66);
            },
            compareCells() {
                if (
                    (this.play || LM.playerCellsMulti) &&
                    (defaultmapsettings.oppColors || defaultmapsettings.oppRings || defaultmapsettings.splitRange)
                ) {
                    if (defaultmapsettings.oppRings || defaultmapsettings.splitRange) {
                        this.biggerSTECellsCache = [];
                        this.biggerCellsCache = [];
                        this.smallerCellsCache = [];
                        this.STECellsCache = [];
                        this.biggerSTEDCellsCache = [];
                        this.STEDCellsCache = [];
                        this.SSCellsCache = [];
                    }
                    var t = 0;
                    for (; t < this.cells.length; t++) {
                        var cell = this.cells[t];
                        if (cell.isVirus || cell.invisible) {
                            continue;
                        }
                        var size = ~~((cell.size * cell.size) / 100);
                        if ((LM.integrity && size > 13) || (!LM.integrity && size > 14)) {
                            var mass;
                            if (window.multiboxPlayerEnabled && spects[window.multiboxPlayerEnabled - 1]) {
                                mass = this.selectBiggestCell
                                    ? spects[window.multiboxPlayerEnabled - 1].playerMaxMass
                                    : spects[window.multiboxPlayerEnabled - 1].playerMinMass;
                            } else {
                                mass = this.selectBiggestCell ? this.playerMaxMass : this.playerMinMass;
                            }
                            var fixMass = size / mass;
                            var smallMass = mass < 1000 ? 0.35 : 0.38;
                            if (defaultmapsettings.oppColors && !defaultmapsettings.oppRings) {
                                cell.oppColor = this.setCellOppColor(cell.isPlayerCell, fixMass);
                            }
                            if (!cell.isPlayerCell && (defaultmapsettings.splitRange || defaultmapsettings.oppRings)) {
                                this.cacheCells(cell.x, cell.y, cell.targetX, cell.targetY, cell.size, fixMass);
                            }
                        }
                    }
                }
            },
            cacheCells(x, y, targetX, targetY, size, mass) {
                return mass >= defaultmapsettings.dominationRate * 4
                    ? void this.biggerSTEDCellsCache.push({
                          x: x,
                          y: y,
                          targetX: targetX,
                          targetY: targetY,
                          size: size
                      })
                    : mass >= defaultmapsettings.dominationRate * 2
                      ? void this.biggerSTECellsCache.push({
                            x: x,
                            y: y,
                            targetX: targetX,
                            targetY: targetY,
                            size: size
                        })
                      : mass >= defaultmapsettings.dominationRate
                        ? void this.biggerCellsCache.push({
                              x: x,
                              y: y,
                              targetX: targetX,
                              targetY: targetY,
                              size: size
                          })
                        : mass < defaultmapsettings.dominationRate && mass > defaultmapsettings.dominatedRate
                          ? void this.SSCellsCache.push({
                                x: x,
                                y: y,
                                targetX: targetX,
                                targetY: targetY,
                                size: size
                            })
                          : mass > defaultmapsettings.dominatedRate / 2
                            ? void this.smallerCellsCache.push({
                                  x: x,
                                  y: y,
                                  targetX: targetX,
                                  targetY: targetY,
                                  size: size
                              })
                            : mass > defaultmapsettings.dominatedRate / 4
                              ? void this.STECellsCache.push({
                                    x: x,
                                    y: y,
                                    targetX: targetX,
                                    targetY: targetY,
                                    size: size
                                })
                              : void this.STEDCellsCache.push({
                                    x: x,
                                    y: y,
                                    targetX: targetX,
                                    targetY: targetY,
                                    size: size
                                });
            },
            setCellOppColor(isPlayer, mass) {
                if (isPlayer) {
                    return ogarcopythelb.color;
                } else {
                    if (mass >= defaultmapsettings.dominationRate * 8) return defaultSettings.enemyBSTEDColor;
                    else if (mass >= defaultmapsettings.dominationRate * 4) return defaultSettings.enemyBSTEDColor;
                    else if (mass >= defaultmapsettings.dominationRate * 2) return defaultSettings.enemyBSTEColor;
                    else if (mass >= defaultmapsettings.dominationRate) return defaultSettings.enemyBColor;
                    else if (mass >= defaultmapsettings.dominatedRate) return "#FFDC00";
                    else if (mass >= defaultmapsettings.dominatedRate / 2) return defaultSettings.enemySColor;
                    else if (mass >= defaultmapsettings.dominatedRate / 4) return defaultSettings.enemySSTEColor;
                    else return defaultSettings.enemySSTEDColor;
                }
            },
            getCursorPosition() {
                this.cursorX = (this.clientX - this.canvasWidth / 2) / this.viewScale + this.viewX;
                this.cursorY = (this.clientY - this.canvasHeight / 2) / this.viewScale + this.viewY;
            },
            setZoom(t) {
                this.zoomValue *= Math.pow(
                    defaultmapsettings.zoomSpeedValue2 + 1,
                    t.wheelDelta / -120 || t.detail || 0
                );
                if (this.zoomValue > 4 / this.viewScale) {
                    this.zoomValue = 4 / this.viewScale;
                }
            },
            setTargetPosition(t, e) {
                this.targetX = t - this.mapOffsetX;
                this.targetY = e - this.mapOffsetY;
                this.targetDistance = Math.round(
                    Math.sqrt(Math.pow(this.playerX - this.targetX, 2) + Math.pow(this.playerY - this.targetY, 2))
                );
                window.targetDistance = this.targetDistance;
            },
            resetTargetPosition() {
                this.targetX = this.vector[this.vnr][0] ? this.translateX(this.playerX) : this.playerX;
                this.targetY = this.vector[this.vnr][1] ? this.translateY(this.playerY) : this.playerY;
            },
            setKeys() {
                var app = this;
                (document.onkeydown = function (e) {
                    var i = e.keyCode;
                    if (!app.pressedKeys[i])
                        switch (i) {
                            case 13:
                                app.sendNick("");
                                break;
                            case 32:
                                app.sendSplit();
                                break;
                            case 81:
                                app.sendFreeSpectate();
                                break;
                            case 83:
                                app.sendSpectate();
                                break;
                            case 87:
                                app.sendEject();
                                break;
                        }
                }),
                    (document.onkeyup = function (e) {
                        app.pressedKeys[e.keyCode] = false;
                    });
            },
            init() {
                var app = this;
                /firefox/i.test(navigator.userAgent)
                    ? document.addEventListener(
                          "DOMMouseScroll",
                          function (e) {
                              app.setZoom(e);
                          },
                          false
                      )
                    : (document.body.onmousewheel = function (e) {
                          app.setZoom(e);
                      }),
                    setInterval(function () {
                        app.sendPosition();
                    }, 10),
                    window.master &&
                        window.master.clientVersion &&
                        this.setClientVersion(window.master.clientVersion, window.master.clientVersionString);
            }
        };
        window.legendmod = LM;
        window.sendAction = function (action) {
            LM.sendAction(action);
        };
        window.drawRender = {
            canvas: null,
            ctx: null,
            canvasWidth: 0,
            canvasHeight: 0,
            camX: 0,
            camY: 0,
            camXMulti: 0,
            camYMulti: 0,
            scale: 1,
            fpsLastRequest: null,
            renderedFrames: 0,
            fps: 0,
            pi2: 2 * Math.PI,
            battleAreaMap: null,
            battleAreaMapCtx: null,
            pieChart: null,
            pellet: null,
            indicator: null,
            counterTime: 0,
            renderTime: 0,
            averageRenderTime: 0,
            renderingDelay: 0,
            lastRenderingDelay: 0,
            pelletColored: [],
            cellsColored: [],
            setCanvas() {
                this.canvas = document.getElementById("canvas");
                this.ctx = this.canvas.getContext("2d");
                this.canvas.onmousemove = function (event) {
                    LM.clientX = event.clientX;
                    LM.clientY = event.clientY;
                    LM.getCursorPosition();
                };
            },
            resizeCanvas() {
                this.canvasWidth = window.innerWidth;
                this.canvasHeight = window.innerHeight;
                this.canvas.width = this.canvasWidth;
                this.canvas.height = this.canvasHeight;
                LM.canvasWidth = this.canvasWidth;
                LM.canvasHeight = this.canvasHeight;
            },
            setView() {
                this.setScale(LM.playerSize);
                var speed = 30;
                if (window.multiboxPlayerEnabled) {
                    this.camXMulti = (this.camXMulti + LM.viewX) / 2;
                    this.camYMulti = (this.camYMulti + LM.viewY) / 2;
                }
                if (LM.playerCells.length) {
                    LM.calculatePlayerMassAndPosition();
                    this.camX = (this.camX + LM.viewX) / 2;
                    this.camY = (this.camY + LM.viewY) / 2;
                } else {
                    this.camX = (29 * this.camX + LM.viewX) / 30;
                    this.camY = (29 * this.camY + LM.viewY) / 30;
                }
                LM.playerXMulti = this.camXMulti;
                LM.playerYMulti = this.camYMulti;
                LM.playerX = this.camX;
                LM.playerY = this.camY;
            },
            setScale(size) {
                if (!LM.autoZoom) {
                    this.scale = (9 * this.scale + this.getZoom()) / 10;
                    LM.viewScale = this.scale;
                    return;
                }
                if (LM.play) {
                    this.scale = (9 * this.scale + Math.pow(Math.min(64 / size, 1), 0.4) * this.getZoom()) / 10;
                } else {
                    this.scale = (9 * this.scale + LM.scale * this.getZoom()) / 10;
                }
                LM.viewScale = this.scale;
            },
            getZoom() {
                return Math.max(this.canvasWidth / 1080, this.canvasHeight / 1920) * LM.zoomValue;
            },
            sleep(ms) {
                return new Promise((resolve) => setTimeout(resolve, ms));
            },
            renderFrame() {
                this.renderStarted = performance.now();
                LM.time = Date.now();
                for (i = 0; i < LM.cells.length; i++) {
                    LM.cells[i].moveCell();
                }
                this.setView();
                LM.getCursorPosition();
                LM.sortCells();
                LM.compareCells();
                this.ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
                if (defaultmapsettings.showOptimisedGrid) {
                } else if (defaultmapsettings.showGrid) {
                    this.drawGrid(this.ctx, this.canvasWidth, this.canvasHeight, this.scale, this.camX, this.camY);
                }
                this.ctx.save();
                this.ctx.translate(
                    this.canvasWidth / 2 - this.camX * this.scale,
                    this.canvasHeight / 2 - this.camY * this.scale
                );
                this.ctx.scale(this.scale, this.scale);
                if (defaultmapsettings.showGrid && defaultmapsettings.showOptimisedGrid) {
                    this.drawCustomNewGrid();
                }
                if (defaultmapsettings.showBgSectors) {
                    this.drawSectors(
                        this.ctx,
                        LM.mapOffsetFixed,
                        defaultSettings.sectorsX,
                        defaultSettings.sectorsY,
                        LM.mapMinX,
                        LM.mapMinY,
                        LM.mapMaxX,
                        LM.mapMaxY,
                        defaultSettings.gridColor,
                        defaultSettings.sectorsColor,
                        defaultSettings.sectorsWidth,
                        true
                    );
                }
                if (LM.gameMode === ":battleroyale") {
                    this.drawBattleArea(this.ctx);
                }
                this.drawCustomBackgrounds();
                if (defaultmapsettings.showMapBorders) {
                    var tempborderwidthradius = defaultSettings.bordersWidth / 2;
                    this.drawMapBorders(
                        this.ctx,
                        LM.mapOffsetFixed,
                        LM.mapMinX - tempborderwidthradius,
                        LM.mapMinY - tempborderwidthradius,
                        LM.mapMaxX + tempborderwidthradius,
                        LM.mapMaxY + tempborderwidthradius,
                        defaultSettings.bordersColor,
                        defaultSettings.bordersWidth
                    );
                }
                this.drawCommander(this.ctx);
                this.drawCommander2(this.ctx);
                if (defaultmapsettings.virusesRange) {
                    this.drawVirusesRange(this.ctx, LM.viruses);
                }
                if (LM.Waves && LM.Waves && LM.Waves.length > 0) {
                    this.drawWaves();
                }
                if (LM.playerCellsMulti.length) {
                    this.calMinMaxMulti();
                }
                this.calMinMax();
                this.drawHelpers();
                this.drawFood();
                this.drawGhostCells();
                for (var i = 0; i < LM.removedCells.length; i++) {
                    LM.removedCells[i].draw(this.ctx, true);
                }
                for (i = 0; i < LM.cells.length; i++) {
                    if (defaultmapsettings.jellyPhisycs) {
                        LM.cells[i].updateNumPoints();
                        LM.cells[i].movePoints();
                    }
                    LM.cells[i].draw(this.ctx);
                    if (
                        drawRender.LMB &&
                        this.pointInCircle(LM.cursorX, LM.cursorY, LM.cells[i].x, LM.cells[i].y, LM.cells[i].size)
                    ) {
                        LM.selected = LM.cells[i].id;
                    }
                }
                this.drawMiscRings();
                if (defaultmapsettings.jellyPhisycs) LM.updateQuadtree(LM.cells);
                this.drawRings();
                this.drawRMB();
                if (defaultmapsettings.debug) {
                    this.drawViewPorts(this.ctx);
                }
                this.ctx.restore();
                if (LM.gameMode === ":teams") {
                    if (this.pieChart && this.pieChart.width) {
                        this.ctx.drawImage(this.pieChart, this.canvasWidth - this.pieChart.width - 10, 10);
                    }
                }
                this.renderingDelay += performance.now() - this.renderStarted;
                this.lastRenderingDelay = performance.now() - this.renderStarted;
                drawRender.renderTime += performance.now() - this.renderStarted;
                drawRender.counterTime++;
                if (drawRender.counterTime >= drawRender.fps || drawRender.counterTime >= 500) {
                    if (drawRender.counterTime < 500 && drawRender.counterTime > 8) {
                        this.averageRenderTime = (drawRender.renderTime / 10).toFixed(2);
                    }
                    drawRender.counterTime = 0;
                    drawRender.renderTime = 0;
                }
            },
            drawHelpers() {
                if (LM.play || LM.playerCellsMulti.length) {
                    if (defaultmapsettings.splitRange) {
                        this.drawSplitRange(this.ctx, LM.biggerSTECellsCache, LM.playerCells, LM.selectBiggestCell);
                        this.drawSplitRange(this.ctx, LM.biggerSTEDCellsCache, LM.playerCells, LM.selectBiggestCell);
                        this.drawDoubleSplitRange(
                            this.ctx,
                            LM.biggerSTEDCellsCache,
                            LM.playerCells,
                            LM.selectBiggestCell
                        );
                        this.drawSplitRange(
                            this.ctx,
                            LM.biggerSTECellsCache,
                            LM.playerCellsMulti,
                            LM.selectBiggestCell
                        );
                        this.drawSplitRange(
                            this.ctx,
                            LM.biggerSTEDCellsCache,
                            LM.playerCellsMulti,
                            LM.selectBiggestCell
                        );
                        this.drawDoubleSplitRange(
                            this.ctx,
                            LM.biggerSTEDCellsCache,
                            LM.playerCellsMulti,
                            LM.selectBiggestCell
                        );
                    }
                    if (defaultmapsettings.oppRings && !defaultmapsettings.bubbleInd) {
                        this.drawOppRings(
                            this.ctx,
                            this.scale,
                            LM.biggerSTEDCellsCache,
                            LM.biggerSTECellsCache,
                            LM.biggerCellsCache,
                            LM.smallerCellsCache,
                            LM.STECellsCache,
                            LM.STEDCellsCache
                        );
                    }
                    if (defaultmapsettings.cursorTracking && !defaultmapsettings.bubbleCursorTracker) {
                        if (!window.multiboxFollowMouse) {
                            if (!window.multiboxPlayerEnabled) {
                                this.drawCursorTracking(this.ctx, LM.playerCells, LM.cursorX, LM.cursorY);
                            } else if (window.multiboxPlayerEnabled) {
                                this.drawCursorTracking(this.ctx, LM.playerCellsMulti, LM.cursorX, LM.cursorY);
                            }
                        } else {
                            this.drawCursorTracking(this.ctx, LM.playerCells, LM.cursorX, LM.cursorY);
                            this.drawCursorTracking(this.ctx, LM.playerCellsMulti, LM.cursorX, LM.cursorY);
                        }
                    }
                }
            },
            drawMiscRings() {
                if (LM.play || LM.playerCellsMulti.length) {
                    if (defaultmapsettings.bubbleInd) {
                        this.drawBOppRings(
                            this.ctx,
                            this.scale,
                            LM.biggerSTEDCellsCache,
                            LM.biggerSTECellsCache,
                            LM.biggerCellsCache,
                            LM.smallerCellsCache,
                            LM.STECellsCache,
                            LM.STEDCellsCache,
                            LM.SSCellsCache
                        );
                    }
                    if (defaultmapsettings.bubbleCursorTracker) {
                        this.drawBCursorTracking(this.ctx, LM.playerCells, LM.cursorX, LM.cursorY);
                    }
                    if (defaultmapsettings.FBTracking && LM.arrowFB[0].visible) {
                        this.drawFBTracking(this.ctx, LM.playerCells, LM.arrowFB[0].x, LM.arrowFB[0].y);
                    }
                }
            },
            drawRMB() {
                if (drawRender.RMB && LM.indexedCells[LM.selected] && LM.playerCellIDs.length) {
                    var index = LM.selectBiggestCell ? LM.playerCells.length - 1 : 0;
                    if (LM.playerCells[index] === undefined) return;
                    var xc = LM.playerCells[index].targetX;
                    var yc = LM.playerCells[index].targetY;
                    var x = LM.indexedCells[LM.selected].targetX;
                    var y = LM.indexedCells[LM.selected].targetY;
                    var a = xc - x;
                    var b = yc - y;
                    var distance =
                        Math.sqrt(a * a + b * b) - (LM.indexedCells[LM.selected].size + LM.playerCells[index].size);
                    var ang = Math.atan2(y - yc, x - xc);
                    LM.cursorX = xc + Math.cos(ang) * distance;
                    LM.cursorY = yc + Math.sin(ang) * distance;
                    LM.sendPosition();
                }
            },
            drawRings() {
                if (defaultmapsettings.reverseTrick) {
                    LM.indexedCells[reverseTrick.biggerEnemy] &&
                        this.drawRing(
                            this.ctx,
                            LM.indexedCells[reverseTrick.biggerEnemy].x,
                            LM.indexedCells[reverseTrick.biggerEnemy].y,
                            LM.indexedCells[reverseTrick.biggerEnemy].size,
                            0.75,
                            "red"
                        );
                    LM.indexedCells[reverseTrick.smallerEnemy] &&
                        this.drawRing(
                            this.ctx,
                            LM.indexedCells[reverseTrick.smallerEnemy].x,
                            LM.indexedCells[reverseTrick.smallerEnemy].y,
                            LM.indexedCells[reverseTrick.smallerEnemy].size,
                            0.75,
                            "blue"
                        );
                }
                if (LM.indexedCells[LM.selected]) {
                    this.drawRing(
                        this.ctx,
                        LM.indexedCells[LM.selected].x,
                        LM.indexedCells[LM.selected].y,
                        LM.indexedCells[LM.selected].size,
                        0.75,
                        "#ffffff"
                    );
                }
            },
            drawCustomNewGrid(grid) {
                if (!legendmod.gridPic) {
                    legendmod.gridPic = new Image();
                    legendmod.gridPic.src = "https://www.legendmod.ml/banners/grid3.png";
                }
                var minX = drawRender.camX - drawRender.canvasWidth / (2 * legendmod.viewScale);
                var maxX = drawRender.camX + drawRender.canvasWidth / (2 * legendmod.viewScale);
                var minY = drawRender.camY - drawRender.canvasHeight / (2 * legendmod.viewScale);
                var maxY = drawRender.camY + drawRender.canvasHeight / (2 * legendmod.viewScale);
                this.ctx.drawImage(
                    legendmod.gridPic,
                    ((minX - legendmod.mapMinX) / (legendmod.mapMaxX - legendmod.mapMinX)) * legendmod.gridPic.width,
                    ((minY - legendmod.mapMinY) / (legendmod.mapMaxY - legendmod.mapMinY)) * legendmod.gridPic.height,
                    ((maxX - minX) / (legendmod.mapMaxX - legendmod.mapMinX)) * legendmod.gridPic.width,
                    ((maxY - minY) / (legendmod.mapMaxY - legendmod.mapMinY)) * legendmod.gridPic.height,
                    minX,
                    minY,
                    maxX - minX,
                    maxY - minY
                );
            },
            drawCustomBackgrounds() {
                if (defaultSettings.customBackground && defaultSettings.customBackground != "") {
                    if (!legendmod.customMidPic) {
                        if (defaultSettings.customBackground) {
                            legendmod.customMidPic = new Image();
                            legendmod.customMidPic.src = defaultSettings.customBackground;
                        }
                    } else if (
                        legendmod.customMidPic &&
                        defaultSettings.customBackground &&
                        legendmod.customMidPic.src != defaultSettings.customBackground
                    ) {
                        legendmod.customMidPic = new Image();
                        legendmod.customMidPic.src = defaultSettings.customBackground;
                    }
                    if (dyinglight1load === "yes") {
                        this.prevctxglobalAlpha = this.ctx.globalAlpha;
                        this.ctx.globalAlpha = defaultSettings.backgroundAlpha;
                        this.ctx.drawImage(
                            cimg5,
                            legendmod.mapMinX - LM.mapSize - 1,
                            legendmod.mapMinY - LM.mapSize - 1,
                            (legendmod.mapMaxX - legendmod.mapMinX) * 3,
                            (legendmod.mapMaxY - legendmod.mapMinY) * 3
                        );
                        this.ctx.globalAlpha = this.prevctxglobalAlpha;
                    }
                    if (defaultSettings.customBackground) {
                        this.prevctxglobalAlpha = this.ctx.globalAlpha;
                        this.ctx.globalAlpha = defaultSettings.backgroundAlpha;
                        this.ctx.drawImage(
                            legendmod.customMidPic,
                            legendmod.mapMinX,
                            legendmod.mapMinY,
                            legendmod.mapMaxX - legendmod.mapMinX,
                            legendmod.mapMaxY - legendmod.mapMinY
                        );
                        this.ctx.globalAlpha = this.prevctxglobalAlpha;
                    } else {
                        this.prevctxglobalAlpha = this.ctx.globalAlpha;
                        this.ctx.globalAlpha = defaultSettings.backgroundAlpha;
                        var ofx = ((legendmod.mapMaxX - legendmod.mapMinX) / 5) * 2.2;
                        var ofy = ((legendmod.mapMinY - legendmod.mapMaxY) / 5) * 2.2;
                        this.ctx.drawImage(
                            legendmod.customMidPic,
                            legendmod.mapMinX + ofx,
                            legendmod.mapMaxY + ofy,
                            (legendmod.mapMaxX - legendmod.mapMinX) / 8.5,
                            (legendmod.mapMinY - legendmod.mapMaxY) / 8.5
                        );
                        this.ctx.globalAlpha = this.prevctxglobalAlpha;
                    }
                }
            },
            drawViewPorts(ctx) {
                this.drawViewport(
                    this.ctx,
                    "Viewport",
                    LM.camMinX,
                    LM.camMinY,
                    LM.camMaxX,
                    LM.camMaxY,
                    defaultSettings.bordersColor,
                    15
                );
                if (
                    legendmod.multiBoxPlayerExists &&
                    LM.camMinMultiX &&
                    LM.camMinMultiY &&
                    LM.camMaxMultiX &&
                    LM.camMaxMultiY
                ) {
                    this.drawViewport(
                        this.ctx,
                        "Multi",
                        LM.camMinMultiX,
                        LM.camMinMultiY,
                        LM.camMaxMultiX,
                        LM.camMaxMultiY,
                        defaultSettings.bordersColor,
                        15
                    );
                }
                if (window.fullSpectator) {
                    for (let i = 0; i < spects.length; i++) {
                        this.newViewport(
                            this.ctx,
                            spects[i].number,
                            spects[i].getX(spects[i].viewX),
                            spects[i].getY(spects[i].viewY),
                            spects[i].isSpectateEnabled,
                            spects[i].isFreeSpectate,
                            [],
                            []
                        );
                    }
                }
            },
            drawWaves() {
                let waves = LM.Waves;
                this.ctx.globalAlpha = defaultSettings.darkTheme ? 0.75 : 0.35;
                for (let length = waves.length - 1; length >= 0; length--) {
                    let r = (Date.now() - waves[length].time) / 2;
                    let gradient = this.ctx.createRadialGradient(
                        waves[length].x,
                        waves[length].y,
                        r - r / 4,
                        waves[length].x,
                        waves[length].y,
                        r
                    );
                    if (waves[length].moreAnimation && r > 1160 && r > (waves[length].wavelength + 760) / 2) {
                        gradient.addColorStop(0, defaultSettings.splitRangeColor + "00");
                        gradient.addColorStop(1, defaultSettings.splitRangeColor);
                    } else {
                        gradient.addColorStop(0, waves[length].color + "00");
                        gradient.addColorStop(1, waves[length].color);
                    }
                    this.ctx.strokeStyle = gradient;
                    this.ctx.lineWidth = r / 4;
                    this.ctx.beginPath();
                    this.ctx.arc(waves[length].x, waves[length].y, r - r / 8, 0, this.pi2, false);
                    this.ctx.closePath();
                    this.ctx.stroke();
                    this.ctx.beginPath();
                    this.ctx.strokeStyle = defaultSettings.splitRangeColor;
                    this.ctx.lineWidth = 5;
                    this.ctx.beginPath();
                    this.ctx.arc(waves[length].x, waves[length].y, r, 0, this.pi2, false);
                    this.ctx.closePath();
                    this.ctx.stroke();
                    if (r > waves[length].wavelength) {
                        LM.Waves.splice(length, 1);
                    }
                }
                this.ctx.globalAlpha = 1;
            },
            drawFBTracking(ctx, players, x, y) {
                for (let length = 0; length < players.length; length++) {
                    let t = players[length];
                    let r = t.size / 3;
                    var dis = Math.sqrt((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y));
                    var angl = Math.round((Math.acos((t.y - y) / dis) / Math.PI) * 180);
                    if ((t.x - x > 0 && t.y - y < 0) || (t.x - x > 0 && t.y - y > 0)) {
                        angl = 180 + (180 - angl);
                    }
                    ctx.save();
                    var rad = (angl * Math.PI) / 180;
                    ctx.translate(t.x, t.y);
                    ctx.rotate(rad);
                    let grad = ctx.createLinearGradient(0, -t.size, 0, r * 2 - t.size);
                    grad.addColorStop(0, defaultSettings.splitRangeColor);
                    grad.addColorStop(1, defaultSettings.splitRangeColor + "00");
                    ctx.fillStyle = grad;
                    ctx.globalAlpha = defaultSettings.darkTheme ? 0.75 : 0.35;
                    ctx.beginPath();
                    ctx.arc(0, 0 - (t.size - r), r, 0, Math.PI * 2, false);
                    ctx.fill();
                    ctx.globalAlpha = 1;
                    ctx.restore();
                }
            },
            newViewport(
                ctx,
                name,
                viewX,
                viewY,
                isSpectateEnabled = false,
                isFreeSpectate = false,
                leaderboard = [],
                cells = []
            ) {
                var size = 0;
                var mtp = 1.985;
                if (cells.length > 0) {
                    for (var im = 0; cells.length > im; im++) size += cells[im].size;
                } else if (isFreeSpectate === false && isSpectateEnabled === true) {
                    for (var i = 0; leaderboard.length > i; i++) {
                        for (var im = 0; cells.length > im; im++)
                            if (cells[im].nick === leaderboard[i].nick) size += cells[im].size;
                        break;
                    }
                } else {
                    if (isFreeSpectate && isSpectateEnabled) mtp = 4.95;
                }
                var s = Math.pow(Math.min(64 / size, 1), 0.4);
                var w = (1024 / s / 2) * mtp;
                var h = (600 / s / 2) * mtp;
                this.drawViewport(
                    ctx,
                    `Viewport# ${name}`,
                    viewX - w,
                    viewY - h,
                    viewX + w,
                    viewY + h,
                    defaultSettings.bordersColor,
                    15
                );
            },
            drawViewport: function (ctx, text, minX, maxY, maxX, minY, stroke, width) {
                ctx.strokeStyle = stroke;
                ctx.lineWidth = width;
                ctx.fillStyle = "white";
                ctx.font = "100px sans-serif";
                ctx.textAlign = "end";
                ctx.textBaseline = "hanging";
                ctx.fillText(text, maxX, maxY);
                ctx.beginPath();
                ctx.moveTo(minX, maxY);
                ctx.lineTo(maxX, maxY);
                ctx.lineTo(maxX, minY);
                ctx.lineTo(minX, minY);
                ctx.closePath();
                ctx.stroke();
            },
            pointInCircle: function (x, y, cx, cy, radius) {
                var distancesquared = (x - cx) * (x - cx) + (y - cy) * (y - cy);
                return distancesquared <= radius * radius;
            },
            drawRing: function (ctx, x, y, size, alpha, color) {
                ctx.lineWidth = 20;
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = color;
                ctx.beginPath();
                ctx.arc(x, y, size - 10, 0, this.pi2, false);
                ctx.closePath();
                ctx.stroke();
                ctx.globalAlpha = 1;
            },
            drawGrid(ctx, width, heigth, scale, camX, camY) {
                const reWidth = width / scale;
                const reHeigth = heigth / scale;
                let x = (-camX + reWidth / 2) % 50;
                let y = (-camY + reHeigth / 2) % 50;
                ctx.strokeStyle = defaultSettings.gridColor;
                ctx.globalAlpha = 1 * scale;
                ctx.beginPath();
                for (; x < reWidth; x += 50) {
                    ctx.moveTo(x * scale - 0.5, 0);
                    ctx.lineTo(x * scale - 0.5, reHeigth * scale);
                }
                for (; y < reHeigth; y += 50) {
                    ctx.moveTo(0, y * scale - 0.5);
                    ctx.lineTo(reWidth * scale, y * scale - 0.5);
                }
                ctx.stroke();
                ctx.globalAlpha = 1;
            },
            drawSectors(ctx, mapOffset, x, y, minX, minY, maxX, maxY, stroke, color, width, type) {
                if (mapOffset || !type) {
                    var posX = ~~((maxX - minX) / x);
                    var posY = ~~((maxY - minY) / y);
                    var rePosX = 0;
                    var rePosY = 0;
                    if (
                        ((ctx.strokeStyle = stroke),
                        (ctx.fillStyle = color),
                        (ctx.lineWidth = width),
                        type || (!type && defaultmapsettings.showMiniMapGrid))
                    ) {
                        ctx.beginPath();
                        var length = 0;
                        for (; length < x + 1; length++) {
                            rePosX = minX + posX * length;
                            ctx.moveTo(length === x ? maxX : rePosX, minY);
                            ctx.lineTo(length === x ? maxX : rePosX, maxY);
                        }
                        length = 0;
                        for (; length < y + 1; length++) {
                            rePosY = minY + posY * length;
                            ctx.moveTo(minX - width / 2, length === y ? maxY : rePosY);
                            ctx.lineTo(maxX + width / 2, length === y ? maxY : rePosY);
                        }
                        ctx.stroke();
                    } else {
                        this.drawMapBorders(ctx, mapOffset, minX, minY, maxX, maxY, stroke, width);
                    }
                    ctx.font = type
                        ? defaultSettings.sectorsFontWeight +
                          " " +
                          defaultSettings.sectorsFontSize +
                          "px " +
                          defaultSettings.sectorsFontFamily
                        : defaultSettings.miniMapFontWeight +
                          " " +
                          ~~(0.4 * posY) +
                          "px " +
                          defaultSettings.miniMapFontFamily;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    length = 0;
                    for (; length < y; length++) {
                        var ogarcopythelb = 0;
                        for (; ogarcopythelb < x; ogarcopythelb++) {
                            var application = String.fromCharCode(65 + length) + (ogarcopythelb + 1);
                            rePosX = ~~(minX + posX / 2 + ogarcopythelb * posX);
                            rePosY = ~~(minY + posY / 2 + length * posY);
                            ctx.fillText(application, rePosX, rePosY);
                        }
                    }
                }
            },
            drawCommander(ctx) {
                if (LM.drawCommander) {
                    var pickerAxes = ctx;
                    cimg = new Image();
                    cimg.src = defaultSettings.commanderImage;
                    cimg1 = new Image();
                    cimg1.src = defaultSettings.commanderImage1;
                    cimg12 = new Image();
                    cimg12.src = defaultSettings.commanderImage2;
                    pickerAxes.save();
                    pickerAxes.globalAlpha = LM.cAlpha;
                    pickerAxes.translate(ogario.spawnX, ogario.spawnY);
                    pickerAxes.rotate(LM.cAngle);
                    pickerAxes.drawImage(cimg, -LM.cRadius / 2, -LM.cRadius / 2, LM.cRadius, LM.cRadius);
                    pickerAxes.restore();
                    pickerAxes.save();
                    pickerAxes.globalAlpha = LM.cAlpha;
                    pickerAxes.translate(ogario.spawnX, ogario.spawnY);
                    pickerAxes.rotate(LM.cAngle1);
                    pickerAxes.drawImage(cimg1, -LM.cRadius / 2, -LM.cRadius / 2, LM.cRadius, LM.cRadius);
                    pickerAxes.restore();
                    pickerAxes.save();
                    pickerAxes.globalAlpha = LM.cAlpha;
                    pickerAxes.translate(ogario.spawnX, ogario.spawnY);
                    pickerAxes.rotate(LM.cAngle2);
                    pickerAxes.drawImage(cimg12, -LM.cRadius / 2, -LM.cRadius / 2, LM.cRadius, LM.cRadius);
                    pickerAxes.restore();
                    pickerAxes.globalAlpha = 1;
                    this.updateCommander();
                }
            },
            drawCommander2(ctx) {
                if (LM.drawCommander2) {
                    var pickerAxes = ctx;
                    cimg = new Image();
                    cimg.src = defaultSettings.commanderImage3;
                    cimg1 = new Image();
                    cimg1.src = defaultSettings.commanderImage4;
                    cimg12 = new Image();
                    cimg12.src = defaultSettings.commanderImage5;
                    pickerAxes.save();
                    pickerAxes.globalAlpha = LM.cAlpha;
                    pickerAxes.translate(window.targetingLeadX, window.targetingLeadY);
                    pickerAxes.rotate(LM.cAngle);
                    pickerAxes.drawImage(cimg, -LM.cRadius / 2, -LM.cRadius / 2, LM.cRadius, LM.cRadius);
                    pickerAxes.restore();
                    pickerAxes.save();
                    pickerAxes.globalAlpha = LM.cAlpha;
                    pickerAxes.translate(window.targetingLeadX, window.targetingLeadY);
                    pickerAxes.rotate(LM.cAngle1);
                    pickerAxes.drawImage(cimg1, -LM.cRadius / 2, -LM.cRadius / 2, LM.cRadius, LM.cRadius);
                    pickerAxes.restore();
                    pickerAxes.save();
                    pickerAxes.globalAlpha = LM.cAlpha;
                    pickerAxes.translate(window.targetingLeadX, window.targetingLeadY);
                    pickerAxes.rotate(LM.cAngle2);
                    pickerAxes.drawImage(cimg12, -LM.cRadius / 2, -LM.cRadius / 2, LM.cRadius, LM.cRadius);
                    pickerAxes.restore();
                    pickerAxes.globalAlpha = 1;
                    this.updateCommander();
                }
            },
            updateCommander() {
                LM.cRadius += 7 * (60 / drawRender.fps);
                LM.cAngle += 0.007 * (60 / drawRender.fps);
                LM.cAngle1 -= 0.006 * (60 / drawRender.fps);
                LM.cAngle2 += 0.003 * (60 / drawRender.fps);
                if (2025 <= LM.cRadius) {
                    LM.cAlpha *= 1 - (1 * (60 / drawRender.fps)) / 20;
                }
                if (0.05 >= LM.cAlpha) {
                    this.resetCommander();
                }
            },
            resetCommander() {
                console.log("reset commander");
                LM.cRadius = 10;
                LM.cAngle = 4;
                LM.cAngle1 = 0;
                LM.cAngle2 = 0;
                LM.cAlpha = 1;
                LM.drawCommander = false;
                LM.drawCommander2 = false;
                ogario.spawnX = 0;
                ogario.spawnY = 0;
            },
            drawMapBorders(ctx, macros, text, x1, x0, y0, radius, canvas) {
                if (macros) {
                    ctx.strokeStyle = radius;
                    ctx.lineWidth = canvas;
                    ctx.beginPath();
                    ctx.moveTo(text + ctx.lineWidth, x1);
                    ctx.lineTo(x0 - ctx.lineWidth, x1);
                    ctx.moveTo(x0, x1);
                    ctx.lineTo(x0 + ctx.lineWidth, x1 - ctx.lineWidth);
                    ctx.moveTo(x0, x1 + ctx.lineWidth);
                    ctx.lineTo(x0, y0 - ctx.lineWidth);
                    ctx.moveTo(x0, y0);
                    ctx.lineTo(x0 + ctx.lineWidth, y0 + ctx.lineWidth);
                    ctx.moveTo(x0 - ctx.lineWidth, y0);
                    ctx.lineTo(text + ctx.lineWidth, y0);
                    ctx.moveTo(text, y0);
                    ctx.lineTo(text - ctx.lineWidth, y0 + ctx.lineWidth);
                    ctx.moveTo(text, y0 - ctx.lineWidth);
                    ctx.lineTo(text, x1 + ctx.lineWidth);
                    ctx.moveTo(text, x1);
                    ctx.lineTo(text - ctx.lineWidth, x1 - ctx.lineWidth);
                    if (defaultmapsettings.borderGlow) {
                        ctx.shadowBlur = defaultSettings.borderGlowSize;
                        ctx.shadowColor = defaultSettings.borderGlowColor;
                    } else {
                        ("skrrt");
                    }
                    ctx.stroke();
                }
                if (defaultmapsettings.borderGlow) {
                    ctx.shadowBlur = 0;
                } else {
                    ("skrrt");
                }
            },
            drawVirusesRange(t, e, i) {
                if (e.length) {
                    t.beginPath();
                    for (var s = 0; s < e.length; s++) {
                        if (e[s].invisible != true) {
                            var o = e[s].x;
                            var a = e[s].y;
                            t.moveTo(o, a);
                            t.arc(o, a, e[s].size + 820, 0, this.pi2, false);
                        }
                    }
                    t.fillStyle = defaultSettings.virusColor;
                    t.globalAlpha = 0.1;
                    t.fill();
                    t.globalAlpha = 1;
                    i && (e = []);
                }
            },
            calMinMaxMulti() {
                if (legendmod.multiBoxPlayerExists && LM.foodMulti.length) {
                    LM.camMaxMultiX = LM.playerXMulti;
                    LM.camMaxMultiY = LM.playerYMulti;
                    LM.camMinMultiX = LM.playerXMulti;
                    LM.camMinMultiY = LM.playerYMulti;
                    for (var length = 0; length < LM.foodMulti.length; length++) {
                        var x = LM.foodMulti[length].x - 10 - defaultSettings.foodSize;
                        var y = LM.foodMulti[length].y - 10 - defaultSettings.foodSize;
                        if (x > LM.camMaxMultiX) LM.camMaxMultiX = x;
                        if (y > LM.camMaxMultiY) LM.camMaxMultiY = y;
                        if (x < LM.camMinMultiX) LM.camMinMultiX = x;
                        if (y < LM.camMinMultiY) LM.camMinMultiY = y;
                    }
                }
            },
            calMinMax() {
                var tempX, tempY;
                tempX = legendmod.viewXTrue;
                tempY = legendmod.viewYTrue;
                LM.camMaxX = tempX;
                LM.camMaxY = tempY;
                LM.camMinX = tempX;
                LM.camMinY = tempY;
                for (var length = 0; length < LM.food.length; length++) {
                    if (LM.food[length].spectator === false) {
                        var x = LM.food[length].x - 10 - defaultSettings.foodSize;
                        var y = LM.food[length].y - 10 - defaultSettings.foodSize;
                        if (x > LM.camMaxX) LM.camMaxX = x;
                        if (y > LM.camMaxY) LM.camMaxY = y;
                        if (x < LM.camMinX) LM.camMinX = x;
                        if (y < LM.camMinY) LM.camMinY = y;
                    }
                }
            },
            drawFood() {
                if (!LM.showFood) {
                    return;
                }
                if (defaultmapsettings.autoHideFoodOnZoom && this.scale < 0.2) {
                    return;
                }
                if (defaultmapsettings.autoHideFood && !LM.foodIsHidden && LM.playerMass > 1000) {
                    LM.showFood = false;
                    LM.foodIsHidden = true;
                    return;
                }
                this.drawCachedFood(this.ctx, LM.food, this.scale);
            },
            drawCachedFood(ctx, food, scale, reset) {
                if (!food.length) {
                    return;
                }
                ctx.save();
                ctx.lineCap = "round";
                if (LM.integrity && food[0].size) {
                    ctx.lineWidth = (food[0].size + defaultSettings.foodSize) * 2;
                }
                if (!defaultmapsettings.rainbowFood) {
                    ctx.beginPath();
                    ctx.strokeStyle = defaultSettings.foodColor;
                }
                for (var length = 0; length < food.length; length++) {
                    if (!food[length].spectator && window.fullSpectator && !defaultmapsettings.oneColoredSpectator)
                        food[length].invisible = true;
                    if (!food[length].invisible) {
                        var temp;
                        if (defaultmapsettings.rainbowFood) {
                            ctx.fillStyle = food[length].color;
                            temp = food[length].color;
                        } else if (!defaultmapsettings.rainbowFood) {
                            ctx.fillStyle = defaultSettings.foodColor;
                            temp = defaultSettings.foodColor;
                        }
                        var x = food[length].x;
                        var y = food[length].y;
                        if (defaultmapsettings.rainbowFood)
                            this.drawCircle(ctx, x, y, food[length].size + defaultSettings.foodSize, temp);
                        else if (!defaultmapsettings.rainbowFood)
                            this.drawCircle2(ctx, x, y, food[length].size + defaultSettings.foodSize, temp);
                    }
                }
                if (!defaultmapsettings.rainbowFood) ctx.stroke();
                ctx.restore();
                if (reset) {
                    food = [];
                }
            },
            drawCircle(ctx, x, y, radius, color) {
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(x, y, radius, 0, 2 * Math.PI);
                ctx.fill();
            },
            drawCircle2(ctx, x, y, radius, color) {
                if (!LM.integrity) ctx.lineWidth = radius * 2;
                ctx.moveTo(x, y);
                ctx.lineTo(x, y);
            },
            drawSplitRange(ctx, biggestCell, players, currentBiggestCell, reset) {
                if ((this.drawCircles(ctx, biggestCell, 760, 4, 0.4, defaultSettings.enemyBSTEColor), players.length)) {
                    var current = currentBiggestCell ? players.length - 1 : 0;
                    ctx.lineWidth = 6;
                    ctx.globalAlpha = defaultSettings.darkTheme ? 0.7 : 0.35;
                    ctx.strokeStyle = defaultSettings.splitRangeColor;
                    ctx.beginPath();
                    ctx.arc(players[current].x, players[current].y, players[current].size + 760, 0, this.pi2, false);
                    ctx.closePath();
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
                if (reset) {
                    biggestCell = [];
                }
            },
            drawDoubleSplitRange(ctx, biggestCell, players, currentBiggestCell, reset) {
                if (
                    (this.draw2Circles(ctx, biggestCell, 760, 4, 0.4, defaultSettings.enemyBSTEDColor), players.length)
                ) {
                    var current = currentBiggestCell ? players.length - 1 : 0;
                    if (players[current].size >= 400 && defaultmapsettings.qdsplitRange) {
                        ctx.lineWidth = 6;
                        ctx.globalAlpha = defaultSettings.darkTheme ? 0.7 : 0.35;
                        ctx.strokeStyle = defaultSettings.splitRangeColor;
                        ctx.beginPath();
                        ctx.arc(
                            players[current].x,
                            players[current].y,
                            2 * players[current].size + 760,
                            0,
                            this.pi2,
                            false
                        );
                        ctx.closePath();
                        ctx.stroke();
                    }
                }
                ctx.globalAlpha = 1;
                if (reset) {
                    biggestCell = [];
                }
            },
            drawBOppRings(ctx, scale, ip, biggerSte, biggetCell, smallerCell, smallSte, ap, ss, reset) {
                const width = 14 + 2 / scale;
                const alpha = 12 + 1 / scale;
                this.drawBubbleCircles(ctx, ip, width, alpha, 0.75, defaultSettings.enemyBSTEDColor);
                this.drawBubbleCircles(ctx, biggerSte, width, alpha, 0.75, defaultSettings.enemyBSTEColor);
                this.drawBubbleCircles(ctx, biggetCell, width, alpha, 0.75, defaultSettings.enemyBColor);
                this.drawBubbleCircles(ctx, ss, width, alpha, 0.75, defaultSettings.splitRangeColor);
                this.drawBubbleCircles(ctx, smallerCell, width, alpha, 0.75, defaultSettings.enemySColor);
                this.drawBubbleCircles(ctx, smallSte, width, alpha, 0.75, defaultSettings.enemySSTEColor);
                this.drawBubbleCircles(ctx, ap, width, alpha, 0.75, defaultSettings.enemySSTEDColor);
                if (reset) {
                    biggerSte = [];
                    biggetCell = [];
                    smallerCell = [];
                    smallSte = [];
                    ip = [];
                    ap = [];
                    ss = [];
                }
            },
            drawOppRings(ctx, scale, ip, biggerSte, biggetCell, smallerCell, smallSte, ap, reset) {
                var width = 14 + 2 / scale;
                var alpha = 12 + 1 / scale;
                this.drawCircles(ctx, ip, width, alpha, 0.75, defaultSettings.enemyBSTEDColor);
                this.drawCircles(ctx, biggerSte, width, alpha, 0.75, defaultSettings.enemyBSTEColor);
                this.drawCircles(ctx, biggetCell, width, alpha, 0.75, defaultSettings.enemyBColor);
                this.drawCircles(ctx, smallerCell, width, alpha, 0.75, defaultSettings.enemySColor);
                this.drawCircles(ctx, smallSte, width, alpha, 0.75, defaultSettings.enemySSTEColor);
                this.drawCircles(ctx, ap, width, alpha, 0.75, defaultSettings.enemySSTEDColor);
                if (reset) {
                    biggerSte = [];
                    biggetCell = [];
                    smallerCell = [];
                    smallSte = [];
                    ip = [];
                    ap = [];
                }
            },
            drawBCursorTracking(ctx, players, cursorX, cursorY) {
                for (let length = 0; length < players.length; length++) {
                    let t = LM.playerCells[length];
                    if (LM.playerCells[length].angle === undefined) {
                        LM.playerCells[length].angle = 0;
                    }
                    let r = t.size / 3;
                    var dis = Math.sqrt((cursorX - t.x) * (cursorX - t.x) + (cursorY - t.y) * (cursorY - t.y));
                    var angl = Math.round((Math.acos((t.y - cursorY) / dis) / Math.PI) * 180);
                    if ((t.x - cursorX > 0 && t.y - cursorY < 0) || (t.x - cursorX > 0 && t.y - cursorY > 0)) {
                        angl = 180 + (180 - angl);
                    }
                    var d = 4;
                    if ((angl - t.angle > d && angl - t.angle < 180 - d) || angl - t.angle < 180 * -1 + d) {
                        t.angle += d / 2;
                        if (t.angle > 360) {
                            t.angle = t.angle - 360;
                        }
                    } else if ((angl - t.angle < d * -1 && angl - t.angle > 180 * -1 + d) || angl - t.angle > 180 + d) {
                        t.angle -= d / 2;
                        if (t.angle < 0) {
                            t.angle = 360 - t.angle;
                        }
                    }
                    ctx.save();
                    var rad = (t.angle * Math.PI) / 180;
                    ctx.translate(t.x, t.y);
                    ctx.rotate(rad);
                    let grad = ctx.createLinearGradient(0, -t.size, 0, r * 2 - t.size);
                    grad.addColorStop(0, defaultSettings.cursorTrackingColor);
                    grad.addColorStop(1, defaultSettings.cursorTrackingColor + "00");
                    ctx.fillStyle = grad;
                    ctx.globalAlpha = defaultSettings.darkTheme ? 0.75 : 0.35;
                    ctx.beginPath();
                    ctx.arc(0, 0 - (t.size - r), r, 0, Math.PI * 2, false);
                    ctx.fill();
                    ctx.globalAlpha = 1;
                    ctx.restore();
                }
            },
            drawCursorTracking(ctx, players, cursorX, cursorY) {
                (ctx.lineWidth = 4), (ctx.globalAlpha = defaultSettings.darkTheme ? 0.75 : 0.35);
                ctx.strokeStyle = defaultSettings.cursorTrackingColor;
                ctx.beginPath();
                for (var o = 0; o < players.length; o++)
                    ctx.moveTo(players[o].x, players[o].y), ctx.lineTo(cursorX, cursorY);
                ctx.stroke();
                ctx.globalAlpha = 1;
            },
            drawCircles(ctx, players, scale, width, alpha, stroke) {
                ctx.lineWidth = width;
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = stroke;
                for (var length = 0; length < players.length; length++) {
                    ctx.beginPath();
                    ctx.arc(players[length].x, players[length].y, players[length].size + scale, 0, this.pi2, false);
                    ctx.closePath();
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
            },
            drawBubbleCircles(ctx, players, scale, width, alpha, stroke) {
                for (let length = 0; length < players.length; length++) {
                    let t = players[length];
                    let r = t.size / 3;
                    var dis = Math.sqrt((t.targetX - t.x) * (t.targetX - t.x) + (t.targetY - t.y) * (t.targetY - t.y));
                    var angl = Math.round((Math.acos((t.y - t.targetY) / dis) / Math.PI) * 180);
                    if ((t.x - t.targetX > 0 && t.y - t.targetY < 0) || (t.x - t.targetX > 0 && t.y - t.targetY > 0)) {
                        angl = 180 + (180 - angl);
                    }
                    ctx.save();
                    var rad = (angl * Math.PI) / 180;
                    ctx.translate(t.x, t.y);
                    ctx.rotate(rad);
                    let grad = ctx.createLinearGradient(0, -t.size, 0, r * 2 - t.size);
                    grad.addColorStop(0, stroke);
                    grad.addColorStop(1, stroke + "00");
                    ctx.fillStyle = grad;
                    ctx.globalAlpha = alpha;
                    ctx.beginPath();
                    ctx.arc(0, 0 - (t.size - r), r, 0, Math.PI * 2, false);
                    ctx.fill();
                    ctx.globalAlpha = 1;
                    ctx.restore();
                }
            },
            draw2Circles(ctx, players, scale, width, alpha, color) {
                ctx.lineWidth = width;
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = color;
                if (defaultmapsettings.qdsplitRange) {
                    for (var n = 0; n < players.length; n++) {
                        ctx.beginPath();
                        ctx.arc(players[n].x, players[n].y, 2 * players[n].size + scale, 0, this.pi2, false);
                        ctx.closePath();
                        ctx.stroke();
                    }
                }
                if (defaultmapsettings.sdsplitRange) {
                    for (var n = 0; n < players.length; n++) {
                        ctx.setLineDash([20, 30]);
                        ctx.lineWidth = 2 * width;
                        ctx.beginPath();
                        ctx.arc(players[n].x, players[n].y, 1.5 * players[n].size + 2 * scale, 0, this.pi2, false);
                        ctx.closePath();
                        ctx.stroke();
                    }
                    ctx.setLineDash([]);
                    ctx.lineWidth = width;
                }
                ctx.globalAlpha = 1;
            },
            drawDashedCircle(ctx, x, y, radius, times, width, color) {
                var pi2 = this.pi2 / times;
                ctx.lineWidth = width;
                ctx.strokeStyle = color;
                for (var length = 0; length < times; length += 2) {
                    ctx.beginPath();
                    ctx.arc(x, y, radius - width / 2, length * pi2, (length + 1) * pi2, false);
                    ctx.stroke();
                }
            },
            drawTeammatesInd(ctx, x, y, size) {
                if (this.indicator) {
                    if (defaultSettings.indicators === "normal") {
                        ctx.drawImage(this.indicator, x - 45, y - size - 90);
                    } else if (defaultSettings.indicators === "heart") {
                        ctx.drawImage(this.heartIndicator, x - 25, y - size - 90);
                    } else if (defaultSettings.indicators === "smile") {
                        ctx.drawImage(this.smileIndicator, x - 55, y - size - 150);
                    }
                }
            },
            drawPieChart() {
                this.pieChart || (this.pieChart = document.createElement("canvas"));
                var ctx = this.pieChart.getContext("2d"),
                    mincanvasWidth = Math.min(200, 0.3 * this.canvasWidth) / 200;
                this.pieChart.width = 200 * mincanvasWidth;
                this.pieChart.height = 240 * mincanvasWidth;
                ctx.scale(mincanvasWidth, mincanvasWidth);
                for (
                    var colors = ["#333333", "#FF3333", "#33FF33", "#3333FF"], time = 0, length = 0;
                    length < LM.pieChart.length;
                    length++
                ) {
                    var currentPie = time + LM.pieChart[length] * this.pi2;
                    ctx.fillStyle = colors[length + 1];
                    ctx.beginPath();
                    ctx.moveTo(100, 140);
                    ctx.arc(100, 140, 80, time, currentPie, false);
                    ctx.fill();
                    time = currentPie;
                }
            },
            drawBattleArea(ctx) {
                if (LM.battleRoyale.state) {
                    this.drawDangerArea(
                        ctx,
                        LM.battleRoyale.x,
                        LM.battleRoyale.y,
                        LM.battleRoyale.radius,
                        LM.mapMinX,
                        LM.mapMinY,
                        LM.mapMaxX - LM.mapMinX,
                        LM.mapMaxY - LM.mapMinY,
                        defaultSettings.dangerAreaColor,
                        0.25
                    );
                    this.drawSafeArea(
                        ctx,
                        LM.battleRoyale.targetX,
                        LM.battleRoyale.targetY,
                        LM.battleRoyale.targetRadius,
                        40,
                        defaultSettings.safeAreaColor
                    );
                }
            },
            drawBattleAreaOnMinimap(ctx, width, heigth, newWidth, offsetX, offsetY) {
                if (LM.battleRoyale.state) {
                    if (!this.battleAreaMap) {
                        this.battleAreaMap = document.createElement("canvas");
                        this.battleAreaMapCtx = this.battleAreaMap.getContext("2d");
                    }
                    if (this.battleAreaMap.width != width) {
                        this.battleAreaMap.width = width;
                        this.battleAreaMap.height = heigth;
                    } else {
                        this.battleAreaMapCtx.clearRect(0, 0, width, heigth);
                    }
                    var newX = (LM.battleRoyale.x + offsetX) * newWidth;
                    var newY = (LM.battleRoyale.y + offsetY) * newWidth;
                    var newRadius = LM.battleRoyale.radius * newWidth;
                    this.drawDangerArea(
                        this.battleAreaMapCtx,
                        newX,
                        newY,
                        newRadius,
                        0,
                        0,
                        width,
                        heigth,
                        defaultSettings.dangerAreaColor,
                        0.25
                    );
                    newX = ~~((LM.battleRoyale.targetX + offsetX) * newWidth);
                    newY = ~~((LM.battleRoyale.targetY + offsetY) * newWidth);
                    newRadius = ~~(LM.battleRoyale.targetRadius * newWidth);
                    this.drawSafeArea(this.battleAreaMapCtx, newX, newY, newRadius, 2, defaultSettings.safeAreaColor);
                    ctx.drawImage(this.battleAreaMap, 0, 0);
                }
            },
            drawDangerArea(ctx, x, y, radius, minX, minY, maxX, maxY, color, aplha) {
                if (!(LM.battleRoyale.radius === LM.battleRoyale.maxRadius || radius <= 0)) {
                    ctx.save();
                    ctx.globalAlpha = aplha;
                    ctx.fillStyle = color;
                    ctx.fillRect(minX, minY, maxX, maxY);
                    ctx.globalCompositeOperation = "destination-out";
                    ctx.globalAlpha = 1;
                    ctx.beginPath();
                    ctx.arc(x, y, radius, 0, this.pi2, false);
                    ctx.fill();
                    ctx.restore();
                }
            },
            drawSafeArea(ctx, targetX, targetY, radius, width, color) {
                if (!(LM.battleRoyale.state > 2 || radius <= 0)) {
                    this.drawDashedCircle(ctx, targetX, targetY, radius, 60, width, color);
                }
            },
            drawTextAlongArc(ctx, str, centerX, centerY, radius, angle) {
                var len = str.length,
                    s;
                this.ctx.save();
                this.ctx.translate(centerX, centerY);
                this.ctx.rotate((-1 * angle) / 2);
                this.ctx.rotate((-1 * (angle / len)) / 2);
                for (var n = 0; n < len; n++) {
                    this.ctx.rotate(angle / len);
                    this.ctx.save();
                    this.ctx.translate(0, -1 * radius);
                    s = str[n];
                    this.ctx.fillText(s, 0, 0);
                    this.ctx.restore();
                }
                this.ctx.restore();
            },
            drawGhostCells() {
                if (defaultmapsettings.showGhostCells) {
                    var ghostsCells = LM.ghostCells;
                    this.ctx.beginPath();
                    var length = 0;
                    for (; length < ghostsCells.length; length++) {
                        if (!ghostsCells[length].inView) {
                            var x = ghostsCells[length].x;
                            var y = ghostsCells[length].y;
                            this.ctx.moveTo(x, y);
                            this.ctx.arc(x, y, ghostsCells[length].size, 0, this.pi2, false);
                            if (defaultmapsettings.showGhostCellsInfo) {
                                this.nickScale = 1;
                                this.fontSize = Math.max(ghostsCells[length].size * 0.3, 26) * this.scale;
                                this.nickSize = ~~(this.fontSize * this.nickScale);
                                this.ctx.font =
                                    defaultSettings.namesFontWeight +
                                    " " +
                                    this.nickSize * 4 +
                                    "px " +
                                    defaultSettings.namesFontFamily;
                                this.ctx.textAlign = "center";
                                this.ctx.fillStyle = defaultSettings.namesColor;
                                this.ctx.strokeStyle = defaultSettings.namesStrokeColor;
                                this.ctx.lineWidth = 4;
                                angle = Math.PI * 0.8;
                                if (LM.leaderboard[length] != undefined) {
                                    this.ghostcellstext = removeEmojis(
                                        application.escapeHTML(LM.leaderboard[length].nick)
                                    );
                                } else {
                                    this.ghostcellstext = "Ghost cell";
                                }
                                this.drawTextAlongArc(
                                    this.ctx,
                                    this.ghostcellstext,
                                    x,
                                    y,
                                    (ghostsCells[length].size * this.pi2) / 6,
                                    angle
                                );
                                if (defaultmapsettings.customSkins && LM.showCustomSkins) {
                                    if (LM.leaderboard[length] != undefined) {
                                        node = application.getCustomSkin(LM.leaderboard[length].nick, "#000000");
                                        if (node) {
                                            this.ctx.drawImage(
                                                node,
                                                x - ghostsCells[length].size,
                                                y - ghostsCells[length].size,
                                                ghostsCells[length].size * 2,
                                                ghostsCells[length].size * 2
                                            );
                                        }
                                    }
                                }
                            }
                        }
                    }
                    this.ctx.fillStyle = defaultSettings.ghostCellsColor;
                    this.ctx.globalAlpha = defaultSettings.ghostCellsAlpha;
                    this.ctx.shadowColor = defaultSettings.ghostCellsColor;
                    this.ctx.shadowBlur = 40;
                    this.ctx.shadowOffsetX = 0;
                    this.ctx.shadowOffsetY = 0;
                    this.ctx.fill();
                    this.ctx.globalAlpha = 1;
                    this.ctx.shadowBlur = 0;
                }
            },
            preDrawPellet() {
                this.pellet = null;
                var size = 10 + defaultSettings.foodSize;
                var canvas = document.createElement("canvas");
                (canvas.width = 2 * size), (canvas.height = 2 * size);
                var ctx = canvas.getContext("2d");
                ctx.arc(size, size, size, 0, this.pi2, false);
                ctx.fillStyle = defaultSettings.foodColor;
                ctx.fill();
                this.pellet = new Image();
                this.pellet.src = canvas.toDataURL();
                canvas = null;
            },
            preDrawPelletColors(color) {
                this.pelletColored[color] = null;
                var size = 10 + defaultSettings.foodSize;
                var canvas = document.createElement("canvas");
                (canvas.width = 2 * size), (canvas.height = 2 * size);
                var ctx = canvas.getContext("2d");
                ctx.arc(size, size, size, 0, this.pi2, false);
                ctx.fillStyle = color;
                ctx.fill();
                this.pelletColored[color] = new Image();
                this.pelletColored[color].src = canvas.toDataURL();
                canvas = null;
            },
            preDrawCellsColors(color) {
                this.cellsColored[color] = null;
                var size = 128;
                var canvas = document.createElement("canvas");
                (canvas.width = 2 * size), (canvas.height = 2 * size);
                var ctx = canvas.getContext("2d");
                ctx.arc(size, size, size, 0, this.pi2, false);
                ctx.fillStyle = color;
                ctx.fill();
                this.cellsColored[color] = new Image();
                this.cellsColored[color].src = canvas.toDataURL();
                canvas = null;
            },
            preDrawIndicator() {
                this.indicator = null;
                var canvas = document.createElement("canvas");
                canvas.width = 90;
                canvas.height = 50;
                var ctx = canvas.getContext("2d");
                ctx.lineWidth = 2;
                ctx.fillStyle = defaultSettings.teammatesIndColor;
                ctx.strokeStyle = "#000000";
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(90, 0);
                ctx.lineTo(45, 50);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                this.indicator = new Image();
                this.indicator.src = canvas.toDataURL();
                canvas = null;
            },
            preDrawSmileIndicator() {
                var canvas = document.getElementById("canvas");
                canvas.x = 90;
                canvas.y = 90;
                var ctx = canvas.getContext("2d");
                ctx.lineWidth = 2;
                ctx.fillStyle = defaultSettings.teammatesIndColor;
                ctx.strokeStyle = defaultSettings.teammatesIndColor;
                ctx.beginPath();
                ctx.arc(75, 75, 50, 0, Math.PI * 2, true);
                ctx.moveTo(110, 75);
                ctx.arc(75, 75, 35, 0, Math.PI, false);
                ctx.moveTo(65, 65);
                ctx.arc(60, 65, 5, 0, Math.PI * 2, true);
                ctx.moveTo(95, 65);
                ctx.arc(90, 65, 5, 0, Math.PI * 2, true);
                ctx.stroke();
                this.smileIndicator = new Image();
                this.smileIndicator.src = canvas.toDataURL();
            },
            preDrawHeartIndicator() {
                this.heartIndicator = null;
                var canvas = document.createElement("canvas");
                canvas.width = 50;
                canvas.height = 50;
                var ctx = canvas.getContext("2d");
                ctx.lineWidth = 2;
                ctx.fillStyle = defaultSettings.teammatesIndColor;
                ctx.strokeStyle = "#000000";
                var d = Math.min(canvas.width, canvas.height);
                var k = 0;
                ctx.moveTo(k, k + d / 4);
                ctx.quadraticCurveTo(k, k, k + d / 4, k);
                ctx.quadraticCurveTo(k + d / 2, k, k + d / 2, k + d / 4);
                ctx.quadraticCurveTo(k + d / 2, k, k + (d * 3) / 4, k);
                ctx.quadraticCurveTo(k + d, k, k + d, k + d / 4);
                ctx.quadraticCurveTo(k + d, k + d / 2, k + (d * 3) / 4, k + (d * 3) / 4);
                ctx.lineTo(k + d / 2, k + d);
                ctx.lineTo(k + d / 4, k + (d * 3) / 4);
                ctx.quadraticCurveTo(k, k + d / 2, k, k + d / 4);
                ctx.fill();
                ctx.stroke();
                this.heartIndicator = new Image();
                this.heartIndicator.src = canvas.toDataURL();
                canvas = null;
            },
            countFps(fake) {
                if (defaultmapsettings.showStatsFPS) {
                    var Time = Date.now();
                    if (!this.fpsLastRequest) {
                        this.fpsLastRequest = Time;
                    }
                    if (Time - this.fpsLastRequest >= 1000) {
                        this.fps = this.renderedFrames;
                        this.renderedFrames = 0;
                        this.renderingDelay = 0;
                        this.fpsLastRequest = Time;
                    }
                    this.renderedFrames++;
                }
            },
            render() {
                if (defaultmapsettings.unlockedFPS === true) {
                    if (!window.abc) window.abc = 3;
                    if (!window.abb) window.abb = 2000;
                    setTimeout(function () {
                        if (drawRender.lastRenderingDelay * drawRender.fps > window.abb) {
                            setTimeout(function () {
                                window.requestAnimationFrame(drawRender.render);
                            }, 4);
                            drawRender.lastRenderingDelay = 0;
                        } else {
                            drawRender.countFps();
                            drawRender.renderFrame();
                            for (var i = 0; i < 3; i++) {
                                if (drawRender.lastRenderingDelay <= window.abc + window.abc * i) {
                                    drawRender.countFps();
                                    drawRender.renderFrame();
                                }
                            }
                            drawRender.render();
                        }
                    }, 0);
                } else {
                    drawRender.countFps();
                    drawRender.renderFrame();
                    if (defaultmapsettings.unlockedFPS === "ultra2") {
                        setTimeout(function () {
                            drawRender.render();
                        }, 0);
                    } else if (!defaultmapsettings.unlockedFPS) {
                        window.requestAnimationFrame(drawRender.render);
                    } else if (
                        defaultmapsettings.unlockedFPS === 2 ||
                        defaultmapsettings.unlockedFPS === 4 ||
                        defaultmapsettings.unlockedFPS === 8 ||
                        defaultmapsettings.unlockedFPS === 16 ||
                        defaultmapsettings.unlockedFPS === 32 ||
                        defaultmapsettings.unlockedFPS === 64
                    ) {
                        setTimeout(function () {
                            window.requestAnimationFrame(drawRender.render);
                        }, defaultmapsettings.unlockedFPS);
                    } else if (defaultmapsettings.unlockedFPS === "ultra") {
                        setTimeout(function () {
                            for (var i = 0; i < 9; i++) {
                                drawRender.countFps();
                                drawRender.renderFrame();
                            }
                            drawRender.render();
                        }, 0);
                    } else if (defaultmapsettings.unlockedFPS === "sophisticated") {
                        if (!drawRender.averageRenderTime) {
                            window.renderDelay = 0;
                        } else if (drawRender.averageRenderTime < 30 && window.renderDelay > 0) {
                            window.renderDelay--;
                        } else if (drawRender.averageRenderTime > 60 && window.renderDelay < 64) {
                            window.renderDelay++;
                        }
                        setTimeout(function () {
                            drawRender.render();
                        }, window.renderDelay);
                    }
                }
            },
            init() {
                this.setCanvas();
                this.resizeCanvas();
                this.preDrawPellet();
                this.preDrawIndicator();
                this.preDrawHeartIndicator();
                this.preDrawSmileIndicator();
                window.requestAnimationFrame(drawRender.render);
            }
        };
        var hotkeysSetup = {
            lastPressedKey: "",
            lastKeyId: "",
            defaultMessageKey: "ENTER",
            inputClassName: "custom-key-in form-control input-sm",
            loadDefaultHotkeys() {
                hotkeys = {};
                for (const command in hotkeysCommand) {
                    if (hotkeysCommand.hasOwnProperty(command)) {
                        hotkeys[hotkeysCommand[command].defaultKey] = command;
                    }
                }
                hotkeys["spec-messageKey"] = this.defaultMessageKey;
            },
            loadHotkeys() {
                if (null !== window.localStorage.getItem("ogarioHotkeys")) {
                    hotkeys = JSON.parse(window.localStorage.getItem("ogarioHotkeys"));
                } else {
                    this.loadDefaultHotkeys();
                }
                if (null !== window.localStorage.getItem("ogarioCommands")) {
                    chatCommand = JSON.parse(window.localStorage.getItem("ogarioCommands"));
                }
            },
            saveHotkeys() {
                window.localStorage.setItem("ogarioHotkeys", JSON.stringify(hotkeys));
                this.saveCommands();
            },
            saveCommands() {
                defineChatCommand();
                $("#hotkeys .command-in").each(function () {
                    var element = $(this);
                    var id = element.attr("id");
                    if (chatCommand.hasOwnProperty(id)) {
                        chatCommand[id] = element.val();
                    }
                });
                window.localStorage.setItem("ogarioCommands", JSON.stringify(chatCommand));
            },
            resetHotkeys() {
                this.loadDefaultHotkeys();
                $("#hotkeys-cfg .custom-key-in").each(function () {
                    var t = $(this).attr("id");
                    hotkeysCommand[t] && $(this).val(hotkeysCommand[t].defaultKey);
                });
            },
            setHotkeysMenu() {
                const setup = this;
                for (var command in ($("body").append(
                    '<div id="hotkeys"><div id="hotkeys-menu"><button id="reset-hotkeys" class="btn btn-primary">' +
                        textLanguage.restoreSettings +
                        '</button> <button id="save-hotkeys" class="btn btn-success">' +
                        textLanguage.saveSett +
                        '</button> <button id="close-hotkeys" class="btn btn-danger">' +
                        textLanguage["close"] +
                        '</button></div><div id="hotkeys-cfg"></div><div id="hotkeys-inst"><ul><li>' +
                        textLanguage["hk-inst-assign"] +
                        "</li><li>" +
                        textLanguage["hk-inst-delete"] +
                        "</li><li>" +
                        textLanguage["hk-inst-keys"] +
                        "</li></ul></div></div>"
                ),
                hotkeysCommand))
                    if (hotkeysCommand.hasOwnProperty(command)) {
                        var currentCommand = hotkeysCommand[command],
                            text = "";
                        for (var key in hotkeys)
                            if (hotkeys.hasOwnProperty(key) && hotkeys[key] === command) {
                                text = key;
                                break;
                            }
                        if ("hk-switchServerMode" === command && application && !application.privateIP) continue;
                        if ("command" === currentCommand.type) {
                            var replaceHk = command.replace("hk-", "");
                            $("#hotkeys-cfg").append(
                                '<div class="row"><div class="key-label"><input id="' +
                                    replaceHk +
                                    '" class="command-in form-control input-sm" value="' +
                                    chatCommand[replaceHk] +
                                    '" maxlength="80" /></div><div class="default-key">' +
                                    currentCommand.defaultKey +
                                    '</div><div class="custom-key"><input id="' +
                                    command +
                                    '" class="custom-key-in form-control input-sm" value="' +
                                    text +
                                    '" /></div></div>'
                            );
                        } else
                            $("#hotkeys-cfg").append(
                                '<div class="row"><div class="key-label">' +
                                    currentCommand.label +
                                    '</div><div class="default-key">' +
                                    currentCommand.defaultKey +
                                    '</div><div class="custom-key"><input id="' +
                                    command +
                                    '" class="custom-key-in form-control input-sm" value="' +
                                    text +
                                    '" /></div></div>'
                            );
                    }
                $(document).on("click", "#reset-hotkeys", function (event) {
                    event.preventDefault();
                    setup.resetHotkeys();
                }),
                    $(document).on("click", "#save-hotkeys", function (event) {
                        event.preventDefault();
                        setup.saveHotkeys();
                        $("#hotkeys").fadeOut(500);
                    }),
                    $(document).on("click", "#close-hotkeys", function (event) {
                        event.preventDefault();
                        $("#hotkeys").fadeOut(500);
                    }),
                    $(document).on("click", ".hotkeys-link", function (event) {
                        $("#hotkeys").fadeIn(500);
                        $("#hotkeys-cfg").perfectScrollbar("update");
                        resetonkeydown();
                    }),
                    $("#hotkeys-cfg").perfectScrollbar(),
                    Settings && Settings.setMenuBg();
            },
            getPressedKey(key) {
                var specialKey = "";
                var normalKey = "";
                if (key.ctrlKey || key.keyCode === 17) {
                    specialKey = "CTRL";
                } else if (key.altKey || key.keyCode === 18) {
                    specialKey = "ALT";
                }
                switch (key.keyCode) {
                    case 9:
                        normalKey = "TAB";
                        break;
                    case 13:
                        normalKey = "ENTER";
                        break;
                    case 16:
                        normalKey = "SHIFT";
                        break;
                    case 17:
                    case 18:
                        break;
                    case 27:
                        normalKey = "ESC";
                        break;
                    case 32:
                        normalKey = "SPACE";
                        break;
                    case 37:
                        normalKey = "LEFT";
                        break;
                    case 38:
                        normalKey = "UP";
                        break;
                    case 39:
                        normalKey = "RIGHT";
                        break;
                    case 40:
                        normalKey = "DOWN";
                        break;
                    case 46:
                        normalKey = "DEL";
                        break;
                    case 61:
                    case 187:
                        normalKey = "=";
                        break;
                    case 192:
                        normalKey = "TILDE";
                        break;
                    default:
                        normalKey = String.fromCharCode(key.keyCode);
                }
                if (specialKey !== "") {
                    if (normalKey !== "") {
                        return specialKey + "+" + normalKey;
                    }
                    return specialKey;
                }
                return normalKey;
            },
            deleteHotkey(name, id) {
                delete hotkeys[name];
                $("#" + id).val("");
            },
            setDefaultHotkey(id) {
                var key = false;
                if (hotkeysCommand[id] && !hotkeys.hasOwnProperty(hotkeysCommand[id].defaultKey)) {
                    key = hotkeysCommand[id].defaultKey;
                    hotkeys[key] = id;
                }
                return key;
            },
            setHotkey(key, id) {
                if (id && (this.lastPressedKey !== key || this.lastKeyId !== id)) {
                    var value = $("#" + id).val();
                    if ((this.deleteHotkey(value, id), "DEL" !== key)) {
                        if (hotkeys[key] && hotkeys[key] !== id) {
                            var hotkey = hotkeys[key],
                                defaultKey = this.setDefaultHotkey(hotkey);
                            if (defaultKey) {
                                hotkeys[defaultKey] = hotkey;
                                $("#" + hotkey).val(defaultKey);
                            } else {
                                this.deleteHotkey(key, hotkey);
                            }
                        }
                        (hotkeys[key] = id), $("#" + id).val(key);
                        if ("hk-chatMessage" === id) {
                            hotkeys["spec-messageKey"] = key;
                        }
                        this.lastPressedKey = key;
                        this.lastKeyId = id;
                    }
                }
            },
            init() {
                this.loadHotkeys();
                this.setHotkeysMenu();
            }
        };
        window.legendmod2 = drawRender;
        window.legendmod6 = hotkeysSetup;
        function spectateBlind() {
            window.onkeydown = function (event) {
                if (81 === event.keyCode && window.core.specialOn) {
                    window.core.specialOn();
                }
            };
            window.onkeyup = function (event) {};
        }
        function ogarhusettings() {
            var innerWidth = window.innerWidth;
            var innerHeigth = window.innerHeight;
            var helloContainer = $("#helloContainer");
            var helloContainerHeight = helloContainer.innerHeight();
            if (helloContainerHeight > 0) {
                ogario.menuHeight = helloContainerHeight;
            } else {
                helloContainerHeight = ogario.menuHeight || 618;
            }
            var scale = Math.min(1, innerHeigth / helloContainerHeight);
            scale = scale * defaultSettings.hudScale;
            var topValue = () => {
                var distance;
                if (innerHeigth <= 992) {
                    distance = 250;
                } else if (innerHeigth <= 1080) {
                    distance = 300;
                } else if (innerHeigth > 1080 && innerHeigth < 1440) {
                    distance = 420;
                } else if (innerHeigth >= 1440) {
                    distance = 520;
                }
                if (defaultSettings.hudScale > 1) {
                    distance = distance / defaultSettings.hudScale;
                }
                helloContainer.css("top", distance + "px");
            };
            topValue();
            var transform = "translate(-50%, -30%) scale(" + scale + ")";
            helloContainer.css("transform", transform);
            helloContainer.css("-ms-transform", transform);
            helloContainer.css("-webkit-transform", transform);
            ogario.innerW = innerWidth;
            ogario.innerH = innerHeigth;
        }
        function ogarhusettingsImportExportMobile() {
            if (isMobile) {
                var innerWidth = window.innerWidth;
                var innerHeigth = window.innerHeight;
                var helloContainer = $("#exp-imp");
                var helloContainerHeight = helloContainer.innerHeight();
                if (helloContainerHeight > 0) {
                    ogario.menuHeight = helloContainerHeight;
                } else {
                    helloContainerHeight = ogario.menuHeight || 618;
                }
                var scale = Math.min(1, innerHeigth / helloContainerHeight);
                scale = (scale * defaultSettings.hudScale) / 1.2;
                var topValue = () => {
                    var distance = 150;
                    if (defaultSettings.hudScale > 1) {
                        distance = distance / defaultSettings.hudScale;
                    }
                    helloContainer.css("top", distance + "px");
                };
                topValue();
                var transform = "translate(-50%, -30%) scale(" + scale + ")";
                helloContainer.css("transform", transform);
                helloContainer.css("-ms-transform", transform);
                helloContainer.css("-webkit-transform", transform);
                helloContainer.width(helloContainer.width() / 1.2);
            }
        }
        function resetonkeydown() {
            if (application.protocolMode) {
                return;
            }
            window.onkeydown = (event) => {};
        }
        document.onkeydown = function (event) {
            var pressedKey = hotkeysSetup.getPressedKey(event);
            if (
                ("INPUT" !== event.target.tagName ||
                    event.target.className === hotkeysSetup.inputClassName ||
                    pressedKey === hotkeys["spec-messageKey"]) &&
                "" !== pressedKey &&
                !keyBlind[pressedKey]
            ) {
                if (((keyBlind[pressedKey] = true), "ESC" === pressedKey)) {
                    return event.preventDefault(), void (application && application.showMenu());
                }
                if (event.target.className === hotkeysSetup.inputClassName) {
                    return event.preventDefault(), void hotkeysSetup.setHotkey(pressedKey, event.target.id);
                }
                if (hotkeys[pressedKey]) {
                    event.preventDefault();
                    var i = hotkeys[pressedKey];
                    "" !== i && hotkeysCommand[i] && hotkeysCommand[i].keyDown && hotkeysCommand[i].keyDown();
                }
            }
        };
        document.onkeyup = function (event) {
            var pressedKey = hotkeysSetup.getPressedKey(event);
            if ("" !== pressedKey) {
                if (hotkeys[pressedKey]) {
                    var key = hotkeys[pressedKey];
                    if ("" !== key && hotkeysCommand[key] && hotkeysCommand[key].keyUp) {
                        hotkeysCommand[key].keyUp();
                    }
                }
                keyBlind[pressedKey] = false;
            }
        };
        window.onmousedown = function (event) {
            if (!$("#overlays").is(":visible")) {
                if (2 === event.which) {
                    event.preventDefault();
                    if (application && defaultmapsettings.mouseWheelClick) {
                        if (!defaultmapsettings.middleClick) {
                            application.multiboxswap();
                        } else {
                            hotkeysCommand[defaultmapsettings.middleClick].keyDown();
                        }
                    } else {
                    }
                    if (defaultmapsettings.stickyCell) {
                        LM.selected = null;
                    }
                } else if (defaultmapsettings.stickyCell) {
                    if (1 === event.which) {
                        drawRender.LMB = true;
                    } else {
                        drawRender.RMB = true;
                    }
                } else if (defaultmapsettings.reverseTrick) {
                    reverseTrick.pointInCircle(legendmod.cursorX, legendmod.cursorY, event.which);
                } else {
                    if (defaultmapsettings.mouseSplit && 1 === event.which) {
                        event.preventDefault();
                        if (application) {
                            if (!defaultmapsettings.leftClick) {
                                application.split();
                            } else {
                                hotkeysCommand[defaultmapsettings.leftClick].keyDown();
                            }
                        }
                    }
                    if (defaultmapsettings.mouseFeed && 3 === event.which) {
                        event.preventDefault();
                        if (application) {
                            if (!defaultmapsettings.rightClick) {
                                application.split();
                            } else {
                                hotkeysCommand[defaultmapsettings.rightClick].keyDown();
                            }
                        }
                    }
                    if (defaultmapsettings.mouseCommand4 && 4 === event.which) {
                        event.preventDefault();
                        if (application) {
                            hotkeysCommand[defaultmapsettings.mouse4Click].keyDown();
                        }
                    }
                    if (defaultmapsettings.mouseCommand5 && 5 === event.which) {
                        event.preventDefault();
                        if (application) {
                            hotkeysCommand[defaultmapsettings.mouse4Click].keyDown();
                        }
                    }
                }
            }
        };
        window.onmouseup = function (event) {
            if (defaultmapsettings.mouseSplit && 1 === event.which && defaultmapsettings.leftClick) {
                if (hotkeysCommand[defaultmapsettings.leftClick].keyUp)
                    hotkeysCommand[defaultmapsettings.leftClick].keyUp();
            } else if (defaultmapsettings.mouseWheelClick && 2 === event.which && defaultmapsettings.middleClick) {
                if (hotkeysCommand[defaultmapsettings.middleClick].keyUp)
                    hotkeysCommand[defaultmapsettings.middleClick].keyUp();
            } else if (defaultmapsettings.mouseFeed && 3 === event.which && defaultmapsettings.rightClick) {
                if (hotkeysCommand[defaultmapsettings.rightClick].keyUp)
                    hotkeysCommand[defaultmapsettings.rightClick].keyUp();
            } else if (defaultmapsettings.mouseCommand4 && 4 === event.which && defaultmapsettings.mouse4Click) {
                if (hotkeysCommand[defaultmapsettings.mouse4Click].keyUp)
                    hotkeysCommand[defaultmapsettings.mouse4Click].keyUp();
            } else if (defaultmapsettings.mouseCommand5 && 5 === event.which && defaultmapsettings.mouse5Click) {
                if (hotkeysCommand[defaultmapsettings.mouse5Click].keyUp)
                    hotkeysCommand[defaultmapsettings.mouse5Click].keyUp();
            } else {
                if (event.which === 1) {
                    drawRender.LMB = false;
                } else {
                    drawRender.RMB = false;
                }
            }
        };
        window.onbeforeunload = function (event) {
            if (ogario.play) {
                return textLanguage.exit;
            } else {
                return;
            }
        };
        window.changeHistory = function (value) {
            if (window.history && window.history.replaceState) {
                window.history.replaceState({}, window.document.title, value);
            }
        };
        window.changeUrl = function () {
            if (window.location.pathname === `/legendmod`) {
                changeHistory(`/${window.location.hash}`);
            }
        };
        ogario = LM;
        if ("/legendmod" === window.location.pathname) {
            changeUrl("/" + window.location.hash);
        }
        window.onresize = function () {
            drawRender.resizeCanvas();
            ogarhusettings();
        };
        spectateBlind();
        function Node(view, offset) {
            this.view = view;
            this.offset = offset;
            this.contentType = 1;
            this.uncompressedSize = 0;
            this.setContentType = function () {
                this.contentType = this.readUint32();
            };
            this.setUncompressedSize = function () {
                this.uncompressedSize = this.readUint32();
            };
            this.compareBytesGt = (bytes1, bytes2) => {
                const byte_1 = bytes1 < 0;
                const byte_2 = bytes2 < 0;
                if (byte_1 != byte_2) {
                    return byte_1;
                }
                return bytes1 > bytes2;
            };
            this.skipByte = function () {
                const read = this.readByte();
                if (read < 128) {
                    return;
                }
                this.skipByte();
            };
            this.readByte = function () {
                return this.view.getUint8(this.offset++);
            };
            this.readUint32 = function () {
                let number = 0;
                let mayor = 0;
                while (true) {
                    const read = this.readByte();
                    if (this.compareBytesGt(32, mayor)) {
                        if (read >= 128) {
                            number |= (read & 127) << mayor;
                        } else {
                            number |= read << mayor;
                            break;
                        }
                    } else {
                        this.skipByte();
                        break;
                    }
                    mayor += 7;
                }
                return number;
            };
            this.readFlag = function () {
                return this.readUint32() >>> 3;
            };
        }
        window.core = {
            connect(url) {
                LM.connect(url);
            },
            disconnect() {},
            sendNick(nick) {
                LM.sendNick(nick);
            },
            sendSpectate() {
                LM.sendSpectate();
            },
            Botseject() {
                if (window.multiboxPlayerEnabled && spects[window.multiboxPlayerEnabled - 1]) {
                    spects[window.multiboxPlayerEnabled - 1].sendBotEject();
                } else {
                    LM.sendBotEject();
                }
            },
            Botsplit() {
                if (window.multiboxPlayerEnabled && spects[window.multiboxPlayerEnabled - 1]) {
                    spects[window.multiboxPlayerEnabled - 1].sendBotSplit();
                } else {
                    LM.sendBotSplit();
                }
            },
            eject() {
                if (window.multiboxPlayerEnabled && spects[window.multiboxPlayerEnabled - 1]) {
                    spects[window.multiboxPlayerEnabled - 1].sendEject();
                } else {
                    LM.sendEject();
                }
                window.lastejected = true;
            },
            split() {
                if (window.multiboxPlayerEnabled && spects[window.multiboxPlayerEnabled - 1]) {
                    spects[window.multiboxPlayerEnabled - 1].sendSplit();
                } else {
                    LM.sendSplit();
                }
            },
            specialOn() {
                LM.sendFreeSpectate();
            },
            specialOff() {
                LM.sendFreeSpectate();
            },
            sendFbToken(token) {
                LM.sendFbToken(token);
            },
            sendGplusToken(token) {
                LM.sendGplusToken(token);
            },
            recaptchaHandlerResponse(token) {
                if (window.botscaptcha === true) {
                    setTimeout(function () {
                        core.recaptchaBotResponse(token);
                    }, 100);
                } else {
                    core.recaptchaResponse(token);
                }
            },
            recaptchaResponse(token) {
                window.lastRecaptchaResponseToken = token;
                LM.sendRecaptcha(token);
            },
            recaptchaBotResponse(token) {
                window.lastRecaptchaResponseToken = token;
                window.botscaptcha = false;
                toastr.info("<b>[" + Premadeletter123 + "]:</b> Thank you for solving Captcha for bots");
                window.connectionBots.send(window.buffers.captchatoken(token));
            },
            setClientVersion(version, strVersion) {
                LM.setClientVersion(version, strVersion);
            },
            proxyMobileData(arr = []) {
                let data;
                if (Array.isArray(arr)) {
                    if (arr[0] === 8) {
                        arr.unshift(102);
                    }
                    data = new Uint8Array(arr);
                } else {
                    if (arr[0] === 8) {
                        data = new Uint8Array(arr.length + 1);
                        data.set([102]);
                        data.set(arr, 1);
                        console.log(data);
                    } else {
                        data = new Uint8Array(arr);
                        console.log(
                            "\x1b[32m%s\x1b[34m%s\x1b[0m",
                            consoleMsgLM,
                            " ProxyMobileData ERROR: Array data required.: ",
                            arr
                        );
                    }
                }
                LM.sendMessage(new DataView(data.buffer));
            },
            registerSkin(a, b, c, d) {
                if (a) {
                    window.customskinsname = a;
                    window.customskinsarray[window.customskinsname] = [];
                    window.customskinsarray[window.customskinsname].customskinsname = a;
                    window.customskinsarray[window.customskinsname].customskinsurl = c;
                    window.customskinsarray[window.customskinsname].customskinanimated = d;
                }
            },
            playerHasCells() {
                return LM.playerCells.length > 0;
            },
            proxy(data) {
                if (!Array.isArray(data)) {
                    console.log("Proxy ERROR: Array data required.");
                    return;
                }
                if (data[0] === 8) {
                    data.unshift(102);
                }
                data = new Uint8Array(data);
                LM.sendBuffer(new DataView(data.buffer));
            }
        };
        window.master.getClientVersion();
        Settings.init();
        application.init();
        application.getDefaultSettings();
        application.connect();
        hotkeysSetup.init();
        LM.init();
        drawRender.init();
        window.master.init();
        ogarhusettings();
        ogarhusettingsImportExportMobile();
        setGUIEvents();
        window.canvasElem = document.querySelector("canvas");
        window.canvasElem.addEventListener("contextmenu", openContextMenu, false);
        document.getElementById("botsRemoteIP").addEventListener("contextmenu", openContextMenu2, false);
        document.getElementById("server-token").addEventListener("contextmenu", openContextMenu3, false);
        document.getElementById("skin").addEventListener("contextmenu", openContextMenu4, false);
        PreLcCelebration();
        consoleNotice();
        $("#overlays").css("z-index", "100");
    }
/* * LEGEND MOD 2026 - PART 3: GUI, MINIMAP & CONTEXT MENUS
 * Modernized event handling, ES6 Classes for the minimap, and robust URL parsing.
 */

function setGUIEvents() {
    const botsAmountInput = document.getElementById("botsAmount");
    const botsRemoteIPInput = document.getElementById("botsRemoteIP");
    const botsNameInput = document.getElementById("botsNameLM");

    // Prevent non-numeric input for bot amount
    botsAmountInput.addEventListener("keypress", (e) => {
        if (!/[0-9]/.test(e.key)) e.preventDefault();
    });

    // 1. Load Settings with Nullish Coalescing (Cleaner Defaults)
    const storedbotsRemoteIP = localStorage.getItem("localstoredBotsRemoteIP") ?? "ws://localhost:1337";
    const storedbotsname = localStorage.getItem("localStoredBotsName") ?? "LegendMod Bot";
    const storedbotsamount = parseInt(localStorage.getItem("localStoredBotsAmount") ?? 50);

    // 2. Apply Settings
    window.captchaOpenedWindow = 1;
    
    window.bots.remoteIP = storedbotsRemoteIP;
    window.SERVER_HOST = storedbotsRemoteIP;
    $("#botsRemoteIP").val(storedbotsRemoteIP);

    window.bots.nameLM = storedbotsname;
    $("#botsNameLM").val(storedbotsname);

    window.bots.amount = storedbotsamount;
    $("#botsAmount").val(storedbotsamount);

    // 3. Event Listeners for Changes
    botsRemoteIPInput.addEventListener("change", function () {
        window.bots.remoteIP = this.value;
        localStorage.setItem("localstoredBotsRemoteIP", window.bots.remoteIP);
        window.SERVER_HOST = window.bots.remoteIP;
    });

    botsNameInput.addEventListener("change", function () {
        // Sanitize input: Remove non-printable characters
        this.value = this.value.replace(/[^\x20-\x7E]/g, "");
        window.bots.nameLM = this.value;
        localStorage.setItem("localStoredBotsName", window.bots.nameLM);
    });

    botsAmountInput.addEventListener("change", function () {
        window.bots.amount = Number(this.value);
        localStorage.setItem("localStoredBotsAmount", window.bots.amount);
    });

    // 4. Connection Logic
    document.getElementById("connectBots").addEventListener("click", () => {
        if (!window.connectionBots.ws || window.connectionBots.ws.readyState !== WebSocket.OPEN) {
            window.connectionBots.connect();
        }
    });

    document.getElementById("startBots").addEventListener("click", () => {
        // Validation Checks
        if (!legendmod.ws || !window.EnvConfig.configVersion || !window.master.clientVersion || window.userBots.startedBots) return;

        const isParty = legendmod.gameMode === ":party";
        const hasClanTag = $("#nick").val().includes("?") && $("#clantag").val() === window.clanTagLc;
        const authorized = isParty || hasClanTag || window.AdminRights === 1 || window.IamNeo === true;

        if (authorized) {
            if (window.bots.amount) {
                // Cap bots to prevent server kicking (Max 197 total cells safe limit)
                const safeLimit = 197;
                if (window.bots.amount + legendmod.leaderboard.length > safeLimit) {
                    window.bots.amount = Math.max(0, safeLimit - legendmod.leaderboard.length);
                }

                // Send Start Signal
                window.connectionBots.send(
                    window.buffers.startBots(
                        legendmod.ws,
                        window.gameBots.protocolVersion,
                        window.gameBots.clientVersion,
                        window.userBots.isAlive,
                        // Modern Decode (unescape is deprecated)
                        decodeURIComponent(encodeURIComponent(window.bots.nameLM)),
                        window.bots.amount
                    )
                );

                // If not party, we need to spoof the nickname for the handshake
                if (!isParty) {
                    window.connectionBots.send(
                        window.buffers.sendMode(decodeURIComponent(encodeURIComponent(ogarcopythelb.nick)))
                    );
                }
            } else {
                toastr.info(`<b>[${Premadeletter123}]:</b> Bots amount required (max 190)`);
            }
        } else {
            toastr.info(`<b>[${Premadeletter123}]:</b> Party bots only available for Party mode`);
        }
    });

    document.getElementById("stopBots").addEventListener("click", () => {
        if (window.userBots.startedBots) {
            window.connectionBots.send(new Uint8Array([1]).buffer);
        }
    });
}

// 2026 Update: Converted minimapCell to a Class for better performance
class MinimapCell {
    constructor(envId, cb, i, s) {
        this.id = envId;
        this.nick = cb;
        this.skinID = i;
        this.skinURL = s;
        this.lbgpi = -1;
        this.x = 0;
        this.y = 0;
        this.lastX = 0;
        this.lastY = 0;
        this.mass = 0;
        this.clanTag = "";
        this.color = null;
        this.customColor = defaultSettings.miniMapTeammatesColor;
        this.alive = false;
        this.updateTime = null;
        this.pi2 = 2 * Math.PI;
    }

    setColor(i, inRevIdx) {
        this.color = i;
        if (inRevIdx && inRevIdx.length === 7) {
            this.customColor = inRevIdx;
        }
    }

    drawPosition(options, margin, mult, startcode, endcode, value) {
        if (!this.alive) return;
        if (startcode && endcode && this.id !== endcode) return; // Filtering logic

        // Smooth interpolation
        this.lastX = (29 * this.lastX + this.x) / 30;
        this.lastY = (29 * this.lastY + this.y) / 30;

        const w = (this.lastX + margin) * mult;
        const h = (this.lastY + margin) * mult;

        // Draw Nickname
        if (this.nick.length > 0) {
            options.font = `${defaultSettings.miniMapNickFontWeight} ${defaultSettings.miniMapNickSize}px ${defaultSettings.miniMapNickFontFamily}`;
            options.textAlign = "center";
            
            // Draw Stroke
            if (defaultSettings.miniMapNickStrokeSize > 0) {
                options.lineWidth = defaultSettings.miniMapNickStrokeSize;
                options.strokeStyle = defaultSettings.miniMapNickStrokeColor;
                options.strokeText(this.nick, w, h - (2 * defaultSettings.miniMapTeammatesSize + 2));
            }

            // Draw Text
            options.fillStyle = defaultSettings.miniMapNickColor;
            options.fillText(this.nick, w, h - (2 * defaultSettings.miniMapTeammatesSize + 2));
        }

        // Draw Cell Dot
        options.beginPath();
        options.arc(w, h, defaultSettings.miniMapTeammatesSize, 0, this.pi2, false);
        options.closePath();

        options.fillStyle = defaultmapsettings.oneColoredTeammates ? defaultSettings.miniMapTeammatesColor : value;
        options.fill();
    }
}

// --- CONTEXT MENUS (Right Click) ---

// Helper for coordinates
const getCursorPos = () => `${legendmod.cursorX + legendmod.mapOffsetX},${legendmod.cursorY + legendmod.mapOffsetY}`;

const menuLeft = new ContextMenu({
    theme: "default",
    items: [
        {
            icon: "crosshairs", // Modern icon name
            name: "Attack",
            action: () => {
                application.sendChatMessage(101, `[DosAttack]${getCursorPos()}[/DosAttack]`);
                hideContextMenu();
            }
        },
        {
            icon: "gavel",
            name: "Fight",
            action: () => {
                application.sendChatMessage(101, `[DosFight]${getCursorPos()}[/DosFight]`);
                hideContextMenu();
            }
        },
        {
            icon: "person-running",
            name: "Run",
            action: () => {
                application.sendChatMessage(101, `[DosRun]${getCursorPos()}[/DosRun]`);
                hideContextMenu();
            }
        }
    ]
});

// Context Menu for "Open Source" (Bots)
const menuLeft2 = new ContextMenu({
    theme: "default",
    items: [{
        icon: "code",
        name: "View Source",
        action: () => {
            leftClickOpen();
            menuLeft2.hide();
        }
    }]
});

// Helper Factories for redundant menus
const createOpenMenu = (actionFunc, menuInstance) => new ContextMenu({
    theme: "default",
    items: [{
        icon: "external-link-alt",
        name: "Open Link",
        action: () => {
            actionFunc();
            menuInstance.hide();
        }
    }]
});

const menuLeft3 = new ContextMenu({ theme: "default", items: [] }); // Init placeholder
const menuLeft4 = new ContextMenu({ theme: "default", items: [] });

// Assign items after init to avoid reference errors (circular dep)
menuLeft3.items = [{ icon: "external-link-alt", name: "Open Project", action: () => { leftClickOpen2(); menuLeft3.hide(); }}];
menuLeft4.items = [{ icon: "external-link-alt", name: "Open Skin Repo", action: () => { leftClickOpen3(); menuLeft4.hide(); }}];

// 2026 URL Parsing - Updated for Replit.dev and Glitch
function leftClickOpen() {
    const url = document.getElementById("botsRemoteIP").value;
    
    // Updated Replit Parsing (Handles new replit.dev domains)
    if (url.includes("repl.co") || url.includes("replit.dev")) {
        // Try to extract project name. 
        // Example: wss://my-bot.username.replit.dev -> https://replit.com/@username/my-bot
        try {
            const clean = url.replace("wss://", "").replace("https://", "");
            const parts = clean.split(".");
            // Heuristic for new replit structure
            if (parts.length >= 3) {
                 const project = parts[0];
                 const user = parts[1];
                 window.open(`https://replit.com/@${user}/${project}`, "_blank");
                 return;
            }
        } catch(e) { console.log("Url parse error", e); }
        
        // Fallback
        window.open(url.replace("wss://", "https://"), "_blank");

    } else if (url.includes("glitch.me")) {
        const projectName = url.replace("wss://", "").replace("https://", "").replace(".glitch.me", "").split("/")[0];
        window.open(`https://glitch.com/~${projectName}`, "_blank");
    }
}

function leftClickOpen2() {
    const token = document.getElementById("server-token").value;
    if (token.includes("glitch.me")) {
        const projectName = token.replace("wss://", "").replace(".glitch.me", "");
        window.open(`https://glitch.com/~${projectName}`, "_blank");
    }
}

function leftClickOpen3() {
    const skinVal = document.getElementById("skin").value;
    if (skinVal.includes("github.io")) {
        // https://user.github.io/repo/img/skin.png -> https://github.com/user/repo/blob/master/img/skin.png
        try {
            const clean = skinVal.replace("https://", "");
            const [domain, ...pathParts] = clean.split("/");
            const user = domain.split(".")[0];
            const repo = pathParts[0] || user; // simple assumption
            const path = pathParts.join("/");
            
            // Construct cleaner Github URL
            window.open(`https://github.com/${user}/${repo}`, "_blank"); 
        } catch (e) {
             window.open(skinVal, "_blank");
        }
    }
}

// Event Handlers
function openContextMenu(evt) {
    if (legendmod.play && !$("#overlays:hover").length && !defaultmapsettings.mouseSplit && !defaultmapsettings.mouseFeed) {
        evt.preventDefault();
        menuLeft.hide();
        setTimeout(() => menuLeft.show(evt.pageX, evt.pageY), 10);
        window.canvasElem.addEventListener("click", hideContextMenu, { once: true });
    }
}

function openContextMenu2(evt) {
    const val = document.getElementById("botsRemoteIP").value;
    if (val.includes("repl.co") || val.includes("replit.dev") || val.includes("glitch.me")) {
        evt.preventDefault();
        menuLeft2.hide();
        setTimeout(() => menuLeft2.show(evt.pageX, evt.pageY), 10);
        document.getElementById("botsRemoteIP").addEventListener("click", hideContextMenu2, { once: true });
    }
}

function openContextMenu3(evt) {
    if (document.getElementById("server-token").value.includes("glitch.me")) {
        evt.preventDefault();
        menuLeft3.hide();
        setTimeout(() => menuLeft3.show(evt.pageX, evt.pageY), 10);
        document.getElementById("server-token").addEventListener("click", hideContextMenu3, { once: true });
    }
}

function openContextMenu4(evt) {
    if (document.getElementById("skin").value.includes("github.io")) {
        evt.preventDefault();
        menuLeft4.hide();
        setTimeout(() => menuLeft4.show(evt.pageX, evt.pageY), 10);
        document.getElementById("skin").addEventListener("click", hideContextMenu4, { once: true });
    }
}

function hideContextMenu() { menuLeft.hide(); }
function hideContextMenu2() { menuLeft2.hide(); }
function hideContextMenu3() { menuLeft3.hide(); }
function hideContextMenu4() { menuLeft4.hide(); }
  /* * LEGEND MOD 2026 - PART 4: ANIMATIONS, SOCKETS & REPLAYS
 * Final system components refactored for performance and stability.
 */

// --- ANIMATION ENGINE ---

function animateSkincheck() {
    if (!defaultmapsettings.vanillaSkins) return;

    // Optimization: Filter leaderboard once instead of nested looping
    const leaderboardNicks = new Set(legendmod.leaderboard.map(p => p.nick));

    Object.keys(animatedskins).forEach(key => {
        // Only animate if the player is actually on the leaderboard
        if (leaderboardNicks.has(key)) {
            const skinData = animatedskins[key];
            if (skinData && skinData.frames) {
                let totalDelay = 0;

                // Schedule frames
                skinData.frames.forEach((frame, index) => {
                    totalDelay += frame.delay * 1000;
                    
                    // Update global max duration
                    if (window.anualTop < totalDelay) window.anualTop = totalDelay;

                    // Schedule the frame swap
                    animateSkin(index, key, totalDelay);
                });
            }
        }
    });

    window.preSetanimateSkincheck = window.anualTop || 1000; // Default safety

    // Recursion using modern timing
    setTimeout(() => {
        animateSkincheck();
    }, window.preSetanimateSkincheck);
}

function animateSkin(frameIndex, nick, delay) {
    setTimeout(() => {
        if (animatedskins[nick] && animatedskins[nick].frames[frameIndex]) {
            const frameId = animatedskins[nick].frames[frameIndex].id;
            // Using modern Imgur CDN or fallback
            const url = `https://i.imgur.com/${frameId}.png`;
            
            application.cacheCustomSkin(
                nick,
                animatedskins[nick].color,
                url
            );
        }
    }, delay);
}

function animateSkinsStop() {
    // Placeholder for stop logic if needed
}

function animateCustomSkin(nick, id) {
    // Find skin by ID and assign to Nick (O(n) lookup)
    const foundKey = Object.keys(animatedskins).find(key => animatedskins[key]?.id === id);
    if (foundKey) {
        animatedskins[nick] = animatedskins[foundKey];
    }
}

// --- HOLIDAY EVENTS SYSTEM ---

function PreLcCelebration() {
    if (defaultSettings.checkonetimeLc2) return;

    // Modern Date Formatting
    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const checkdate = `${mm}/${dd}`;

    const holidays = {
        "11/12": "LcDay",
        "12/31": "NewYear",
        "01/01": "NewYear",
        "11/26": "ThanksGiving",
        "12/24": "Christmas",
        "12/25": "Christmas",
        "07/04": "4July"
    };

    if (holidays[checkdate]) {
        window.celebrationDay = holidays[checkdate];
        if (holidays[checkdate] === "LcDay") LcCelebration();
    }
}

function LcCelebration() {
    // Load celebration script dynamically
    const s = document.createElement("script");
    s.type = "text/javascript";
    s.src = "assets/js/LcHistoryBanner.js"; // Local asset path
    document.body.appendChild(s);
    defaultSettings.checkonetimeLc2 = true;
}

// --- CONSOLE ART ---

function consoleNotice() {
    const styleTitle = `
        background: linear-gradient(#D33106, #571402);
        border: 1px solid #3E0E02;
        color: #99c2ff;
        display: block;
        text-shadow: 0 1px 0 rgba(0, 0, 0, 0.3);
        box-shadow: 0 1px 0 rgba(255, 255, 255, 0.4) inset, 0 5px 3px -5px rgba(0, 0, 0, 0.5);
        line-height: 40px;
        text-align: center;
        font-weight: bold;
    `;
    
    const styleBody = `
        background: linear-gradient(#333, #000);
        color: #FFF;
        padding: 5px;
        border-radius: 4px;
    `;

    console.groupCollapsed("%c Legend Mod 2026 ", styleTitle);
    console.log("%c Project: Legend Mod Redux", styleBody);
    console.log("%c Website: github.com/legendmod", styleBody);
    console.groupEnd();
}

// --- UTILITIES ---

// Modern replacement for Regex URL parsing
function getParameterByName(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

const kFormatter = (num) => num > 999 ? (num / 1000).toFixed(1) + "k" : num;

function timernow() {
    const now = new Date();
    return now.toLocaleTimeString() + ":" + now.getMilliseconds();
}

// --- SOCKET 3 (Cloud/Chat Server) ---



function Socket3enabler(srv) {
    // Regex check for server ID format
    if (srv && /-[A-Za-z0-9]{6,7}\./.test(srv)) {
        const room = $("#server-token").val();
        // Updated secure WebSocket endpoint
        window.Socket3 = new WebSocket(`wss://cloud.legendmod.io/${room}`);

        window.Socket3.onopen = () => {
            window.socket3NumberTries = 0;
            window.socket3Opened = true;

            // Auth Handshake
            window.Socket3.send(JSON.stringify({
                auth: `JIM${customLMID}`,
                password: "legendmod_secure"
            }));

            // Join Hub
            window.Socket3.send(JSON.stringify({
                joinHub: `${$("#server-token").val()}3`
            }));

            // Chat Bindings
            if (window.noOgarioSocket) {
                $("#message").off("keydown").on("keydown", (event) => {
                    if (event.key === "Enter") enterChatMessage2();
                });
            }
        };

        window.Socket3.onmessage = (msg) => Socket3handler(msg.data);
        
        window.Socket3.onerror = (e) => {
            window.socket3NumberTries = (window.socket3NumberTries || 0) + 1;
            console.error(`${consoleMsgLM} Socket 3 Error`);
        };

        window.Socket3.onclose = () => {
            if ((window.socket3NumberTries || 0) < 2) {
                // Auto reconnect logic could go here
            }
        };

        return window.Socket3;
    }
}

function Socket3handler(rawMessage) {
    try {
        const dataWrapper = JSON.parse(rawMessage);
        const data = dataWrapper.msg;

        if (!data) return;

        switch (data.com) {
            case "chat":
                Socket3DisplaychatMsg(data.chattype, data.tid, data.nick, data.chat);
                break;
            case "sendPlayerSkinURL":
                Socket3updateTeamPlayer(data);
                break;
            case "pos":
                Socket3updateTeamPlayerPosition(data);
                break;
            case "death":
                Socket3updateTeamPlayerDeath(data);
                break;
            case "info":
                if (data.com2 === "spfc") Socket3updateTeamPlayerSpfc(data);
                break;
        }
    } catch (e) {
        console.warn("Socket3 Parse Error", e);
    }
}

// --- REPLAY SYSTEM ---

function playReplayLM(serverKey) {
    if (serverKey && window.RecordedProtocol?.[serverKey]) {
        clearTimeout(window.replayTimeOuts);
        application.flushData();
        
        // Reset Game State
        $("#pause-hud").text(textLanguage.pause).show();
        
        Object.assign(legendmod, {
            indexedCells: {},
            cells: [],
            removedCells: [],
            food: [],
            viruses: [],
            playerCells: [],
            playingReplayRecord: 0,
            playingReplayServer: serverKey,
            playingReplayRewind: false
        });

        // Time Travel Check
        if (parseFloat(window.replayTiming) < 0) {
            toastr.warning("<b>[System]:</b> Time Travel Active - Rewinding...");
            legendmod.playingReplayRewind = true;
        }

        intervalPlayingRecord();
        $("#stopReplaybtn").prop("disabled", false);
    }
}

function intervalPlayingRecord() {
    // Update filters
    window.replayGreyScale = $("#greyScale").prop("checked");
    window.replaySepia = $("#sepia").prop("checked");

    const startTime = parseInt(window.startReplayTime) || 0;
    const endTime = parseInt(window.endReplayTime) || 0;
    const currentFrame = legendmod.playingReplayRecord;
    const protocol = window.RecordedProtocol[legendmod.playingReplayServer];

    if (!protocol) return;

    // Recursive Loop
    window.replayTimeOuts = setTimeout(() => {
        // Validation: Ensure we are still in replay mode
        if ($("#server-token").val().includes(`replay^${legendmod.playingReplayServer}`)) {
            
            // Process the packet
            if (protocol[currentFrame]) {
                legendmod.handleMessage(protocol[currentFrame]);
            }

            // Update UI
            $("#totalReplayPackets").val(`${currentFrame}/${window.RecordedProtocolPackets}`);

            // Logic: Forward or Rewind
            let nextStep = 1;
            if (legendmod.playingReplayRewindNow || parseFloat(window.replayTiming) < 0) {
                nextStep = -1;
            }

            // Boundary Checks
            if (currentFrame + nextStep >= 0 && currentFrame + nextStep < protocol.length) {
                legendmod.playingReplayRecord += nextStep;
                intervalPlayingRecord(); // Loop
            } else {
                // End of Replay
                $("#pause-hud").text("Replay Finished").show();
                $("#stopReplaybtn").prop("disabled", true);
            }
        }
    }, window.replayTiming2 || 50); // Default to 50ms if timing is 0
}

// --- REVERSE TRICK LOGIC ---

const reverseTrick = {
    biggerEnemy: null,
    smallerEnemy: null,
    
    getAngle: (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI),
    getDistance: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),

    check() {
        if (!this.biggerEnemy || !this.smallerEnemy || !legendmod.playerCells.length) return;

        const p = legendmod.playerCells[0]; // Simplified assumption
        const small = legendmod.indexedCells[this.smallerEnemy];

        if (!p || !small) return;

        const distToP = this.getDistance(p.targetX, p.targetY, small.targetX, small.targetY);
        
        // Trigger condition
        if (small.size + 760 + p.size >= distToP) {
            const angle = Math.atan2(small.targetY - p.targetY, small.targetX - p.targetX);
            const distance = distToP - (small.size + p.size); // Safe gap

            // Override cursor position to automate the split/dodge
            legendmod.cursorX = p.targetX + Math.cos(angle) * distance;
            legendmod.cursorY = p.targetY + Math.sin(angle) * distance;
            legendmod.sendPosition();

            // UI Feedback
            $("#pause-hud").text("Auto-Dodge Active").show().delay(500).fadeOut();
        }
    }
};

// --- FINAL INITIALIZATION ---
(function initLegendMod() {
    consoleNotice();
    preUserLeaguesInfoRequest();
    // Load external iframes/helpers dynamically
    ["legendhelper.js", "nicks/nicknamechars.js"].forEach(script => {
        const s = document.createElement("script");
        s.src = `assets/js/${script}`;
        document.body.appendChild(s);
    });
})();