/**
 * Nexus Agent Runtime — application wiring.
 * Owns the timer and controls; delegates state to the engine,
 * rendering to ui.js and persistence to store.js.
 */
(function () {
  "use strict";

  var Agents = window.NexusAgents, Engine = window.NexusEngine,
      Store = window.NexusStore, UI = window.NexusUI;

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    goal: $("goal"), budget: $("budget"), speed: $("speed"),
    picker: $("agent-picker"), presets: $("preset-row"),
    board: $("agent-board"), timeline: $("timeline"),
    costRows: $("cost-rows"), costTotal: $("cost-total"),
    tokenTotal: $("token-total"), budgetNote: $("budget-note"),
    budgetMeter: $("budget-meter"), budgetFill: $("budget-fill"),
    budgetWarning: $("budget-warning"), history: $("history-list"),
    runState: $("run-state"),
    btnRun: $("btn-run"), btnPause: $("btn-pause"), btnStop: $("btn-stop"),
    btnJson: $("btn-export-json"), btnMd: $("btn-export-md"),
    statSteps: $("stat-steps"), statCost: $("stat-cost"), statRuns: $("stat-runs")
  };

  var run = Engine.createRun({ goal: "", agents: Agents.AGENTS.map(function (a) { return a.id; }), budget: 0.5 });
  var timer = null;
  var lastReport = null;

  function selectedAgents() {
    return Array.prototype.slice
      .call(els.picker.querySelectorAll("input:checked"))
      .map(function (b) { return b.value; });
  }

  function refresh() {
    var t = Engine.totals(run);
    UI.renderBoard(els.board, run);
    UI.renderCosts(els.costRows, run, t);
    els.costTotal.textContent = UI.money(t.cost);
    els.tokenTotal.textContent = UI.num(t.tokens) + " tokens";
    els.budgetNote.textContent = "Budget $" + run.budget.toFixed(2);
    var pct = Math.min(100, Math.round((t.cost / run.budget) * 100));
    els.budgetFill.style.width = pct + "%";
    els.budgetMeter.setAttribute("aria-valuenow", String(pct));
    els.budgetMeter.classList.toggle("over", t.cost >= run.budget);
    els.budgetWarning.hidden = !(t.cost >= run.budget && run.status === "paused");
    els.statSteps.textContent = String(run.stepCount);
    els.statCost.textContent = UI.money(t.cost);

    var labels = { ready: "● Idle", running: "● Running", paused: "● Paused", done: "● Complete", stopped: "● Stopped" };
    els.runState.textContent = labels[run.status] || run.status;
    els.runState.className = "pill" + (run.status === "running" ? " running" : run.status === "paused" ? " paused" : "");
    els.btnRun.disabled = run.status === "running";
    els.btnPause.disabled = !(run.status === "running" || run.status === "paused");
    els.btnPause.textContent = run.status === "paused" ? "▶ Resume" : "⏸ Pause";
    els.btnStop.disabled = !(run.status === "running" || run.status === "paused");
  }

  function refreshHistory() {
    var runs = Store.load();
    UI.renderHistory(els.history, runs);
    els.statRuns.textContent = String(runs.length);
  }

  function persistIfFinished() {
    if (run.status === "done" || run.status === "stopped") {
      lastReport = Engine.report(run);
      Store.save(lastReport);
      els.btnJson.disabled = false;
      els.btnMd.disabled = false;
      refreshHistory();
    }
  }

  function tick() {
    var events = Engine.next(run);
    if (events.length) UI.appendEvents(els.timeline, events);
    refresh();
    if (run.status === "done" || run.status === "stopped" || run.status === "paused") {
      clearInterval(timer); timer = null;
      persistIfFinished();
      refresh();
    }
  }

  function startTimer() {
    clearInterval(timer);
    timer = setInterval(tick, Number(els.speed.value) || 800);
    tick(); // first event immediately, no dead air
  }

  function startRun(goal, agents, budget) {
    run = Engine.createRun({ goal: goal, agents: agents, budget: budget });
    els.timeline.innerHTML = "";
    els.btnJson.disabled = true;
    els.btnMd.disabled = true;
    refresh();
    startTimer();
  }

  els.btnRun.addEventListener("click", function () {
    var goal = els.goal.value.trim();
    var agents = selectedAgents();
    if (!goal) { els.goal.focus(); els.goal.placeholder = "Write a goal first — one sentence is enough."; return; }
    if (!agents.length) { alert("Select at least one agent for this run."); return; }
    startRun(goal, agents, Number(els.budget.value));
  });

  els.btnPause.addEventListener("click", function () {
    if (run.status === "running") {
      UI.appendEvents(els.timeline, Engine.pause(run));
      clearInterval(timer); timer = null;
    } else if (run.status === "paused") {
      UI.appendEvents(els.timeline, Engine.resume(run, Number(els.budget.value)));
      startTimer();
    }
    refresh();
  });

  els.btnStop.addEventListener("click", function () {
    UI.appendEvents(els.timeline, Engine.stop(run));
    clearInterval(timer); timer = null;
    persistIfFinished();
    refresh();
  });

  els.speed.addEventListener("change", function () {
    if (timer) startTimer();
  });

  $("btn-clear-log").addEventListener("click", function () {
    els.timeline.innerHTML = '<li class="empty">Timeline cleared. Run state is unchanged.</li>';
  });

  els.btnJson.addEventListener("click", function () {
    if (lastReport) Store.download(lastReport.id + ".json",
      JSON.stringify(lastReport, null, 2), "application/json");
  });
  els.btnMd.addEventListener("click", function () {
    if (lastReport) Store.download(lastReport.id + ".md",
      Engine.reportMarkdown(lastReport), "text/markdown");
  });

  UI.renderPicker(els.picker, Agents.AGENTS, Agents.AGENTS.map(function (a) { return a.id; }));
  UI.renderPresets(els.presets, Agents.PRESETS, function (preset) {
    els.goal.value = preset.goal;
    els.budget.value = preset.budget.toFixed(2);
    UI.renderPicker(els.picker, Agents.AGENTS, preset.agents);
    startRun(preset.goal, preset.agents, preset.budget);
    document.getElementById("board").scrollIntoView({ behavior: "smooth" });
  });

  refresh();
  refreshHistory();
})();
