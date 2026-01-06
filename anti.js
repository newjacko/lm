/**
 * LegendMod Mass History Analyzer
 * Detects rapid mass loss (Anti-Beat/decay detection)
 */
const MassAnalyzer = {
    isRunning: false,
    intervalId: null,
    config: {
        updateRate: 1000, // Run every 1 second
        maxMass: 25000,
        fpsBuffer: 5 // Buffer to account for FPS drops/ejects
    },
    state: {
        myCells: [],
        massHistory: [],
        biggestCell: { mass: 0 },
        smallestCell: { mass: 25000 }
    },

    /**
     * Starts the analysis loop. Call this once.
     */
    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        
        // Clear any existing interval just in case
        if (this.intervalId) clearInterval(this.intervalId);

        this.intervalId = setInterval(() => {
            if (window.legendmod5 && window.legendmod5.optimizedmass) {
                this.stop();
                return;
            }
            this.tick();
        }, this.config.updateRate);

        console.log("[MassAnalyzer] Started");
    },

    /**
     * Stops the analysis loop.
     */
    stop() {
        this.isRunning = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        console.log("[MassAnalyzer] Stopped");
    },

    /**
     * Main logic run every tick
     */
    tick() {
        // console.log("ding"); // Uncomment for debug
        
        // Safety check
        if (!window.legendmod || !window.legendmod.playerCells || window.legendmod.playerCells.length === 0) {
            return;
        }

        // 1. Reset State
        this.state.myCells = window.legendmod.playerCells;
        this.state.massHistory = []; 
        this.state.biggestCell = { mass: 0 };
        this.state.smallestCell = { mass: this.config.maxMass };

        // 2. Aggregate Data (Single Pass Optimization)
        // We assume historyMass length is consistent across cells, usually based on FPS (e.g., 30 or 60)
        // If undefined, fallback to 0 to prevent crashes
        const historyLength = window.playerCellsId?.[this.state.myCells[0].id]?.historyMass?.length || 0;
        
        // Initialize history array with 0s
        for (let h = 0; h < historyLength; h++) this.state.massHistory[h] = 0;

        for (let i = 0; i < this.state.myCells.length; i++) {
            const cell = this.state.myCells[i];
            const cellData = window.playerCellsId?.[cell.id];

            // Track biggest/smallest
            if (cell.mass > this.state.biggestCell.mass) this.state.biggestCell = cell;
            if (cell.mass < this.state.smallestCell.mass) this.state.smallestCell = cell;

            // Sum up history
            if (cellData && cellData.historyMass) {
                for (let j = 0; j < cellData.historyMass.length; j++) {
                    this.state.massHistory[j] += cellData.historyMass[j] || 0;
                }
            }
        }

        this.detectMassDrop();
    },

    /**
     * Logic to detect if mass dropped suspiciously
     */
    detectMassDrop() {
        try {
            // We limit the check to the FPS range minus buffer
            const checkLimit = (window.legendmod2?.fps || 30) - this.config.fpsBuffer;
            if (checkLimit <= 0 || this.state.massHistory.length < checkLimit) return;

            let minMass = this.config.maxMass;
            let maxMass = 0;
            let minIndex = 0;
            let maxIndex = 0;

            // Find min/max in history
            for (let i = 0; i < checkLimit; i++) {
                const mass = this.state.massHistory[i];
                if (mass < minMass) {
                    minMass = mass;
                    minIndex = i;
                }
                if (mass > maxMass) {
                    maxMass = mass;
                    maxIndex = i;
                }
            }

            // Logic: If mass dropped significantly...
            // (minIndex < maxIndex usually implies mass was high, then went low recently)
            if (maxMass !== 0 && maxMass !== minMass) {
                if (minMass < maxMass && minIndex < maxIndex) {
                    
                    // If user manually ejected, ignore this drop
                    if (window.lastejected) {
                        window.lastejected = false;
                        return;
                    }

                    // Calculate Percentage Loss
                    const lossRatio = 1 - (minMass / maxMass);
                    
                    // Threshold: Loss is < 1000 (Legacy logic kept) AND percentage is between 0.1% and 10%
                    if (lossRatio < 1000) { 
                        const percentage = (lossRatio * 100);
                        
                        // console.log(`Mass Loss: ${percentage.toFixed(5)}%`); // Debug

                        if (percentage < 10 && percentage > 0.1) {
                            this.showWarning(percentage);
                        }
                    }
                }
            }
        } catch (e) {
            console.error("[MassAnalyzer] Error detecting drop:", e);
        }
    },

    showWarning(percentage) {
        const text = `PAUSE! Anti beat: ${percentage.toFixed(3)}%`;
        const hud = document.getElementById('pause-hud');
        
        if (hud) {
            hud.innerText = text;
            console.log(text);
            
            // Clear previous timeout if exists to prevent overlapping text clears
            if (this.uiTimeout) clearTimeout(this.uiTimeout);
            
            this.uiTimeout = setTimeout(() => {
                if (hud) hud.innerText = "PAUSE!";
            }, 3000);
        }
    }
};

// --- USAGE ---

// To Start:
MassAnalyzer.start();

// To Stop manually:
// MassAnalyzer.stop();