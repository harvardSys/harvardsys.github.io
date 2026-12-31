+++
title = "RouteWise: Latency–Cost Optimization for Multi-Provider LLM Routing"
date = 2026-12-24T00:00:00Z
author = "HybridInference Team"
draft = false
tags = ["LLM", "serving", "routing"]
showToc = true
summary = "Several providers can serve the same open-weight model. They bill differently, and their response times change throughout the day. Where you send each request affects both your bill and how long users wait."
# No math here, and KaTeX would read dollar amounts ("$") as math.
math = false
+++

*Originally posted on the [HybridInference blog](https://blog.hybridinference.org/posts/routewise-eurosys27/).*

You’re using a coding assistant to edit a file. Two providers serve the same model. One charges 20% less. The other starts streaming the reply half a second sooner. Which would you pick? What if the cheaper provider catches up a few minutes later?

[**RouteWise**](https://github.com/HarvardMadSys/RouteWise) makes that choice for every request. It estimates what each provider would charge, then uses recent response times to decide where to send the request. If the first token is slow to arrive, RouteWise can send a copy to a second provider and stream the reply from whichever one returns a token first.

> We replayed the same day of traffic against live MiniMax-M3 endpoints. OpenRouter Auto chose among metered APIs, while RouteWise could also use prepaid subscriptions. In its cost-first configuration, RouteWise improved on OpenRouter Auto in three ways.
>
> - **18.9% lower total cost**, including one day’s share of the subscription fees
> - **23.2% lower mean time to first token (TTFT)**
> - **74.6% fewer requests without a first token after three seconds**, down from 465 to 118

How much faster could you go if you spent a little more? The five teal dots in Figure 1 show five RouteWise settings. From left to right, the cost rises as the average wait falls. The last step along the line cost an extra $0.12 for the whole day and shaved just 10 milliseconds off the average wait.

<figure class="rw-paper" id="replay-results">
  <div class="rw-pair">
    <a href="replay-frontier.svg" class="rw-zoom" target="_blank" rel="noopener" title="Open full-size figure"><img src="replay-frontier.svg" alt="Total cost versus mean TTFT for 11 policies. Lower and farther left is better."></a>
    <a href="replay-slo.svg" class="rw-zoom" target="_blank" rel="noopener" title="Open full-size figure"><img src="replay-slo.svg" alt="Share of requests that missed the three-second deadline and total cost for each policy. RouteWise missed between 0.50% and 0.83%."></a>
  </div>
  <figcaption><em>Figure 1.</em> Each of the 11 policies handled the same 14,233 requests over 24 hours. Points closer to the lower left cost less and respond faster. The bars show the share of requests that missed our service-level objective (SLO) of returning the first token within three seconds. OR stands for OpenRouter. The number after RouteWise is α, which ranges from 0 to 1. Higher values favor speed.</figcaption>
</figure>

<div id="the-problem"></div>

## You’ve picked a model. Why does the provider matter?

A coding agent reads a repository, edits a file, runs the tests, and sends the results back to the model. The test failure might fit on one line, yet the model may have to read most of the conversation again. Over one week on [FreeInference](https://freeinference.org/), we recorded 754,750 requests from coding agents. They averaged **93,362 input tokens** per request, and **93%** of those tokens came from cached prefixes.

When more than nine out of ten input tokens hit the cache, the price of cached input can make a big difference to your bill. Even if your team has settled on a model, you may save money by sending some requests to a different provider. Before comparing prices and response times, check that each provider’s model precision and content filters meet your application’s requirements. RouteWise routes traffic only among the providers you’ve selected.

In [HybridInference](https://www.hybridinference.org/), [Nimbus](/blog/nimbus-admission-control/) decides whether a local GPU can serve a request on time. When a request goes to the cloud, RouteWise picks a provider. If you rely entirely on APIs, you face that choice on every request.

### Three ways to pay for the same model

- **On-demand API.** You pay for the tokens you use. Providers price input and output separately and usually offer a discount on cached input.
- **Quota subscription.** A fixed fee buys a set number of requests per billing window. Each call uses one request from your quota, which resets at the end of the window.
- **Concurrency subscription.** A fixed fee buys a set number of slots for simultaneous requests. Each request occupies one slot until it finishes. You can then reuse that slot immediately.

### How much can latency vary at the same price?

Five providers quoted identical rates for MiniMax-M3. Each charged $0.30 per million input tokens and $1.20 per million output tokens. Yet over a 24-hour replay, **StreamLake took about twice as long as MiniMax to return the first token** on average.

<figure class="rw-paper">
  <div class="rw-providers" role="img" aria-label="Eight options for serving MiniMax-M3, with mean times to first token ranging from about 0.72 to 1.6 seconds. Of the six metered providers, only GMICloud charged 20% less for both input and output.">
    <header><span></span><span>Mean TTFT (s)</span><span>USD per 1M tokens</span></header>
    <div style="--ink-bar:#59a14f;--delay:36.20%;--output:80%"><span>Concurrency</span><div><i></i></div><div><small>Fixed fee</small></div></div>
    <div style="--ink-bar:#1f77b4;--delay:38.01%;--output:80%"><span>MiniMax</span><div><i></i></div><div><i></i><i></i></div></div>
    <div style="--ink-bar:#6b4c3b;--delay:38.30%;--output:80%"><span>Quota</span><div><i></i></div><div><small>Fixed fee</small></div></div>
    <div style="--ink-bar:#17becf;--delay:41.94%;--output:80%"><span>Together</span><div><i></i></div><div><i></i><i></i></div></div>
    <div style="--ink-bar:#e377c2;--delay:54.14%;--output:80%"><span>Novita</span><div><i></i></div><div><i></i><i></i></div></div>
    <div style="--ink-bar:#8e63b0;--delay:59.69%;--output:64%"><span>GMICloud</span><div><i></i></div><div><i></i><i></i></div></div>
    <div style="--ink-bar:#f28e2b;--delay:74.18%;--output:80%"><span>AtlasCloud</span><div><i></i></div><div><i></i><i></i></div></div>
    <div style="--ink-bar:#7f7f7f;--delay:79.88%;--output:80%"><span>StreamLake</span><div><i></i></div><div><i></i><i></i></div></div>
    <footer><span></span><div><span>0</span><span>0.5</span><span>1</span><span>1.5</span><span>2</span></div><div><span>0</span><span>0.5</span><span>1</span><span>1.5</span></div></footer>
  </div>
  <figcaption><em>Figure 2.</em> Approximate mean TTFT over 24 hours and token prices for MiniMax-M3. On the right, the lighter bars show input prices and the darker bars show output prices. Both subscriptions charge a fixed fee.</figcaption>
</figure>

On price alone, GMICloud wins. But compared with MiniMax, it kept users waiting about 0.4 seconds longer on average. **Would you wait an extra 0.4 seconds to save 20%?**

## How RouteWise makes the decision

Before sending a request, RouteWise estimates its cost at each available provider and assigns each provider a probability. The gateway uses those probabilities to pick one provider for the primary request. While it waits for the first token, it gets a second chance to act. Is there still time for a backup to help?

### How much would this request cost?

Suppose you have one request left in your quota. A metered API would charge just $0.01 for the request in front of you. Should you use the quota now or save it for a potentially more expensive request later? To compare the options, RouteWise assigns each provider an **effective cost** in dollars for this request.

- **Metered API.** RouteWise adds up the charges for uncached input, cached input, and expected output. It estimates output length from past requests with similar input lengths. If it can’t estimate how much of the input will hit the cache, it prices all input at the uncached rate.
- **Request quota.** Using a call now means giving up a chance to save money later. RouteWise represents this opportunity cost with a threshold that rises as you use up the quota. As the quota dwindles, RouteWise reserves it for requests that would cost more on a metered API.
- **Concurrency slot.** When a slot is free, using it has zero marginal cost. When all slots are busy, RouteWise takes that provider out of the pool until a slot opens up.

The quota threshold rises exponentially with usage. For example, if it starts at $0.001 and ends at $0.10, it reaches $0.01 exactly halfway through the quota. Beyond that point, the $0.01 request is a better fit for a metered API. How do we choose the lower and upper bounds in practice? For each request, we find the lowest price among the metered APIs. We then take the 10th and 90th percentiles of those prices.

Which requests actually used the quota? When all concurrency slots were busy, just **3.1%** of eligible requests generated more than 50 tokens. Yet in the cost-first configuration, those requests accounted for **16.5%** of the calls that used the quota.

<figure class="rw-paper">
  <div class="rw-pair">
    <a href="mechanism_quota_by_length.svg" class="rw-zoom" target="_blank" rel="noopener" title="Open full-size figure"><img src="mechanism_quota_by_length.svg" alt="Requests served under the quota, grouped by response length for each configuration. The bottom row includes all eligible requests."></a>
    <a href="mechanism_quota_over_time.svg" class="rw-zoom" target="_blank" rel="noopener" title="Open full-size figure"><img src="mechanism_quota_over_time.svg" alt="Quota usage by policy over 24 hours. The dashed line marks the limit of 4,500 requests per window."></a>
  </div>
  <figcaption><em>Figure 3.</em> The bars group requests by response length. The bottom row shows all eligible requests. The percentage at the end of each row is the share with responses longer than 50 tokens. The lines track quota usage over the day, with a dashed line marking the limit of 4,500 requests per window.</figcaption>
</figure>

### How fast can we go within a cost limit? {#provider-mix}

For each incoming request, the **Provider Mixer** solves a small linear program. It chooses a probability for each available provider to minimize the expected time to first token while keeping the expected effective cost within a limit.

Let π<sub>j</sub> be the probability of picking provider j, t̄<sub>j</sub> its mean TTFT over the past 15 minutes, and c<sub>j</sub> its effective cost for this request. Summing over the available providers gives us the following optimization problem.

<div class="rw-lp" role="math" aria-label="Minimize expected time to first token subject to an expected effective cost of at most B sub alpha. The probabilities must be nonnegative and sum to one.">
  <span>Minimize</span><i>∑<sub>j</sub> π<sub>j</sub> t̄<sub>j</sub></i>
  <span>subject to</span><i>∑<sub>j</sub> π<sub>j</sub> c<sub>j</sub> ≤ B<sub>α</sub></i>
  <span></span><i>∑<sub>j</sub> π<sub>j</sub> = 1, π<sub>j</sub> ≥ 0</i>
</div>

You set the cost limit B<sub>α</sub> by choosing **α**. At α = 0, RouteWise picks a provider with the lowest effective cost. At α = 1, it can pick the fastest provider. At α = 0.5, the limit is halfway between the lowest and highest effective costs for this request. The limit applies to the expected effective cost of the primary request. An individual call can cost more, and a backup can incur additional charges.

**Why do we need at most two providers?** Plot each provider’s cost and mean TTFT as a point. Varying the traffic split between two providers traces the line segment connecting their points. The lower edge of all the possible mixes forms the Pareto frontier. It shows the lowest latency we can achieve for a given cost limit. At a corner, one provider is enough. Between corners, the mixer needs only the two providers at either end of the segment. The gateway uses the resulting probabilities to pick one primary for each request.

As providers speed up or slow down, the mix changes. The gateway measures TTFT on live requests. Even when a provider gets no traffic, the gateway sends it lightweight probes so it can detect a recovery and start sending requests back.

### When should the gateway send a backup?

Suppose the SLO gives us three seconds to return the first token. We’ve already waited two seconds. A backup has just one second left to help. If we keep waiting, how likely is the primary to make the deadline on its own?

**Smart Hedging** looks at two groups of past requests. For the primary provider, it considers only requests that were still waiting for their first token after two seconds. What fraction went on to miss the three-second deadline? For the backup provider, it asks how often a fresh request took more than one second to return its first token.

Suppose the answers are 20% and 5%. If the two providers’ delays are independent, the probability that both miss the deadline is 20% × 5% = 1%. Running them together gives us a 99% chance that at least one will respond in time.

<figure class="rw-paper">
  <a href="figure05_smart_hedging_timeline.svg" class="rw-zoom" target="_blank" rel="noopener" title="Open full-size figure"><img src="figure05_smart_hedging_timeline.svg" alt="The primary starts at time zero. If needed, the backup starts at the last feasible moment t* and races the primary to the deadline."></a>
  <figcaption><em>Figure 4.</em> The primary request is blue and the backup is green. The gateway sends the backup only if the primary still hasn’t returned its first token at the last feasible moment, t*.</figcaption>
</figure>

At each checkpoint, the router estimates which backups, paired with the primary, could meet the target probability of success. If it can still meet the target at the next checkpoint, it waits. At the last feasible checkpoint, it sends the request to the cheapest qualifying backup. The gateway forwards the response stream from whichever provider returns a token first and cancels the other request. Both calls can incur charges.

If no backup can bring the estimated chance of success up to the target, the gateway waits for the primary alone. The estimate depends on how independently the providers behave. If they share an upstream bottleneck, both can slow down at once, and we may overestimate the chance of meeting the deadline.

## How does routing affect the bill and the wait?

### Replaying a day of traffic on live endpoints

We took 24 consecutive hours of request arrival times from BurstGPT, paired them with ShareGPT prompts, and replayed the same 14,233 requests under 11 policies. To expose the policies to similar conditions, we ran all 11 replays in parallel, staggering their starts by one minute. We gave each prompt a unique prefix so one replay couldn’t reuse another’s cached input.

How much can you save by combining metered APIs with prepaid subscriptions? Figure 1 shows the results. RouteWise had access to six metered APIs, two concurrency slots, and a request quota that we emulated on a designated MiniMax endpoint. The two subscriptions added up to $1.50 per day in prorated fees. OpenRouter Auto used metered endpoints throughout.

At α = 0, RouteWise spent $0.96 on metered calls. Including subscriptions brought the total to **$2.46**, compared with **$3.03** for OpenRouter Auto. We counted a request as an SLO violation if it failed or took more than three seconds to return its first token. We calculated mean TTFT over successful requests only. Across 14,233 requests per policy, violations fell from **465 (3.27%)** with OpenRouter Auto to **118 (0.83%)** with RouteWise. Because the two setups had access to different resources, the results reflect both the subscriptions and the routing decisions.

We could spend even less. Greedy-cost, which always picked the cheapest option, spent just $1.97 but missed the SLO 443 times. Raising RouteWise’s α from 0.5 to 1 cost an extra $0.34 over the day and cut mean TTFT from 743 to 705 ms. Would you spend another $0.34 a day to save an average of 38 ms per request?

### When the cheapest provider slows down {#provider-rebalancing}

During the 24-hour replay, GMICloud charged 20% less for both input and output than the other five metered providers. At α = 0.5, RouteWise sent GMICloud as much as **23%** of the traffic. As its rolling mean TTFT rose from about 1 second to 1.9 seconds, its share fell to **zero**.

<figure class="rw-paper rw-rebalancing">
  <a href="mechanism_lp_rebalancing.svg" class="rw-zoom" target="_blank" rel="noopener" title="Open full-size figure"><img src="mechanism_lp_rebalancing.svg" alt="Between hours 10 and 24, GMICloud’s rolling mean TTFT rises while its share of traffic drops to zero. Both are shown in purple."></a>
  <figcaption><em>Figure 5.</em> Follow GMICloud in purple. The top panel shows its rolling mean TTFT and the bottom panel shows its share of traffic. The dashed black line shows the measured mean TTFT across all requests. The chart covers hours 10 through 24 of the replay in 20-minute intervals. We combined adjacent intervals when there were too few samples.</figcaption>
</figure>

GMICloud stayed available throughout and never hit a rate limit. If we’d tracked only whether requests succeeded, we’d have missed the fact that users were waiting nearly a second longer. By recalculating the mix from recent latency measurements, RouteWise could shift traffic away while the endpoint was still responding.

### How much did the backup help?

How long would users have waited if we’d sent only the primary request? During the replay, we let both calls run until they returned a first token. Whenever we observed the primary’s first token, we used its arrival time to estimate the wait without a backup. That let us isolate the effect of the backup while keeping the choice of primary fixed.

The trigger rate is the share of requests that prompted a backup. The backup win rate is the fraction of those races in which the backup returned a token first. P99 TTFT is the time by which 99% of requests received their first token.

Each arrow goes from the estimate for the primary alone to the measured result with backups enabled. For the last column, we estimated the cost of the calls that lost the race and divided it by the metered charges recorded for that run. The denominator excludes subscription fees.

| α | Trigger rate | Backup wins | SLO miss rate | P99 TTFT (s) | Est. cost share |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 7.8% | 52% | 3.11% → 0.83% | 7.96 → 2.84 | 11.8% |
| 0.25 | 7.6% | 48% | 2.68% → 0.50% | 6.01 → 2.68 | 10.8% |
| 0.5 | 6.4% | 47% | 2.32% → 0.61% | 5.51 → 2.68 | 7.8% |
| 0.75 | 5.9% | 48% | 2.36% → 0.50% | 4.98 → 2.65 | 6.3% |
| 1 | 5.2% | 46% | 1.98% → 0.54% | 4.37 → 2.72 | 5.4% |

At α = 0, RouteWise sent a backup for **7.8%** of requests. The backup returned a token first in **52%** of those races. We estimated that the losing calls cost the equivalent of **11.8%** of the recorded metered charges. With the primary alone, we estimated a P99 TTFT of **7.96 seconds**. With backups enabled, we measured **2.84 seconds**, below the three-second target.

### From chat to coding agents

Next, we replayed two longer traces in a simulator, sampling each provider’s latency from the distribution we measured on live endpoints. That let us change the workload while keeping the same set of providers.

<figure class="rw-paper">
  <div class="rw-pair">
    <div>Chat · BurstGPT (30 days)<a href="sim30d_slo_violations.svg" class="rw-zoom" target="_blank" rel="noopener" title="Open full-size figure"><img src="sim30d_slo_violations.svg" alt="SLO violations and relative costs for chat requests. At α = 0.75, the violation rate was 0.1%."></a></div>
    <div>Agents · FreeInference (7 days)<a href="prod7d_slo_violations.svg" class="rw-zoom" target="_blank" rel="noopener" title="Open full-size figure"><img src="prod7d_slo_violations.svg" alt="SLO violations and relative costs for coding agent requests. At α = 0.25, the violation rate was 0.1%."></a></div>
  </div>
  <figcaption><em>Figure 6.</em> Bar length shows the share of requests that waited more than three seconds for the first token. The multiplier at the end of each row gives the policy’s cost relative to Greedy-cost.</figcaption>
</figure>

Compared with Greedy-latency, which always picks the fastest provider, RouteWise **cut costs by 13%** for chat at α = 0.75 and **by 19%** for coding agents at α = 0.25. In both replays, the SLO violation rate fell from 0.9% to 0.1%.

The inputs looked very different. In the BurstGPT replay, requests averaged just 456 input tokens, and we disabled prefix caching. A FreeInference agent request could include a long cached conversation with just a few new lines of tool output at the end. We priced cache hits at each provider’s discounted rate.

The same quota and concurrency slots covered about one in five chat requests but **less than 9%** of coding agent requests. For coding agents, the bill depended largely on how the gateway split traffic among the metered APIs.

### What if the estimates are wrong?

We tested two kinds of estimation error in the 30-day BurstGPT replay. First, we tripled the router’s estimates of output length. Total cost rose by **1.4% to 4.1%** across configurations. Most replies in this workload were short, which limited the impact of the error. A workload dominated by long responses could look different.

Next, we gave three providers identical prices. For ten minutes every hour, we tripled the fastest provider’s TTFT. We set a two-second deadline for the first token and varied how quickly the router learned about the slowdown.

| Routing during the slowdown | Requests with TTFT above 2 s |
| --- | ---: |
| Stale latency estimates, primary only | 44% |
| Instantly updated latency estimates, primary only | 12% |
| Stale latency estimates, Smart Hedging enabled | About 10% |

Why did a router with stale estimates and a backup miss fewer deadlines than one with up-to-date estimates and no backup? Even if you know a provider’s current latency distribution perfectly, you can’t tell how long the next request will take. Once the request is in flight, the gateway can use one more observation — **how long the user has already waited for this particular request.**

## Try it locally

Here’s how the [Provider Mixer](#provider-mix) handles three hypothetical providers. Keep their prices fixed and raise B’s mean TTFT from 600 to 900 ms. Watch what happens to the traffic split. Once you’ve installed the package, the example runs offline without an API key.

```bash
python -m pip install llm-routewise
```

```python
from llm_routewise import Candidate, route_once

for b_ms in (600, 900):
    pool = [
        Candidate("A", cost_usd=0.001, latency_ms=1200),
        Candidate("B", cost_usd=0.002, latency_ms=b_ms),
        Candidate("C", cost_usd=0.003, latency_ms=400),
    ]
    plan = route_once(pool, alpha=0.5)
    print(b_ms, dict(plan.weights))
```

```text
600 {'B': 1.0}
900 {'A': 0.5, 'C': 0.5}
```

Each cost in the example is **per request**. `plan.weights` gives the probability of choosing each provider, and `plan.provider` tells you which primary the mixer picked for this request. Sending half the traffic to A and half to C costs $0.002 per request on average, the same as sending everything to B. The split gives a mean TTFT of (1,200 + 400) ÷ 2 = 800 ms. Try replacing 900 with 750 and running the example again. As soon as B beats the 800 ms average of the split, it gets all the traffic back.

For metered APIs, the [Python library](https://harvardmadsys.github.io/RouteWise/) also provides a stateful `Router` that updates its estimates as your application reports request outcomes. Your application keeps the API keys and sends the requests. To run the gateway, follow the [HybridInference tutorial](https://www.hybridinference.org/tutorial/#routewise).

Thanks to the [FreeInference](https://huggingface.co/datasets/harvardMadsys/freeinference_agentic_trace), BurstGPT, and ShareGPT teams for the request traces and prompts.
