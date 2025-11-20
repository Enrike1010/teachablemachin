// ==========================
// Variables globales
// ==========================
let model1, poseModel, model2Recognizer;
let video1, video3;

// RUTAS
const URL1 = "./modelo1/";
const URL2 = "./modelo2/";
const URL3 = "./modelo3/";

// ==========================
// MODELO 1 (WEBCAM)
// ==========================
async function iniciarModelo1() {
    detenerVideo(video3);
    try {
        model1 = await tmImage.load(URL1 + "model.json", URL1 + "metadata.json");
        video1 = document.getElementById("webcam1");
        const cam = await navigator.mediaDevices.getUserMedia({ video: true });
        video1.srcObject = cam;
        video1.onloadeddata = loopModelo1;
    } catch (err) {
        alert("Error al iniciar Modelo 1: " + err);
        console.error(err);
    }
}

async function loopModelo1() {
    if (!model1 || !video1) return;
    const pred = await model1.predict(video1);
    const clase = pred[0].className;
    const prob = pred[0].probability;
    actualizarResultadoModelo1(clase, prob);
    requestAnimationFrame(loopModelo1);
}

function actualizarResultadoModelo1(clase, probabilidad) {
    const resultado = document.getElementById("resultado1");
    const barraInner = document.getElementById("barra-inner1");

    if (clase === "Jonathan") barraInner.style.backgroundColor = "#1976D2";
    else if (clase === "Luis") barraInner.style.backgroundColor = "#D32F2F";
    else barraInner.style.backgroundColor = "#888";

    resultado.innerText = `${clase} - ${Math.round(probabilidad * 100)}%`;
    barraInner.style.width = `${probabilidad*100}%`;
}

// ==========================
// MODELO 2 (MICRÓFONO EN TIEMPO REAL)
// ==========================
async function iniciarModelo2() {
    model2Recognizer = speechCommands.create(
        "BROWSER_FFT", undefined,
        URL2 + "model.json",
        URL2 + "metadata.json"
    );
    await model2Recognizer.ensureModelLoaded();
    console.log("Modelo 2 cargado y listo para escuchar");

    model2Recognizer.listen(result => {
        const scores = result.scores;
        const maxIndex = scores.indexOf(Math.max(...scores));
        const labels = ["Background Noise","UEFA Champions League","UEFA Europa League"];
        const detected = labels[maxIndex];

        const resultadoElem = document.getElementById("resultado2");
        if(detected === "Background Noise") resultadoElem.innerText = "🔇 Ruido de fondo";
        else if(detected === "UEFA Champions League") resultadoElem.innerText = "🏆 Himno de la Champions detectado";
        else if(detected === "UEFA Europa League") resultadoElem.innerText = "🏟️ Europa League detectada";
    }, { probabilityThreshold: 0.7 });
}

// Detener Modelo 2
function detenerModelo2() {
    if(model2Recognizer) model2Recognizer.stopListening();
}

// ==========================
// MODELO 3 (POSE)
// ==========================
async function iniciarModelo3() {
    detenerVideo(video1);
    try {
        await tf.setBackend('webgl');
        await tf.ready();

        poseModel = await tmPose.load(URL3 + "model.json", URL3 + "metadata.json");
        video3 = document.getElementById("webcam3");

        const cam = await navigator.mediaDevices.getUserMedia({ video: true });
        video3.srcObject = cam;

        video3.addEventListener("loadeddata", loopModelo3);
    } catch (err) {
        alert("Error al iniciar Modelo 3: " + err);
        console.error(err);
    }
}

async function loopModelo3() {
    if (!poseModel || !video3) return;

    const { pose, posenetOutput } = await poseModel.estimatePose(video3);
    const prediction = await poseModel.predict(posenetOutput);

    let maxProb = 0;
    let detectedPose = "";
    prediction.forEach(p => {
        if (p.probability > maxProb) {
            maxProb = p.probability;
            detectedPose = p.className;
        }
    });

    actualizarResultadoModelo3(detectedPose, maxProb);

    requestAnimationFrame(loopModelo3);
}

function actualizarResultadoModelo3(postura, probabilidad) {
    const resultado = document.getElementById("resultado3");
    const barraInner = document.getElementById("barra-inner3");

    resultado.innerText = `Postura: ${postura} - ${Math.round(probabilidad * 100)}%`;

    if (postura === "De Frente") barraInner.style.backgroundColor = "#1976D2";
    else if (postura === "De Lado") barraInner.style.backgroundColor = "#D32F2F";
    else if (postura === "Boca Arriba") barraInner.style.backgroundColor = "#FBC02D";
    else barraInner.style.backgroundColor = "#888";

    barraInner.style.width = `${probabilidad * 100}%`;
}

// ==========================
// Función para detener cualquier video
// ==========================
function detenerVideo(videoEl) {
    if (videoEl && videoEl.srcObject) {
        videoEl.srcObject.getTracks().forEach(track => track.stop());
        videoEl.srcObject = null;
    }
}
