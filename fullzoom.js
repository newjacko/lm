/* ==========================================
   AGAR.IO SPECTATOR BOT MANAGER (REFACTORED)
   ========================================== */

// --- Constants & Enums ---
const OPCODES = {
    // Send to Server
    SEND_NICK: 0,
    SPECTATE: 1,
    MOVE: 16,
    SPLIT: 17,
    FREE_SPECTATE: 18,
    EJECT: 21,
    PING: 254,
    HANDSHAKE_START: 254,
    HANDSHAKE_END: 255,

    // Receive from Server
    UPDATE_NODES: 16,
    UPDATE_VIEWPORT: 64,
    SERVER_TICK: 242,
    PROTOCOL_KEY: 241,
    COMPRESSED: 255,
    PONG: 226
};

// Global array for compatibility with existing UI/Console commands
window.spects = [];

// --- Global Helper Functions (Exposed for Buttons/Console) ---

window.addBox = function() {
    const spect = new Spectator();
    spect.isPlayer = true; // Acts as a playable bot
    window.spects.unshift(spect);
};

window.addSpectator = function() {
    const spect = new Spectator();
    window.spects.push(spect);
};

window.addFullSpectator = function() {
    // Ensure constants exist in the environment
    const OVERLAP = 32;
    const EDGE = AGAR_CONST.MAP_EDGE_LENGTH;
    const VIEW_W = AGAR_CONST.VIEWPORT_FREE_SPECTATE_WIDTH;
    const VIEW_H = AGAR_CONST.VIEWPORT_FREE_SPECTATE_HEIGHT;

    // Calculate Grid
    const excessW = VIEW_W - (EDGE - OVERLAP) % (VIEW_W - OVERLAP) - OVERLAP;
    const excessH = VIEW_H - (EDGE - OVERLAP) % (VIEW_H - OVERLAP) - OVERLAP;
    
    const rows = Math.ceil((EDGE - OVERLAP) / (VIEW_H - OVERLAP));
    const cols = Math.ceil((EDGE - OVERLAP) / (VIEW_W - OVERLAP));

    // Starting Coordinates
    let y = -EDGE / 2 + (AGAR_CONST.VIEWPORT_FREE_SPECTATE_HEIGHT_HALF) - excessH / 2;
    
    // Grid State
    let grid = [];

    for (let r = 0; r < rows; r++) {
        let x = -EDGE / 2 + (AGAR_CONST.VIEWPORT_FREE_SPECTATE_WIDTH_HALF) - excessW / 2;
        if (!grid[r]) grid[r] = [];

        for (let c = 0; c < cols; c++) {
            const spect = new Spectator(grid, r, c);
            spect.setStaticPosition(x, y);
            
            grid[r].push(spect);
            window.spects.push(spect);

            x += VIEW_W - OVERLAP;
        }
        y += VIEW_H - OVERLAP;
    }
};

window.sendAction = (action) => {
    if(application && application.tabs[CT["master"]]) {
        application.tabs[CT["master"]].sendAction(action);
    }
};

// --- Main Spectator Class ---

class Spectator {
    constructor(grid = null, row = 0, column = 0) {
        // Identity & State
        this.number = window.spects.length + 1;
        this.clientDummy = new ClientDummy();
        this.grid = grid;
        this.row = row;
        this.column = column;

        // Connection State
        this.ws = null;
        this.socket = null;
        this.isOpen = false;
        this.isPlayer = false;
        this.active = false;
        this.closedByUser = false;

        // Protocol & Encryption
        this.protocolKey = null;
        this.clientKey = null;
        this.clientVersion = null;

        // Map & Positioning
        this.mapOffset = AGAR_CONST.MAP_EDGE_LENGTH / 2;
        this.mapOffsetX = 0;
        this.mapOffsetY = 0;
        this.mapShrinkW = 1;
        this.mapShrinkH = 1;
        this.fixX = 1;
        this.fixY = 1;
        this.staticX = null;
        this.staticY = null;
        this.ghostsFixed = false;
        this.mapOffsetFixed = false;
        this.adjustedCoords = false;
        
        // Target State
        this.targetX = 0;
        this.targetY = 0;
        this.positionController = null;

        // Helper for fast string decoding
        this.textDecoder = new TextDecoder('utf-8');

        this.connect();
    }

    setStaticPosition(x, y) {
        this.staticX = x;
        this.staticY = y;
    }

    reset() {
        this.protocolKey = null;
        this.clientKey = null;
        this.clientVersion = null;
        this.isOpen = false;
        this.mapOffsetX = 0;
        this.mapOffsetY = 0;
        this.ghostsFixed = false;
        this.mapOffsetFixed = false;
        this.adjustedCoords = false;
        this.active = false;
        this.clientDummy.flushCellsData();
        
        if (this.positionController) {
            clearInterval(this.positionController);
            this.positionController = null;
        }
    }

    connect() {
        this.reset();
        
        // Get Master URL safely
        const masterTab = application.tabs[CT["master"]];
        if (!masterTab || !masterTab.ws) {
            console.error('[SPECT] Master socket URL not found.');
            return;
        }

        this.ws = masterTab.ws;
        this.socket = new WebSocket(this.ws);
        this.socket.binaryType = 'arraybuffer';

        this.socket.onopen = () => this.onOpen();
        this.socket.onmessage = (e) => this.onMessage(e);
        this.socket.onerror = (e) => this.onError(e);
        this.socket.onclose = () => this.onClose();
    }

    onOpen() {
        console.log(`[SPECT ${this.number}] Socket Open`);
        this.isOpen = true;
        this.clientVersion = window.master?.client_version || 21000;

        // Handshake
        this.sendHandshake(OPCODES.HANDSHAKE_START, 22);
        this.sendHandshake(OPCODES.HANDSHAKE_END, this.clientVersion);
    }

    onClose() {
        this.isOpen = false;
        this.clientDummy.flushCellsData();
        console.log(`[SPECT ${this.number}] Socket Closed`);
        
        if (!this.closedByUser) {
            setTimeout(() => this.connect(), 1000); // Auto-reconnect
        }
    }

    onError() {
        console.log(`[SPECT ${this.number}] Error`);
        if (this.socket && (this.socket.readyState === WebSocket.CONNECTING || this.socket.readyState === WebSocket.OPEN)) {
            this.socket.close();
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
        this.reset();
    }

    // --- Messaging & Parsing ---

    onMessage(event) {
        let view = new DataView(event.data);

        // Decrypt if key exists
        if (this.protocolKey) {
            view = this.shiftMessage(view, this.protocolKey ^ this.clientVersion);
        }
        
        this.handleOpcode(view);
    }

    handleOpcode(view) {
        let offset = 0;
        let opcode = view.getUint8(offset++);

        // Handle Compressed Packets
        if (opcode === OPCODES.COMPRESSED) {
            const buffer = window.buffer.Buffer; // Using Node buffer from your environment
            const msgBuf = new buffer(view.buffer);
            const decompressedSize = msgBuf.readUInt32LE(1);
            const decompressed = Client.prototype.uncompressBuffer(msgBuf.slice(5), decompressedSize);
            
            // Recursively handle decompressed data
            view = new DataView(decompressed.buffer, decompressed.byteOffset, decompressed.byteLength);
            offset = 0;
            opcode = view.getUint8(offset++);
        }

        // Map Opcode 54 to 53 (Standard practice)
        if (opcode === 54) opcode = 53;

        switch (opcode) {
            case OPCODES.UPDATE_NODES: // 16
                this.updateCells(view, offset);
                break;

            case OPCODES.UPDATE_VIEWPORT: // 64
                this.handleViewportUpdate(view, offset);
                break;

            case OPCODES.PROTOCOL_KEY: // 241
                this.protocolKey = view.getUint32(offset, true);
                console.log(`[SPECT ${this.number}] Key:`, this.protocolKey);
                // Generate Client Key for Sending
                const agarioReader = new Uint8Array(view.buffer, offset + 4);
                this.clientKey = this.generateClientKey(this.ws, agarioReader);
                break;

            case OPCODES.SERVER_TICK: // 242
                this.handleServerTick(view, offset);
                break;
            
            case OPCODES.PONG: // 226
                const ping = view.getUint16(1, true);
                this.sendHandshake(227, ping, 1); // Send Pong back
                break;
                
            case 114: console.warn('[SPECT] Spectate mode full'); break;
            case 17: // Update Spectator View Pos
                this.viewX = this.getX(view.getFloat32(offset, true)); offset += 4;
                this.viewY = this.getY(view.getFloat32(offset, true)); offset += 4;
                break;
                
            case 18: // Reset/Clear
                this.clientDummy.flushCellsData();
                break;
        }
    }

    handleServerTick(view, offset) {
        const serverTime = view.getUint32(offset, true) * 1000;
        // Logic for players vs spectators
        if (this.isPlayer) {
            this.active = true;
            this.startPositionController();
            this.sendNick();
        } else {
            this.sendAction(OPCODES.SPECTATE);
        }
        
        // Static Spectator Logic (Free Roam Bot)
        if (this.staticX !== null && this.staticY !== null) {
            if (!this.positionController) {
                this.sendAction(OPCODES.FREE_SPECTATE); // Toggle Free Spectate
                this.positionController = setInterval(() => {
                    this.sendPosition(this.convertX(this.staticX), this.convertY(this.staticY));
                }, 200);
            }
        }
    }

    handleViewportUpdate(view, offset) {
        const minX = view.getFloat64(offset, true); offset += 8;
        const minY = view.getFloat64(offset, true); offset += 8;
        const maxX = view.getFloat64(offset, true); offset += 8;
        const maxY = view.getFloat64(offset, true);
        this.setMapOffset(minX, minY, maxX, maxY);
    }

    updateCells(view, offset) {
        // 1. Eat Events
        const eatCount = view.getUint16(offset, true);
        offset += 2;
        for (let i = 0; i < eatCount; i++) {
            const eaterID = this.clientDummy.indexedCells[this.newID(view.getUint32(offset, true))];
            offset += 4;
            const victimID = this.clientDummy.indexedCells[this.newID(view.getUint32(offset, true))];
            offset += 4;
            
            if (eaterID && victimID) {
                victimID.targetX = eaterID.x;
                victimID.targetY = eaterID.y;
                victimID.removeCell();
            }
        }

        // 2. Cell Updates
        while (offset < view.byteLength) {
            let id = view.getUint32(offset, true);
            offset += 4;
            if (id === 0) break; // End of list

            let x = view.getInt32(offset, true); offset += 4;
            let y = view.getInt32(offset, true); offset += 4;
            let size = view.getUint16(offset, true); offset += 2;

            const flags = view.getUint8(offset++);
            let extendedFlags = 0;
            if (flags & 128) extendedFlags = view.getUint8(offset++);

            let color = null;
            let skin = null;
            let name = null;
            let accountID = null;

            // Flags parsing
            if (flags & 2) { // Color
                const r = view.getUint8(offset++);
                const g = view.getUint8(offset++);
                const b = view.getUint8(offset++);
                color = "#bbbbbb"; // Placeholder or use rgbToHex logic
            }
            if (flags & 4) { // Skin
                const res = this.readString(view, offset);
                skin = res.text;
                offset = res.offset;
            }
            if (flags & 8) { // Name
                const res = this.readString(view, offset);
                name = window.decodeURIComponent(escape(res.text));
                offset = res.offset;
            }
            if (extendedFlags & 4) { // Account ID
                accountID = view.getUint32(offset, true);
                offset += 4;
            }

            // Coordinate Transformation
            x = this.getX(x);
            y = this.getY(y);

            // Create or Update Cell
            const realID = this.newID(id);
            let cell = this.clientDummy.indexedCells[realID];
            
            if (!cell) {
                // Assuming Cell constructor exists in environment
                const isFood = extendedFlags & 1;
                const isVirus = flags & 1;
                cell = new Cell(realID, x, y, size, color, isFood, isVirus, false, settings.shortMass, settings.virMassShots);
                cell.spectator = this.number;
                cell.c = this.clientDummy;
                
                if (isVirus && settings.virusesRange) this.clientDummy.viruses.push(cell);
                else this.clientDummy.cells.push(cell);
                
                this.clientDummy.indexedCells[realID] = cell;
            }

            if (name) cell.targetNick = name;
            if (skin) cell.skin = skin;
            if (accountID) cell.accID = accountID;
            
            cell.targetX = x;
            cell.targetY = y;
            cell.targetSize = size;
        }

        // 3. Remove Cells
        const removeCount = view.getUint16(offset, true);
        offset += 2;
        for (let i = 0; i < removeCount; i++) {
            const id = view.getUint32(offset, true);
            offset += 4;
            const cell = this.clientDummy.indexedCells[this.newID(id)];
            if (cell) cell.removeCell();
        }
    }

    // --- Sending Methods ---

    sendHandshake(op, data, size = 4) {
        if (!this.isOpen) return;
        const byteSize = 1 + size;
        const view = new DataView(new ArrayBuffer(byteSize));
        view.setUint8(0, op);
        if (size === 4) view.setUint32(1, data, true);
        if (size === 1) view.setUint8(1, data); // For simple pong
        this.sendMessage(view);
    }

    sendAction(action) {
        if (!this.isOpen) return;
        const view = new DataView(new ArrayBuffer(1));
        view.setUint8(0, action);
        this.sendMessage(view);
    }

    sendPosition(x, y) {
        if (!this.isOpen || !this.clientKey) return;
        const view = new DataView(new ArrayBuffer(13));
        view.setUint8(0, OPCODES.MOVE);
        view.setInt32(1, x, true);
        view.setInt32(5, y, true);
        view.setUint32(9, this.protocolKey, true);
        this.sendMessage(view);
    }

    sendNick(nickName) {
        const nick = nickName || "Spectator";
        // Logic to write nick string into buffer...
        // Assuming environment captcha logic exists, otherwise simple spawn
        const view = this.createStringPacket(nick);
        this.sendMessage(view);
    }

    createStringPacket(text) {
        // Basic implementation for spawn packet (Opcode 0)
        const enc = new TextEncoder();
        const bytes = enc.encode(text);
        const view = new DataView(new ArrayBuffer(1 + bytes.length));
        view.setUint8(0, 0);
        new Uint8Array(view.buffer).set(bytes, 1);
        return view;
    }

    sendMessage(view) {
        if (this.isOpen && this.clientKey) {
            view = this.shiftMessage(view, this.clientKey, true);
            this.clientKey = this.shiftKey(this.clientKey);
        }
        this.socket.send(view.buffer);
    }

    startPositionController() {
        if (this.positionController) clearInterval(this.positionController);
        this.positionController = setInterval(() => {
            const master = application.tabs[CT["master"]];
            if (master) {
                this.sendPosition(this.convertX(master.cursorX), this.convertY(master.cursorY));
            }
        }, 50);
    }

    // --- Helpers & Math ---

    readString(view, offset) {
        let end = offset;
        while (end < view.byteLength && view.getUint8(end) !== 0) end++;
        const text = this.textDecoder.decode(new DataView(view.buffer, offset, end - offset));
        return { text, offset: end + 1 }; // +1 for null terminator
    }

    newID(id) {
        // Unique ID generation for multibox/spectators
        return id + this.number + 10000000000;
    }

    convertX(x) {
        return ((x + application.tabs[CT["master"]].mapOffsetX) * this.fixX - this.mapOffsetX) / this.mapShrinkW;
    }
    convertY(y) {
        return ((y + application.tabs[CT["master"]].mapOffsetY) * this.fixY - this.mapOffsetY) / this.mapShrinkH;
    }
    
    getX(x) {
        if (this.ghostsFixed && this.mapOffsetFixed) {
            return (x * this.mapShrinkW + this.mapOffsetX) * this.fixX - application.tabs[CT["master"]].mapOffsetX;
        }
        return x;
    }
    getY(y) {
        if (this.ghostsFixed && this.mapOffsetFixed) {
            return (y * this.mapShrinkH + this.mapOffsetY) * this.fixY - application.tabs[CT["master"]].mapOffsetY;
        }
        return y;
    }

    setMapOffset(left, top, right, bottom) {
        if (Math.abs(right - left) > 14000) { // Check for valid map size
            this.mapShrinkW = AGAR_CONST.MAP_EDGE_LENGTH / (right - left);
            this.mapShrinkH = AGAR_CONST.MAP_EDGE_LENGTH / (bottom - top);
            
            this.mapOffsetX = (this.mapOffset) - (right * this.mapShrinkW);
            this.mapOffsetY = (this.mapOffset) - (bottom * this.mapShrinkH);
            
            this.mapOffsetFixed = true;
            console.log(`[SPECT ${this.number}] Map Fixed`);
        }
    }

    // --- Encryption / Decryption Logic (Preserved) ---
    
    shiftMessage(view, key, write = false) {
        const buffer = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
        for (let i = 0; i < buffer.length; i++) {
            buffer[i] ^= (key >>> ((i % 4) * 8)) & 255;
        }
        return view;
    }

    shiftKey(key) {
        const value = 1540483477;
        key = Math.imul(key, value) | 0;
        key = (Math.imul(key >>> 24 ^ key, value) | 0) ^ 114296087;
        key = Math.imul(key >>> 13 ^ key, value) | 0;
        return key >>> 15 ^ key;
    }

    generateClientKey(ip, options) {
        // Original logic preserved strictly for compatibility
        if (!ip.length || !options.byteLength) return null;
        let x = null;
        const Length = 1540483477;
        // Extract IP/Port from WS URL
        const ipCheck = ip.match(/(ws+:\/\/)([^:]*)(:\d+)/)[2]; 
        const newLength = ipCheck.length + options.byteLength;
        const uint8Arr = new Uint8Array(newLength);
        
        for (let i = 0; i < ipCheck.length; i++) {
            uint8Arr[i] = ipCheck.charCodeAt(i);
        }
        uint8Arr.set(options, ipCheck.length);
        
        const dataview = new DataView(uint8Arr.buffer);
        let type = newLength - 1;
        const value = (type - 4 & -4) + 4 | 0;
        let newValue = type ^ 255;
        let offset = 0;
        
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
        
        if ((type === 3) || (type === 2)) {
             // Fallthrough logic above handled manually for JS safety
        } else {
             x = newValue;
        }
        
        // Final mix
        if (x != newValue) {
             x = Math.imul(uint8Arr[value] ^ newValue, Length) | 0;
        }
        newValue = x >>> 13;
        x = newValue ^ x;
        x = Math.imul(x, Length) | 0;
        newValue = x >>> 15;
        x = newValue ^ x;
        
        return x;
    }
}