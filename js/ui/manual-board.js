// Manual Board Renderer - Creates draggable zones for manual gameplay

const manualBoardRenderer = {
    
    renderGameBoard(gameState) {
        const gameBoard = document.getElementById("gameBoard");
        if (!gameBoard) return;

        gameBoard.classList.add("manual-board");
        gameBoard.innerHTML = this.createBoardHTML();
        
        // Initialize manual gameplay system
        if (manualGameplay) {
            manualGameplay.init();
        }
        
        // Setup drag/drop on all zones
        this.setupZoneDragDrop();
        
        // Render initial cards if game is active
        if (gameState) {
            this.renderCards(gameState);
        }
    },

    createBoardHTML() {
        return `
            <!-- Opponent Section -->
            <div class="zone-opponent-life drop-zone" data-zone="opponent-life">
                <h4>Opponent Life</h4>
                <div class="opponent-life-cards" id="opponentLifeCards"></div>
            </div>

            <!-- Opponent Stage & Characters -->
            <div class="zone-opponent-stage drop-zone" data-zone="opponent-stage">
                <h4>🏛️ Stage</h4>
                <div id="opponentStageCards"></div>
            </div>

            <div class="zone-opponent-characters drop-zone" data-zone="opponent-characters">
                <h4>👥 Characters</h4>
                <div id="opponentCharacterCards"></div>
            </div>

            <!-- Board Divider -->
            <div class="board-divider"></div>

            <!-- Player Stage & Characters -->
            <div class="zone-player-characters drop-zone" data-zone="player-characters">
                <h4>👥 Your Characters</h4>
                <div id="playerCharacterCards"></div>
            </div>

            <div class="zone-player-stage drop-zone" data-zone="player-stage">
                <h4>🏛️ Stage</h4>
                <div id="playerStageCards"></div>
            </div>

            <!-- Player Resources Row -->
            <div class="player-resources">
                <!-- Don Field -->
                <div class="zone-don-field drop-zone" data-zone="don-field" style="grid-column: 1 / 3;">
                    <h4>💛 Attached DON!!</h4>
                    <div class="don-cards-container" id="playerDonCards"></div>
                </div>

                <!-- Trash -->
                <div class="zone-trash drop-zone" data-zone="trash">
                    <h4>🗑️ Trash</h4>
                    <div class="trash-counter" id="trashCounter">0</div>
                </div>

                <!-- Deck -->
                <div class="zone-deck drop-zone" data-zone="deck">
                    <h4>📚 Deck</h4>
                    <div class="deck-counter" id="deckCounter">50</div>
                </div>
            </div>

            <!-- Hand -->
            <div class="zone-hand drop-zone" data-zone="hand" style="grid-column: 1 / 3;">
                <h4>🖐️ Hand</h4>
                <div id="handCards"></div>
            </div>

            <!-- Deck & Trash Row (alternative layout) -->
            <div class="deck-trash-row" style="display: none;">
                <div class="zone-deck drop-zone" data-zone="deck-alt">
                    <h4>📚 Deck</h4>
                    <div class="deck-counter">50</div>
                </div>
                <div class="zone-trash drop-zone" data-zone="trash-alt">
                    <h4>🗑️ Trash</h4>
                    <div class="trash-counter">0</div>
                </div>
            </div>
        `;
    },

    setupZoneDragDrop() {
        const zones = document.querySelectorAll(".drop-zone");
        
        zones.forEach(zone => {
            zone.addEventListener("dragover", (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                zone.classList.add("drag-over");
            });

            zone.addEventListener("dragleave", (e) => {
                if (e.target === zone) {
                    zone.classList.remove("drag-over");
                }
            });

            zone.addEventListener("drop", (e) => {
                e.preventDefault();
                zone.classList.remove("drag-over");
                
                const cardData = e.dataTransfer.getData("text/carddata");
                const zoneName = zone.dataset.zone;
                
                if (cardData && zoneName) {
                    try {
                        const card = JSON.parse(cardData);
                        this.moveCardToZone(card, zoneName);
                        manualGameplay.logAction(`Moved card to ${zoneName}`);
                    } catch (err) {
                        console.error("Failed to parse card data:", err);
                    }
                }
            });
        });
    },

    renderCards(gameState) {
        // This will be populated by the game state
        // For now, show placeholder cards in hand
        const handCards = document.getElementById("handCards");
        if (handCards && gameState.hand) {
            handCards.innerHTML = gameState.hand
                .map(card => this.createCardElement(card, "hand"))
                .join("");
        }
    },

    createCardElement(card, zone = "hand") {
        const cardId = card.id || card.cardNumber;
        const isRested = manualGameplay.state.restState[cardId] ? " rested" : "";
        const note = manualGameplay.state.notes[cardId];
        const noteClass = note?.startsWith("-") ? "negative" : note?.startsWith("+") ? "positive" : "neutral";
        const noteHTML = note ? `<div class="card-note ${noteClass}">${note}</div>` : "";

        return `
            <div class="zone-card${isRested}" 
                 id="${cardId}" 
                 data-card-id="${cardId}"
                 data-zone="${zone}"
                 draggable="true">
                ${card.image ? `<img src="${card.image}" alt="${card.name}">` : `<div>${card.name}</div>`}
                ${noteHTML}
            </div>
        `;
    },

    moveCardToZone(card, targetZone) {
        const cardElement = document.getElementById(card.id || card.cardNumber);
        if (!cardElement) return;

        const container = this.getZoneContainer(targetZone);
        if (container) {
            container.appendChild(cardElement);
            cardElement.dataset.zone = targetZone;
        }
    },

    getZoneContainer(zoneName) {
        switch (zoneName) {
            case "hand":
                return document.getElementById("handCards");
            case "player-characters":
                return document.getElementById("playerCharacterCards");
            case "player-stage":
                return document.getElementById("playerStageCards");
            case "don-field":
                return document.getElementById("playerDonCards");
            case "trash":
                return document.getElementById("trashCards");
            case "deck":
                return document.getElementById("deckCards");
            case "opponent-characters":
                return document.getElementById("opponentCharacterCards");
            case "opponent-stage":
                return document.getElementById("opponentStageCards");
            case "opponent-life":
                return document.getElementById("opponentLifeCards");
            default:
                return null;
        }
    },

    updateDeckCounter(count) {
        const counter = document.getElementById("deckCounter");
        if (counter) counter.textContent = count;
    },

    updateTrashCounter(count) {
        const counter = document.getElementById("trashCounter");
        if (counter) counter.textContent = count;
    }
};

// Export for use
window.manualBoardRenderer = manualBoardRenderer;
