// Replace with your deployed backend URL (Render) or leave empty to use same origin.
// Example: const BACKEND_URL = "https://merge-sort-backend.onrender.com";
const BACKEND_URL = "http://127.0.0.1:5000"; // <-- Replace after deployment if needed

const dataInput = document.getElementById("dataInput");
const btnSort = document.getElementById("btnSort");
const btnSample = document.getElementById("btnSample");
const csvFile = document.getElementById("csvFile");
const btnDownload = document.getElementById("btnDownload");
const resultCard = document.getElementById("result");
const resultTableBody = document.querySelector("#resultTable tbody");

function backendEndpoint(path) {
  if (BACKEND_URL && BACKEND_URL.trim().length) {
    return BACKEND_URL.replace(/\/$/, "") + path;
  }
  // same origin fallback (if backend served from same origin)
  return window.location.origin + path;
}

btnSample.addEventListener("click", () => {
  const sample = [
    "Ravi,92",
    "Gokul,89",
    "Priya,85",
    "Anu,75",
    "Kumar,92",
    "Sneha,88"
  ].join("\n");
  dataInput.value = sample;
});

csvFile.addEventListener("change", (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    // simple CSV parse: expects name,marks per row (no header required)
    const lines = reader.result.split(/\r?\n/).filter(Boolean);
    dataInput.value = lines.join("\n");
  };
  reader.readAsText(file);
});

btnSort.addEventListener("click", async () => {
  const raw = dataInput.value.trim();
  if (!raw) {
    alert("Please enter data (Name,Marks) or upload CSV.");
    return;
  }

  btnSort.disabled = true;
  btnSort.textContent = "Sorting...";

  try {
    const res = await fetch(backendEndpoint("/sort"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: raw })
    });

    if (!res.ok) {
      const err = await res.json().catch(()=>({error:"Server error"}));
      throw new Error(err.error || "Failed to sort");
    }

    const json = await res.json();
    renderTable(json.sorted || []);
    btnDownload.disabled = false;
  } catch (err) {
    alert("Error: " + err.message);
    console.error(err);
  } finally {
    btnSort.disabled = false;
    btnSort.textContent = "Sort & Generate Ranks";
  }
});

function renderTable(list) {
  resultTableBody.innerHTML = "";
  if (!list || !list.length) {
    resultCard.classList.add("hidden");
    return;
  }
  resultCard.classList.remove("hidden");

  list.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.rank}</td>
      <td>${escapeHtml(row.name)}</td>
      <td>${row.marks}</td>
      <td><button class="certificate-btn" data-name="${escapeHtmlAttr(row.name)}" data-marks="${row.marks}">Open Certificate</button></td>
    `;
    resultTableBody.appendChild(tr);
  });

  // attach certificate click
  document.querySelectorAll(".certificate-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.getAttribute("data-name");
      const marks = btn.getAttribute("data-marks");
      openCertificateWindow(name, marks);
    });
  });
}

btnDownload.addEventListener("click", () => {
  const rows = Array.from(resultTableBody.querySelectorAll("tr"));
  if (!rows.length) { alert("No results to download"); return; }
  const csv = [["Rank","Name","Marks"]].concat(rows.map(r => {
    const cols = r.querySelectorAll("td");
    return [cols[0].textContent, cols[1].textContent, cols[2].textContent];
  }));
  const csvText = csv.map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob([csvText], {type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ranked_list.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

function openCertificateWindow(name, marks){
  const html = `
  <!doctype html>
  <html>
  <head>
    <meta charset="utf-8" />
    <title>Certificate - ${escapeHtml(name)}</title>
    <style>
      body{font-family:Georgia, serif; display:flex; align-items:center; justify-content:center; height:100vh; margin:0; background:#f6f9ff;}
      .cert{width:800px; height:560px; border:12px solid #2b6cb0; padding:40px; background:#fff; text-align:center; box-shadow:0 8px 30px rgba(0,0,0,0.12);}
      .title{font-size:28px; font-weight:700; color:#2b6cb0; margin-bottom:12px;}
      .name{font-size:34px; font-weight:800; margin:18px 0;}
      .meta{font-size:18px; color:#334155;}
      .footer{position:absolute; bottom:40px; width:100%; left:0; text-align:center; font-size:13px; color:#64748b;}
      @media print{ .cert{border:none; box-shadow:none} }
    </style>
  </head>
  <body>
    <div class="cert">
      <div class="title">Certificate of Achievement</div>
      <div class="meta">This certificate is proudly presented to</div>
      <div class="name">${escapeHtml(name)}</div>
      <div class="meta">For achieving <strong>${marks}</strong> marks.</div>
      <div style="height:30px"></div>
      <div class="meta">Date: ${new Date().toLocaleDateString()}</div>
      <div class="footer">Merge Sort — Certificate Rank Sorter</div>
    </div>
    <script>
      // auto open print dialog for convenience
      setTimeout(()=>{ window.print(); }, 600);
    </script>
  </body>
  </html>
  `;
  const w = window.open("", "_blank", "width=900,height=700");
  w.document.write(html);
  w.document.close();
}

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }
function escapeHtmlAttr(s){ return String(s).replace(/"/g, '&quot;'); }
