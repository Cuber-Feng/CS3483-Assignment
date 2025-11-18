let img;
let imgW = 640;
let imgH = 480;
let opacity = 0.3;
let videoX;
let videoY;

let video;

let handPose, detections = [];
let options = { maxHands: 1, flipped: false };

let mode = "none"; // "none" | "view" | "freehand drawing" | "circle drawing"
let gBlur;

let currentStroke = [];
let circles = [];

function preload() {
    img = loadImage('./image.jpg');
    handPose = ml5.handPose(options);
}

function setup() {
    img.resize(imgW, imgH);
    const canvasW = imgW * 2;
    const canvasH = imgH + 40;
    createCanvas(canvasW, canvasH);

    video = createCapture(VIDEO);
    video.size(imgW, imgH);
    video.hide();
    handPose.detectStart(video, gotResults);

    // prepare blurred buffer
    gBlur = createGraphics(imgW, imgH);
    gBlur.image(img, 0, 0);
    gBlur.filter(BLUR, 7);
}

function gotResults(results) { detections = results; }

function draw() {
    background("#FFECC0");

    const imgX = 0;
    const imgY = 0;

    // image display
    if (mode == "view") {
        // draw blurred image with clear rectangle
        image(gBlur, imgX, imgY);
        drawClearRect();
    } else {
        image(img, imgX, imgY);
    }

    // video display mirrored
    videoX = imgX + imgW;
    videoY = imgY;
    push();
    translate(videoX + imgW, videoY);
    scale(-1, 1);
    image(video, 0, 0, imgW, imgH);
    pop();

    // labels
    noStroke();
    fill(0);
    textSize(20);
    textAlign(LEFT, TOP);
    text('Image', imgX + 300, imgY + imgH + 10);
    text('Camera', videoX + 300, videoY + imgH + 10);

    // draw keypoints
    if (detections) {
        if (detections.length > 0)
            drawKeypoints(detections);

    }
    if (mode == "freehand drawing") {
        if (detections) {
            addFreehandPoint(detections);
        }
        freehandDrawing();
    }
    if (mode == "circle drawing") {
        if (detections) {
            addCircle(detections);
        }
        drawCircles();
    }
}

function drawKeypoints(detections) {
    stroke("#FFFFFF");
    for (let i = 0; i < detections.length; i++) {
        let detection = detections[i];

        // draw only the index fingertip (index 8)
        fill(255, 0, 0);

        let keypoint = detection.keypoints[8];
        circle(imgW + videoX - keypoint.x, videoY + keypoint.y, 10);
        circle(imgW - keypoint.x, keypoint.y, 10);
    }

}

function keyPressed() {
    if (key === "v" || key === "V") {
        mode = "view";
        document.getElementById("mode").innerText = "Mode: View Image";
        clearAllEffects();
    }

    if (key === "e" || key === "E") {
        mode = "none";
        document.getElementById("mode").innerText = "Mode: None";
        clearAllEffects();
    }

    if (key === "f" || key === "F") {
        mode = "freehand drawing";
        document.getElementById("mode").innerText = "Mode: Freehand Drawing";
        clearAllEffects();
    }

    if (key === "c" || key === "C") {
        mode = "circle drawing";
        document.getElementById("mode").innerText = "Mode: Circle Drawing";
        clearAllEffects();
    }

}

function videoToImage(x, y) {
    return {
        x: constrain(x, 0, imgW),
        y: constrain(y, 0, imgH)
    };
}

function drawClearRect() {
    if (detections.length > 0) {
        const pt = detections[0].keypoints[8];
        idx = { x: imgW - pt.x, y: pt.y };
    }
    else {
        idx = null;
    }
    if (idx) {
        const p = videoToImage(idx.x, idx.y);

        const rw = 160;
        const rh = 120;

        const rx = constrain(p.x - rw / 2, 0, imgW - rw);
        const ry = constrain(p.y - rh / 2, 0, imgH - rh);

        // copy original image region onto blurred image
        copy(img, rx, ry, rw, rh, rx, ry, rw, rh);

        // draw rectangle border
        noFill();
        stroke(255, 0, 0);
        rect(rx, ry, rw, rh);
    }
}

function freehandDrawing() {
    beginShape();
    noFill();
    stroke(0, 255, 255);
    strokeWeight(3);
    for (let pt of currentStroke) {
        vertex(pt.x, pt.y);
    }
    endShape();
}

function addFreehandPoint(detections) {
    if (detections.length > 0) {
        let keypoint = detections[0].index_finger_tip;
        currentStroke.push({ x: imgW - keypoint.x, y: keypoint.y });
        // console.log(detections[0]);
    }
}

function clearAllEffects() {
    currentStroke = [];
    circles = [];
}

function addCircle(detections) {
    if (detections.length > 0) {
        let indexTip = detections[0].index_finger_tip;
        let thumbTip = detections[0].thumb_tip;
        let x = imgW - indexTip.x;
        let y = indexTip.y;
        let r = dist(indexTip.x, indexTip.y, thumbTip.x, thumbTip.y);
        let color = img.get(indexTip.x, indexTip.y);
        // console.log(color);
        circles.push({ x: x, y: y, r: r, color: color });
    }
}

function drawCircles() {
    noStroke();
    for (let c of circles) {
        fill(c.color[0], c.color[1], c.color[2], opacity*255);
        circle(c.x, c.y, c.r * 2);
    }
}