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
        console.log("=== setupCardInteractions called ===");
        
        // Drag and drop - cards from hand to board (only visible selectable cards)
        document.addEventListener("dragstart", (e) => {
            console.log("DRAGSTART event fired on:", e.target);
            const handCard = e.target.closest(".hand-card.selectable-card");
            if (handCard) {
                console.log("✓ HAND CARD DRAG START:", handCard.getAttribute("data-card-instance-id"));
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("cardInstanceId", handCard.getAttribute("data-card-instance-id") || "");
                e.dataTransfer.setData("playerKey", handCard.getAttribute("data-player") || "");
                e.dataTransfer.setData("fromHand", "true");
                e.dataTransfer.setData("text/html", handCard.innerHTML);
                handCard.style.opacity = "0.5";
                handCard.style.cursor = "grabbing";
            }
        }, true); // Use capture phase

        document.addEventListener("dragend", (e) => {
            const handCard = e.target.closest(".hand-card.selectable-card");
            if (handCard) {
                console.log("✓ HAND CARD DRAG END");
                handCard.style.opacity = "1";
                handCard.style.cursor = "grab";
            }
        }, true); // Use capture phase

        // Drop zones - use event delegation on document
        document.addEventListener("dragover", (e) => {
            let zone = null;
            
            // Character slots are the actual drop targets
            const charSlot = e.target.closest(".character-slot");
            if (charSlot) {
                console.log("DRAGOVER character-slot");
                zone = charSlot.parentElement; // Get the character-area
            }
            
            // Or stage/trash areas
            if (!zone) {
                zone = e.target.closest(".stage-area, .trash-area");
                if (zone) console.log("DRAGOVER zone:", zone.className);
            }
            
            if (zone) {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                // OBVIOUS blue highlight
                zone.style.background = "#4a90e2";
                zone.style.border = "3px solid #2563eb";
                zone.style.boxShadow = "0 0 20px rgba(74, 144, 226, 0.8) inset";
                zone.style.borderRadius = "8px";
            }
        }, false);

        document.addEventListener("dragleave", (e) => {
            const zone = e.target.closest(".character-area, .stage-area, .trash-area");
            if (zone && e.target === zone) {
                console.log("DRAGLEAVE zone:", zone.className);
                zone.style.background = "";
                zone.style.border = "";
                zone.style.boxShadow = "";
            }
        }, false);

        document.addEventListener("drop", (e) => {
            console.log("DROP event fired on:", e.target);
            let zone = null;
            const charSlot = e.target.closest(".character-slot");
            if (charSlot) {
                console.log("DROP on character-slot");
                zone = charSlot.parentElement;
            }
            if (!zone) {
                zone = e.target.closest(".character-area, .stage-area, .trash-area");
                if (zone) console.log("DROP on zone:", zone.className);
            }
            if (!zone) {
                console.log("No zone found for drop");
                return;
            }
            
            e.preventDefault();
            e.stopPropagation();
            zone.style.background = "";
            zone.style.border = "";
            zone.style.boxShadow = "";
            
            const cardInstanceId = e.dataTransfer.getData("cardInstanceId");
            const playerKey = e.dataTransfer.getData("playerKey");
            const fromHand = e.dataTransfer.getData("fromHand") === "true";
            
            console.log("✓ DROP:", {cardInstanceId, playerKey, zone: zone.className, fromHand});
            
            if (!cardInstanceId || !playerKey) {
                console.log("✗ Missing data:", {cardInstanceId, playerKey});
                return;
            }
            
            const player = gameState[playerKey];
            if (!player) {
                console.log("✗ No player found for", playerKey);
                return;
            }
            
            let card = null;
            
            if (fromHand) {
                // Find and remove from hand
                const cardIndex = player.hand.findIndex(c => c.instanceId === cardInstanceId);
                if (cardIndex === -1) {
                    console.log("✗ Card not found in hand");
                    return;
                }
                card = player.hand[cardIndex];
                player.hand.splice(cardIndex, 1);
                console.log("✓ Found card in hand:", card.name);
            } else {
                // Find from board and remove
                console.log("Looking for card on board...");
                for (let i = 0; i < player.characters.length; i++) {
                    if (player.characters[i]?.instanceId === cardInstanceId) {
                        card = player.characters[i];
                        console.log("✓ Found in character slot", i);
                        player.characters[i] = null;
                        break;
                    }
                }
                if (!card && player.stage?.instanceId === cardInstanceId) {
                    card = player.stage;
                    console.log("✓ Found in stage");
                    player.stage = null;
                }
                if (!card && player.trash) {
                    const idx = player.trash.findIndex(c => c.instanceId === cardInstanceId);
                    if (idx !== -1) {
                        card = player.trash[idx];
                        console.log("✓ Found in trash at index", idx);
                        player.trash.splice(idx, 1);
                    }
                }
            }
            
            if (!card) {
                console.log("✗ Card not found anywhere");
                return;
            }
            
            // Add to zone
            if (zone.classList.contains("character-area") || zone.closest(".character-area")) {
                // Ensure characters array is initialized and has 5 slots
                if (!player.characters) player.characters = [];
                while (player.characters.length < 5) player.characters.push(null);
                
                const slotIndex = player.characters.findIndex(c => c === null || !c);
                if (slotIndex === -1) {
                    console.log("✗ No empty character slots (all 5 filled)");
                    if (fromHand) player.hand.push(card);
                    window.renderHands?.();
                    return;
                }
                console.log("✓ Adding to character slot", slotIndex, "out of 5");
                player.characters[slotIndex] = card;
                window.renderCharacters?.();
            } else if (zone.classList.contains("stage-area")) {
                console.log("✓ Adding to stage");
                player.stage = card;
                window.renderStages?.();
            } else if (zone.classList.contains("trash-area")) {
                console.log("✓ Adding to trash");
                if (!player.trash) player.trash = [];
                player.trash.push(card);
                window.renderTrash?.();
            }
            
            if (fromHand) {
                window.renderHands?.();
            } else {
                window.renderCharacters?.();
            }
            
            console.log("✓ Drop completed successfully");
        }, false);

        // Drag board cards back to other zones/hand
        document.addEventListener("dragstart", (e) => {
            // Only process if hand card handler didn't already handle it
            const handCard = e.target.closest(".hand-card.selectable-card");
            if (handCard) return; // Let hand card handler take it
            
            const boardCard = e.target.closest(".board-card-img");
            console.log("BOARD CARD DRAGSTART check:", boardCard ? "found" : "not found");
            
            if (boardCard) {
                const slot = boardCard.closest(".character-slot");
                const stageArea = boardCard.closest(".stage-area");
                const trashArea = boardCard.closest(".trash-area");
                
                console.log("Board card locations:", {slot: !!slot, stage: !!stageArea, trash: !!trashArea});
                
                if (slot || stageArea || trashArea) {
                    const playerKey = boardCard.getAttribute("data-player");
                    const player = gameState[playerKey];
                    console.log("Board card playerKey:", playerKey, "player exists:", !!player);
                    if (!player) return;
                    
                    let card = null;
                    if (slot) {
                        const slotIndex = parseInt(slot.getAttribute("data-slot"));
                        card = player.characters[slotIndex];
                        console.log("✓ BOARD CARD DRAG from character slot", slotIndex, "card:", card?.name);
                    } else if (stageArea) {
                        card = player.stage;
                        console.log("✓ BOARD CARD DRAG from stage, card:", card?.name);
                    } else if (trashArea) {
                        card = player.trash?.[0];
                        console.log("✓ BOARD CARD DRAG from trash, card:", card?.name);
                    }
                    
                    if (card) {
                        console.log("✓ Setting drag data for board card");
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("cardInstanceId", card.instanceId);
                        e.dataTransfer.setData("playerKey", playerKey);
                        e.dataTransfer.setData("fromHand", "false");
                        boardCard.style.opacity = "0.5";
                    } else {
                        console.log("✗ Card not found in zone");
                    }
                }
            }
        }, true);
        
        document.addEventListener("dragend", (e) => {
            const boardCard = e.target.closest(".board-card-img");
            if (boardCard) {
                boardCard.style.opacity = "1";
            }
        }, true);

        // Hand area drop for board cards - SIMPLIFIED
        document.addEventListener("dragover", (e) => {
            const handContainer = e.target.closest(".hand");
            if (handContainer) {
                // Allow all dragover on hand - check fromHand during drop instead
                console.log("DRAGOVER hand");
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                // OBVIOUS blue highlight for hand
                handContainer.style.background = "#4a90e2";
                handContainer.style.border = "3px solid #2563eb";
                handContainer.style.boxShadow = "0 0 20px rgba(74, 144, 226, 0.8) inset";
                handContainer.style.borderRadius = "8px";
            }
        }, false);
        
        document.addEventListener("dragleave", (e) => {
            const handContainer = e.target.closest(".hand");
            if (handContainer && e.target === handContainer) {
                console.log("DRAGLEAVE hand");
                handContainer.style.background = "";
                handContainer.style.border = "";
                handContainer.style.boxShadow = "";
            }
        }, false);
        
        document.addEventListener("drop", (e) => {
            const handContainer = e.target.closest(".hand");
            if (!handContainer) {
                console.log("DROP: Not over hand");
                return;
            }
            
            const fromHand = e.dataTransfer.getData("fromHand");
            console.log("DROP on hand, fromHand:", fromHand);
            
            // Only allow drops from board (fromHand === "false")
            if (fromHand !== "false") {
                console.log("✗ Ignoring hand-to-hand drop");
                return;
            }
            
            e.preventDefault();
            e.stopPropagation();
            handContainer.style.background = "";
            handContainer.style.border = "";
            handContainer.style.boxShadow = "";
            
            const cardInstanceId = e.dataTransfer.getData("cardInstanceId");
            const playerKey = e.dataTransfer.getData("playerKey");
            
            console.log("✓ DROP TO HAND:", {cardInstanceId, playerKey});
            
            if (!cardInstanceId || !playerKey) {
                console.log("✗ Missing card/player data");
                return;
            }
            
            const player = gameState[playerKey];
            if (!player) {
                console.log("✗ Player not found");
                return;
            }
            
            let card = null;
            
            // Check character slots
            for (let i = 0; i < player.characters.length; i++) {
                if (player.characters[i]?.instanceId === cardInstanceId) {
                    card = player.characters[i];
                    player.characters[i] = null;
                    console.log("✓ Removed from character slot", i);
                    break;
                }
            }
            
            // Check stage
            if (!card && player.stage?.instanceId === cardInstanceId) {
                card = player.stage;
                player.stage = null;
                console.log("✓ Removed from stage");
            }
            
            // Check trash
            if (!card && player.trash) {
                const idx = player.trash.findIndex(c => c.instanceId === cardInstanceId);
                if (idx !== -1) {
                    card = player.trash[idx];
                    player.trash.splice(idx, 1);
                    console.log("✓ Removed from trash at index", idx);
                }
            }
            
            if (!card) {
                console.log("✗ Card not found in any zone");
                return;
            }
            
            player.hand.push(card);
            console.log("✓ Added to hand, hand length:", player.hand.length);
            
            window.renderHands?.();
            window.renderCharacters?.();
            window.renderStages?.();
            window.renderTrash?.();
            console.log("✓ Card returned to hand - renders called");
        }, false);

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
