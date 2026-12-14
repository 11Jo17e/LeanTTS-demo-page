const samples = window.LEANTTS_SAMPLES;
const list = document.querySelector("#sample-list");
const comparison = document.querySelector("#comparison");
const featured = document.querySelector("#featured-comparison");
const languageButtons = document.querySelectorAll("[data-lang]");
const trackLabels = [
  ["reference", "Voice reference"],
  ["base8", "LeanTTS · 8 steps"],
  ["dmd4", "LeanTTS · 4 steps (DMD)"],
];
let playing;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function stop() {
  playing?.pause();
  playing = undefined;
}

function makeTrack(sample, key, label) {
  const track = element("div", `track track-${key}`);
  const audio = element("audio");
  audio.controls = true;
  audio.preload = "none";
  audio.src = sample.audio[key];
  audio.setAttribute("aria-label", label);
  audio.addEventListener("play", () => {
    if (playing !== audio) stop();
    playing = audio;
  });
  audio.addEventListener("error", () => {
    if (!track.querySelector(".track-error")) {
      track.append(element("p", "track-error", "This audio could not be loaded."));
    }
  });
  track.append(element("h4", "", label), audio);

  if (key === "reference") {
    const transcript = element("details");
    const reference = element("p", "", sample.referenceText);
    reference.lang = sample.language;
    transcript.append(element("summary", "", "Reference transcript"), reference);
    track.append(transcript);
  }
  return track;
}

function makeScores(sample) {
  const details = element("details", "evaluation");
  const errorLabel = sample.language === "en" ? "WER" : "CER";
  const scores = element("dl", "evaluation-scores");
  for (const [key, label] of trackLabels.slice(1)) {
    const {sim, errorPercent} = sample.scores[key];
    const result = element("div");
    result.append(
      element("dt", "", label),
      element("dd", "", `SIM ${sim.toFixed(3)} · ${errorLabel} ${errorPercent}%`),
    );
    scores.append(result);
  }
  const errorName = sample.language === "en" ? "word error rate" : "character error rate";
  details.append(
    element("summary", "", "Evaluation details"),
    scores,
    element("p", "", `SIM measures similarity to the reference voice. ${errorLabel} is the ${errorName}.`),
  );
  return details;
}

function renderSample(container, sample) {
  const target = element("div", "target");
  const text = element("p", "target-text", sample.targetText);
  text.lang = sample.language;
  target.append(element("h3", "target-label", "Target text"), text);

  const tracks = element("div", "tracks");
  for (const [key, label] of trackLabels) tracks.append(makeTrack(sample, key, label));
  container.replaceChildren(target, tracks, makeScores(sample));
}

function selectSample(sample, selectedButton) {
  if (playing && comparison.contains(playing)) stop();
  for (const button of list.children) {
    button.setAttribute("aria-pressed", String(button === selectedButton));
  }
  renderSample(comparison, sample);
}

function showLanguage(language) {
  for (const button of languageButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.lang === language));
  }
  const choices = samples.filter(sample => sample.language === language);
  const buttons = choices.map(sample => {
    const button = element("button", "sample-button", sample.targetText);
    button.type = "button";
    button.title = sample.targetText;
    button.lang = language;
    button.addEventListener("click", () => selectSample(sample, button));
    return button;
  });
  list.replaceChildren(...buttons);
  selectSample(choices[0], buttons[0]);
}

for (const button of languageButtons) {
  button.addEventListener("click", () => showLanguage(button.dataset.lang));
}
showLanguage("en");
document.querySelector("#browse-text").textContent = `Browse all ${samples.length} examples`;
document.querySelector("#studio").hidden = false;
renderSample(featured, samples.find(sample => sample.language === "en"));
featured.closest(".featured").hidden = false;
