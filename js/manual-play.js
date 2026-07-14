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
                const autoDonToggle = document.getElementById("autoDonToggle");
                if (autoDonToggle) autoDonToggle.checked = this.state.settings.autoDon;
                const autoLifeToggle = document.getElementById("autoLifeToggle");
                if (autoLifeToggle) autoLifeToggle.checked = this.state.settings.autoLife;
            } catch (e) {
                console.error("Failed to load settings", e);
            }
        }
    },

    saveSettings() {
        localStorage.setItem("manualPlaySettings", JSON.stringify(this.state.settings));
    },

    setupEventListeners() {
        console.log("Setting up event listeners...");
        
        // Settings toggles
        const autoDonToggle = document.getElementById("autoDonToggle");
        console.log("autoDonToggle:", autoDonToggle);
        autoDonToggle?.addEventListener("change", (e) => {
            console.log("autoDonToggle changed:", e.target.checked);
            this.state.settings.autoDon = e.target.checked;
            this.saveSettings();
        });

        const autoLifeToggle = document.getElementById("autoLifeToggle");
        console.log("autoLifeToggle:", autoLifeToggle);
        autoLifeToggle?.addEventListener("change", (e) => {
            console.log("autoLifeToggle changed:", e.target.checked);
            this.state.settings.autoLife = e.target.checked;
            this.saveSettings();
        });

        // Tools
        const drawArrowTool = document.getElementById("drawArrowTool");
        console.log("drawArrowTool:", drawArrowTool);
        drawArrowTool?.addEventListener("click", () => this.toggleArrowMode());
        
        const resetArrowsTool = document.getElementById("resetArrowsTool");
        console.log("resetArrowsTool:", resetArrowsTool);
        resetArrowsTool?.addEventListener("click", () => this.resetArrows());
        
        const restandAllTool = document.getElementById("restandAllTool");
        console.log("restandAllTool:", restandAllTool);
        restandAllTool?.addEventListener("click", () => this.restandAllCards());
        
        const addNoteTool = document.getElementById("addNoteTool");
        console.log("addNoteTool:", addNoteTool);
        addNoteTool?.addEventListener("click", () => this.toggleNoteMode());
        
        const clearNotesTool = document.getElementById("clearNotesTool");
        console.log("clearNotesTool:", clearNotesTool);
        clearNotesTool?.addEventListener("click", () => this.clearAllNotes());
        
        const undoTool = document.getElementById("undoTool");
        console.log("undoTool:", undoTool);
        undoTool?.addEventListener("click", () => this.undo());

        // Life controls
        const lifeMinus1 = document.getElementById("lifeMinus1");
        console.log("lifeMinus1:", lifeMinus1);
        lifeMinus1?.addEventListener("click", () => this.adjustLife(-1));
        
        const lifePlus1 = document.getElementById("lifePlus1");
        console.log("lifePlus1:", lifePlus1);
        lifePlus1?.addEventListener("click", () => this.adjustLife(1));
        
        const lifeMinus5 = document.getElementById("lifeMinus5");
        console.log("lifeMinus5:", lifeMinus5);
        lifeMinus5?.addEventListener("click", () => this.adjustLife(-5));
        
        const lifePlus5 = document.getElementById("lifePlus5");
        console.log("lifePlus5:", lifePlus5);
        lifePlus5?.addEventListener("click", () => this.adjustLife(5));
        
        const lifeDisplay = document.getElementById("lifeDisplay");
        console.log("lifeDisplay:", lifeDisplay);
        lifeDisplay?.addEventListener("click", () => this.promptLife());

        // Turn control
        const nextTurnBtn = document.getElementById("nextTurnBtn");
        console.log("nextTurnBtn:", nextTurnBtn);
        nextTurnBtn?.addEventListener("click", () => this.nextTurn());
        
        console.log("Event listeners setup complete");
    },

    setupCardInteractions() {
        // Drag and drop - cards from hand to board (only visible selectable cards)
        document.addEventListener("dragstart", (e) => {
            const handCard = e.target.closest(".hand-card.selectable-card");
            if (handCard) {
                console.log("dragstart on:", handCard, "dataAttrs:", handCard.dataset);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("cardInstanceId", handCard.getAttribute("data-card-instance-id") || "");
                e.dataTransfer.setData("playerKey", handCard.getAttribute("data-player") || "");
                e.dataTransfer.setData("text/html", handCard.innerHTML);
                handCard.style.opacity = "0.5";
                handCard.style.cursor = "grabbing";
            }
        }, true); // Use capture phase

        document.addEventListener("dragend", (e) => {
            const handCard = e.target.closest(".hand-card.selectable-card");
            if (handCard) {
                handCard.style.opacity = "1";
                handCard.style.cursor = "grab";
                console.log("dragend");
            }
        }, true); // Use capture phase

        // Drop zones for hand cards
        const dropZones = document.querySelectorAll(".character-area, .stage-area, .don-area, .trash-area");
        dropZones.forEach(zone => {
            zone.addEventListener("dragover", (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                zone.style.background = "rgba(74, 144, 226, 0.5)";
                zone.style.borderRadius = "4px";
            }, false);

            zone.addEventListener("dragleave", (e) => {
                if (e.target === zone) {
                    zone.style.background = "";
                }
            }, false);

            zone.addEventListener("drop", (e) => {
                e.preventDefault();
                e.stopPropagation();
                zone.style.background = "";
                
                const cardInstanceId = e.dataTransfer.getData("cardInstanceId");
                const playerKey = e.dataTransfer.getData("playerKey");
                console.log("Drop detected, cardInstanceId:", cardInstanceId, "playerKey:", playerKey, "zone:", zone.id);
                
                if (cardInstanceId && playerKey) {
                    // Get the current player based on hand owner
                    const player = gameState[playerKey];
                    if (!player) return;
                    
                    // Find and remove card from hand
                    const cardIndex = player.hand.findIndex(c => c.instanceId === cardInstanceId);
                    if (cardIndex === -1) return;
                    
                    const card = player.hand[cardIndex];
                    player.hand.splice(cardIndex, 1);
                    
                    // Re-render hand to remove the card from display
                    window.renderHands?.();
                    
                    // Add to appropriate zone based on zone ID
                    if (zone.id === `${playerKey}StageArea`) {
                        player.stage = card; // Stage is single card
                        window.renderStages?.();
                    } else if (zone.id === `${playerKey}TrashArea`) {
                        if (!player.trash) player.trash = [];
                        player.trash.push(card);
                        window.renderTrash?.();
                    } else if (zone.id === `${playerKey}DonArea`) {
                        // Don area is for DON cards, not character cards - skip
                        player.hand.push(card); // Put it back
                        window.renderHands?.();
                        return;
                    }
                    
                    console.log("Card removed from hand and moved to zone");
                }
            }, false);
        });

        // Double-tap to rest/untap cards (board cards)
        document.addEventListener("dblclick", (e) => {
            // Allow resting any board card (leader, character, etc)
            const boardCard = e.target.closest(".board-leader-card, .board-character-card, .character-card");
            if (boardCard) {
                boardCard.classList.toggle("board-card-rested");
                console.log("Card rested toggled");
            }
        });
        
        // Prevent text selection on hand cards without blocking drag
        document.addEventListener("selectstart", (e) => {
            const handCard = e.target.closest(".hand-card");
            if (handCard) {
                e.preventDefault();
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
        // Switch to the other player
        const nextPlayer = this.state.currentPlayer === "player1" ? gameState.player2 : gameState.player1;
        
        // Start the next player's turn (which gives them DON)
        window.startPlayerTurn?.(nextPlayer);
        
        // Update sidebar state
        this.state.currentPlayer = nextPlayer === gameState.player1 ? "player1" : "player2";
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

// Initialize immediately and also on DOMContentLoaded as backup
function initManualPlay() {
    console.log("manualPlay init called");
    manualPlay.init();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initManualPlay);
} else {
    // DOM already loaded
    setTimeout(initManualPlay, 100);
}
