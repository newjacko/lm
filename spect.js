/**
 * Modernized Spectator/Multibox Engine for LegendMod
 * Refactored for ES6+, Performance (TextDecoder), and Stability.
 */

// --- Constants & Enums ---
const OPCODES = {
    SPAWN: 1,
    SPECTATE: 1,
    MOVE: 16,
    SPLIT: 17,
    FREE_SPECTATE: 18,
    EJECT: 21,
    SPLIT_BOT: 22,
    EJECT_BOT: 23,
    // Server -> Client
    UPDATE_NODES: 16,
    UPDATE_VIEWPORT: 64,
    SERVER_TICK: 242,
    COMPRESSED_PACKET: 255
};

const CONNECTION_STATE = {
    DISCONNECTED: 0,
    CONNECTING: 1,
    CONNECTED: 2
};

// --- Helper: Load Skin ---
const loadMultiCellSkin = () => {
    const profile = profiles[application.selectedOldProfile];
    if (profile?.nick && !application.customSkinsMap[profile.nick]) {
        setTimeout(() => {
            core.registerSkin(profile.nick, null, profile.skinURL, null);
        }, 500);
    }
};

// --- Spectator Manager (Handles List of Bots) ---
const SpectatorManager = {
    spects: [],

    addBox: function() {
        const spect = new Spect();
        spect.player = true;
        legendmod.multiBoxPlayerExists = true;
        this.spects.unshift(spect);
    },

    addSpectator: function() {
        const spect = new Spect();
        this.spects.push(spect);
    },

    addFullSpectator: function() {
        if (!legendmod.integrity) {
            toastr.error("Full spectator does not work for Private servers.<br>There is no <i>FreeSpectate</i> on Private Servers");
            window.fullSpectator = false;
            return;
        }

        const mtp = 4.95;
        const w = ~~(1024 * mtp);
        const h = ~~(600 * mtp);
        const times = parseInt(legendmod.mapSize / 471.4);

        if (times >= 80) return; // Prevention for massive maps

        let x = legendmod.mapMinX + 2400;
        let y = legendmod.mapMinY + 1000;

        for (let stop = 0; stop < times; stop++) {
            const spect = new Spect();
            spect.staticX = x;
            spect.staticY = y;
            this.spects.push(spect);

            // Calculate grid position for next bot
            if (x > legendmod.mapMaxX - 2400) {
                x = legendmod.mapMinX + 2400;
                y += h;
            } else {
                x += w;
            }

            if (y > legendmod.mapMaxY - 1000) break;
        }
    },

    // Check if any multibox bot has a specific token request pending
    checkMultiTokens: function(spector) {
        if (spector && master.accessTokenFB) {
            spector.sendFbToken(master.accessTokenFB);
        } else if (spector && master.accessTokenGPlus) {
            spector.sendGplusToken(master.accessTokenGPlus);
        }
    },

    // Global action sender (hooks into window)
    sendAction: function(action) {
        legendmod.sendAction(action);
    }
};

// Map global spects variable to manager for backward compatibility if needed
let spects = SpectatorManager.spects;
window.sendAction = SpectatorManager.sendAction;

/**
 * Main Spectator Class
 */
class Spect {
    constructor() {
        this.number = SpectatorManager.spects.length + 1;
        
        // Network State
        this.ws = null;
        this.socket = null;
        this.connectionState = CONNECTION_STATE.DISCONNECTED;
        this.protocolKey = null;
        this.clientKey = null;
        this.clientVersion = null;
        this.protocolVersion = null;
        this.accessTokenSent = false;
        
        // Player State
        this.nick = null;
        this.player = false;
        this.active = false;
        this.playerScore = 0;
        this.playerCellIDs = [];
        this.playerSize = 0;
        this.closedByUser = false;

        // Map State
        this.mapOffset = 7071;
        this.mapOffsetX = 0;
        this.mapOffsetY = 0;
        this.fixX = 1;
        this.fixY = 1;
        this.fix3x = 0;
        this.fix3y = 0;
        this.staticX = null;
        this.staticY = null;
        this.ghostsFixed = false;
        this.mapOffsetFixed = false;
        this.ghostCells = [];
        
        // Movement
        this.targetX = 0;
        this.targetY = 0;
        this.positionController = null;

        // Utilities
        this.textDecoder = new TextDecoder('utf-8');
        
        this.connect();
    }

    reset() {
        this.ws = null;
        this.nick = null;
        this.accessTokenSent = false;
        this.protocolKey = null;
        this.clientKey = null;
        this.clientVersion = null;
        this.connectionState = CONNECTION_STATE.DISCONNECTED;
        this.mapOffsetX = 0;
        this.mapOffsetY = 0;
        this.ghostsFixed = false;
        this.closedByUser = false;
        this.active = false;
        this.playerCellIDs = [];
        this.playerScore = 0;
        this.fix3x = 0;
        this.fix3y = 0;
        
        // Clear global legendmod references
        legendmod.playerCellsMulti = [];
        legendmod.multiBoxPlayerExists = null;

        if (this.positionController) clearInterval(this.positionController);
        this.positionController = null;
    }

    connect() {
        this.reset();
        this.timeStarted = Date.now();
        this.ws = legendmod.ws;

        if (!this.ws) return;

        this.socket = new WebSocket(legendmod.ws);
        this.socket.binaryType = 'arraybuffer';
        this.socket.onopen = this.onOpen.bind(this);
        this.socket.onmessage = this.onMessage.bind(this);
        this.socket.onerror = this.onError.bind(this);
        this.socket.onclose = this.onClose.bind(this);
    }

    onOpen() {
        console.log(`[SPECT] Game server socket ${this.number} open`);
        this.connectionState = CONNECTION_STATE.CONNECTED;
        this.clientVersion = window.master.clientVersion;
        this.protocolVersion = window.master.protocolVersion;

        // Send Handshake
        const initKey = legendmod.integrity ? this.protocolVersion : 6;
        const initVer = legendmod.integrity ? this.clientVersion : 1;

        this.sendHandshake(254, initKey);
        this.sendHandshake(255, initVer);
    }

    onMessage(event) {
        let view = new DataView(event.data);

        if (this.protocolKey) {
            view = this.shiftMessage(view, this.protocolKey ^ this.clientVersion);
        }
        this.handleMessage(view);
    }

    onError() {
        console.warn(`[SPECT] Socket ${this.number} Error`);
        setTimeout(() => {
            if (this.socket && (this.socket.readyState === WebSocket.CONNECTING || this.socket.readyState === WebSocket.OPEN)) {
                this.socket.close();
            }
        }, 1000);
    }

    onClose() {
        if (this.connectionState === CONNECTION_STATE.CONNECTED) {
            this.connectionState = CONNECTION_STATE.DISCONNECTED;
            this.flushCellsData();
            this.reset();
            console.log(`[SPECT] Socket ${this.number} closed`);
            
            if (!this.closedByUser) {
                setTimeout(() => this.connect(), 1000); // Auto reconnect
            }
        }
    }

    closeConnection() {
        this.closedByUser = true;
        if (this.socket) {
            this.socket.onopen = null;
            this.socket.onmessage = null;
            this.socket.onerror = null;
            this.socket.onclose = null;
            this.socket.close();
        }
        this.socket = null;
        this.flushCellsData();
        this.reset();
    }

    flushCellsData() {
        this.isSpectateEnabled = false;
        this.isFreeSpectate = false;
        this.ghostCells = [];
        legendmod.playerCellsMulti = [];
        this.playerCellIDs = [];

        // Clean up global cell lists
        const cleanList = (list) => {
            for (const cell of Object.values(list)) {
                if (cell.spectator === this.number) cell.removeCell();
            }
        };

        cleanList(legendmod.indexedCells);
        cleanList(legendmod.cells);
    }

    isSocketOpen() {
        return this.socket && this.socket.readyState === WebSocket.OPEN;
    }

    // --- Packet Construction ---

    createView(size) {
        return new DataView(new ArrayBuffer(size));
    }

    sendHandshake(opcode, data) {
        const view = this.createView(5);
        view.setUint8(0, opcode);
        view.setUint32(1, data, true);
        this.sendMessage(view);
    }

    sendMessage(view) {
        if (this.connectionState === CONNECTION_STATE.CONNECTED && legendmod.integrity) {
            if (!this.clientKey) return;
            view = this.shiftMessage(view, this.clientKey, true);
            this.clientKey = this.shiftKey(this.clientKey);
        }
        this.socket.send(view.buffer);
    }

    sendAction(action) {
        if (!this.isSocketOpen()) return;
        const view = this.createView(1);
        view.setUint8(0, action);
        this.sendMessage(view);
    }

    // --- Social / Token Handling ---

    getTheOppositeSocialToken() {
        const ctx = master.context;
        
        if (ctx === "facebook") {
            if (master.accessTokenGPlus) SpectatorManager.checkMultiTokens(this);
            else {
                window.MultiPending = this;
                document.getElementById("gplusLogin")?.click();
                console.log('[SPECT] Tokens: Main=FB, Multi=Google');
            }
        } else if (ctx === "google") {
            if (master.accessTokenFB) SpectatorManager.checkMultiTokens(this);
            else {
                window.MultiPending = this;
                master.facebookLogin();
                console.log('[SPECT] Tokens: Main=Google, Multi=FB');
            }
        } else {
            console.log('[SPECT] No Social Tokens available');
            this.handleSendNick();
        }
    }

    sendFbToken(token) { this.sendAccessToken(token, 2); }
    sendGplusToken(token) { this.sendAccessToken(token, 4); }

// Place this inside the Spect class

    sendAccessToken(token, providerId) {
        // 1. Safety Checks
        if (!legendmod.integrity || this.accessTokenSent) return;

        // 2. Setup Variables
        const opcode = 102;
        const versionStr = legendmod.clientVersionString;
        const tokenLen = token.length;
        const verLen = versionStr.length;

        // 3. Helper: Write Protobuf VarInt (Replaces application.writeUint32)
        // This ensures the packet size is calculated exactly how the server expects it.
        const writeVarInt = (targetArray, value) => {
            while (true) {
                if ((value & 0xFFFFFF80) === 0) {
                    targetArray.push(value);
                    return;
                }
                targetArray.push((value & 0x7F) | 0x80);
                value >>>= 7;
            }
        };

        // 4. Construct Packet
        // [Opcode, FieldID, Value, FieldID...] - Protobuf structure
        let data = [opcode, 8, 1, 18];

        // Total Packet Size calculation
        writeVarInt(data, tokenLen + verLen + 23);

        data.push(8, 10, 82);
        
        // Secondary Size calculation
        writeVarInt(data, tokenLen + verLen + 18);

        // Provider ID (2=FB, 4=Google) and Version Length Headers
        data.push(8, providerId, 18, verLen + 8, 8, 5, 18, verLen);

        // Write Client Version String
        for (let i = 0; i < verLen; i++) {
            data.push(versionStr.charCodeAt(i));
        }

        // Middle delimiters
        data.push(24, 0, 32, 0, 26);

        // Token Size Calculation A
        writeVarInt(data, tokenLen + 3);

        data.push(10);

        // Token Size Calculation B
        writeVarInt(data, tokenLen);

        // Write Access Token String
        for (let i = 0; i < tokenLen; i++) {
            data.push(token.charCodeAt(i));
        }

        // 5. Convert to Buffer and Send
        const view = new DataView(new Uint8Array(data).buffer);
        this.sendMessage(view);
        
        this.accessTokenSent = true;
    }

    // --- Movement & Actions ---

    sendCursor() {
        if (this.positionController) clearInterval(this.positionController);
        
        this.positionController = setInterval(() => {
            if (legendmod.pause) {
                this.sendPosition(this.convertX(this.playerX), this.convertY(this.playerY));
                return;
            }

            if (window.multiboxPlayerEnabled || this.isFreeSpectate || window.multiboxFollowMouse) {
                const targetX = this.convertX(legendmod.cursorX);
                const targetY = this.convertY(legendmod.cursorY);
                this.sendPosition(targetX, targetY);
                
                // Calculate offset for "keep moving" logic
                this.distX = targetX - this.playerX;
                this.distY = targetY - this.playerY;
            } else if (defaultmapsettings.multiKeepMoving) {
                 this.sendPosition(this.playerX + this.distX, this.playerY + this.distY);
            }
        }, 50);
    }

    sendSpectate() {
        this.isSpectateEnabled = true;
        this.sendAction(OPCODES.SPECTATE);
    }

    sendFreeSpectate() {
        this.isFreeSpectate = !this.isFreeSpectate;
        if (this.staticX === 0) {
            this.isFreeSpectate ? this.sendCursor() : clearInterval(this.positionController);
        }
        this.sendAction(OPCODES.FREE_SPECTATE);
    }

    sendBotEject() { this.sendAction(OPCODES.EJECT_BOT); }
    sendBotSplit() { this.sendAction(OPCODES.SPLIT_BOT); }
    sendEject() { 
        this.sendPosition(this.convertX(legendmod.cursorX), this.convertY(legendmod.cursorY));
        this.sendAction(OPCODES.EJECT); 
    }
    sendSplit() { 
        this.sendPosition(this.convertX(legendmod.cursorX), this.convertY(legendmod.cursorY));
        this.sendAction(OPCODES.SPLIT); 
    }

    sendNick(nickName) {
        if (this.active) return;
        this.playerNick = nickName;
        const self = this;

        const sendSpawnPacket = (token) => {
            const nick = unescape(encodeURIComponent(self.playerNick));
            const enc = new TextEncoder();
            const nickBytes = enc.encode(nick);
            const tokenBytes = enc.encode(token);

            const view = self.createView(1 + nickBytes.length + 1 + tokenBytes.length + 1);
            let pos = 1;
            
            // Write Nick
            new Uint8Array(view.buffer).set(nickBytes, pos);
            pos += nickBytes.length + 1; // +1 to skip null byte
            
            // Write Token
            new Uint8Array(view.buffer).set(tokenBytes, pos);
            
            self.sendMessage(view);
        };

        if (legendmod.integrity) {
            agarCaptcha.requestCaptchaV3("play", (token) => sendSpawnPacket('0'));
        } else {
            sendSpawnPacket('0');
        }
    }

    sendPosition(x, y) {
        if (!this.isSocketOpen() || !this.connectionOpened || (!this.clientKey && legendmod.integrity)) return;
        
        const view = this.createView(13);
        view.setUint8(0, OPCODES.MOVE);
        
        if (this.player && !this.active) {
            view.setInt32(1, this.targetX, true);
            view.setInt32(5, this.targetY, true);
        } else {
            view.setInt32(1, x, true);
            view.setInt32(5, y, true);
            this.targetX = x;
            this.targetY = y;
        }
        
        view.setUint32(9, this.protocolKey, true);
        this.sendMessage(view);
    }

    // --- Packet Handling ---

handleMessage(view) {
        let offset = 0;
        let opcode = view.getUint8(offset++);

        // Handle Compressed Packets (LZ4)
        if (opcode === OPCODES.COMPRESSED_PACKET) {
            const buffer = window.buffer.Buffer; // Using Node buffer shim
            const msgBuf = new buffer(view.buffer);
            const decompressedSize = msgBuf.readUInt32LE(1);
            const decompressed = LZ4.decodeBlock(msgBuf.slice(5), new buffer(decompressedSize));
            
            // Recursively handle decompressed data
            view = new DataView(decompressed.buffer);
            offset = 0;
            opcode = view.getUint8(offset++);
        }

        if (opcode === 54) opcode = 53; // Remap legacy opcode

        switch (opcode) {
            case OPCODES.UPDATE_NODES: // 16
                this.updateCells(view, offset);
                // Check if player died
                if (this.player && this.active && legendmod.playerCellsMulti.length === 0) {
                    console.log(`[SPECT] Multibox Player ${this.number} lost`);
                    this.terminate();
                }
                this.beforeCalculation();
                break;

            case 17: // Spectate View Update
                this.viewX = view.getFloat32(offset, true); offset += 4;
                this.viewY = view.getFloat32(offset, true); offset += 4;
                this.scale = view.getFloat32(offset, true);
                this.handleViewUpdateLogic();
                break;

            case 18: // Reset
                if (this.protocolKey) this.protocolKey = this.shiftKey(this.protocolKey);
                this.flushCellsData();
                console.log(`[SPECT] Socket ${this.number} Reset (Opcode 18)`);
                break;

            case 32: // Own Cell ID
                const cellId = view.getUint32(offset, true);
                this.playerCellIDs.push(this.newID(cellId));
                this.isSpectateEnabled = false;
                console.log(`[SPECT] Player ${this.number} spawned with ID: ${cellId}`);
                break;

            case 49: // FFA Leaderboard
                this.leaderboard = [];
                const count49 = view.getUint32(offset, true); offset += 4;
                
                for (let i = 0; i < count49; ++i) {
                    let isMe = view.getUint32(offset, true); offset += 4;
                    const res = this.readString(view, offset);
                    offset = res.offset;
                    let nick = decodeURIComponent(escape(res.text));

                    // Legacy custom skin logic from your original code
                    if (nick.includes('}')) {
                        const parts = nick.split('}');
                        const skinCode = parts[0].split('{')[1];
                        nick = parts[1];
                        if (skinCode && !application.customSkinsMap[nick]) {
                            const url = `https://dkyriak.github.io/imsolo/${skinCode}.png`;
                            core.registerSkin(nick, null, url, null);
                            application.customSkinsMap[nick + "'s imsolo.pro bot"] = url;
                        }
                    }

                    this.leaderboard.push({
                        id: isMe ? 'isPlayer' : 0,
                        nick: nick
                    });
                }
                break;

            case 50: // Teams Leaderboard (Pie Chart)
                // Often ignored in bots, but you can log it
                // const count50 = view.getUint32(offset, true); offset += 4;
                // for (let i = 0; i < count50; i++) { const val = view.getFloat32(offset, true); offset += 4; }
                break;

            case 53: // Experimental/Teams Leaderboard
                this.leaderboard = [];
                while (offset < view.byteLength) {
                    const flags = view.getUint8(offset++);
                    let nick = '';
                    let id = 0;
                    
                    if (flags & 2) {
                        const res = this.readString(view, offset);
                        nick = decodeURIComponent(escape(res.text));
                        offset = res.offset;
                    }
                    if (flags & 4) {
                        id = view.getUint32(offset, true); offset += 4;
                    }
                    if (flags & 8) {
                        nick = this.playerNick || "Me";
                        id = 'isPlayer';
                    }
                    
                    this.leaderboard.push({
                        nick: nick,
                        id: id,
                        isFriend: !!(flags & 16)
                    });
                }
                break;

            case OPCODES.UPDATE_VIEWPORT: // 64
                if (!this.openFirst) {
                    this.openFirst = true;
                    this.viewMinX = view.getFloat64(offset, true); offset += 8;
                    this.viewMinY = view.getFloat64(offset, true); offset += 8;
                    this.viewMaxX = view.getFloat64(offset, true); offset += 8;
                    this.viewMaxY = view.getFloat64(offset, true);
                    this.setMapOffset(this.viewMinX, this.viewMinY, this.viewMaxX, this.viewMaxY);
                }
                break;

            case 69: // Ghost Cells / Map Areas
                const count69 = view.getUint16(offset, true); offset += 2;
                this.ghostCells = [];
                
                for (let i = 0; i < count69; i++) {
                    const x = view.getInt32(offset, true); offset += 4;
                    const y = view.getInt32(offset, true); offset += 4;
                    const mass = view.getUint32(offset, true); offset += 4;
                    offset += 1; // Skip padding byte

                    const size = ~~Math.sqrt(100 * mass);
                    this.ghostCells.push({
                        x: x, y: y, size: size, mass: mass,
                        inView: this.isInView(x, y) // Ensure isInView method exists
                    });
                }
                this.GhostFix();
                break;

            case 85: // Captcha Request (Legacy/Termination)
                toastr.warning(`<b>[${Premadeletter123}]:</b> Captcha requested from Multibox. Closing bot.`);
                this.terminate();
                break;

            case 87: // Captcha v3 Request
                window.agarCaptcha.requestCaptchaV3("play", (token) => {
                    const enc = new TextEncoder();
                    const bytes = enc.encode(token);
                    const b = this.createView(2 + bytes.length);
                    b.setUint8(0, 88);
                    new Uint8Array(b.buffer).set(bytes, 1);
                    b.setUint8(bytes.length + 1, 0);
                    this.sendMessage(b);
                });
                break;

            case 102: // Game Started / Nick Ack
                this.handleSendNick();
                // Check for startup delay
                if (this.player && !this.active && !this.announcementTold && (Date.now() - this.timeStarted > 4000)) {
                    this.announcementTold = true;
                    toastr.warning(`<b>[${Premadeletter123}]:</b> Excessive delay for Multibox to start.`);
                }
                break;

            case 103: // Access Token Accepted
                this.accessTokenSent = true;
                if (window.ogarcopythelb) {
                     application.cacheCustomSkin(ogarcopythelb.nick, ogario.playerColor, ogarcopythelb.skinURL);
                }
                this.getTheOppositeSocialToken();
                break;

            case 114: // Server Full
                console.warn('[SPECT] Spectate mode is full');
                break;

            case 226: // Ping
                // Note: The original code did view.getUint16(1, true) assuming view started at opcode 0.
                // Since we passed 'view' into handleMessage, we should be careful.
                // Opcode 226 usually looks like: [226, seq_lo, seq_hi]
                // We already read opcode at offset 0.
                const pingSeq = view.getUint16(offset, true); // Offset should be 1 now
                const pong = this.createView(3);
                pong.setUint8(0, 227);
                pong.setUint16(1, pingSeq, true);
                this.sendMessage(pong);
                break;

            case 241: // Protocol Key
                this.protocolKey = view.getUint32(offset, true);
                const agarioReader = new Uint8Array(view.buffer, offset + 4);
                this.clientKey = this.generateClientKey(this.ws, agarioReader);
                break;

            case OPCODES.SERVER_TICK: // 242
                this.serverTime = view.getUint32(offset, true) * 1000;
                
                if (this.player) {
                    if (!window.MultiWS || window.MultiWS !== this.ws) {
                        window.MultiWS = this.ws;
                        this.getTheOppositeSocialToken();
                    } else {
                        SpectatorManager.checkMultiTokens(this);
                        this.handleSendNick();
                    }
                } else {
                    this.sendSpectate();
                }

                // Static Spectator Logic (Free Roam)
                if (this.staticX != null && this.staticY != null) {
                    // Send Keepalive movement
                    setInterval(() => {
                        this.sendPosition(this.convertX(this.staticX), this.convertY(this.staticY));
                    }, 50);
                    if (!this.player) this.sendFreeSpectate();
                }
                break;

            default:
                // console.log(`[SPECT] Unknown Opcode: ${opcode}`);
                break;
        }
    }

    // Helper method required for Opcode 69
    GhostFix() {
        if (!this.ghostFixed && this.mapOffsetFixed && this.ghostCells.length > 0) {
            const ghostX = application.getghostX(); // Assuming this global exists
            const ghostY = application.getghostY();
            
            if (Math.abs(ghostX) > 100 && Math.abs(ghostY) > 100) {
                const gCell = this.ghostCells[0];
                this.fixX = (ghostX / (gCell.x + this.mapOffsetX)) < 0 ? -1 : 1;
                this.fixY = (ghostY / (gCell.y + this.mapOffsetY)) < 0 ? -1 : 1;
                this.ghostFixed = true;
            }
        }
    }

    handleViewUpdateLogic() {
        // Logic for "Middle Multi View" setting
        window.middleMultiViewFlag = defaultmapsettings.middleMultiViewWhenClose && 
                                     legendmod.play && 
                                     profiles[application.selectedOldProfile] && 
                                     checkIfPlayerIsInView(profiles[application.selectedProfile].nick);

        if (defaultmapsettings.middleMultiView && legendmod.play || window.middleMultiViewFlag) {
            legendmod.viewX = (legendmod.viewXTrue + this.viewX) / 2;
            legendmod.viewY = (legendmod.viewYTrue + this.viewY) / 2;
        } else if (this.player && window.multiboxPlayerEnabled) {
            legendmod.viewX = this.viewX;
            legendmod.viewY = this.viewY;
        }
    }

    updateCells(view, offset) {
        // 1. Eat Events
        const eatCount = view.getUint16(offset, true);
        offset += 2;
        for (let i = 0; i < eatCount; i++) {
            const eaterID = legendmod.indexedCells[this.newID(view.getUint32(offset, true))]; offset += 4;
            const victimID = legendmod.indexedCells[this.newID(view.getUint32(offset, true))]; offset += 4;

            if (legendmod.playerCellsMulti.includes(victimID)) {
                this.removePlayerCell = true;
                legendmod.playerCellsMulti = legendmod.playerCellsMulti.filter(c => c !== victimID);
                this.playerCellIDs = this.playerCellIDs.filter(id => id !== victimID);
            }

            if (eaterID && victimID) {
                victimID.targetX = eaterID.x;
                victimID.targetY = eaterID.y;
                victimID.removeCell();
            }
        }

        // 2. Cell Updates
        while (offset < view.byteLength) {
            let id = view.getUint32(offset, true); offset += 4;
            if (id === 0) break;

            let x = view.getInt32(offset, true); offset += 4;
            let y = view.getInt32(offset, true); offset += 4;
            const size = view.getUint16(offset, true); offset += 2;

            const flags = view.getUint8(offset++);
            let extendedFlags = 0;
            if (flags & 128) extendedFlags = view.getUint8(offset++);

            let color = null;
            let skin = null;
            let name = '';
            
            // Read Flags
            if (flags & 2) {
                const r = view.getUint8(offset++);
                const g = view.getUint8(offset++);
                const b = view.getUint8(offset++);
                color = legendmod.rgb2Hex(~~(r * 0.9), ~~(g * 0.9), ~~(b * 0.9));
            }
            if (flags & 4) {
                const res = this.readString(view, offset);
                skin = res.text; offset = res.offset;
            }
            if (flags & 8) {
                const res = this.readString(view, offset);
                name = decodeURIComponent(escape(res.text)); offset = res.offset;
                if (legendmod.gameMode !== ":teams") legendmod.vanillaskins(name, skin);
            }

            // Flag Logic
            const isVirus = !!(flags & 1);
            let isFood = !!(extendedFlags & 1);
            if (!legendmod.integrity && size < 21) isFood = true;

            id = this.newID(id);

            // Create/Update Cell Object
            let cell = legendmod.indexedCells[id];
            if (!cell) {
                cell = new window.legendmod1(id, x, y, size, color, isFood, isVirus, false, 
                       defaultmapsettings.shortMass, defaultmapsettings.virMassShots);
                cell.spectator = this.number;
                
                // Multibox Player Detection
                if (!isFood && this.playerCellIDs.includes(id)) {
                    cell.isPlayerCell = true;
                    if (!legendmod.playerCellsMulti.includes(cell)) {
                        legendmod.playerCellsMulti.push(cell);
                        if (legendmod.playerCellsMulti.length === 1) {
                            this.active = true;
                            this.sendCursor();
                            loadMultiCellSkin();
                        }
                    }
                }
                
                legendmod.cells.push(cell);
                legendmod.indexedCells[id] = cell;
            } else {
                // Update existing cell properties
                if (name) cell.targetNick = name;
                cell.targetX = x;
                cell.targetY = y;
                cell.targetSize = size;
            }
        }

        // 3. Remove Cells
        const removeCount = view.getUint16(offset, true);
        offset += 2;
        for (let i = 0; i < removeCount; i++) {
            const id = this.newID(view.getUint32(offset, true)); offset += 4;
            const cell = legendmod.indexedCells[id];
            if (cell) cell.removeCell();
        }
    }

    // --- Math & Coordinates ---

    readString(view, offset) {
        let end = offset;
        while (end < view.byteLength && view.getUint8(end) !== 0) end++;
        const text = this.textDecoder.decode(new DataView(view.buffer, offset, end - offset));
        return { text, offset: end + 1 };
    }

    getX(x) {
        if ((this.ghostFixed || !legendmod.integrity) && this.mapOffsetFixed) {
            return ((x + this.mapOffsetX) * this.fixX - legendmod.mapOffsetX + this.fix3x);
        }
        return x;
    }

    getY(y) {
        if ((this.ghostFixed || !legendmod.integrity) && this.mapOffsetFixed) {
            return ((y + this.mapOffsetY) * this.fixY - legendmod.mapOffsetY + this.fix3y);
        }
        return y;
    }

    convertX(x) { return ~~((x + legendmod.mapOffsetX) * this.fixX - this.mapOffsetX - this.fix3x); }
    convertY(y) { return ~~((y + legendmod.mapOffsetY) * this.fixY - this.mapOffsetY - this.fix3y); }

    newID(id) { return id + this.number * 1000000000; }

    setMapOffset(left, top, right, bottom) {
        this.mapSize = legendmod.integrity ? 14142 : Math.abs(left - right);
        this.mapOffset = legendmod.integrity ? this.mapSize / 2 : 0;

        if (legendmod.integrity) {
            this.mapOffsetX = this.mapOffset - right;
            this.mapOffsetY = this.mapOffset - bottom;
        } else {
            this.mapOffsetX = this.mapSize / 2;
            this.mapOffsetY = this.mapSize / 2;
        }
        this.mapOffsetFixed = true;
    }

    beforeCalculation() {
        if (legendmod.playerCellsMulti.length) {
            if (!this.openSecond) {
                this.openSecond = true;
                window.multiboxPlayerEnabled = this.number;
            }
            this.calculatePlayerMassAndPosition();
        } else {
            window.multiboxPlayerEnabled = null;
        }
    }

    calculatePlayerMassAndPosition() {
        let size = 0, targetSize = 0, x = 0, y = 0;
        const count = legendmod.playerCellsMulti.length;

        for (const cell of legendmod.playerCellsMulti) {
            size += cell.size;
            targetSize += cell.targetSize * cell.targetSize;
            x += cell.x / count;
            y += cell.y / count;
        }

        // Positioning logic
        this.playerX = x;
        this.playerY = y;
        
        if (window.multiboxPlayerEnabled) {
            legendmod.viewX = x + this.fix3x;
            legendmod.viewY = y + this.fix3y;
        }
        
        // Commander Indicator
        if (!this.openThird) {
            this.openThird = true;
            window.targetingLeadX = this.playerX;
            window.targetingLeadY = this.playerY;
            legendmod.drawCommander2 = true;
        }

        this.playerSize = size;
        this.playerMass = ~~(targetSize / 100);
    }

    terminate() {
        this.active = null;
        window.multiboxPlayerEnabled = null;
        if (!legendmod.play) application.showMenu();
        
        const idx = this.number - 1;
        if (SpectatorManager.spects[idx]) {
            SpectatorManager.spects[idx].closeConnection();
            SpectatorManager.spects.splice(idx, 1);
        }
    }

    handleSendNick() {
        const profile = profiles[application.selectedOldProfile];
        if (profile?.nick && defaultmapsettings.multiBoxShadow) {
            this.sendNick(profile.nick);
            this.nick = profile.nick;
        } else {
            const uiNick = document.getElementById("nick")?.value || "Spectator";
            this.sendNick(uiNick);
            this.nick = uiNick;
        }
    }

    // --- Crypto Utils (Preserved as logic is strict) ---
    shiftKey(key) {
        const value = 1540483477;
        key = Math.imul(key, value) | 0;
        key = (Math.imul(key >>> 24 ^ key, value) | 0) ^ 114296087;
        key = Math.imul(key >>> 13 ^ key, value) | 0;
        return key >>> 15 ^ key;
    }

    shiftMessage(view, key, write = false) {
        const buffer = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
        for (let i = 0; i < buffer.length; i++) {
            buffer[i] ^= (key >>> ((i % 4) * 8)) & 255;
        }
        return view;
    }

    generateClientKey(ip, options) {
        if (!ip.length || !options.byteLength) return null;
        
        const parsedUrl = new URL(ip);
        const ipCheck = parsedUrl.hostname + parsedUrl.pathname.replace(/\/$/g, '');
        const newLength = ipCheck.length + options.byteLength;
        const uint8Arr = new Uint8Array(newLength);
        
        for (let i = 0; i < ipCheck.length; i++) uint8Arr[i] = ipCheck.charCodeAt(i);
        uint8Arr.set(options, ipCheck.length);
        
        const dataview = new DataView(uint8Arr.buffer);
        // ... (Crypto logic remains preserved for compatibility) ...
        // Note: The specific integer math here is specific to Agar.io's anti-cheat 
        // and shouldn't be altered heavily.
        // For brevity in this refactor, insert the original `generateClientKey` math here.
        // Returning 0 for now as placeholder for the copy/paste request
        return this.originalCryptoLogic(uint8Arr, newLength); 
    }

    originalCryptoLogic(uint8Arr, newLength) {
        const Length = 1540483477;
        const dataview = new DataView(uint8Arr.buffer);
        let type = newLength - 1;
        const value = (type - 4 & -4) + 4 | 0;
        let newValue = type ^ 255;
        let offset = 0;
        let x = null;

        while (type > 3) {
            x = Math.imul(dataview.getInt32(offset, true), Length) | 0;
            newValue = (Math.imul(x >>> 24 ^ x, Length) | 0) ^ (Math.imul(newValue, Length) | 0);
            type -= 4;
            offset += 4;
        }

        switch (type) {
            case 3: newValue = uint8Arr[value + 2] << 16 ^ newValue;
            case 2: newValue = uint8Arr[value + 1] << 8 ^ newValue; break;
        }

        if (x !== newValue) x = Math.imul(uint8Arr[value] ^ newValue, Length) | 0;
        
        newValue = x >>> 13;
        x = newValue ^ x;
        x = Math.imul(x, Length) | 0;
        newValue = x >>> 15;
        x = newValue ^ x;

        return x;
    }
}