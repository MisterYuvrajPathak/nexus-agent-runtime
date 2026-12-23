/**
 * Nexus Agent Runtime — deterministic multi-agent simulation engine.
 *
 * The engine is a pure state machine: create a run, then call next()
 * repeatedly. Each call advances one step and returns timeline events.
 * The UI layer owns timers, pause/resume and rendering, which keeps
 * this file unit-testable in Node with zero DOM.
 *
 * Conflict model: the Reviewer's first pass rejects the Builder's
 * output when the deterministic quality score falls below threshold.
 * The Judge then rules with written reasoning; the Builder revises
 * once and the Reviewer re-checks. Exactly one conflict cycle per
 * run keeps demos legible and costs bounded.
 */
(function (global) {
  "use strict";

  var Agents = global.NexusAgents ||
    (typeof require !== "undefined" ? require("./agents.js") : null);

  var QUALITY_THRESHOLD = 78;

  /** Small stable hash so the same goal always demos the same way. */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function nowIso() { return new Date().toISOString(); }

  function createRun(options) {
    var goal = String(options.goal || "").trim();
    var selected = (options.agents && options.agents.length)
      ? options.agents.slice()
      : Agents.AGENTS.map(function (a) { return a.id; });
    var budget = Number(options.budget) > 0 ? Number(options.budget) : 0.5;
    var seed = hash(goal + "|" + selected.join(","));

    var agents = {};
    Agents.AGENTS.forEach(function (a) {
      agents[a.id] = {
        id: a.id, name: a.name, icon: a.icon, accent: a.accent,
        selected: selected.indexOf(a.id) !== -1,
        status: selected.indexOf(a.id) !== -1 ? "idle" : "blocked",
        task: selected.indexOf(a.id) !== -1 ? "Waiting for assignment" : "Not on this run",
        tokens: 0, cost: 0, stepsDone: 0
      };
    });

    return {
      id: "run-" + seed.toString(36) + "-" + Date.now().toString(36),
      goal: goal,
      label: Agents.goalLabel(goal),
      selected: selected,
      budget: budget,
      queue: Agents.decompose(goal, selected),
      agents: agents,
      events: [],
      status: "ready",           // ready | running | paused | done | stopped
      conflictResolved: false,
      conflictRaised: false,
      budgetWarned: false,
      quality: 62 + (seed % 30), // 62–91, deterministic per goal
      startedAt: null,
      finishedAt: null,
      stepCount: 0
    };
  }

  function totals(run) {
    var tokens = 0, cost = 0;
    Object.keys(run.agents).forEach(function (id) {
      tokens += run.agents[id].tokens;
      cost += run.agents[id].cost;
    });
    return { tokens: tokens, cost: cost };
  }

  function emit(run, type, agentId, title, detail) {
    var ev = {
      at: nowIso(), type: type, agent: agentId || "system",
      title: title, detail: detail || ""
    };
    run.events.push(ev);
    return ev;
  }

  function charge(run, agentId, stepIndex) {
    var def = Agents.agentById(agentId);
    var state = run.agents[agentId];
    var jitter = 0.82 + ((hash(run.id + agentId + stepIndex) % 40) / 100); // 0.82–1.21
    var tokens = Math.round(def.baseTokens * jitter);
    state.tokens += tokens;
    state.cost += (tokens / 1000) * def.ratePer1k;
    state.stepsDone += 1;
    return tokens;
  }

  function setWorking(run, agentId, task) {
    Object.keys(run.agents).forEach(function (id) {
      var s = run.agents[id];
      if (id === agentId) { s.status = "working"; s.task = task; }
      else if (s.status === "working") { s.status = s.stepsDone ? "done" : "idle"; }
    });
  }

  function finish(run, status, title, detail) {
    run.status = status;
    run.finishedAt = nowIso();
    Object.keys(run.agents).forEach(function (id) {
      var s = run.agents[id];
      if (s.selected && s.status === "working") s.status = "done";
      if (s.selected && status === "done" && s.stepsDone > 0) s.status = "done";
    });
    return [emit(run, "system", "system", title, detail)];
  }

  /**
   * Advance the run by one step.
   * Returns an array of new timeline events (possibly empty when
   * the run is paused/stopped/finished).
   */
  function next(run) {
    if (run.status === "paused" || run.status === "stopped" || run.status === "done") return [];
    var events = [];

    if (run.status === "ready") {
      run.status = "running";
      run.startedAt = nowIso();
      events.push(emit(run, "system", "system",
        "Mission started: " + run.label,
        run.queue.length + " subtasks queued across " + run.selected.length +
        " agents · budget cap $" + run.budget.toFixed(2) + "."));
      return events;
    }

    var t = totals(run);
    if (t.cost >= run.budget && !run.budgetWarned) {
      run.budgetWarned = true;
      run.status = "paused";
      events.push(emit(run, "system", "system",
        "⚠️ Budget cap reached — runtime holding spend",
        "Estimated cost $" + t.cost.toFixed(4) + " hit the $" + run.budget.toFixed(2) +
        " cap. Raise the cap and resume, or stop the run."));
      return events;
    }

    var step = run.queue.shift();
    if (!step) {
      return finish(run, "done",
        "✅ Mission complete: " + run.label,
        run.stepCount + " steps · " + totals(run).tokens.toLocaleString() +
        " tokens · $" + totals(run).cost.toFixed(4) + " estimated" +
        (run.conflictRaised ? " · 1 conflict resolved by the Judge." : " · no conflicts."));
    }

    run.stepCount += 1;
    setWorking(run, step.agent, step.title);
    var tokens = charge(run, step.agent, run.stepCount);
    var def = Agents.agentById(step.agent);

    // --- Conflict: Reviewer rejects a below-threshold build ---------
    if (step.kind === "review" && !run.conflictResolved &&
        run.quality < QUALITY_THRESHOLD &&
        run.selected.indexOf("builder") !== -1) {
      run.conflictRaised = true;
      run.agents.reviewer.status = "blocked";
      run.agents.reviewer.task = "Rejected build — awaiting Judge";
      events.push(emit(run, "conflict", "reviewer",
        "🧪 Reviewer rejected the Builder's output (quality " + run.quality + "/100)",
        "Acceptance checks failed: weakest section is under-specified and one claim " +
        "has no evidence behind it. Escalating to the Judge instead of looping silently."));

      if (run.selected.indexOf("judge") !== -1) {
        run.queue.unshift(
          { agent: "reviewer", kind: "review-final",
            title: "Re-review revised output",
            detail: "Verify the Judge's conditions were met, then approve or escalate to a human." },
          { agent: "builder", kind: "revise",
            title: "Revise per Judge ruling",
            detail: "Fix only the ruled defects: specify the weak section, evidence or drop the claim." },
          { agent: "judge", kind: "judge",
            title: "Rule on Reviewer vs Builder",
            detail: "Weigh the Reviewer's evidence against delivery cost; issue a binding, written ruling." }
        );
      } else {
        run.queue.unshift(
          { agent: "reviewer", kind: "review-final",
            title: "Re-review revised output",
            detail: "No Judge on this run — Reviewer re-checks after one Builder revision." },
          { agent: "builder", kind: "revise",
            title: "Revise after rejection",
            detail: "Address every Reviewer defect, then hand back for re-review." }
        );
      }
      return events;
    }

    // --- Judge ruling -------------------------------------------------
    if (step.kind === "judge") {
      run.conflictResolved = true;
      events.push(emit(run, "judge", "judge",
        "⚖️ Judge ruling: Reviewer upheld, Builder revises once",
        "Reasoning: the unsupported claim is a trust risk that outweighs the delay. " +
        "Builder must evidence or remove it and specify the weak section. " +
        "No second rejection loop — if re-review fails, a human decides. " +
        "(+" + tokens + " tokens)"));
      return events;
    }

    if (step.kind === "revise") {
      run.quality = Math.min(96, run.quality + 18);
      events.push(emit(run, "step", "builder",
        "🛠️ Builder revised the deliverable (quality now " + run.quality + "/100)",
        step.detail + " (+" + tokens + " tokens)"));
      return events;
    }

    if (step.kind === "review-final") {
      run.agents.reviewer.status = "done";
      run.agents.reviewer.task = "Approved revised output";
      events.push(emit(run, "step", "reviewer",
        "🧪 Reviewer approved the revised output (quality " + run.quality + "/100)",
        step.detail + " (+" + tokens + " tokens)"));
      return events;
    }

    events.push(emit(run, "step", step.agent,
      def.icon + " " + def.name + ": " + step.title,
      step.detail + " (+" + tokens + " tokens)"));
    return events;
  }

  function pause(run) {
    if (run.status !== "running") return [];
    run.status = "paused";
    return [emit(run, "system", "system", "⏸ Run paused", "State preserved. Resume any time.")];
  }

  function resume(run, newBudget) {
    if (run.status !== "paused") return [];
    if (Number(newBudget) > 0) { run.budget = Number(newBudget); run.budgetWarned = false; }
    run.status = "running";
    return [emit(run, "system", "system", "▶ Run resumed",
      "Budget cap $" + run.budget.toFixed(2) + ".")];
  }

  function stop(run) {
    if (run.status === "done" || run.status === "stopped") return [];
    Object.keys(run.agents).forEach(function (id) {
      var s = run.agents[id];
      if (s.status === "working") { s.status = "blocked"; s.task = "Stopped by operator"; }
    });
    return finish(run, "stopped", "⏹ Run stopped by operator",
      run.stepCount + " steps completed before stop. Partial results kept in history.");
  }

  /** Serializable report for history + export. */
  function report(run) {
    var t = totals(run);
    return {
      id: run.id, goal: run.goal, label: run.label, status: run.status,
      agents: run.selected, budget: run.budget,
      steps: run.stepCount, quality: run.quality,
      conflictRaised: run.conflictRaised,
      totalTokens: t.tokens, totalCost: Number(t.cost.toFixed(6)),
      perAgent: Object.keys(run.agents).map(function (id) {
        var s = run.agents[id];
        return { id: id, tokens: s.tokens, cost: Number(s.cost.toFixed(6)), steps: s.stepsDone };
      }),
      startedAt: run.startedAt, finishedAt: run.finishedAt,
      events: run.events
    };
  }

  function reportMarkdown(r) {
    var lines = [
      "# Nexus run report — " + r.label, "",
      "- **Goal:** " + r.goal,
      "- **Status:** " + r.status,
      "- **Agents:** " + r.agents.join(", "),
      "- **Steps:** " + r.steps + " · **Quality:** " + r.quality + "/100",
      "- **Tokens:** " + r.totalTokens.toLocaleString() +
        " · **Estimated cost:** $" + r.totalCost.toFixed(4) +
        " (cap $" + r.budget.toFixed(2) + ")",
      "- **Conflict resolved by Judge:** " + (r.conflictRaised ? "yes" : "no"),
      "", "## Timeline", ""
    ];
    r.events.forEach(function (e) {
      lines.push("- `" + e.at + "` **" + e.title + "** — " + e.detail);
    });
    lines.push("", "_Generated by Nexus Agent Runtime._");
    return lines.join("\n");
  }

  var api = {
    createRun: createRun, next: next, pause: pause, resume: resume,
    stop: stop, totals: totals, report: report,
    reportMarkdown: reportMarkdown, QUALITY_THRESHOLD: QUALITY_THRESHOLD
  };
  global.NexusEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
