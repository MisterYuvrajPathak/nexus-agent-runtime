/**
 * Nexus Agent Runtime — run history persistence (localStorage)
 * and report export helpers. No network, no tracking.
 */
(function (global) {
  "use strict";

  var KEY = "nexus-agent-runtime:runs:v1";
  var MAX_RUNS = 30;

  function load() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function save(report) {
    var runs = load().filter(function (r) { return r.id !== report.id; });
    runs.unshift(report);
    runs = runs.slice(0, MAX_RUNS);
    try {
      if (global.localStorage) global.localStorage.setItem(KEY, JSON.stringify(runs));
    } catch (e) { /* storage full/blocked — history is best-effort */ }
    return runs;
  }

  function clear() {
    try { if (global.localStorage) global.localStorage.removeItem(KEY); } catch (e) {}
    return [];
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  global.NexusStore = { load: load, save: save, clear: clear, download: download, KEY: KEY };
})(typeof window !== "undefined" ? window : globalThis);
