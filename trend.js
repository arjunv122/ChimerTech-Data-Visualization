let chart = null;
let trendData = {};

const quadrantColors = {
  FL: "#e6d9c8",
  FR: "#ff7a9e",
  BL: "#ffe45c",
  BR: "#55e6b8"
};

/* ============ LOAD FILES ============ */
fetch("/list-files")
  .then(r => r.json())
  .then(files => {
    if (!files.length) return;

    Promise.all(
      files.map(f =>
        fetch(`files/${f}?t=${Date.now()}`)
          .then(r => r.text())
          .then(txt => parseFile(txt, f))
      )
    ).then(buildRFIDSelector);
  });

/* ============ PARSE FILE ============ */
function parseFile(text, filename) {
  const date = filenameToDate(filename);

  text.split("File Name:").slice(1).forEach(block => {
    const lines = block.trim().split("\n");

    const rfid = getVal(lines, "RFID No.") || "UNKNOWN";
    const ecLine = getVal(lines, "EC");

    if (!ecLine) return;

    const ec = ecLine.split(",").map(v => parseFloat(v.trim()));
    if (ec.length !== 4) return;

    if (!trendData[rfid]) trendData[rfid] = {};
    trendData[rfid][date] = {
      FL: ec[0],
      FR: ec[1],
      BL: ec[2],
      BR: ec[3]
    };
  });
}

/* ============ RFID DROPDOWN ============ */
function buildRFIDSelector() {
  const sel = document.getElementById("rfidSelect");
  sel.innerHTML = "";

  Object.keys(trendData).forEach(rfid => {
    const o = document.createElement("option");
    o.value = rfid;
    o.textContent = rfid;
    sel.appendChild(o);
  });

  sel.onchange = () => drawChart(sel.value);
  drawChart(sel.value);
}

/* ============ DRAW LINE GRAPH ============ */
function drawChart(rfid) {
  const dataByDate = trendData[rfid] || {};

  let dates = Object.keys(dataByDate)
    .sort((a,b)=> new Date(a.split("/").reverse().join("-")) - new Date(b.split("/").reverse().join("-")))
    .slice(-7); // ✅ LAST 7 ONLY

  const datasets = ["FL","FR","BL","BR"].map(q => ({
    label: q,
    data: dates.map(d => dataByDate[d]?.[q] ?? null),
    borderColor: quadrantColors[q],
    backgroundColor: quadrantColors[q],
    borderWidth: 3,
    tension: 0.4,
    spanGaps: true,
    pointRadius: 5,
    pointHoverRadius: 7
  }));

  if (chart) chart.destroy();

  chart = new Chart(document.getElementById("trendChart"), {
    type: "line",
    data: { labels: dates, datasets },
  options: {
  responsive: true,
  interaction: { mode: "nearest", intersect: false },

  layout: {
    padding: {
      bottom: 20
    }
  },

  plugins: {
    legend: {
      position: "bottom",
      labels: {
        color: "white",
        padding: 20,
        boxWidth: 18,
        font: {
          size: 13
        }
      }
    },
    tooltip: {
      callbacks: {
        label: ctx => {
          const y = ctx.parsed.y;
          const status =
            y <= 5.5 ? "Normal" :
            y <= 7.4 ? "Warning" :
                       "Critical";
          return `${ctx.dataset.label}: ${y} (${status})`;
        }
      }
    }
  },

  scales: {
    y: {
      min: 0,
      max: 12,
      ticks: { color: "white" },
      grid: { color: "#1f3a52" }
    },
    x: {
      ticks: { color: "white" },
      grid: { color: "#1f3a52" }
    }
  }
}
,
    plugins: [severityBands]
  });

  document.getElementById("dateRange").innerText =
    `${dates[0]} - ${dates[dates.length - 1]}`;
}

/* ============ BACKGROUND ZONES ============ */
const severityBands = {
  id: "severityBands",
  beforeDatasetsDraw(chart) {
    const { ctx, chartArea, scales:{ y } } = chart;

    drawBand(ctx, chartArea, y, 0, 5.5, "#0f7c5c");    // Normal
    drawBand(ctx, chartArea, y, 5.6, 7.4, "#a8a120"); // Warning
    drawBand(ctx, chartArea, y, 7.5, 12.5, "#8c2f39"); // Critical
  }
};


function drawBand(ctx, area, y, from, to, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(
    area.left,
    y.getPixelForValue(to),
    area.right - area.left,
    y.getPixelForValue(from) - y.getPixelForValue(to)
  );
  ctx.restore();
}

/* ============ HELPERS ============ */
function filenameToDate(name) {
  return `${name.slice(0,2)}/${name.slice(2,4)}/${name.slice(4,8)}`;
}

function getVal(lines, key) {
  const l = lines.find(x => x.startsWith(key));
  return l ? l.split(":").slice(1).join(":").trim() : "";
}
