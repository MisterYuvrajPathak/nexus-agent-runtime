/**
 * Nexus Agent Runtime — rendering layer.
 * Pure DOM builders; all state lives in the engine (engine.js).
 */
(function (global) {
  "use strict";

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function money(n) { return "$" + Number(n || 0).toFixed(4); }
  function num(n) { return Number(n || 0).toLocaleString(); }
  function timeOf(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleTimeString([], { hour12: false });
  }

  function renderPicker(container, agents, selected) {
    container.innerHTML = "";
    agents.forEach(function (a) {
      var label = el("label", "pick");
      var box = document.createElement("input");
      box.type = "checkbox"; box.value = a.id;
      box.checked = selected.indexOf(a.id) !== -1;
      var body = el("span");
      body.appendChild(el("strong", null, a.icon + " " + a.name));
      body.appendChild(el("span", null, a.role));
      label.appendChild(box); label.appendChild(body);
      container.appendChild(label);
    });
  }

  function renderPresets(container, presets, onPick) {
    container.innerHTML = "";
    presets.forEach(function (p) {
      var btn = el("button", "btn preset");
      btn.type = "button";
      btn.appendChild(el("strong", null, p.title));
      btn.appendChild(el("span", null, p.blurb));
      btn.addEventListener("click", function () { onPick(p); });
      container.appendChild(btn);
    });
  }

  function renderBoard(container, run) {
    container.innerHTML = "";
    var maxTokens = 1;
    Object.keys(run.agents).forEach(function (id) {
      maxTokens = Math.max(maxTokens, run.agents[id].tokens);
    });
    global.NexusAgents.AGENTS.forEach(function (def) {
      var s = run.agents[def.id];
      var card = el("article", "agent " + s.status);
      card.style.setProperty("--accent", def.accent);
      card.appendChild(el("div", "avatar", def.icon));
      card.appendChild(el("h3", null, def.name));
      card.appendChild(el("p", "role", def.role));
      card.appendChild(el("span", "status " + s.status, s.status));
      card.appendChild(el("p", "task", s.task));
      var meter = el("div", "meter");
      var fill = el("span");
      fill.style.width = Math.round((s.tokens / maxTokens) * 100) + "%";
      meter.appendChild(fill);
      card.appendChild(meter);
      var tokens = el("div", "tokens");
      tokens.appendChild(el("span", null, num(s.tokens) + " tokens"));
      tokens.appendChild(el("strong", null, money(s.cost)));
      card.appendChild(tokens);
      container.appendChild(card);
    });
  }

  function appendEvents(list, events) {
    var empty = list.querySelector(".empty");
    if (empty && events.length) empty.remove();
    events.forEach(function (e) {
      var li = el("li", e.type);
      li.appendChild(el("time", null, timeOf(e.at) + "  "));
      li.appendChild(el("span", "who", e.title));
      if (e.detail) li.appendChild(el("p", null, e.detail));
      list.appendChild(li);
    });
    list.scrollTop = list.scrollHeight;
  }

  function renderCosts(rowsEl, run, totals) {
    rowsEl.innerHTML = "";
    var maxCost = Math.max(0.0001, totals.cost);
    global.NexusAgents.AGENTS.forEach(function (def) {
      var s = run.agents[def.id];
      var row = el("div", "cost-row");
      row.style.setProperty("--accent", def.accent);
      row.appendChild(el("span", null, def.icon + " " + def.name));
      var bar = el("div", "cost-bar");
      var fill = el("span");
      fill.style.width = Math.round((s.cost / maxCost) * 100) + "%";
      bar.appendChild(fill);
      row.appendChild(bar);
      row.appendChild(el("output", null, money(s.cost)));
      rowsEl.appendChild(row);
    });
  }

  function renderHistory(container, runs) {
    container.innerHTML = "";
    if (!runs.length) {
      container.appendChild(el("p", "empty", "Completed runs are saved locally in your browser."));
      return;
    }
    runs.forEach(function (r) {
      var item = el("div", "history-item");
      var left = el("div");
      left.appendChild(el("strong", null, r.label));
      left.appendChild(el("span", null,
        r.status + " · " + r.steps + " steps · quality " + r.quality + "/100" +
        (r.conflictRaised ? " · conflict resolved ⚖️" : "")));
      var right = el("div");
      right.appendChild(el("strong", null, money(r.totalCost)));
      right.appendChild(el("span", null, num(r.totalTokens) + " tokens"));
      item.appendChild(left); item.appendChild(right);
      container.appendChild(item);
    });
  }

  global.NexusUI = {
    el: el, money: money, num: num,
    renderPicker: renderPicker, renderPresets: renderPresets,
    renderBoard: renderBoard, appendEvents: appendEvents,
    renderCosts: renderCosts, renderHistory: renderHistory
  };
})(typeof window !== "undefined" ? window : globalThis);
