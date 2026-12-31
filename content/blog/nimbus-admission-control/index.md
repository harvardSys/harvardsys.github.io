+++
title = "Serving LLMs on Local GPUs with SLO-Aware Remote Offloading"
date = 2026-12-16T00:00:00Z
author = "HybridInference Team"
draft = false
tags = ["LLM", "serving", "scheduling", "serverless-inference"]
showToc = true
summary = "Serverless inference alone is expensive. Local GPUs alone can't keep up with bursts. Knowing when to offload is the hard part."
tldr = '''
[**Nimbus**](https://github.com/HarvardMadSys/Nimbus) sits beside your local engine and decides, for each request, whether to serve locally or offload to a serverless API. Using a calibrated step-timing model and a policy called **Certified Commitment**, Nimbus seeks to maximize GPU utilization by keeping every request local whenever it can be served on time. From datacenter GPUs to desktop hardware, Nimbus:

- Cuts coding service-level objective (SLO) violations from **50.3% to 0.23%** at **12.7%** of All-Remote cost
- Drops live-production SLO violations **7.5×** while offloading only **~2%** of requests
- Finishes SWE-bench tasks **2.1× faster** under live traffic'''
# No math here, and KaTeX would read dollar amounts ("$") as math.
math = false
+++

*Originally posted on the [HybridInference blog](https://blog.hybridinference.org/posts/nimbus-admission-control/).*

Coding agents burn through tokens fast. A single task can fire dozens of multi-turn tool calls, pushing prompts to be hundreds of thousands of tokens in length, and on [FreeInference](https://freeinference.org/) alone, we serve roughly 18 billion tokens a day. At the same time, [open-weight models that fit on one or two GPUs](/blog/why-local-plus-remote-overflow/) are now good enough to complete state-of-the-art tasks at a fraction of the remote price. For instance, running `Qwen3.6-35B-A3B` on a single H100 reaches breakeven in about four months, assuming the GPU stays busy.

Empirically, real LLM serving traffic is highly bursty. Sizing your GPUs for the peak, however, leaves them sitting idle most of the day. That is the **hybrid inference** problem: serve steady traffic on hardware you already own and offload to remote providers only when you have to, keeping remote cost low while meeting service guarantees.

<figure class="nf-wrap">
  <div class="figure" data-nimbus-chart="pareto"></div>
  <figcaption><em>Figure 1.</em> Remote cost (% of All-Remote) vs. total SLO violation rate on the <a href="https://huggingface.co/datasets/harvardMadsys/freeinference_agentic_trace">FreeInference agentic coding trace</a> (3-run mean against a live serverless provider). Toggle between datacenter (1× H100) and personal desktop (1× DGX Spark), or hover over any policy for its TTFT/TPOT breakdown.</figcaption>
</figure>

---

## Offloading Smartly Is Harder Than It Looks

<div class="nf-policy-grid">
<div class="nf-policy nf-policy-eager">
<div class="nf-policy-head"><strong>Eager</strong></div>
<p><em class="nf-policy-em">Offload immediately</em> on arrival whenever the local engine cannot start the request right away.</p>
</div>
<div class="nf-policy nf-policy-lazy">
<div class="nf-policy-head"><strong>Lazy</strong></div>
<p><em class="nf-policy-em">Queue locally</em> until the request's <strong>remote cutoff</strong>, the last moment the remote provider can still meet the TTFT SLO.</p>
</div>
</div>

We present two strawman policies: **Eager** and **Lazy**. While our experiments show that both keep TTFT SLO misses at a minimum, they incur higher remote cost than needed and underutilize the local GPU.

### Eager protects the prefix cache by underutilizing the GPU

Offloading to the cloud whenever the local engine is busy is safe, but we find that it is overly cautious. The problem is that queue length says almost nothing about work. On our coding trace, median prompts exceed 150K tokens with 98% prefix reuse across turns: a warm prompt that hits the local prefix cache prefills in **~160 ms** and adds almost no KV memory, whereas the same prompt after eviction takes **3.7 s** and pins 150K tokens of KV cache.

Intuitively, the highest-value requests to serve locally are the ones whose prefix is already cached. Because Eager is blind to cache state and remaining work, it leaves running requests at just **40%** median KV occupancy and offloads far more than necessary, which incurs **28.5%** of All-Remote cost (>2.2× Nimbus) while underutilizing local compute.

<figure class="nf-wrap">
  <div class="figure" data-nimbus-chart="eager-waffle"></div>
  <figcaption><em>Figure 2.</em> Post-hoc breakdown of every coding request offloaded by Eager (1× H100). Each tile represents 1% of offloaded requests: 90% could have finished locally on time, and over half already had a warm prefix in the local KV cache.</figcaption>
</figure>

### Lazy triggers a cold-prefill spiral

At the other extreme, offloading at the last possible moment permitted by the TTFT SLO maximizes queueing and attempts to minimize remote cost accordingly. However, because Lazy prefills requests as soon as the engine has space, many of these requests are **cold prefills**, large requests without a cached prefix. A cold prefill pauses every running decode, pinning their KV blocks in memory and triggering a compounding **cold cycle**:

1. Pinned active decodes crowd out the KV space available for idle cached prefixes.
2. Finished coding prefixes are evicted before the agent returns from its tool call.
3. The next turn arrives cold, forcing another multi-second prefill that stalls decodes even longer.

<figure class="nf-wrap">
  <div class="figure" data-nimbus-chart="pauses"></div>
  <figcaption><em>Figure 3.</em> Total time each locally served coding response was paused by another request's prefill (1× H100). Among responses overlapping a cold prefill (≥32K uncached tokens), 62.5% break the 50 ms/token TPOT SLO under Lazy versus just 0.6% under Nimbus.</figcaption>
</figure>

We find that Lazy caused **17.0%** TPOT SLO violations due to these cold cycles. Mixed batching / chunked prefill does not fix this: even with SGLang's `--enable-mixed-chunk` at an 8,192-token chunk size, a mixed step took **369 ms** (7.4× the 50 ms TPOT SLO), leaving Lazy at **16.8%** TPOT violations (and **16.0%** at 4,096), whereas Nimbus had no TPOT violations in either mode.

Nimbus hits the sweet spot between the two: **78%** KV occupancy and **1.45×** / **1.19×** more locally served requests than Lazy / Eager.

<figure class="nf-wrap">
  <div class="figure" data-nimbus-chart="split"></div>
  <figcaption><em>Figure 4.</em> Share of coding requests served warm from the local prefix cache, computed cold locally, or offloaded to the cloud (1× H100). Nimbus serves the most requests locally (92%) while offloading only 8%.</figcaption>
</figure>

---

## How Nimbus Works

<figure class="nf-wrap">
  <div class="figure" data-nimbus-chart="architecture"></div>
  <figcaption><em>Figure 5.</em> Inside Nimbus: requests queue beside the local engine while States tracks live KV and decode state, and the Planner runs Certified Commitment with the calibrated timing model.</figcaption>
</figure>

Nimbus comprises a zero-dependency Python library (`llm-nimbus`) and an optional sidecar server (`llm_nimbus.server`) colocated with the engine:

- **States** tracks waiting requests, active decodes, KV occupancy, and cached prefixes from engine KV-cache events and token streams.
- **Planner** evaluates candidate schedules using a **calibrated step-timing model** for the specific `(engine, model, GPU)` setup. One-time offline calibration sweeps prefill/decode batches, fits linear step latencies with conservative P95 residual margins, and validates holdout error (~8 minutes for `Qwen3.6-35B-A3B` on H100).

To keep CPU overhead negligible, Nimbus coalesces streamed tokens arriving within a quarter decode step into a single **step boundary**, running the planner roughly once per engine step.

### Certified Commitment: Protecting SLOs Past the Cutoff

Before dispatching any prefill batch, **Certified Commitment** checks whether it is **admissible** under the calibrated timing model:

1. **Capacity:** Active requests plus the batch fit within the KV pool and concurrency cap, conservatively reserving output-token room for every running decode.
2. **TPOT safety:** Running the prefill keeps every active decode on pace to meet its TPOT SLO (decoding faster than target banks slack to absorb later prefills).
3. **TTFT safety:** Every request in the batch finishes prefill before its TTFT deadline.

Admissibility prevents Lazy's cold-prefill spiral, but a second gap remains when TTFT SLOs are tight relative to remote latency. On chat traffic, median TTFT SLO is **900 ms** while remote P95 TTFT starts around **800 ms**, leaving Lazy barely **100 ms** before it panics and offloads, even though the local GPU could finish prefilling in time.

Certified Commitment closes that gap by letting Nimbus hold a request local past its remote cutoff **when it can verify a valid local schedule exists.** The planner maintains a future plan of prefill batches and decode steps covering all running and committed requests such that every step stays admissible:

- **At each step boundary or when idle (`choose_action`):** Start from the plan's next prefill batch (or empty), add waiting requests in arrival order whenever `admissible` passes and `certify` still finds a valid plan for all remaining committed requests, then dispatch locally (or let the engine decode if empty).
- **When a waiting request hits its remote cutoff (`try_commit`):** Run `certify` over all committed requests plus the new request by simulating forward, inserting admissible prefill batches as early as possible and interleaving decode steps whenever active requests need TPOT slack. If a valid plan exists, **commit** the request locally and store the new plan; otherwise, **offload** it immediately while the remote provider can still meet TTFT.

<figure class="nf-wrap">
  <div class="figure" data-nimbus-chart="commitment"></div>
  <figcaption><em>Figure 6.</em> Interactive walkthrough of Certified Commitment. Step 1: at B's cutoff, the planner verifies B can prefill before its deadline without breaking A's TPOT, so B commits locally. Step 2: later, at D's cutoff, protecting active decodes pushes D past its deadline, so Nimbus offloads D on time.</figcaption>
</figure>

Holding requests past their cutoff pays off most under tight TTFT budgets:

- **Chat (900 ms TTFT SLO):** Committing **15.7%** of requests past their cutoff accounts for Nimbus's entire **26.1%** cost advantage over Lazy, cutting remote cost from **12.8% to 9.5%** of All-Remote.
- **Coding (9 s TTFT SLO):** Without commitment past the cutoff, Nimbus's remote cost more than doubles (**17.7% → 37.0%** of All-Remote), turning a **37%** savings over Lazy into a **32%** penalty.

<figure class="nf-wrap">
  <div class="figure" data-nimbus-chart="slack"></div>
  <figcaption><em>Figure 7.</em> Hold time before dispatch vs. prompt length on a production chat trace (<a href="https://github.com/alibaba-edu/qwen-bailian-usagetraces-anon">Alibaba Cloud Bailian</a>, USENIX ATC '25). Lazy offloads 2,835 requests right at their cutoffs; Nimbus commits 2,447 past their cutoffs inside the safe window and offloads only 1,749.</figcaption>
</figure>

---

## Evaluation

To show how effectively Nimbus uses local hardware as traffic ramps up, we measure the local engine's throughput of requests served on time (meeting both TTFT and TPOT SLOs), a metric often called **goodput**. We sweep target load up to 1.0 on both a datacenter node (1× H100, `Qwen3.6-35B-A3B`) and a personal box (1× DGX Spark, `GPT-OSS-20B`). *(For the full multi-workload breakdown, various ablations, and hourly production traces, see [the paper](https://arxiv.org/abs/2612.26123).)*

<figure class="nf-wrap">
  <div class="figure" data-nimbus-chart="goodput"></div>
  <figcaption><em>Figure 8.</em> Local goodput (on-time locally served requests/s) as target load ramps up on the FreeInference agentic coding trace. Nimbus climbs steadily while every baseline plateaus or collapses under queueing and cache thrashing. All-Remote sits at 0 local goodput.</figcaption>
</figure>

As target load climbs toward 1.0, **Nimbus is the only policy that keeps turning additional traffic into useful local work.** Under heavier load, All-Local and Lazy actually *lose* goodput as queueing and cold prefills thrash the prefix cache, while Eager avoids collapse only by offloading early and plateauing well below capacity. By selectively offloading only the requests that would destabilize the engine, Nimbus keeps the local GPU productive all the way to full load, delivering up to **4.4×** more on-time local work on H100 (and **2.3×** on DGX Spark) than running local-only, with virtually zero SLO violations.

### In Production

We also deployed Nimbus in front of `GLM-5.3-Flash` on 2× H200 GPUs serving ~4.1B prompt tokens/day of live traffic on [FreeInference](https://freeinference.org/), comparing 24 hours of All-Local against 24 hours of Nimbus and replaying 20 [SWE-bench Verified](https://www.swebench.com/) coding-agent trajectories alongside real users.

<div class="nf-prod-grid">
<div class="nf-prod-card">
<div class="nf-prod-eyebrow">48h Live Traffic · 8.1B Tokens</div>
<div class="nf-prod-stat">7.5× fewer SLO misses</div>
<p>Cut local violations from <strong>1.18% → 0.16%</strong> and halved P99 TPOT (<strong>73.2 → 36.7 ms</strong>) while offloading just <strong>2.0%</strong> of requests.</p>
</div>
<div class="nf-prod-card">
<div class="nf-prod-eyebrow">SWE-bench Verified</div>
<div class="nf-prod-stat">2.1× faster tasks</div>
<p>Cut completion time from <strong>62.5 → 29.4 min</strong> and P99 TPOT from <strong>373 → 36 ms</strong> across 20 coding-agent trajectories.</p>
</div>
</div>

---

## Try It Yourself

Nimbus is MIT-licensed as [`llm-nimbus`](https://pypi.org/project/llm-nimbus/) (zero dependencies for the core library; `[server]` adds the standalone proxy and calibration CLI). It fits into existing stacks in three ways:

<div class="nf-deploy-grid" style="margin:1.1em 0 1.4em">
<div class="nf-deploy-card">
<div class="nf-deploy-head"><strong>1. Standalone</strong><span>sidecar process</span></div>
<div class="nf-deploy-mini"><span class="nf-mini-box">Gateway</span><span class="nf-mini-arr">⇄</span><span class="nf-mini-box nimbus">Nimbus</span><span class="nf-mini-arr">⇄</span><span class="nf-mini-box engine">Engine</span></div>
</div>
<div class="nf-deploy-card">
<div class="nf-deploy-head"><strong>2. In gateway</strong><span>Python library</span></div>
<div class="nf-deploy-mini"><span class="nf-mini-group"><span>Gateway</span><span class="nf-mini-box nimbus">Nimbus</span></span><span class="nf-mini-arr">⇄</span><span class="nf-mini-box engine">Engine</span></div>
</div>
<div class="nf-deploy-card">
<div class="nf-deploy-head"><strong>3. In engine</strong><span>HTTP server</span></div>
<div class="nf-deploy-mini"><span class="nf-mini-box">Gateway</span><span class="nf-mini-arr">⇄</span><span class="nf-mini-group engine-wrap"><span class="nf-mini-box nimbus">Nimbus</span><span style="color:var(--green)">Engine</span></span></div>
</div>
</div>

Run the offline simulation (no GPU or API key needed) to compare `eager`, `lazy`, and `certified_commit` (Nimbus's default policy) on the same burst. Watch request `r3` commit past its 170 ms cutoff and deliver its first token in **462.4 ms**, inside its 500 ms SLO:

```bash
git clone --depth 1 https://github.com/HarvardMadSys/Nimbus.git
cd Nimbus && python -m examples.simulation
```

Or embed Nimbus directly in your serving stack:

```python
async def serve(nimbus, request_id, prompt_ids, request, engine, provider, relay):
    async with nimbus.lease(request_id, prompt_tokens=len(prompt_ids)) as lease:
        stream = engine.stream(prompt_ids) if lease.route == "local" else provider.stream(request)
        async for chunk in stream:
            lease.tokens(chunk.count)
            await relay(chunk)
    return lease.summary
```

See the [Nimbus docs](https://harvardmadsys.github.io/Nimbus/) for standalone sidecar setup and the [HybridInference tutorial](https://www.hybridinference.org/tutorial/) for pairing Nimbus with [RouteWise](/blog/routewise-eurosys27/).

---

## Paper & Acknowledgements

- **Paper:** [arXiv:2612.26123](https://arxiv.org/abs/2612.26123)
- **Code & Package:** [github.com/HarvardMadSys/Nimbus](https://github.com/HarvardMadSys/Nimbus) · [`llm-nimbus` on PyPI](https://pypi.org/project/llm-nimbus/) · [Docs](https://harvardmadsys.github.io/Nimbus/)
- **Dataset:** [FreeInference agentic coding trace](https://huggingface.co/datasets/harvardMadsys/freeinference_agentic_trace)

```bibtex
@misc{liu2026hybridinference,
  title         = {Hybrid Inference: Serving {LLMs} on Local {GPUs} with {SLO}-Aware Remote Offloading},
  author        = {Glen Liu and Muxin Tian and Yiyu Liu and Zhaoyuan Su and Juncheng Yang},
  year          = {2026},
  eprint        = {2612.26123},
  archivePrefix = {arXiv},
  primaryClass  = {cs.DC},
  url           = {https://arxiv.org/abs/2612.26123}
}
```

Nimbus is developed at the [Harvard MadSys Lab](https://juncheng.seas.harvard.edu/) at Harvard SEAS. We are grateful to **Harvard SEAS**, **NVIDIA**, and **Google** for their support.
