// ==================== GLOBALNE ZMIENNE ====================
let map = L.map('map').setView([53.430127, 14.564802], 18);
L.tileLayer.provider('Esri.WorldImagery').addTo(map);

let marker = L.marker([53.430127, 14.564802]).addTo(map);
marker.bindPopup("<strong>Hello!</strong><br>This is a popup.");

let puzzlePieces = [];
let correctPositions = 0;
let failedAttempts = 0;
const TOTAL_PIECES = 16;

// ==================== POWIADOMIENIA ====================
document.getElementById("requestNotifications").addEventListener("click", () => {
    if ("Notification" in window) {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                alert("Powiadomienia włączone!");
            } else {
                alert("Powiadomienia zostały odrzucone.");
            }
        });
    }
});

// ==================== GEOLOKALIZACJA ====================
document.getElementById("getLocation").addEventListener("click", () => {
    if (!navigator.geolocation) {
        alert("Twoja przeglądarka nie wspiera geolokalizacji.");
        return;
    }

    // 🔹 Najpierw pytanie o zgodę
    navigator.permissions.query({ name: "geolocation" }).then(result => {
        if (result.state === "denied") {
            alert("Musisz zezwolić na dostęp do lokalizacji.");
            return;
        }

        navigator.geolocation.getCurrentPosition(pos => {
            let lat = pos.coords.latitude;
            let lon = pos.coords.longitude;

            document.getElementById("positionInfo")?.remove();
            const info = document.createElement("div");
            info.id = "positionInfo";
            info.innerHTML = `
                <strong>Szerokość:</strong> ${lat.toFixed(5)}<br>
                <strong>Długość:</strong> ${lon.toFixed(5)}
            `;
            document.body.insertBefore(info, document.getElementById("map").nextSibling);

            map.setView([lat, lon], 18);
            marker.setLatLng([lat, lon]);
        }, err => {
            console.error(err);
            alert("Nie udało się pobrać lokalizacji.");
        });
    });
});

// ==================== TWORZENIE PUZZLI ====================
document.getElementById("saveButton").addEventListener("click", () => {
    leafletImage(map, (err, canvas) => {
        if (err) {
            console.error(err);
            return;
        }

        let rasterMap = document.getElementById("rasterMap");
        rasterMap.width = 800;
        rasterMap.height = 400;
        rasterMap.style.display = "block";

        let ctx = rasterMap.getContext("2d");
        ctx.clearRect(0, 0, rasterMap.width, rasterMap.height);
        ctx.drawImage(canvas, 0, 0, 800, 400);

        createPuzzle(rasterMap);
    });
});

function createPuzzle(canvas) {
    const piecesArea = document.getElementById("piecesArea");
    const puzzleContainer = document.getElementById("puzzleContainer");

    piecesArea.innerHTML = "<h3>Kawałki układanki</h3>";
    puzzleContainer.innerHTML = "";
    puzzlePieces = [];
    correctPositions = 0;
    failedAttempts = 0;
    updateStatus();

    const pieceWidth = 200;
    const pieceHeight = 100;

    // Tworzenie slotów
    for (let i = 0; i < TOTAL_PIECES; i++) {
        const slot = document.createElement("div");
        slot.className = "puzzle-slot";
        slot.dataset.index = i;
        slot.addEventListener("dragover", handleDragOver);
        slot.addEventListener("dragleave", handleDragLeave);
        slot.addEventListener("drop", handleDrop);
        puzzleContainer.appendChild(slot);
    }

    // Tworzenie kawałków
    for (let i = 0; i < TOTAL_PIECES; i++) {
        const pieceCanvas = document.createElement("canvas");
        pieceCanvas.width = pieceWidth;
        pieceCanvas.height = pieceHeight;
        pieceCanvas.className = "puzzle-piece";
        pieceCanvas.draggable = true;
        pieceCanvas.dataset.index = i;
        pieceCanvas.id = `piece-${i}`;

        const ctx = pieceCanvas.getContext("2d");
        const row = Math.floor(i / 4);
        const col = i % 4;

        ctx.drawImage(
            canvas,
            col * pieceWidth, row * pieceHeight, pieceWidth, pieceHeight,
            0, 0, pieceWidth, pieceHeight
        );

        pieceCanvas.addEventListener("dragstart", handleDragStart);
        puzzlePieces.push(pieceCanvas);
    }

    shufflePieces();
}

// ==================== MIESZANIE ====================
function shufflePieces() {
    const piecesArea = document.getElementById("piecesArea");
    const shuffled = [...puzzlePieces];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    shuffled.forEach(p => piecesArea.appendChild(p));
}

// ==================== DRAG & DROP ====================
function handleDragStart(e) {
    e.dataTransfer.setData("text/plain", e.target.id);
    e.target.style.opacity = "0.4";
}

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add("highlight");
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove("highlight");
}

function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove("highlight");

    const id = e.dataTransfer.getData("text/plain");
    const piece = document.getElementById(id);

    const targetIndex = parseInt(e.currentTarget.dataset.index);
    const pieceIndex = parseInt(piece.dataset.index);

    piece.style.opacity = "1";

    if (targetIndex === pieceIndex) {
        e.currentTarget.innerHTML = "";
        e.currentTarget.appendChild(piece);
        correctPositions++;
        updateStatus();
        checkPuzzleComplete();
    } else {
        failedAttempts++;
        updateStatus();
        piece.animate([{ transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(0)" }], { duration: 200 });
    }
}

// ==================== STATUS ====================
function updateStatus() {
    const statusBar = document.getElementById("statusBar");
    if (correctPositions === TOTAL_PIECES) {
        statusBar.textContent = "🎉 Gratulacje, udało ci się!";
    } else {
        const remaining = TOTAL_PIECES - correctPositions;
        statusBar.textContent = `Ułożone elementy: ${correctPositions}/${TOTAL_PIECES} | Pozostało: ${remaining} | Pomyłki: ${failedAttempts}`;
    }
}

// ==================== SPRAWDZENIE UKOŃCZENIA ====================
function checkPuzzleComplete() {
    if (correctPositions === TOTAL_PIECES) {
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification("Puzzle Game", {
                body: "Gratulacje! Ułożyłeś całą układankę!",
                icon: "/favicon.ico"
            });
        } else {
            alert("Gratulacje! Ułożyłeś całą układankę!\n(Włącz powiadomienia, aby otrzymywać komunikaty w przyszłości)");
        }
        updateStatus();
    }
}
