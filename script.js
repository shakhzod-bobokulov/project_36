// Theme
(function(){
  const k="sw-theme";
  const saved=localStorage.getItem(k);
  if(saved==="light"){document.documentElement.classList.add("light"); document.getElementById("themeBtn").textContent="🌚";}
  document.getElementById("themeBtn").addEventListener("click",()=>{
    const r=document.documentElement; r.classList.toggle("light");
    const light=r.classList.contains("light");
    document.getElementById("themeBtn").textContent=light?"🌚":"🌙";
    localStorage.setItem(k, light?"light":"dark");
  });
})();

// Elements
const screen = document.getElementById("screen");
const startBtn = document.getElementById("startBtn");
const lapBtn   = document.getElementById("lapBtn");
const resetBtn = document.getElementById("resetBtn");
const copyBtn  = document.getElementById("copyBtn");
const exportBtn= document.getElementById("exportBtn");
const lapBody  = document.getElementById("lapBody");
const lapCountEl = document.getElementById("lapCount");
const avgLapEl   = document.getElementById("avgLap");

// State
let running=false, startAt=0, elapsed=0, raf=null;
let laps=[]; // {n, lapMs, totalMs, deltaMs}

// Helpers
const pad2 = n => String(n).padStart(2,"0");
function fmt(ms){
  const h = Math.floor(ms/3600000);
  const m = Math.floor((ms%3600000)/60000);
  const s = Math.floor((ms%60000)/1000);
  const cs= Math.floor((ms%1000)/10); // centiseconds
  return (h? pad2(h)+":":"") + pad2(m)+":"+pad2(s)+"."+pad2(cs);
}
function updateDisplay(){ screen.textContent = fmt(elapsed); }
function loop(){
  elapsed = performance.now() - startAt;
  updateDisplay();
  raf = requestAnimationFrame(loop);
}
function setButtons(){
  lapBtn.disabled = !running;
  resetBtn.disabled = (!elapsed && laps.length===0);
  startBtn.textContent = running ? "Pause" : (elapsed ? "Resume" : "Start");
  startBtn.classList.toggle("primary", !running);
}

// Actions
function start(){
  if(running) return;
  running=true;
  startAt = performance.now() - elapsed;
  raf = requestAnimationFrame(loop);
  setButtons();
}
function pause(){
  if(!running) return;
  running=false;
  cancelAnimationFrame(raf);
  raf=null;
  setButtons();
}
function toggle(){ running ? pause() : start(); }
function reset(){
  pause(); elapsed=0; laps=[]; renderLaps(); updateDisplay(); setButtons();
}
function addLap(){
  if(!running) return;
  const total = elapsed;
  const prevTotal = laps.length ? laps[laps.length-1].totalMs : 0;
  const lap = total - prevTotal;
  const delta = laps.length ? lap - laps[laps.length-1].lapMs : 0;
  laps.push({ n:laps.length+1, lapMs:lap, totalMs:total, deltaMs:delta });
  renderLaps();
}
function copyTime(){ navigator.clipboard.writeText(screen.textContent); }
function exportCSV(){
  if(!laps.length) return;
  const rows = [["#", "Lap", "Total", "Delta"]];
  laps.forEach(x => rows.push([x.n, fmt(x.lapMs), fmt(x.totalMs), (x.n>1? (x.deltaMs>0? "+" : "")+fmt(Math.abs(x.deltaMs)) : "") ]));
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], {type:"text/csv;charset=utf-8"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `stopwatch_laps_${Date.now()}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=> URL.revokeObjectURL(a.href), 1500);
}

// Render laps
function renderLaps(){
  lapBody.innerHTML = "";
  if(!laps.length){
    lapBody.innerHTML = `<tr class="muted"><td colspan="4">No laps yet</td></tr>`;
    lapCountEl.textContent = "0"; avgLapEl.textContent = "—";
    return;
  }
  const best = laps.reduce((m,x)=> Math.min(m,x.lapMs), Infinity);
  const worst= laps.reduce((m,x)=> Math.max(m,x.lapMs), -Infinity);
  const avg = laps.reduce((s,x)=> s+x.lapMs, 0)/laps.length;
  lapCountEl.textContent = laps.length;
  avgLapEl.textContent = fmt(avg);

  laps.slice().reverse().forEach(x => {
    const tr = document.createElement("tr");
    if(x.lapMs===best) tr.classList.add("best");
    if(x.lapMs===worst) tr.classList.add("worst");
    tr.innerHTML = `
      <td>${x.n}</td>
      <td><b>${fmt(x.lapMs)}</b></td>
      <td>${fmt(x.totalMs)}</td>
      <td>${x.n>1 ? (x.deltaMs>0? "+" : "") + fmt(Math.abs(x.deltaMs)) : "—"}</td>
    `;
    lapBody.appendChild(tr);
  });
}

// Events
startBtn.addEventListener("click", toggle);
lapBtn.addEventListener("click", addLap);
resetBtn.addEventListener("click", reset);
copyBtn.addEventListener("click", copyTime);
exportBtn.addEventListener("click", exportCSV);

// Keyboard shortcuts
document.addEventListener("keydown", e=>{
  if (e.target.closest("input,textarea")) return;
  if (e.code==="Space"){ e.preventDefault(); toggle(); }
  if (e.key.toLowerCase()==="l"){ addLap(); }
  if (e.key.toLowerCase()==="r"){ reset(); }
});

// Init
updateDisplay();
setButtons();
