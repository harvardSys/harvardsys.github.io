+++
title = "The future of local intelligence requires a hybrid inference architecture"
date = 2026-12-08T00:00:00Z
author = "HybridInference Team"
draft = false
tags = ["motivation", "cost", "latency"]
summary = "Small and medium-sized open models are now good enough and cheap enough to run on your own GPUs. Your traffic is still bursty, and that is why the cloud stays in the picture."
# No math here, and KaTeX would read dollar amounts ("$") as math.
math = false
+++

*Originally posted on the [HybridInference blog](https://blog.hybridinference.org/posts/why-local-plus-remote-overflow/).*

For most of the last two years, the default way to ship an LLM feature was simple: call a frontier
API. That default is breaking down. Two trends have converged, and together they make a different
architecture the better choice for most teams: **serve on hardware you own, and overflow to remote
providers only when you have to.**

## 1. 30B models got good, fast

A model with 20–40B parameters fits on one GPU. This class has improved faster than almost any
other. Here are the newest open-weight releases on the
[Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models)
(v5.1.1, the current version, as of December 27, 2026):

| Release | Model | Size | Index |
|---|---|---|---:|
| Nov 2026 | [Inkling 2 Mini](https://artificialanalysis.ai/models/inkling-2-mini) | 26B / 5.4B active | 19 |
| Dec 2026 | [Qwen4-35B-A3B](https://artificialanalysis.ai/models/qwen4-35b-a3b) (xhigh) | 35B / 3B active | 24 |
| Dec 2026 | [Muse Glimmer 1.5](https://artificialanalysis.ai/models/muse-glimmer-1-5) (xhigh) | 30B dense | **31** |

The median open-weight model in this size class scores 17. For scale, on the same index:

| Release | Model | Size | Index |
|---|---|---|---:|
| Oct 2026 | [Mistral Large 4](https://artificialanalysis.ai/models/mistral-large-4) | 1.1T / 52B active | 24 |
| Oct 2026 | [Claude Haiku 5.5](https://artificialanalysis.ai/models/claude-haiku-5-5) | undisclosed | 34 |
| Dec 2026 | [Claude Opus 5.6](https://artificialanalysis.ai/models/claude-opus-5-6) | undisclosed | 65 |

Two months after Mistral Large 4, Qwen4-35B-A3B matches it with **3B** active parameters per
token instead of 52B. Muse Glimmer 1.5 lands **3 points** behind Claude Haiku 5.5, a proprietary
model released two months earlier. The frontier is still far ahead.

(Artificial Analysis moved the index to v5 in November 2026 and hasn't re-scored older small
models such as gpt-oss-20B, Qwen3.5 27B and Gemma 4 31B on it yet. On the old v4 scale, Qwen3.5
27B matched GPT-5 (medium) in February 2026, about six and a half months after GPT-5's release.)

Most production traffic (summarization, extraction, classification, routine coding help,
retrieval-augmented chat) doesn't need the frontier. It needs a model that is good enough, fast,
and cheap.

## 2. and they cost a fraction to run

On [FreeInference](https://freeinference.org/), most traffic comes from coding agents, and agent
traffic looks nothing like chat. **96.5%** of prompt tokens are cache hits, and the median prompt
is 170k tokens. One session in a hundred runs more than 880 turns, and one in a hundred reaches
785k tokens of context.

So take one long agent session: **1,000 turns, with the context growing from 10k to 800k tokens.**
Each turn adds 600 new input tokens and returns 60 output tokens. Everything else in the prompt is
a cache hit. That is **404M cached tokens** per session, against 0.6M new input tokens and 0.06M
output tokens. At December 2026 list prices:

| Model | New input | Cached input | Output | **Per session** |
|---|---:|---:|---:|---:|
| Claude Fable 5.2 | $6.00 | $80.88 | $2.40 | **$89.28** |
| Claude Opus 5.6 | $3.00 | $80.88 | $1.20 | **$85.08** |
| GPT-6.2 Sol | $2.50 | $76.22 | $0.80 | **$79.53** |
| Claude Sonnet 5.6 | $1.50 | $40.44 | $0.60 | **$42.54** |
| Qwen4-35B-A3B (Alibaba) | $0.03 | $1.21 | $0.02 | **$1.27** |

Two things stand out. First, **cache reads are 91–96% of every bill.** Output hardly matters in an
agent loop; the price of a cached token decides the bill. Second, that price varies a lot: $0.003
per million tokens for Qwen4-35B-A3B against $0.10–$0.20 for Claude, and $0.10 for GPT-6.2 Sol,
doubled to $0.20 once the prompt passes 272k tokens. A Qwen4-35B-A3B session costs **$1.27**:
**33×** less than Claude Sonnet 5.6 and **63×** less than GPT-6.2 Sol.

The context window matters too. Qwen3.6-35B-A3B isn't in the table: its 262k-token window can't
hold this session. Which provider you pick matters as well, and we come back to that below.

You can change the turns, context and tokens per turn in the
[interactive calculator on our homepage](https://www.hybridinference.org/#motivation).

## 3. So run it locally. But not *only* locally.

A ~30B MoE model fits on one modern GPU. If you already own GPUs, or rent them by the month,
serving your steady base load on them costs nothing extra per token, keeps data in-house, and
removes a dependency on someone else's uptime.

But local capacity is fixed and traffic isn't. If you size the deployment for average load, every
burst becomes a queue: time-to-first-token (TTFT) climbs from hundreds of milliseconds to tens of
seconds, and your p99 latency SLO is gone. If you size it for the peak, you pay for idle GPUs most
of the day.

We see this on FreeInference. In one week of its
[public trace](https://huggingface.co/datasets/harvardMadsys/freeinference_agentic_trace)
(August 30 to September 5, 2026: 190,544 requests from 2,047 agent sessions), the average was 19
requests a minute, but the busiest minute had **102**, 5.4× the average. Hourly volume ranged from
4 requests to 2,315. Prompt tokens burst the same way: the peak minute carried 5.7× the average.

Overflow absorbs those bursts. We put [Nimbus](/blog/nimbus-admission-control/#in-production) in
front of GLM-5.3-Flash on 2× H200 GPUs serving live FreeInference traffic (about 4.1B prompt
tokens a day). Compared with 24 hours of local-only serving, SLO misses fell **7.5×**, from 1.18% to
0.16% of requests, and only **2%** of requests left our GPUs.

> Local-only means choosing between missing your SLO and overprovisioning. Overflow removes that
> choice: you provision for the base load and rent capacity for the peaks.

## 4. And don't overflow to a single provider

Once you send traffic to the cloud, a new problem appears. Several providers usually serve the same
open-weight model, and:

- **Their latency moves.** In the same FreeInference week, the hourly median TTFT of our busiest
  provider for DeepSeek V4 Flash ranged from 0.4 s to 4.5 s, and hourly p99 reached 59 s. The model
  didn't change; the provider's load did.
- **Their prices differ and change.** We track every OpenRouter endpoint for Qwen3.6-35B-A3B at
  [openrouter-price.agentic-system.org](https://openrouter-price.agentic-system.org). For a workload of
  100M tokens a month with 90% cache hits, the cheapest endpoint changed about 100 times between
  October 1 and December 13, 2026. Some providers price dynamically; others undercut with fp4 weights.
  The priciest endpoint costs about 4× the cheapest.
- **Cheapest is rarely fastest.** A fixed choice, or a fixed weight split, leaves either latency or
  money on the table.

The right unit of decision is **the request**, not the deployment.

## 5. How HybridInference does it

[HybridInference](https://github.com/HarvardMadSys/hybridInference) is an open-source LLM gateway
built on this idea. Two components do the hard parts:

- **[Nimbus](/blog/nimbus-admission-control/)** runs beside each local engine and decides, request by
  request, whether the GPU can meet the TTFT SLO. If it can't, Nimbus hands the request to the cloud
  while the cloud can still meet it.
- **[RouteWise](/blog/routewise-eurosys27/)** chooses which remote provider serves each overflowed
  request, minimizing average TTFT within a cost budget you set with one knob. It is described in our
  EuroSys '27 paper.

Your steady traffic stays on hardware you own, bursts go to whichever provider is fastest for your
budget right now, and your application sees one OpenAI-compatible endpoint.

![Request flow: your app sends every request to one endpoint. Nimbus checks whether a local GPU can meet the TTFT SLO. If yes, the request runs on your local GPUs (about 98% of requests on FreeInference). If no, it overflows to RouteWise, which picks the fastest remote provider within your budget.](hybrid-architecture.svg "Every request is decided on its own: Nimbus keeps it local when the GPU can meet the SLO, and RouteWise picks a provider for the rest. Shares are from 24 hours of Nimbus serving live FreeInference traffic (section 3).")

*Notes: traffic, cache and TTFT numbers come from one week (August 30 to September 5, 2026) of the
public FreeInference agentic trace
([harvardMadsys/freeinference_agentic_trace](https://huggingface.co/datasets/harvardMadsys/freeinference_agentic_trace),
CC-BY-4.0), a released subset of FreeInference traffic. The overflow numbers come from 24 hours of
local-only and 24 hours of Nimbus serving; see the
[Nimbus post](/blog/nimbus-admission-control/#in-production). Session costs use list prices on
December 27, 2026: Claude bills new prompt tokens as 5-minute cache writes (1.25× input), GPT-6.2
Sol bills them as 30-minute cache writes ($2.50 per million) and bills prompts over 272k tokens at
2× input and cache rates and 1.5× output, and Qwen4-35B-A3B is priced in Alibaba
Model Studio's Global region. Check the providers' pricing pages before you rely on them.*
