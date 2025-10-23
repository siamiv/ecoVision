// URL del modelo de Teachable Machine
const URL = "https://teachablemachine.withgoogle.com/models/LEtWDmje0/";

let model, webcam, labelContainer, maxPredictions;
let isModelLoaded = false;
let score = 0;
let streak = 0;

// Elementos del DOM
const startBtn = document.getElementById('start-btn');
const captureBtn = document.getElementById('capture-btn');
const scoreElement = document.getElementById('score');
const streakElement = document.getElementById('streak');
const celebration = document.getElementById('celebration');

// Mapeo de clases a contenedores de reciclaje
const classMapping = {
    'carton': 'carton-bin',
    'plastico': 'plastic-bin', 
    'hierro': 'metal-bin'
};

// Sonidos de celebración (usando Web Audio API)
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSuccessSound() {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
    oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
    oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

// Inicializar la aplicación
async function init() {
    try {
        startBtn.textContent = '🔄 Cargando modelo...';
        startBtn.disabled = true;
        
        const modelURL = URL + "model.json";
        const metadataURL = URL + "metadata.json";

        // Cargar el modelo
        model = await tmImage.load(modelURL, metadataURL);
        maxPredictions = model.getTotalClasses();
        isModelLoaded = true;
        
        console.log('Modelo cargado exitosamente');
        console.log('Clases disponibles:', maxPredictions);
        
        startBtn.textContent = '📷 ¡Empezar a Jugar!';
        startBtn.disabled = false;
        
        // Configurar el contenedor de etiquetas
        labelContainer = document.getElementById("label-container");
        
    } catch (error) {
        console.error('Error al cargar el modelo:', error);
        startBtn.textContent = '❌ Error al cargar';
        showError('No se pudo cargar el modelo. Verifica tu conexión a internet.');
    }
}

// Inicializar la cámara web
async function startWebcam() {
    try {
        if (!isModelLoaded) {
            showError('El modelo aún no está cargado. Espera un momento.');
            return;
        }

        startBtn.textContent = '🔄 Iniciando cámara...';
        startBtn.disabled = true;

        // Configuración de la cámara
        const flip = true;
        webcam = new tmImage.Webcam(320, 320, flip);
        await webcam.setup();
        await webcam.play();
        
        // Agregar la cámara al DOM
        const webcamContainer = document.getElementById("webcam-container");
        webcamContainer.innerHTML = '';
        webcamContainer.appendChild(webcam.canvas);
        
        // Habilitar el botón de captura
        captureBtn.disabled = false;
        startBtn.textContent = '✅ Cámara activa';
        
        console.log('Cámara iniciada exitosamente');
        
    } catch (error) {
        console.error('Error al iniciar la cámara:', error);
        startBtn.textContent = '📷 ¡Empezar a Jugar!';
        startBtn.disabled = false;
        showError('No se pudo acceder a la cámara. Asegúrate de dar permisos.');
    }
}

// Realizar predicción
async function predict() {
    if (!webcam || !model) {
        showError('La cámara o el modelo no están listos.');
        return;
    }

    try {
        captureBtn.textContent = '🔄 Analizando...';
        captureBtn.disabled = true;

        // Actualizar la cámara y hacer predicción
        webcam.update();
        const prediction = await model.predict(webcam.canvas);
        
        // Mostrar resultados
        displayPredictions(prediction);
        
        // Encontrar la predicción con mayor confianza
        const topPrediction = prediction.reduce((prev, current) => 
            (prev.probability > current.probability) ? prev : current
        );
        
        // Si la confianza es alta, mostrar celebración
        if (topPrediction.probability > 0.7) {
            showCelebration(topPrediction.className);
            updateScore();
            highlightBin(topPrediction.className);
        }
        
        captureBtn.textContent = '📸 ¡Clasificar!';
        captureBtn.disabled = false;
        
    } catch (error) {
        console.error('Error en la predicción:', error);
        captureBtn.textContent = '📸 ¡Clasificar!';
        captureBtn.disabled = false;
        showError('Error al analizar la imagen.');
    }
}

// Mostrar las predicciones
function displayPredictions(predictions) {
    labelContainer.innerHTML = '';
    
    // Ordenar predicciones por probabilidad
    const sortedPredictions = predictions.sort((a, b) => b.probability - a.probability);
    
    sortedPredictions.forEach((prediction, index) => {
        const probability = (prediction.probability * 100).toFixed(1);
        const isWinner = index === 0 && prediction.probability > 0.5;
        
        const predictionDiv = document.createElement('div');
        predictionDiv.className = `prediction-item ${isWinner ? 'winner' : ''}`;
        
        predictionDiv.innerHTML = `
            <div class="prediction-label">${getSpanishClassName(prediction.className)}</div>
            <div class="prediction-bar">
                <div class="prediction-fill" style="width: ${probability}%"></div>
            </div>
            <div class="prediction-percentage">${probability}%</div>
        `;
        
        labelContainer.appendChild(predictionDiv);
    });
}

// Convertir nombres de clase a español
function getSpanishClassName(className) {
    const translations = {
        'carton': '📦 Cartón',
        'plastico': '🥤 Plástico',
        'hierro': '🥫 Hierro'
    };
    return translations[className.toLowerCase()] || className;
}

// Resaltar el contenedor correspondiente
function highlightBin(className) {
    // Remover highlights anteriores
    document.querySelectorAll('.bin').forEach(bin => {
        bin.classList.remove('highlight');
    });
    
    // Agregar highlight al contenedor correcto
    const binClass = classMapping[className.toLowerCase()];
    if (binClass) {
        const bin = document.querySelector(`.${binClass}`);
        if (bin) {
            bin.classList.add('highlight');
            setTimeout(() => {
                bin.classList.remove('highlight');
            }, 2000);
        }
    }
}

// Mostrar celebración
function showCelebration(className) {
    const celebrationContent = celebration.querySelector('.celebration-content');
    const material = getSpanishClassName(className);
    
    celebrationContent.innerHTML = `
        <div class="celebration-emoji">🎉</div>
        <h2>¡Excelente!</h2>
        <p>¡Has identificado correctamente: ${material}!</p>
    `;
    
    celebration.classList.add('show');
    playSuccessSound();
    
    setTimeout(() => {
        celebration.classList.remove('show');
    }, 2000);
}

// Actualizar puntuación
function updateScore() {
    score += 10;
    streak += 1;
    
    scoreElement.textContent = score;
    streakElement.textContent = streak;
    
    // Animación de puntuación
    scoreElement.style.transform = 'scale(1.2)';
    setTimeout(() => {
        scoreElement.style.transform = 'scale(1)';
    }, 200);
}

// Mostrar errores
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff4444;
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        z-index: 1000;
        font-weight: bold;
    `;
    errorDiv.textContent = message;
    
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        document.body.removeChild(errorDiv);
    }, 5000);
}

// Carrusel de consejos
function startTipCarousel() {
    const tips = document.querySelectorAll('.tip');
    let currentTip = 0;
    
    setInterval(() => {
        tips[currentTip].classList.remove('active');
        currentTip = (currentTip + 1) % tips.length;
        tips[currentTip].classList.add('active');
    }, 4000);
}

// Event listeners
startBtn.addEventListener('click', startWebcam);
captureBtn.addEventListener('click', predict);

// Cerrar celebración al hacer clic
celebration.addEventListener('click', () => {
    celebration.classList.remove('show');
});

// Inicializar cuando se carga la página
window.addEventListener('load', () => {
    init();
    startTipCarousel();
});

// Manejar errores de cámara
window.addEventListener('error', (event) => {
    console.error('Error global:', event.error);
});

console.log('🌍 Clasificador de Reciclaje iniciado - ¡Listo para salvar el planeta!');