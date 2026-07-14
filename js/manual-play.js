// Manual Gameplay System - Works with existing game rendering
// This enhances the existing rendered DOM with manual controls

const manualPlay = {
    state: {
        life: 0,
        currentPlayer: "player1",
        settings: {
            autoDon: false,
            autoLife: false
        },
        notes: {}, // cardId -> note text
        restState: {}, // cardId -> boolean
        arrowMode: false,
        noteMode: false
    },

    init() {
        console.log("Initializing manual gameplay...");
        this.loadSettings();
        this.setupEventListeners();
        this.setupCardInteractions();
    },

    loadSettings() {
        const saved = localStorage.getItem("manualPlaySettings");
        if (saved) {
            try {
                this.state.settings = JSON.parse(saved);
                document.getElementById("autoDonToggle")?.checked = this.state.settings.autoDon;
                document.getElementById("autoLifeToggle")?.checked = this.state.settings.autoLife;
            } catch (e) {
                console.error("Failed to load settings", e);
            }
        }
    },

    saveSettings() {
        localStorage.setItem("manualPlaySettings", JSON.stringify(this.state.settings));
    },

    setupEventListeners() {
        // Settings toggles
        document.getElementById("autoDonToggle")?.addEventListener("change", (e) => {
            this.state.settings.autoDon = e.target.checked;
            this.saveSettings();
        });

        document.getElementById("autoLifeToggle")?.addEventListener("change", (e) => {
            this.state.settings.autoLife = e.target.checked;
            this.saveSettings();
        });

        // Tools
        document.getElementById("drawArrowTool")?.addEventListener("click", () => this.toggleArrowMode());
        document.getElementById("resetArrowsTool")?.addEventListener("click", () => this.resetArrows());
        document.getElementById("restandAllTool")?.addEventListener("click", () => this.restandAllCards());
        document.getElementById("addNoteTool")?.addEventListener("click", () => this.toggleNoteMode());
        document.getElementById("clearNotesTool")?.addEventListener("click", () => this.clearAllNotes());
        document.getElementById("undoTool")?.addEventListener("click", () => this.undo());

        // Life controls
        document.getElementById("lifeMinus1")?.addEventListener("click", () => this.adjustLife(-1));
        document.getElementById("lifePlus1")?.addEventListener("click", () => this.adjustLife(1));
        document.getElementById("lifeMinus5")?.addEventListener("click", () => this.adjustLife(-5));
        document.getElementById("lifePlus5")?.addEventListener("click", () => this.adjustLife(5));
        document.getElementById("lifeDisplay")?.addEventListener("click", () => this.promptLife());

        // Turn control
        document.getElementById("nextTurnBtn")?.addEventListener("click", () => this.nextTurn());
    },

    setupCardInteractions() {
        // Make all cards draggable
        document.addEventListener("dragstart", (e) => {
            const card = e.target.closest(".hand-card, .character-slot");
            if (card) {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/html", card.innerHTML);
                card.style.opacity = "0.5";
            }
        });

        document.addEventListener("dragend", (e) => {
            const card = e.target.closest(".hand-card, .character-slot");
            if (card) card.style.opacity = "1";
        });

        // Drop zones
        const dropZones = document.querySelectorAll(".character-area, .stage-area, .character-slot, .don-area, .trash-area");
        dropZones.forEach(zone => {
            zone.addEventListener("dragover", (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                zone.style.background = "rgba(74, 144, 226, 0.3)";
            });

            zone.addEventListener("dragleave", (e) => {
                zone.style.background = "";
            });

            zone.addEventListener("drop", (e) => {
                e.preventDefault();
                zone.style.background = "";
            });
        });

        // Double-tap to rest/untap cards
        document.addEventListener("dblclick", (e) => {
            const card = e.target.closest(".hand-card, .character-card");
            if (card) {
                card.classList.toggle("rested");
                console.log("Card rested toggled");
            }
        });
    },

    adjustLife(amount) {
        this.state.life += amount;
        const display = document.getElementById("lifeDisplay");
        if (display) display.textContent = this.state.life;
    },

    promptLife() {
        const value = prompt("Enter counter value:", this.state.life);
        if (value !== null && !isNaN(value)) {
            this.state.life = parseInt(value, 10);
            const display = document.getElementById("lifeDisplay");
            if (display) display.textContent = this.state.life;
        }
    },

    nextTurn() {
        this.state.currentPlayer = this.state.currentPlayer === "player1" ? "player2" : "player1";
        
        // Get the current player object from gameState
        const currentPlayer = this.state.currentPlayer === "player1" ? gameState.player1 : gameState.player2;
        
        // Add 2 DON to the current player at the start of their turn
        if (currentPlayer) {
            currentPlayer.don = (currentPlayer.don || 0) + 2;
            window.updateDonDisplay?.();
        }
        
        const phase = document.getElementById("phaseDisplay");
        if (phase) {
            phase.textContent = this.state.currentPlayer === "player1" ? "Your Turn" : "Opponent's Turn";
        }
    },

    toggleArrowMode() {
        this.state.arrowMode = !this.state.arrowMode;
        const btn = document.getElementById("drawArrowTool");
        if (btn) {
            btn.style.background = this.state.arrowMode ? "#4a90e2" : "#f5a623";
        }
        console.log("Arrow mode:", this.state.arrowMode);
    },

    resetArrows() {
        this.state.arrows = [];
        console.log("Arrows reset");
    },

    restandAllCards() {
        document.querySelectorAll(".hand-card, .character-card").forEach(card => {
            card.classList.remove("rested");
        });
        console.log("All cards rested");
    },

    toggleNoteMode() {
        this.state.noteMode = !this.state.noteMode;
        const btn = document.getElementById("addNoteTool");
        if (btn) {
            btn.style.background = this.state.noteMode ? "#4a90e2" : "#f5a623";
        }
        console.log("Note mode:", this.state.noteMode);
    },

    clearAllNotes() {
        this.state.notes = {};
        document.querySelectorAll(".card-note").forEach(note => note.remove());
        console.log("All notes cleared");
    },

    undo() {
        console.log("Undo (not yet implemented)");
    }
};

// Initialize when page loads
window.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => manualPlay.init(), 500);
});
