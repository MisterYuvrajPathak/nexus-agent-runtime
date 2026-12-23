/**
 * Nexus Agent Runtime — agent registry, pricing and preset scenarios.
 * Pure data + goal decomposition. Safe to load in browser or Node.
 */
(function (global) {
  "use strict";

  var AGENTS = [
    {
      id: "planner", name: "Planner", icon: "🧭", accent: "#2563eb",
      role: "Decomposes the goal into an ordered, checkable plan",
      ratePer1k: 0.006, baseTokens: 620,
      verbs: ["Decompose goal", "Sequence subtasks", "Define acceptance checks"]
    },
    {
      id: "researcher", name: "Researcher", icon: "🔎", accent: "#06b6d4",
      role: "Gathers evidence, competitors and constraints",
      ratePer1k: 0.004, baseTokens: 940,
      verbs: ["Scan sources", "Compare alternatives", "Extract constraints"]
    },
    {
      id: "builder", name: "Builder", icon: "🛠️", accent: "#7c3aed",
      role: "Produces the actual deliverable",
      ratePer1k: 0.008, baseTokens: 1280,
      verbs: ["Draft deliverable", "Implement core", "Polish output"]
    },
    {
      id: "reviewer", name: "Reviewer", icon: "🧪", accent: "#d97706",
      role: "Attacks the output: quality, risk, policy",
      ratePer1k: 0.005, baseTokens: 540,
      verbs: ["Check acceptance criteria", "Hunt edge cases", "Score quality"]
    },
    {
      id: "judge", name: "Judge", icon: "⚖️", accent: "#059669",
      role: "Resolves conflicts with written reasoning",
      ratePer1k: 0.007, baseTokens: 430,
      verbs: ["Weigh evidence", "Rule on conflict", "Record precedent"]
    }
  ];

  var PRESETS = [
    {
      id: "content-pipeline",
      title: "🎬 Content pipeline",
      blurb: "Launch a Shorts channel end-to-end",
      goal: "Launch a faceless AI-tools Shorts channel: research 10 competitor formats, write 10 hooks, draft a 7-day posting calendar, and review every idea for policy and originality risk.",
      agents: ["planner", "researcher", "builder", "reviewer", "judge"],
      budget: 0.5
    },
    {
      id: "trading-research",
      title: "📈 Trading research",
      blurb: "Validate an intraday strategy safely",
      goal: "Validate an intraday momentum strategy: gather market regime evidence, define entry/exit rules, backtest assumptions on paper, and stress-test risk limits before any live capital is touched.",
      agents: ["planner", "researcher", "builder", "reviewer", "judge"],
      budget: 0.75
    },
    {
      id: "ecommerce-launch",
      title: "🛒 E-commerce launch",
      blurb: "Dropshipping store, margin-first",
      goal: "Launch a dropshipping store for one hero product: research suppliers and margins, build the product page copy, set pricing with returns factored in, and review claims for ad-policy compliance.",
      agents: ["planner", "researcher", "builder", "reviewer", "judge"],
      budget: 0.6
    }
  ];

  function agentById(id) {
    for (var i = 0; i < AGENTS.length; i++) if (AGENTS[i].id === id) return AGENTS[i];
    return null;
  }

  /** Short, human label for a goal, used inside subtask titles. */
  function goalLabel(goal) {
    var clean = String(goal || "").replace(/\s+/g, " ").trim();
    if (!clean) return "the mission";
    var first = clean.split(/[:.;]/)[0].trim();
    return first.length > 64 ? first.slice(0, 61) + "…" : first;
  }

  /**
   * Split a goal into role subtasks.
   * Order is deliberate: plan → evidence → build → review.
   * The Judge only enters if a conflict occurs (see engine.js).
   */
  function decompose(goal, selectedIds) {
    var label = goalLabel(goal);
    var has = function (id) { return selectedIds.indexOf(id) !== -1; };
    var steps = [];

    if (has("planner")) {
      steps.push({ agent: "planner", kind: "plan",
        title: "Decompose: " + label,
        detail: "Break the goal into ordered subtasks with acceptance checks each agent can verify." });
      steps.push({ agent: "planner", kind: "plan",
        title: "Sequence & assign owners",
        detail: "Order subtasks by dependency; assign each to exactly one agent; flag the riskiest step." });
    }
    if (has("researcher")) {
      steps.push({ agent: "researcher", kind: "research",
        title: "Gather evidence for: " + label,
        detail: "Collect sources, competitors and hard constraints. Separate facts from opinions." });
      steps.push({ agent: "researcher", kind: "research",
        title: "Compare alternatives & risks",
        detail: "Score at least two approaches on cost, speed and risk; recommend one with reasons." });
    }
    if (has("builder")) {
      steps.push({ agent: "builder", kind: "build",
        title: "Build first version: " + label,
        detail: "Produce the deliverable end-to-end. Optimise for a checkable result, not perfection." });
      steps.push({ agent: "builder", kind: "build",
        title: "Harden & polish",
        detail: "Handle edge cases from research, tighten copy/numbers, prepare for review." });
    }
    if (has("reviewer")) {
      steps.push({ agent: "reviewer", kind: "review",
        title: "Review against acceptance checks",
        detail: "Verify every Planner check. Reject with specifics if any check fails — vague praise is banned." });
    }
    if (!steps.length && has("judge")) {
      steps.push({ agent: "judge", kind: "judge",
        title: "Rule on: " + label,
        detail: "No workers selected, so the Judge issues a direct ruling with reasoning." });
    }
    return steps;
  }

  var api = { AGENTS: AGENTS, PRESETS: PRESETS, agentById: agentById, goalLabel: goalLabel, decompose: decompose };
  global.NexusAgents = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
