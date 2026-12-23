# Agent protocol — plugging in real LLM providers

The simulation engine emits the same events a real provider adapter would.
To go live, replace step execution — keep everything else.

## Step shape

```js
{ agent: "builder", kind: "build", title: "...", detail: "..." }
```

## Adapter sketch

```js
async function executeStep(step, run, provider) {
  const def = NexusAgents.agentById(step.agent);
  const response = await provider.complete({
    system: `You are the ${def.name}. ${def.role}`,
    user: `Goal: ${run.goal}\nSubtask: ${step.title}\n${step.detail}`,
  });
  return {
    tokens: response.usage.totalTokens,
    output: response.text,
  };
}
```

## Rules an adapter must honour

1. **Report real token usage** back into the run so the budget cap stays honest.
2. **Never retry silently.** A failed or rejected step becomes a timeline
   event and, where relevant, a Judge escalation.
3. **Respect the spend hold.** If the engine is paused on budget, no
   provider calls happen until the operator resumes.
4. **Keep reasoning written.** Judge rulings and Reviewer rejections are
   part of the audit trail, not debug logs.

## Provider ideas

- Hosted APIs (OpenAI, Anthropic, Gemini) for quality
- Local models (Ollama, llama.cpp) for zero marginal cost
- Mixed teams: cheap model for Researcher, strong model for Judge
