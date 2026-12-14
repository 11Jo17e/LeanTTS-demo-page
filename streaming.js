const timeline = document.querySelector(".timeline");
const statusLine = document.querySelector(".stream-status");
const toggle = document.querySelector("#stream-toggle");
const restart = document.querySelector("#stream-replay");
const playhead = timeline.querySelector(".timeline-playhead");

// RMS envelopes from the first three chunks of the featured 4-step WAV.
const contours = [
  [4, 4, 4, 3, 4, 4, 4, 5, 7, 7, 11, 13, 18, 18, 22, 11, 9, 11, 12, 16, 14, 15, 16, 10, 15, 14, 13, 12, 15, 22],
  [13, 19, 14, 7, 7, 13, 21, 21, 22, 15, 12, 11, 10, 8, 12, 13, 19, 20, 20, 11, 7, 9, 18, 17, 8, 3, 2, 13, 19, 19],
  [21, 16, 13, 12, 11, 22, 20, 6, 7, 7, 7, 14, 22, 21, 19, 20, 18, 9, 8, 8, 14, 15, 14, 11, 10, 18, 15, 6, 4, 2],
];
const phaseMessages = [
  "Generating chunk 1",
  "Playing chunk 1 · generating chunk 2",
  "Playing chunk 2 · generating chunk 3",
  "Playing chunk 3",
  "Playback complete",
];
const phaseDuration = 1250;
const duration = phaseDuration * (phaseMessages.length - 1);
const markers = [];
let frame;
let elapsed = 0;
let startedAt = 0;
let lastPhase = -1;

for (const [selector, offset] of [[".generation-track", 0], [".playback-track", 1]]) {
  const track = timeline.querySelector(selector);
  for (const [index, contour] of contours.entries()) {
    const marker = document.createElement("span");
    marker.className = "stream-chunk";
    marker.style.gridColumn = String(index + offset + 1);
    const label = document.createElement("span");
    label.className = "chunk-label";
    label.textContent = `Chunk ${index + 1}`;
    const waveform = document.createElement("span");
    waveform.className = "chunk-waveform";
    for (const peak of contour) {
      const bar = document.createElement("i");
      bar.style.height = `${peak * 4.5}%`;
      waveform.append(bar);
    }
    marker.append(label, waveform);
    track.append(marker);
    markers.push({ marker, phase: index + offset });
  }
}

function render(position) {
  const progress = position / phaseDuration;
  const phase = Math.floor(progress);
  playhead.style.left = `${100 * position / duration}%`;
  for (const {marker, phase: start} of markers) {
    const amount = Math.max(0, Math.min(progress - start, 1));
    marker.style.setProperty("--sweep", `${amount * 100}%`);
    marker.dataset.phase = phase < start ? "queued" : phase === start ? "active" : "done";
  }
  if (phase !== lastPhase) {
    statusLine.textContent = phaseMessages[phase];
    lastPhase = phase;
  }
}

function advance(now) {
  elapsed = Math.min(now - startedAt, duration);
  render(elapsed);
  if (elapsed < duration) {
    frame = requestAnimationFrame(advance);
  } else {
    frame = undefined;
    toggle.textContent = "Replay animation";
  }
}

function play() {
  startedAt = performance.now() - elapsed;
  playhead.hidden = false;
  toggle.textContent = "Pause";
  restart.hidden = false;
  render(elapsed);
  frame = requestAnimationFrame(advance);
}

toggle.addEventListener("click", () => {
  if (frame !== undefined) {
    cancelAnimationFrame(frame);
    frame = undefined;
    toggle.textContent = "Resume";
    return;
  }
  if (elapsed === duration) elapsed = 0;
  play();
});

restart.addEventListener("click", () => {
  if (frame !== undefined) cancelAnimationFrame(frame);
  elapsed = 0;
  play();
});

timeline.hidden = false;
toggle.hidden = false;
statusLine.textContent = "Play to see when each chunk enters the audio stream.";
statusLine.hidden = false;
