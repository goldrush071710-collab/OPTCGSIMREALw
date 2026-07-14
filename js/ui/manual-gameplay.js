// Manual Gameplay System - Controls & Interactions
// Handles drag/drop, notes, rest state, arrows, and all manual gameplay features

const manualGameplay = {
    // State management
    state: {
        life: 0,
        currentPhase: "Your Turn",
        currentPlayer: "player1",
        selectedCard: null,
        arrowMode: false,
        noteMode: false,
        settings: {
            autoDon: false,
            autoLife: false
        },
        actions: [], // for undo
        notes: {}, // cardId -> note text
        arrows: [], // array of {from, to, color}
        restState: {} // cardId -> boolean
    },

    // Initialize the manual gameplay system
    init() {
        console.log("Initializing manual gameplay system...");
        this.loadSettings();
        this.setupEventListeners();
        this.setupDragDrop();
        this.setupCardDoubleClickRest();
        this.updateDisplay();
    },

    loadSettings() {
        const saved = localStorage.getItem("manualGameplaySettings");
        if (saved) {
            try {
                const settings = JSON.parse(saved);
                this.state.settings = { ...this.state.settings, ...settings };
                // Update checkboxes to reflect saved state
                document.getElementById("autoDonToggle").checked = this.state.settings.autoDon;
                document.getElementById("autoLifeToggle").checked = this.state.settings.autoLife;
            } catch (e) {
                console.error("Failed to load settings", e);
            }
        }
    },

    saveSettings() {
        localStorage.setItem("manualGameplaySettings", JSON.stringify(this.state.settings));
    },

    // Setup all event listeners
    setupEventListeners() {
        const self = this;

        // Toggles
        document.getElementById("autoDonToggle")?.addEventListener("change", (e) => {
            this.state.settings.autoDon = e.target.checked;
            this.saveSettings();
            this.logAction("toggled auto don");
        });
        document.getElementById("autoLifeToggle")?.addEventListener("change", (e) => {
            this.state.settings.autoLife = e.target.checked;
            this.saveSettings();
            this.logAction("toggled auto life");
        });

        // Tools
        document.getElementById("drawArrowTool")?.addEventListener("click", () => this.toggleArrowMode());
        document.getElementById("resetArrowsTool")?.addEventListener("click", () => this.resetAllArrows());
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

    // Drag and drop setup
    setupDragDrop() {
        // This will be called after the game board is rendered
        // We'll delegate listeners to the game board elements
        document.addEventListener("dragstart", (e) => this.handleDragStart(e), true);
        document.addEventListener("dragend", (e) => this.handleDragEnd(e), true);
        document.addEventListener("dragover", (e) => this.handleDragOver(e), true);
        document.addEventListener("drop", (e) => this.handleDrop(e), true);
    },

    // Drag handlers
    handleDragStart(e) {
        const card = e.target.closest(".card-on-board, .card-tile");
        if (!card) return;

        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/cardid", card.dataset.cardId || card.id);
        card.classList.add("drag-preview");
    },

    handleDragEnd(e) {
        const card = e.target.closest(".card-on-board, .card-tile");
        if (card) card.classList.remove("drag-preview");
    },

    handleDragOver(e) {
        const zone = e.target.closest(".drop-zone");
        if (!zone) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        zone.classList.add("drag-over");
    },

    handleDrop(e) {
        e.preventDefault();
        const zone = e.target.closest(".drop-zone");
        const cardId = e.dataTransfer.getData("text/cardid");

        if (zone && cardId) {
            this.moveCardToZone(cardId, zone.dataset.zone);
            zone.classList.remove("drag-over");
            this.logAction(`moved card ${cardId} to ${zone.dataset.zone}`);
        }
    },

    // Card manipulation
    moveCardToZone(cardId, zoneName) {
        // This will integrate with the game state
        // For now, just log the action
        console.log(`Moving card ${cardId} to zone: ${zoneName}`);
        this.saveAction({ type: "moveCard", cardId, zone: zoneName });
    },

    restCard(cardId) {
        const wasRested = this.state.restState[cardId];
        this.state.restState[cardId] = !wasRested;
        
        const card = document.getElementById(cardId) || document.querySelector(`[data-card-id="${cardId}"]`);
        if (card) {
            if (this.state.restState[cardId]) {
                card.classList.add("rested");
            } else {
                card.classList.remove("rested");
            }
        }
        
        this.saveAction({ type: "restCard", cardId, rested: this.state.restState[cardId] });
    },

    setupCardDoubleClickRest() {
        document.addEventListener("dblclick", (e) => {
            const card = e.target.closest(".card-on-board, .card-tile");
            if (card && !this.state.arrowMode && !this.state.noteMode) {
                const cardId = card.dataset.cardId || card.id;
                this.restCard(cardId);
            }
        });
    },

    // Notes system
    toggleNoteMode() {
        this.state.noteMode = !this.state.noteMode;
        const btn = document.getElementById("addNoteTool");
        if (btn) {
            btn.style.opacity = this.state.noteMode ? "1" : "0.7";
            btn.style.background = this.state.noteMode ? "#5cb85c" : "#d9534f";
        }

        if (this.state.noteMode) {
            this.promptNoteInput();
        }
    },

    promptNoteInput() {
        const cardId = this.state.selectedCard;
        if (!cardId) {
            alert("Select a card first by clicking it");
            return;
        }

        const currentNote = this.state.notes[cardId] || "";
        const note = prompt("Enter note (e.g., +3000, -5, or any text):", currentNote);

        if (note !== null) {
            this.setCardNote(cardId, note);
        }
    },

    setCardNote(cardId, noteText) {
        if (!noteText || noteText.trim() === "") {
            delete this.state.notes[cardId];
        } else {
            this.state.notes[cardId] = noteText;
        }

        this.renderCardNote(cardId);
        this.saveAction({ type: "setNote", cardId, note: noteText });
    },

    renderCardNote(cardId) {
        const card = document.getElementById(cardId) || document.querySelector(`[data-card-id="${cardId}"]`);
        if (!card) return;

        // Remove existing note
        const existingNote = card.querySelector(".card-note");
        if (existingNote) existingNote.remove();

        const noteText = this.state.notes[cardId];
        if (!noteText) return;

        // Create note element
        const noteEl = document.createElement("div");
        noteEl.className = "card-note";

        // Color based on + or - prefix
        if (noteText.startsWith("-")) {
            noteEl.classList.add("negative");
        } else if (noteText.startsWith("+")) {
            noteEl.classList.add("positive");
        } else {
            noteEl.classList.add("neutral");
        }

        noteEl.textContent = noteText;
        card.appendChild(noteEl);
    },

    clearAllNotes() {
        if (confirm("Clear all notes on all cards?")) {
            this.state.notes = {};
            document.querySelectorAll(".card-note").forEach(note => note.remove());
            this.saveAction({ type: "clearAllNotes" });
        }
    },

    // Arrow system
    toggleArrowMode() {
        this.state.arrowMode = !this.state.arrowMode;
        const btn = document.getElementById("drawArrowTool");
        if (btn) {
            btn.style.opacity = this.state.arrowMode ? "1" : "0.7";
            btn.style.background = this.state.arrowMode ? "#5cb85c" : "#d9534f";
        }

        if (this.state.arrowMode) {
            document.body.classList.add("arrow-tool-active");
            this.setupArrowDrawing();
        } else {
            document.body.classList.remove("arrow-tool-active");
        }
    },

    setupArrowDrawing() {
        let fromCard = null;

        document.addEventListener("click", (e) => {
            if (!this.state.arrowMode) return;

            const card = e.target.closest(".card-on-board");
            if (!card) return;

            if (!fromCard) {
                fromCard = card;
                card.style.border = "2px solid #5cb85c";
            } else {
                const toCard = card;
                this.drawArrow(fromCard.dataset.cardId, toCard.dataset.cardId, "red");
                fromCard.style.border = "";
                fromCard = null;
            }
        }, { once: false });
    },

    drawArrow(fromId, toId, color = "red") {
        this.state.arrows.push({ from: fromId, to: toId, color });
        this.saveAction({ type: "drawArrow", from: fromId, to: toId, color });
        console.log(`Arrow from ${fromId} to ${toId}`);
    },

    resetAllArrows() {
        this.state.arrows = [];
        document.querySelectorAll("svg.arrow").forEach(arrow => arrow.remove());
        this.saveAction({ type: "resetAllArrows" });
    },

    // Rest/tap all
    restandAllCards() {
        Object.keys(this.state.restState).forEach(cardId => {
            this.state.restState[cardId] = false;
            const card = document.getElementById(cardId) || document.querySelector(`[data-card-id="${cardId}"]`);
            if (card) card.classList.remove("rested");
        });
        this.saveAction({ type: "restandAll" });
    },

    // Life management
    adjustLife(amount) {
        this.state.life = Math.max(0, this.state.life + amount);
        this.updateDisplay();
        this.saveAction({ type: "adjustLife", amount });
    },

    promptLife() {
        const life = prompt("Enter life total:", this.state.life.toString());
        if (life !== null && !isNaN(life)) {
            this.state.life = Math.max(0, parseInt(life));
            this.updateDisplay();
            this.saveAction({ type: "setLife", value: this.state.life });
        }
    },

    // Turn management
    nextTurn() {
        this.state.currentPlayer = this.state.currentPlayer === "player1" ? "player2" : "player1";
        this.state.currentPhase = this.state.currentPlayer === "player1" ? "Your Turn" : "Opponent's Turn";
        this.updateDisplay();
        this.saveAction({ type: "nextTurn", player: this.state.currentPlayer });
    },

    // Undo system
    saveAction(action) {
        this.state.actions.push(action);
    },

    undo() {
        if (this.state.actions.length === 0) return;
        const action = this.state.actions.pop();
        console.log("Undo:", action);
        // TODO: Implement proper undo logic based on action type
    },

    // Display updates
    updateDisplay() {
        const lifeDisplay = document.getElementById("lifeDisplay");
        if (lifeDisplay) lifeDisplay.textContent = this.state.life;

        const phaseDisplay = document.getElementById("phaseDisplay");
        if (phaseDisplay) phaseDisplay.textContent = this.state.currentPhase;
    },

    // Logging
    logAction(action) {
        console.log(`[Manual Gameplay] ${action}`);
    }
};

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
    manualGameplay.init();
    manualGameplay.setupCardDoubleClickRest();
});

// Export for use in other scripts
window.manualGameplay = manualGameplay;
