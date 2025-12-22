let testBlocks = [];
let currentTestIndex = 0;

/* ---------- LOAD FILE LIST ---------- */
fetch("/list-files")
  .then(res => res.json())
  .then(files => {
    const tbody = document.getElementById("fileTableBody");
    tbody.innerHTML = "";

    files.forEach(file => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${file}</td>
        <td>
          <button class="btn blue" onclick="openVisualize('${file}')">
            Visualize
          </button>
        </td>
      `;
      tbody.appendChild(row);
    });
  });

/* ---------- OPEN FILE ---------- */
function openVisualize(filename) {
  fetch(`files/${filename}?t=${Date.now()}`, { cache: "no-store" })
    .then(res => res.text())
    .then(text => {
      splitTests(text);

      buildTestDropdown();
      loadTest(0);

      document.getElementById("dateLabel").innerText =
        "Date: " + formatDate(filename);

      document.getElementById("visualModal").style.display = "block";
    });
}

/* ---------- SPLIT TEST BLOCKS ---------- */
function splitTests(text) {
  testBlocks = [];

  const raw = text.split("File Name:").slice(1);

  raw.forEach(block => {
    testBlocks.push(block.trim().split("\n"));
  });
}

/* ---------- DROPDOWN ---------- */
function buildTestDropdown() {
  const select = document.getElementById("testSelect");
  select.innerHTML = "";

  testBlocks.forEach((_, index) => {
    const opt = document.createElement("option");
    opt.value = index;
    opt.textContent = "Test " + (index + 1);
    select.appendChild(opt);
  });

  select.onchange = () => loadTest(select.value);
}

/* ---------- LOAD SELECTED TEST ---------- */
function loadTest(index) {
  currentTestIndex = index;
  const lines = testBlocks[index];

  document.getElementById("timeLabel").innerText =
    "Time: " + getValue(lines, "Time:");

  document.getElementById("rfidLabel").innerText =
    "RFID: " + getValue(lines, "RFID");

  applyVisualization(lines);
}

/* ---------- VISUALIZATION ---------- */
function applyVisualization(lines) {
  // Reset all to Normal first
  setAll("greenCell");

  const clinical = getValue(lines, "Clinical:");
  const sub = getValue(lines, "Sub Clinical:");

  // 1️⃣ Apply Sub-Clinical FIRST (yellow)
  if (sub.replace(/\s/g, "")) {
    applySides(sub, "yellowCell");
  }

  // 2️⃣ Apply Clinical AFTER (red overrides yellow)
  if (clinical.replace(/\s/g, "")) {
    applySides(clinical, "redCell");
  }
}


/* ---------- HELPERS ---------- */
function applySides(value, color) {
  value
    .trim()
    .split(/[\s,]+/)   // ← handles space OR comma
    .forEach(side => {
      if (["FL", "FR", "BL", "BR"].includes(side)) {
        document.getElementById(side).className =
          "quad " + side.toLowerCase() + " " + color;
      }
    });
}


function setAll(color) {
  ["FL","FR","BL","BR"].forEach(s => {
    document.getElementById(s).className =
      "quad " + s.toLowerCase() + " " + color;
  });
}

function getValue(lines, key) {
  const line = lines.find(l => l.startsWith(key));
  return line ? line.split(":").slice(1).join(":").trim() : "N/A";
}

function formatDate(name) {
  return `${name.slice(0,2)}.${name.slice(2,4)}.${name.slice(4,8)}`;
}

function closeModal() {
  document.getElementById("visualModal").style.display = "none";
}
