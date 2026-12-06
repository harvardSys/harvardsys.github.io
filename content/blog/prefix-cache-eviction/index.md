+++
title = 'When Fancy Eviction Fails: Rethinking Cache Replacement for LLM Prefix Reuse'
date = 2026-11-07T18:00:00-05:00
author = 'Yiyu Liu'
draft = false
tags = ['LLM', 'caching', 'cache-eviction', 'KV-cache', 'serving', 'systems']
showToc = true
summary = 'We evaluated 14 cache eviction algorithms on two production LLM traces. None of them beat LRU. Here is why, and what does help.'

tldr = 'Prefix-cache reuse comes almost entirely from the steady pacing of active sessions, so recency predicts it well and thirteen more advanced eviction algorithms give LRU nothing. The remaining gap to the offline optimum is not a ranking problem: it comes from one-hit prompts, from misses that cost different amounts of compute, and from a few huge sessions. Keep LRU and add one signal at a time for whichever of those a deployment actually has.'
+++

For decades, LRU has served as the classic baseline for caching research to beat. In web caches, databases, and operating systems, modern algorithms like ARC, LIRS, and S3-FIFO comfortably outperform simple recency.

LLM prefix caching tells the opposite story. Across two large production traces from FreeInference and Chutes, we benchmarked 14 eviction algorithms against standard LRU. To our surprise, none of them beat LRU. Advanced frequency filters, quick-demotion queues, and learned policies all failed to outperform recency. Most algorithms are close to LRU, while several collapse dramatically.

Yet there is still headroom left to claim. Why can't any modern replacement policy beat a decades-old heuristic to capture it? Prefix reuse breaks the fundamental assumptions eviction algorithms were built on.

## Fancy eviction algorithms do not beat LRU

To see whether sophisticated replacement policies deliver on their promise, we benchmarked 14 algorithms across realistic cache capacities, from a single GPU's memory up to terabyte-scale pools.

### Setup

In our paper, [When Fancy Eviction Fails: Rethinking Cache Replacement For LLM Prefix Reuse](https://arxiv.org/abs/2609.28870), we evaluated 14 online algorithms alongside Belady's offline optimum across two production traces, [FreeInference](https://freeinference.org/) and [Chutes](https://chutes.ai/), totaling over 20 billion processed tokens. We simulated per-replica GPU HBM (24 to 120 GiB) and global pool tiers (0.25 to 12 TiB) using [PrefixSim](https://github.com/cacheMon/PrefixSim), an open-source simulator built on libCacheSim that enforces request-level residency so that all blocks of a request must be resident in memory during its prefill.

| | FreeInference | Chutes |
| --- | ---: | ---: |
| Requests | 327.5K | 515.8K |
| In multi-turn sessions | 34.3% | 26.1% |
| Span | 7.0 days | 130.9 days |
| Tokens processed | 10.5B | 9.7B |
| Unique tokens | 0.63B | 2.23B |
| Average request | 32.0K tokens | 18.7K tokens |

The 14 evaluated algorithms span several distinct design paradigms based on their primary eviction signal: simple recency (LRU), quick demotion (ARC, SIEVE, S3-FIFO, S4-FIFO, LIRS), frequency tracking (LFU, W-TinyLFU), analytic modeling (LHD), machine-learned policies (LeCaR, LRB, 3LCache), and prefix-specific heuristics (Workload-aware, AsymCache).

### The results

Across this grid, shown in [Figure 1](#fig-grid), no online algorithm reliably outperforms default LRU.

{{< diagram id="fig-grid" size="wide" caption="*Figure 1.* Block hit ratio for fourteen online algorithms and Belady's offline optimum, at four cache sizes on both traces. Shaded groups are per-replica HBM, and 1 TiB is a global pool. LRU is the first bar of each group, so an algorithm beats it only where its bar is taller, and almost none do. The axis starts at 0.45 on FreeInference and 0.35 on Chutes." >}}
<div class="fig-legend">
  <span><i class="fig-key fig-key--box" style="--c: #d62728"></i>LRU</span>
  <span><i class="fig-key fig-key--box" style="--c: #9467bd"></i>ARC</span>
  <span><i class="fig-key fig-key--box" style="--c: #7f7f7f"></i>SIEVE</span>
  <span><i class="fig-key fig-key--box" style="--c: #2ca02c"></i>S3-FIFO</span>
  <span><i class="fig-key fig-key--box" style="--c: #00611f"></i>S4-FIFO</span>
  <span><i class="fig-key fig-key--box" style="--c: #17becf"></i>LIRS</span>
  <span><i class="fig-key fig-key--box" style="--c: #ff7f0e"></i>LHD</span>
  <span><i class="fig-key fig-key--box" style="--c: #8c564b"></i>LFU</span>
  <span><i class="fig-key fig-key--box" style="--c: #4b5563"></i>W-TinyLFU</span>
  <span><i class="fig-key fig-key--box" style="--c: #1f77b4"></i>LeCaR</span>
  <span><i class="fig-key fig-key--box" style="--c: #393b79"></i>3LCache</span>
  <span><i class="fig-key fig-key--box" style="--c: #800000"></i>LRB</span>
  <span><i class="fig-key fig-key--box" style="--c: #e377c2"></i>Workload-aware</span>
  <span><i class="fig-key fig-key--box" style="--c: #aec7e8"></i>AsymCache</span>
  <span><i class="fig-key fig-key--box" style="--c: #c8a400"></i>Belady (OPT)</span>
</div>
<div class="fig-plots fig-plots--1">
  <figure class="fig-plot">
    <div class="fig-plot-title">FreeInference</div>
    <div class="fig-plot-sub">Taller is better</div>
    {{< plotly height="380" alt="Grouped vertical bars of block hit ratio on the FreeInference trace, one group per cache size at 24, 48, 96 GiB and 1 TiB, with fifteen bars per group: fourteen online algorithms and Belady's offline optimum. Within each group every bar is nearly the same height except LFU, which is far shorter throughout, and Belady, which is the tallest. LRU, the first bar of each group, reaches 0.611, 0.839, 0.918 and 0.938, and Belady reaches 0.692, 0.889, 0.934 and 0.940. The groups rise steeply with cache size and the spread between algorithms narrows as they do." >}}
    {
      "decimals": 3,
      "xname": "Cache size",
      "data": [
        {"type": "bar", "name": "LRU", "color": "#d62728", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6107, 0.8387, 0.9175, 0.9376]},
        {"type": "bar", "name": "ARC", "color": "#9467bd", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6165, 0.8432, 0.9194, 0.9379]},
        {"type": "bar", "name": "SIEVE", "color": "#7f7f7f", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6163, 0.8392, 0.9177, 0.9379]},
        {"type": "bar", "name": "S3-FIFO", "color": "#2ca02c", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6209, 0.8358, 0.9123, 0.9376]},
        {"type": "bar", "name": "S4-FIFO", "color": "#00611f", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6212, 0.838, 0.9148, 0.9381]},
        {"type": "bar", "name": "LIRS", "color": "#17becf", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6138, 0.8408, 0.9158, 0.9348]},
        {"type": "bar", "name": "LHD", "color": "#ff7f0e", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6235, 0.8441, 0.9189, 0.9376]},
        {"type": "bar", "name": "LFU", "color": "#8c564b", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.5155, 0.5305, 0.5354, 0.589]},
        {"type": "bar", "name": "W-TinyLFU", "color": "#4b5563", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.607, 0.8148, 0.8662, 0.7677]},
        {"type": "bar", "name": "LeCaR", "color": "#1f77b4", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6177, 0.841, 0.918, 0.9378]},
        {"type": "bar", "name": "3LCache", "color": "#393b79", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6168, 0.8369, 0.9133, 0.9373]},
        {"type": "bar", "name": "LRB", "color": "#800000", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.5789, 0.7897, 0.8944, 0.9357]},
        {"type": "bar", "name": "Workload-aware", "color": "#e377c2", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6137, 0.8385, 0.9147, 0.9369]},
        {"type": "bar", "name": "AsymCache", "color": "#aec7e8", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6107, 0.8387, 0.9175, 0.9376]},
        {"type": "bar", "name": "Belady (OPT)", "color": "#c8a400", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.692, 0.8889, 0.9337, 0.9397]}
      ],
      "layout": {
        "barmode": "group",
        "bargap": 0.25,
        "bargroupgap": 0.05,
        "xaxis": {"title": {"text": "Cache size"}},
        "yaxis": {"title": {"text": "Block hit ratio"}, "range": [0.45, 0.96], "dtick": 0.1},
        "shapes": [{"type": "rect", "xref": "x", "yref": "paper", "x0": -0.5, "x1": 2.5, "y0": 0, "y1": 1, "fillcolor": "#2a78d6", "opacity": 0.05, "line": {"width": 0}, "layer": "below"}]
      }
    }
    {{< /plotly >}}
  </figure>
  <figure class="fig-plot">
    <div class="fig-plot-title">Chutes</div>
    <div class="fig-plot-sub">Taller is better</div>
    {{< plotly height="380" alt="Grouped vertical bars of block hit ratio on the Chutes trace, one group per cache size at 24, 48, 96 GiB and 1 TiB, with fifteen bars per group: fourteen online algorithms and Belady's offline optimum. LRU, the first bar of each group, reaches 0.635, 0.702, 0.727 and 0.759, and Belady reaches 0.714, 0.747, 0.760 and 0.769. LFU is far shorter in every group, 0.378 at 24 GiB, and W-TinyLFU is clearly short as well. SIEVE, S3-FIFO, S4-FIFO and LIRS fall below LRU in the middle groups. The hit ratio rises much more slowly with cache size than on FreeInference." >}}
    {
      "decimals": 3,
      "xname": "Cache size",
      "data": [
        {"type": "bar", "name": "LRU", "color": "#d62728", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6346, 0.7019, 0.7269, 0.7587]},
        {"type": "bar", "name": "ARC", "color": "#9467bd", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6344, 0.7013, 0.7275, 0.7594]},
        {"type": "bar", "name": "SIEVE", "color": "#7f7f7f", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6054, 0.6775, 0.7144, 0.7581]},
        {"type": "bar", "name": "S3-FIFO", "color": "#2ca02c", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.5914, 0.6504, 0.6962, 0.7564]},
        {"type": "bar", "name": "S4-FIFO", "color": "#00611f", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6042, 0.6859, 0.7199, 0.7586]},
        {"type": "bar", "name": "LIRS", "color": "#17becf", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6249, 0.6801, 0.6926, 0.734]},
        {"type": "bar", "name": "LHD", "color": "#ff7f0e", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6399, 0.7052, 0.7299, 0.7597]},
        {"type": "bar", "name": "LFU", "color": "#8c564b", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.3776, 0.3818, 0.3872, 0.4353]},
        {"type": "bar", "name": "W-TinyLFU", "color": "#4b5563", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.5452, 0.6138, 0.6204, 0.552]},
        {"type": "bar", "name": "LeCaR", "color": "#1f77b4", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6333, 0.7005, 0.7273, 0.7596]},
        {"type": "bar", "name": "3LCache", "color": "#393b79", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6304, 0.6967, 0.7259, 0.7578]},
        {"type": "bar", "name": "LRB", "color": "#800000", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6061, 0.6811, 0.7199, 0.7512]},
        {"type": "bar", "name": "Workload-aware", "color": "#e377c2", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6258, 0.6965, 0.7235, 0.7568]},
        {"type": "bar", "name": "AsymCache", "color": "#aec7e8", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6345, 0.7018, 0.7269, 0.7587]},
        {"type": "bar", "name": "Belady (OPT)", "color": "#c8a400", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.7142, 0.7473, 0.7601, 0.7689]}
      ],
      "layout": {
        "barmode": "group",
        "bargap": 0.25,
        "bargroupgap": 0.05,
        "xaxis": {"title": {"text": "Cache size"}},
        "yaxis": {"title": {"text": "Block hit ratio"}, "range": [0.35, 0.8], "dtick": 0.1},
        "shapes": [{"type": "rect", "xref": "x", "yref": "paper", "x0": -0.5, "x1": 2.5, "y0": 0, "y1": 1, "fillcolor": "#2a78d6", "opacity": 0.05, "line": {"width": 0}, "layer": "below"}]
      }
    }
    {{< /plotly >}}
  </figure>
</div>
{{< /diagram >}}

**Most algorithms is just close to LRU.** Six algorithms, including ARC, LHD, LeCaR, 3LCache, Workload-aware, and AsymCache, stay within 1.3 percentage points of LRU at every evaluated cache size on both traces. Across the entire grid, the largest gain any online algorithm achieves over LRU is just +1.28 points (by LHD on FreeInference). Meanwhile, the learned policy LRB falls up to 4.9 points behind LRU.

**Quick-demotion algorithms are trace-dependent.** Policies designed to quickly evict one-hit items (S3-FIFO, S4-FIFO, SIEVE, and LIRS) match LRU on some workloads but fall behind on others. For example, S3-FIFO outperforms LRU by 1.0 point at 24 GiB on FreeInference, but drops 5.2 points below LRU at 48 GiB on Chutes.

**Frequency-based algorithms collapse.** Ranking by frequency (access count) fails catastrophically on prefix workloads. Plain LFU drops up to 38.2 points below LRU on FreeInference (0.535 vs. 0.918 at 96 GiB) and is the one bar visibly collapsed across every cache size on both traces. Even modern frequency architectures like W-TinyLFU struggle, lagging LRU by up to 17.0 points on FreeInference and over 20 points on Chutes.

**Belady proves substantial headroom exists in tight caches.** Belady's offline optimum beats LRU by 8.1 points at 24 GiB on FreeInference. Significantly better replacement decisions exist when capacity is constrained, but existing online heuristics completely fail to unlock them.

## What makes a prefix cache different?

To understand why these sophisticated algorithms failed to beat simple LRU, we analyzed the FreeInference trace alongside two classical benchmarks: Wikipedia CDN (web) and CloudPhysics w01 (block storage). While conventional eviction policies were designed around independent web requests and persistent disk blocks, prefix caching introduces fundamentally different temporal dynamics.

### Sessions set the pace

Prefix reuse comes primarily from the next turn of an active session. When a human chats with a model or an agent executes a tool loop, requests arrive at a steady, predictable rhythm (numbers are from FreeInference trace):
- **Reuse intervals are remarkably short:** The median intra-session reuse interval is just 8.2 seconds, and 99.7% of reuse gaps are under 22 minutes.
- **Lifetimes are strictly session-bounded:** The median session lasts 55 seconds, and 90% finish within 14 minutes. Once a session ends, its conversational blocks are never accessed again.
- **Over half of all blocks are one-hit wonders:** 53.0% of unique blocks are accessed only once. Even for the blocks that are reused, 77.7% finish their entire lifecycle within 30 minutes.

[Figure 2](#fig-timing) shows how different this is from traditional systems. The 90th-percentile block lifetime is just 33 minutes on FreeInference, compared to 3.6 days on CloudPhysics and 17.8 days on Wikipedia. Reuse intervals show the same contrast: 65 seconds in prefix caching, versus 25 hours on Wikipedia and 3.6 days on CloudPhysics. 

Plain LRU works very well because recency is an almost perfect signal for whether a session is currently alive.

{{< diagram id="fig-timing" size="large" caption="*Figure 2.* Object lifetime and reuse interval as cumulative distributions, on the prefix cache, a block-storage trace and a web trace. Both prefix-cache curves sit two to three orders of magnitude to the left of the others, meaning that blocks are reused within seconds and die with their session. The lifetime curves start at the share of objects accessed exactly once." >}}
<div class="fig-legend">
  <span><i class="fig-key fig-key--red"></i>LLM prefix cache</span>
  <span><i class="fig-key fig-key--blue"></i>Block storage</span>
  <span><i class="fig-key fig-key--green"></i>Web</span>
</div>
<div class="fig-plots">
  <figure class="fig-plot">
    <div class="fig-plot-title">Object lifetime</div>
    <div class="fig-plot-sub">First access to last access</div>
    {{< plotly height="300" alt="Cumulative distribution of object lifetime on a log time axis for three traces. Every curve starts at the share of objects accessed exactly once: 53.0 percent for the LLM prefix cache, 54.1 percent for block storage, 56.1 percent for web. The prefix-cache curve then rises steeply and reaches its 90th percentile at 2,000 seconds, while block storage reaches its 90th percentile at 307,000 seconds and web at 1.54 million seconds." >}}
      {
        "table": false,
        "unit": "",
        "decimals": 3,
        "data": [
          {"type": "scatter", "name": "LLM prefix cache", "color": "red", "x": [0.103, 0.154, 0.23, 0.345, 0.516, 0.772, 1.15, 1.73, 2.59, 3.87, 5.79, 8.66, 13.0, 19.4, 29.0, 43.4, 64.9, 97.2, 145.0, 218.0, 325.0, 487.0, 729.0, 1090.0, 1630.0, 2440.0, 3650.0, 5460.0, 8180.0, 12200.0, 18300.0, 27400.0, 41000.0, 61300.0, 91700.0, 137000.0, 205000.0, 307000.0, 460000.0, 688000.0, 1030000.0, 1540000.0, 2300000.0, 2820000.0], "y": [0.5303, 0.5303, 0.5304, 0.5305, 0.5317, 0.5359, 0.5372, 0.5385, 0.5459, 0.55, 0.556, 0.5642, 0.5762, 0.5907, 0.6107, 0.6353, 0.6642, 0.6943, 0.7264, 0.7582, 0.7903, 0.8171, 0.8461, 0.8701, 0.8918, 0.9159, 0.9363, 0.9518, 0.9665, 0.9725, 0.9785, 0.9861, 0.9911, 0.994, 0.9966, 0.9978, 0.9989, 0.9993, 0.9998, 1.0, 1.0, 1.0, 1.0, 1.0]},
          {"type": "scatter", "name": "Block storage", "color": "blue", "x": [0.103, 0.154, 0.23, 0.345, 0.516, 0.772, 1.15, 1.73, 2.59, 3.87, 5.79, 8.66, 13.0, 19.4, 29.0, 43.4, 64.9, 97.2, 145.0, 218.0, 325.0, 487.0, 729.0, 1090.0, 1630.0, 2440.0, 3650.0, 5460.0, 8180.0, 12200.0, 18300.0, 27400.0, 41000.0, 61300.0, 91700.0, 137000.0, 205000.0, 307000.0, 460000.0, 688000.0, 1030000.0, 1540000.0, 2300000.0, 2820000.0], "y": [0.5409, 0.5409, 0.5409, 0.5409, 0.5409, 0.5409, 0.5409, 0.5409, 0.541, 0.5411, 0.5412, 0.5414, 0.5415, 0.5417, 0.5419, 0.5423, 0.5425, 0.5429, 0.5434, 0.5439, 0.5444, 0.5451, 0.5459, 0.5467, 0.5477, 0.5481, 0.5487, 0.5493, 0.5498, 0.5508, 0.5512, 0.5514, 0.555, 0.5563, 0.5716, 0.6836, 0.7681, 0.9955, 0.9988, 1.0, 1.0, 1.0, 1.0, 1.0]},
          {"type": "scatter", "name": "Web", "color": "green", "x": [0.103, 0.154, 0.23, 0.345, 0.516, 0.772, 1.15, 1.73, 2.59, 3.87, 5.79, 8.66, 13.0, 19.4, 29.0, 43.4, 64.9, 97.2, 145.0, 218.0, 325.0, 487.0, 729.0, 1090.0, 1630.0, 2440.0, 3650.0, 5460.0, 8180.0, 12200.0, 18300.0, 27400.0, 41000.0, 61300.0, 91700.0, 137000.0, 205000.0, 307000.0, 460000.0, 688000.0, 1030000.0, 1540000.0, 2300000.0, 2820000.0], "y": [0.5607, 0.5607, 0.5607, 0.5607, 0.5607, 0.5607, 0.5625, 0.5625, 0.5631, 0.5635, 0.5641, 0.5646, 0.5653, 0.5662, 0.5672, 0.5682, 0.5693, 0.5706, 0.5717, 0.5727, 0.5737, 0.5745, 0.5754, 0.5763, 0.5772, 0.5781, 0.579, 0.5803, 0.5816, 0.5832, 0.5856, 0.5884, 0.5921, 0.5976, 0.6066, 0.6165, 0.6317, 0.6532, 0.6807, 0.7242, 0.7923, 0.9036, 1.0, 1.0]}
        ],
        "layout": {"xaxis": {"title": {"text": "Seconds (log scale)"}, "type": "log", "range": [-1, 6.48], "tickvals": [1, 60, 3600, 86400, 604800], "ticktext": ["1s", "1min", "1h", "1d", "1wk"]}, "yaxis": {"title": {"text": "CDF over distinct objects"}, "range": [0, 1.02], "dtick": 0.25}}
      }
    {{< /plotly >}}
  </figure>
  <figure class="fig-plot">
    <div class="fig-plot-title">Reuse interval</div>
    <div class="fig-plot-sub">Gap between consecutive accesses</div>
    {{< plotly height="300" alt="Cumulative distribution of the gap between consecutive accesses to the same object, on a log time axis, for three traces. The prefix-cache curve is far to the left: its 90th percentile is 64.9 seconds and its 99th percentile 729 seconds, against a 90th percentile of 91,700 seconds for web and 307,000 seconds for block storage." >}}
      {
        "table": false,
        "unit": "",
        "decimals": 3,
        "data": [
          {"type": "scatter", "name": "LLM prefix cache", "color": "red", "x": [0.103, 0.154, 0.23, 0.345, 0.516, 0.772, 1.15, 1.73, 2.59, 3.87, 5.79, 8.66, 13.0, 19.4, 29.0, 43.4, 64.9, 97.2, 145.0, 218.0, 325.0, 487.0, 729.0, 1090.0, 1630.0, 2440.0, 3650.0, 5460.0, 8180.0, 12200.0, 18300.0, 27400.0, 41000.0, 61300.0, 91700.0, 137000.0, 205000.0, 307000.0, 460000.0, 688000.0, 1030000.0, 1540000.0, 2300000.0, 2820000.0], "y": [0.0016, 0.0021, 0.0027, 0.0033, 0.0044, 0.0083, 0.0197, 0.054, 0.1082, 0.1835, 0.2927, 0.4527, 0.6175, 0.7359, 0.8136, 0.8691, 0.905, 0.9352, 0.9571, 0.9703, 0.9811, 0.9865, 0.9903, 0.9929, 0.9946, 0.9959, 0.9966, 0.9972, 0.9977, 0.9981, 0.9986, 0.9991, 0.9994, 0.9997, 0.9998, 0.9999, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]},
          {"type": "scatter", "name": "Block storage", "color": "blue", "x": [0.103, 0.154, 0.23, 0.345, 0.516, 0.772, 1.15, 1.73, 2.59, 3.87, 5.79, 8.66, 13.0, 19.4, 29.0, 43.4, 64.9, 97.2, 145.0, 218.0, 325.0, 487.0, 729.0, 1090.0, 1630.0, 2440.0, 3650.0, 5460.0, 8180.0, 12200.0, 18300.0, 27400.0, 41000.0, 61300.0, 91700.0, 137000.0, 205000.0, 307000.0, 460000.0, 688000.0, 1030000.0, 1540000.0, 2300000.0, 2820000.0], "y": [0.0096, 0.0096, 0.0096, 0.0096, 0.0096, 0.0096, 0.0181, 0.0181, 0.0273, 0.0352, 0.0518, 0.0706, 0.0982, 0.1343, 0.1917, 0.2239, 0.2588, 0.2879, 0.312, 0.3347, 0.3547, 0.3662, 0.3722, 0.3756, 0.3773, 0.3786, 0.381, 0.384, 0.3866, 0.3891, 0.3913, 0.3935, 0.3998, 0.405, 0.4287, 0.583, 0.698, 0.9989, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]},
          {"type": "scatter", "name": "Web", "color": "green", "x": [0.103, 0.154, 0.23, 0.345, 0.516, 0.772, 1.15, 1.73, 2.59, 3.87, 5.79, 8.66, 13.0, 19.4, 29.0, 43.4, 64.9, 97.2, 145.0, 218.0, 325.0, 487.0, 729.0, 1090.0, 1630.0, 2440.0, 3650.0, 5460.0, 8180.0, 12200.0, 18300.0, 27400.0, 41000.0, 61300.0, 91700.0, 137000.0, 205000.0, 307000.0, 460000.0, 688000.0, 1030000.0, 1540000.0, 2300000.0, 2820000.0], "y": [0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0281, 0.0281, 0.0346, 0.0397, 0.0479, 0.0579, 0.069, 0.0849, 0.1032, 0.1238, 0.1481, 0.1772, 0.2087, 0.2439, 0.2828, 0.3248, 0.37, 0.4201, 0.4696, 0.5203, 0.5717, 0.6221, 0.6699, 0.7147, 0.7566, 0.7953, 0.8311, 0.8661, 0.9013, 0.926, 0.9484, 0.9657, 0.9796, 0.99, 0.9967, 0.9998, 1.0, 1.0]}
        ],
        "layout": {"xaxis": {"title": {"text": "Seconds (log scale)"}, "type": "log", "range": [-1, 6.48], "tickvals": [1, 60, 3600, 86400, 604800], "ticktext": ["1s", "1min", "1h", "1d", "1wk"]}, "yaxis": {"title": {"text": "CDF over reuses"}, "range": [0, 1.02], "dtick": 0.25}}
      }
    {{< /plotly >}}
  </figure>
</div>
{{< /diagram >}}

**Takeaway:** Recency should be used as the primary eviction signal because reuse is paced by sessions.

### Frequency only tracks session progress

Frequency fails as an eviction ranking key because access counts only measure past conversation length, instead of when the next turn will arrive. 

Because request arrivals are paced by the session they belong to, a block accessed 20 times has no higher priority than a block accessed 3 times. In traditional web and storage workloads, higher frequency strongly predicts shorter reuse intervals, falling by five orders of magnitude on Wikipedia. In prefix caching, however, the median reuse interval is almost flat across every frequency bin ([Figure 3](#fig-frequency)). This explains why LFU collapses: it retains dead blocks from finished sessions while evicting live ones from active sessions.

However, early frequency is a strong signal for whether a block will be reused at all, making it useful for admission filtering. In FreeInference, the probability that a block is reused again jumps from 47.0% after its first access to 87.1% after its second, and reaches 93.0% by the fourth. Web and block storage start from almost the same place and climb far more slowly, which is what makes the second access a usable admission test on the prefix cache and not on the other two.

{{< diagram id="fig-frequency" size="large" caption="*Figure 3.* Median reuse interval against frequency, and the probability of another reuse after a first and a second access. The prefix-cache interval is flat across every frequency bin while the web interval falls by five orders of magnitude, so an access count says nothing about when the next turn arrives. The three block-storage bins on the left panel's floor are that trace's one-second timestamp resolution." >}}
<div class="fig-legend">
  <span><i class="fig-key fig-key--red"></i>LLM prefix cache</span>
  <span><i class="fig-key fig-key--blue"></i>Block storage</span>
  <span><i class="fig-key fig-key--green"></i>Web</span>
</div>
<div class="fig-plots">
  <figure class="fig-plot">
    <div class="fig-plot-title">Reuse interval vs. frequency</div>
    <div class="fig-plot-sub">Band: 25th to 75th percentile</div>
    {{< plotly height="300" alt="Median reuse interval against a block's frequency, with a 25th to 75th percentile band, on log axes. The LLM prefix-cache line is flat between 8.7 and 15.8 seconds across every frequency bin from 2 accesses to 13,000 accesses, with a narrow band inside 4.7 to 29 seconds. The web line falls across five orders of magnitude, from 460,000 seconds at about 2 accesses to 2.6 seconds at about 75,000 accesses. The block-storage line falls from 250,000 seconds to under a second over few populated bins." >}}
      {
        "table": false,
        "unit": "s",
        "decimals": 2,
        "data": [
          {"type": "scatter", "name": "LLM prefix cache", "color": "red", "legendgroup": "LLM prefix cache", "table": false, "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 2370.0, 4220.0, 7500.0, 13300.0], "y": [4.73, 4.73, 4.73, 4.73, 4.73, 8.66, 8.66, 8.66, 8.66, 4.73, 8.66, 8.66, 8.66, 4.73, 8.66, 8.66], "line": {"width": 0}, "hoverinfo": "skip", "showlegend": false},
          {"type": "scatter", "name": "LLM prefix cache", "color": "red", "legendgroup": "LLM prefix cache", "table": false, "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 2370.0, 4220.0, 7500.0, 13300.0], "y": [97.2, 53.1, 29.0, 29.0, 29.0, 29.0, 29.0, 29.0, 29.0, 15.8, 29.0, 29.0, 29.0, 29.0, 29.0, 29.0], "fill": "tonexty", "showlegend": false},
          {"type": "scatter", "name": "LLM prefix cache", "color": "red", "legendgroup": "LLM prefix cache", "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 2370.0, 4220.0, 7500.0, 13300.0], "y": [15.8, 15.8, 15.8, 8.66, 15.8, 15.8, 15.8, 15.8, 15.8, 8.66, 15.8, 15.8, 15.8, 8.66, 15.8, 15.8]},
          {"type": "scatter", "name": "Block storage", "color": "blue", "legendgroup": "Block storage", "table": false, "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 7500.0], "y": [137000.0, 29.0, 29.0, 29.0, 29.0, 15.8, 8.66, 0.001, 0.001, 0.001, 97.2, 178.0, 0.001], "line": {"width": 0}, "hoverinfo": "skip", "showlegend": false},
          {"type": "scatter", "name": "Block storage", "color": "blue", "legendgroup": "Block storage", "table": false, "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 7500.0], "y": [460000.0, 137000.0, 596.0, 97.2, 97.2, 53.1, 29.0, 8.66, 97.2, 0.001, 325.0, 596.0, 4.73], "fill": "tonexty", "showlegend": false},
          {"type": "scatter", "name": "Block storage", "color": "blue", "legendgroup": "Block storage", "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 7500.0], "y": [251000.0, 178.0, 178.0, 29.0, 53.1, 29.0, 15.8, 0.001, 2.59, 0.001, 97.2, 325.0, 0.001]},
          {"type": "scatter", "name": "Web", "color": "green", "legendgroup": "Web", "table": false, "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 2370.0, 4220.0, 7500.0, 13300.0, 23700.0, 42200.0, 75000.0], "y": [75000.0, 75000.0, 41000.0, 22400.0, 12200.0, 6680.0, 3650.0, 2000.0, 1090.0, 596.0, 325.0, 178.0, 178.0, 97.2, 29.0, 29.0, 8.66, 4.73, 0.001], "line": {"width": 0}, "hoverinfo": "skip", "showlegend": false},
          {"type": "scatter", "name": "Web", "color": "green", "legendgroup": "Web", "table": false, "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 2370.0, 4220.0, 7500.0, 13300.0, 23700.0, 42200.0, 75000.0], "y": [841000.0, 460000.0, 460000.0, 251000.0, 137000.0, 75000.0, 41000.0, 22400.0, 12200.0, 6680.0, 3650.0, 2000.0, 1090.0, 596.0, 325.0, 178.0, 97.2, 53.1, 8.66], "fill": "tonexty", "showlegend": false},
          {"type": "scatter", "name": "Web", "color": "green", "legendgroup": "Web", "x": [2.37, 4.22, 7.5, 13.3, 23.7, 42.2, 75.0, 133.0, 237.0, 422.0, 750.0, 1330.0, 2370.0, 4220.0, 7500.0, 13300.0, 23700.0, 42200.0, 75000.0], "y": [460000.0, 251000.0, 137000.0, 75000.0, 75000.0, 22400.0, 12200.0, 6680.0, 3650.0, 3650.0, 2000.0, 1090.0, 596.0, 325.0, 178.0, 97.2, 29.0, 15.8, 2.59]}
        ],
        "layout": {"xaxis": {"title": {"text": "Frequency (accesses per object, log scale)"}, "type": "log", "range": [0.3, 5.1], "tickvals": [1, 10, 100, 1000, 10000]}, "yaxis": {"title": {"text": "Median reuse interval (s)"}, "type": "log", "range": [-3.1, 6.1], "tickvals": [0.001, 0.1, 10, 1000, 100000]}}
      }
    {{< /plotly >}}
  </figure>
  <figure class="fig-plot">
    <div class="fig-plot-title">Probability of another reuse</div>
    <div class="fig-plot-sub">After one and after two accesses</div>
    {{< plotly height="300" alt="Grouped bars of the probability that an object is accessed again, for objects with one access so far and with two. All three traces start near 0.45. On the LLM prefix cache the probability then rises to 0.871, on the web trace to 0.688, while on block storage it falls to 0.196, the one trace where a second access makes another reuse less likely." >}}
      {
        "decimals": 3,
        "xname": "Accesses so far",
        "data": [
          {"type": "bar", "name": "LLM prefix cache", "color": "red", "x": ["1", "2"], "y": [0.4698, 0.8709]},
          {"type": "bar", "name": "Block storage", "color": "blue", "x": ["1", "2"], "y": [0.4592, 0.1959]},
          {"type": "bar", "name": "Web", "color": "green", "x": ["1", "2"], "y": [0.4430, 0.6877]}
        ],
        "layout": {"barmode": "group", "bargap": 0.3, "bargroupgap": 0.08, "xaxis": {"title": {"text": "Frequency so far (accesses per object)"}}, "yaxis": {"title": {"text": "P(reused again)"}, "range": [0, 1.02], "dtick": 0.25}}
      }
    {{< /plotly >}}
  </figure>
</div>
{{< /diagram >}}

**Takeaway:** Frequency tracks past session progress rather than next-turn timing, so it fails for eviction ranking. Instead, it works best as an admission filter to keep out transient prompts.

### Not all misses cost the same

Hit ratio treats every cache miss as equal, which breaks down for LLM prefix caching.

Because full attention attends to every preceding token, recomputing a block deep in a prompt takes far more work than recomputing an equally sized block near the start. On Qwen3-Coder-30B, recomputing 8K tokens after a cached 64K-token prefix takes nearly seven times the FLOPs of computing 8K tokens from scratch. As a result, two eviction policies with the same hit ratio can produce very different prefill compute and Time to First Token (TTFT).

To capture that difference, we evaluate policies with the **compute-savings ratio**, defined as the TFLOPs saved by cache hits divided by total prefill TFLOPs under a Qwen3-Coder-30B cost model. Standard hit ratio is just the special case where every block has unit cost. Once block costs vary, hit-optimal Belady is no longer optimal.

Serving engines can exploit this cost gap because cache residency is decoupled from prefix matching. Any cached block can be reused as long as the prompt shares its entire preceding token sequence. If an eviction policy drops blocks from the middle of a prefix, the engine only recomputes that missing gap, while deeper cached blocks after it remain hits. Eviction therefore does not have to prune from the tail, so a cache can keep deep, expensive blocks and drop shallow, cheap ones.

**Takeaway:** Because recompute cost grows with prefix depth and deeper cached blocks stay hits across middle gaps, caches can trade cheap shallow blocks to protect expensive deep ones.

### A few sessions hold most of the bytes

Session memory footprints vary by orders of magnitude ([Figure 4](#fig-footprint)). While the median session takes only 0.07 GiB, the top 10% of sessions hold 76.2% of all KV bytes, and the largest single session reaches 234 GiB.

Most sessions occupy almost nothing, while a small tail of long agentic runs fills most of the cache. A single large session can easily exceed a GPU's entire KV cache budget.

{{< diagram id="fig-footprint" size="medium" caption="*Figure 4.* Share of all KV bytes held by the largest sessions on FreeInference, largest first. The dotted diagonal is what equally sized sessions would give. The measured curve runs far above it, so a few long agentic sessions hold most of the cache." >}}
<div class="fig-legend">
  <span><i class="fig-key fig-key--red"></i>Measured</span>
  <span><i class="fig-key fig-key--dash fig-key--muted"></i>Equal-sized sessions</span>
</div>
<figure class="fig-plot">
  {{< plotly height="320" alt="Share of all KV bytes held by the largest sessions, with sessions ordered largest first on a log x axis. The measured curve rises far above the dotted diagonal that equal-sized sessions would follow: the top 1 percent of sessions hold 20.3 percent of all KV bytes, the top 5 percent hold 56.3 percent, and the top 10 percent hold 76.2 percent." >}}
    {
      "table": false,
      "unit": "",
      "decimals": 3,
      "data": [
        {"type": "scatter", "name": "Equal-sized sessions", "color": "muted", "table": false, "x": [0.0001, 0.0001334, 0.0001778, 0.0002371, 0.0003162, 0.0004217, 0.0005623, 0.0007499, 0.001, 0.001334, 0.001778, 0.002371, 0.003162, 0.004217, 0.005623, 0.007499, 0.01, 0.01334, 0.01778, 0.02371, 0.03162, 0.04217, 0.05623, 0.07499, 0.1, 0.1334, 0.1778, 0.2371, 0.3162, 0.4217, 0.5623, 0.7499, 1.0], "y": [0.0001, 0.0001334, 0.0001778, 0.0002371, 0.0003162, 0.0004217, 0.0005623, 0.0007499, 0.001, 0.001334, 0.001778, 0.002371, 0.003162, 0.004217, 0.005623, 0.007499, 0.01, 0.01334, 0.01778, 0.02371, 0.03162, 0.04217, 0.05623, 0.07499, 0.1, 0.1334, 0.1778, 0.2371, 0.3162, 0.4217, 0.5623, 0.7499, 1.0], "line": {"dash": "dot", "width": 1.5}, "hoverinfo": "skip"},
        {"type": "scatter", "name": "Measured", "color": "red", "x": [1.35e-05, 1.79e-05, 2.24e-05, 3.14e-05, 4.04e-05, 5.83e-05, 6.28e-05, 6.73e-05, 9.42e-05, 0.000144, 0.000197, 0.000242, 0.000283, 0.000381, 0.000682, 0.00207, 0.00331, 0.00483, 0.00627, 0.00875, 0.0108, 0.0147, 0.021, 0.0274, 0.0334, 0.0397, 0.0466, 0.0536, 0.0601, 0.0669, 0.0726, 0.0788, 0.0849, 0.0908, 0.0953, 0.0999, 0.111, 0.129, 0.154, 0.176, 0.189, 0.2, 0.206, 0.211, 0.218, 0.227, 0.235, 0.242, 0.249, 0.256, 0.263, 0.269, 0.28, 0.289, 0.298, 0.311, 0.326, 0.336, 0.345, 0.351, 0.357, 0.365, 0.378, 0.401, 0.43, 0.504, 0.581, 0.662, 0.732, 0.756, 0.769, 0.779, 0.788, 0.796, 0.814, 0.826, 0.846, 0.857, 0.875, 0.883, 0.891, 0.98, 0.986, 0.988, 0.989, 0.99, 0.996, 1.0], "y": [0.0024, 0.003, 0.0034, 0.0043, 0.0051, 0.0065, 0.0068, 0.007, 0.0085, 0.0108, 0.0131, 0.0148, 0.0161, 0.0191, 0.0269, 0.0597, 0.0859, 0.1147, 0.1388, 0.1761, 0.2029, 0.25, 0.317, 0.3774, 0.4283, 0.475, 0.5217, 0.5631, 0.598, 0.6303, 0.6547, 0.678, 0.6983, 0.7161, 0.7282, 0.739, 0.7625, 0.7967, 0.8388, 0.8714, 0.8888, 0.9017, 0.9091, 0.9138, 0.9191, 0.9261, 0.9314, 0.9357, 0.9395, 0.9429, 0.9456, 0.9479, 0.9516, 0.9543, 0.9568, 0.9598, 0.9629, 0.9649, 0.9665, 0.9674, 0.9682, 0.969, 0.9705, 0.9726, 0.9751, 0.9807, 0.9858, 0.9906, 0.9944, 0.9955, 0.9961, 0.9965, 0.9968, 0.997, 0.9975, 0.9977, 0.9982, 0.9984, 0.9987, 0.9988, 0.9989, 0.9999, 0.9999, 1.0, 1.0, 1.0, 1.0, 1.0]}
      ],
      "layout": {"xaxis": {"title": {"text": "Largest sessions, as a fraction of all sessions (log scale)"}, "type": "log", "range": [-4, 0], "tickvals": [0.0001, 0.001, 0.01, 0.1, 1], "ticktext": ["0.01%", "0.1%", "1%", "10%", "100%"]}, "yaxis": {"title": {"text": "Share of all KV bytes"}, "range": [0, 1.02], "dtick": 0.25}, "annotations": [{"x": -2.08, "y": 0.203, "text": "Top 1%: 20.3%", "showarrow": false, "xanchor": "right", "yanchor": "bottom", "font": {"size": 12, "color": "#1f2328"}}, {"x": -1.08, "y": 0.762, "text": "Top 10%: 76.2%", "showarrow": false, "xanchor": "right", "yanchor": "bottom", "font": {"size": 12, "color": "#1f2328"}}]}
    }
  {{< /plotly >}}
</figure>
{{< /diagram >}}

**Takeaway:** Because a few sessions hold most of the cached bytes, tight caches must trim them at finer granularity rather than evicting whole sessions at once.

## What actually helps

Plain recency ignores three workload realities, namely floods of transient single-turn prompts, depth-dependent recompute costs, and heavy-tailed session footprints. Rather than replacing LRU, serving systems should keep it as the baseline and add targeted fixes only for the conditions a deployment actually sees.

### Quick demotion helps only under one-hit floods

Quick-demotion policies such as S3-FIFO isolate new blocks in a small probationary buffer so one-hit prompts cannot flush useful state. Because single-turn prompts are short, though, they only threaten cache capacity when they arrive in overwhelming volume.

On FreeInference and Chutes, that threshold is never reached. Quick demotion breaks roughly even on FreeInference and actually loses hit ratio on Chutes. It pays off only when transient prompts dominate incoming traffic in a tight cache, as seen on the Qwen To-B trace ([Figure 5](#fig-quick-demotion)).

{{< diagram id="fig-quick-demotion" size="medium" caption="*Figure 5.* Block hit ratio on the Qwen To-B trace, where single-turn prompts dominate. This is the workload quick demotion was built for, and it pays only in the smallest cache. The y axis is truncated and starts at 0.35." >}}
<div class="fig-legend">
  <span><i class="fig-key fig-key--box fig-key--red"></i>LRU</span>
  <span><i class="fig-key fig-key--box fig-key--green"></i>S3-FIFO</span>
  <span><i class="fig-key fig-key--box fig-key--blue"></i>ARC</span>
</div>
<figure class="fig-plot">
  {{< plotly height="300" alt="Grouped bars of block hit ratio at 24, 48, 96 GiB and 1 TiB on the Qwen To-B trace. S3-FIFO and ARC reach 0.49 at 24 GiB against LRU's 0.40; by 1 TiB all three are within 0.4 points of each other." >}}
  {
    "decimals": 3,
    "xname": "Cache size",
    "data": [
      {"type": "bar", "name": "LRU", "color": "red", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.4032, 0.4491, 0.4806, 0.5267]},
      {"type": "bar", "name": "S3-FIFO", "color": "green", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.4915, 0.5089, 0.5157, 0.5281]},
      {"type": "bar", "name": "ARC", "color": "blue", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.4913, 0.5094, 0.5176, 0.5302]}
    ],
    "layout": {"yaxis": {"title": {"text": "Hit ratio"}, "range": [0.35, 0.56], "dtick": 0.05}}
  }
  {{< /plotly >}}
</figure>
{{< /diagram >}}

At 24 GiB on Qwen To-B, S3-FIFO and ARC beat LRU by nearly 9 points (0.49 vs. 0.40). Here, transient prompts arrive fast enough to push active multi-turn prefixes out of a plain LRU queue. Once capacity reaches 1 TiB, that pressure disappears and all three algorithms converge.

**Takeaway:** Quick demotion pays off only when a heavy stream of short, single-turn prompts threatens to flush active multi-turn prefixes from a small cache.

### Compute-aware eviction requires contiguous chunks

Compute-aware eviction ranks blocks by what they cost to recompute rather than simply whether they hit.

We bound the theoretical ceiling by framing eviction as an integer linear program (ILP) over reuse intervals. Because solving the ILP directly is expensive, **BeladyCompute** provides a fast offline approximation that weights each block's time until next access against its recompute cost. Its online counterpart, **RandomCompute**, samples a small set of cached blocks and evicts the one with the lowest ratio of compute intensity to idle time, targeting cheap, long-idle blocks without scoring the entire cache.

{{< diagram id="fig-compute" size="large" caption="*Figure 6.* Compute-savings ratio on FreeInference under the Qwen3-Coder-30B cost model. Hit-optimal Belady falls well short of both compute-aware offline bars, so optimizing hits is not the same as optimizing compute. The y axis is truncated and starts at 0.5." >}}
<div class="fig-legend">
  <span><i class="fig-key fig-key--box fig-key--red"></i>LRU</span>
  <span><i class="fig-key fig-key--box fig-key--amber"></i>RandomCompute</span>
  <span><i class="fig-key fig-key--box fig-key--blue"></i>PartialNode RandomCompute</span>
  <span><i class="fig-key fig-key--box fig-key--gold"></i>Belady</span>
  <span><i class="fig-key fig-key--box fig-key--magenta"></i>BeladyCompute</span>
  <span><i class="fig-key fig-key--box fig-key--gray"></i>Offline optimum</span>
</div>
<figure class="fig-plot">
  {{< plotly height="320" alt="Grouped bars of compute-savings ratio at 24, 48, 96 GiB and 1 TiB. At 24 GiB LRU reaches 0.533, RandomCompute 0.638, Belady 0.609, BeladyCompute 0.735 and the ILP optimum 0.746. The gaps close as the cache grows and all six series are within 0.2 points at 1 TiB." >}}
  {
    "decimals": 3,
    "xname": "Cache size",
    "data": [
      {"type": "bar", "name": "LRU", "color": "red", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.5333, 0.8231, 0.9259, 0.9498]},
      {"type": "bar", "name": "RandomCompute", "color": "amber", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6378, 0.8686, 0.9338, 0.9502]},
      {"type": "bar", "name": "PartialNode RandomCompute", "color": "blue", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6361, 0.8666, 0.9331, 0.9502]},
      {"type": "bar", "name": "Belady", "color": "gold", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.6091, 0.8826, 0.9445, 0.9514]},
      {"type": "bar", "name": "BeladyCompute", "color": "magenta", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.7353, 0.9118, 0.947, 0.9514]},
      {"type": "bar", "name": "Offline optimum", "color": "gray", "x": ["24 GiB", "48 GiB", "96 GiB", "1 TiB"], "y": [0.7457, 0.9159, 0.9477, 0.9514]}
    ],
    "layout": {"yaxis": {"title": {"text": "Compute-savings ratio"}, "range": [0.5, 1.0], "dtick": 0.1}}
  }
  {{< /plotly >}}
</figure>
{{< /diagram >}}

At 24 GiB on FreeInference, RandomCompute beats LRU by 10.4 points (0.638 vs. 0.533) and even surpasses hit-optimal Belady ([Figure 6](#fig-compute)). Meanwhile, BeladyCompute tracks the ILP offline optimum within about a point, showing a 12.6-point potential gain over standard Belady. Across the other five traces we tested, however, that gap is at most 1.1 points, and at 1 TiB all policies converge.

Scoring alone is only half the story, because evicting individual blocks fragments prefixes across memory. At 24 GiB on FreeInference, block-granular RandomCompute leaves an average of over 9 holes per request, and up to 143 at the 99th percentile.

**Partial-node eviction** fixes this fragmentation. Instead of dropping isolated blocks, the engine picks a prefix-tree node and evicts its first *k* contiguous blocks. That cuts the average hole count by 8.7x while keeping compute savings virtually unchanged. Because those missing segments have no dependencies on one another, the engine can batch their prefills in parallel and size *k* to match its batching token budget.

{{< diagram id="fig-e2e" size="large" caption="*Figure 7.* End-to-end on an H200 with a 48 GiB cache and 10,000 requests from FreeInference. Lower is better on the left, higher is better on the right. TTFT and throughput were measured in separate runs." >}}
<div class="fig-legend">
  <span><i class="fig-key fig-key--box fig-key--red"></i>LRU</span>
  <span><i class="fig-key fig-key--box fig-key--amber"></i>RandomCompute</span>
  <span><i class="fig-key fig-key--box fig-key--blue"></i>PartialNode RandomCompute</span>
</div>
<div class="fig-plots">
  <figure class="fig-plot">
    <div class="fig-plot-title">Average TTFT</div>
    <div class="fig-plot-sub">Lower is better</div>
    {{< plotly height="260" alt="Horizontal bars of average time to first token: LRU 1294 ms, RandomCompute 5241 ms, PartialNode RandomCompute 1037 ms." >}}
    {
      "table": false,
      "data": [
        {"type": "bar", "orientation": "h", "name": "LRU", "color": "red", "y": ["LRU"], "x": [1293.7], "texttemplate": "%{x:,.0f} ms", "textposition": "outside", "cliponaxis": false, "constraintext": "none", "textfont": {"size": 12, "color": "#1f2328"}, "hovertemplate": "%{fullData.name}: %{x:,.0f} ms<extra></extra>"},
        {"type": "bar", "orientation": "h", "name": "RandomCompute", "color": "amber", "y": ["RandomCompute"], "x": [5240.8], "texttemplate": "%{x:,.0f} ms", "textposition": "outside", "cliponaxis": false, "constraintext": "none", "textfont": {"size": 12, "color": "#1f2328"}, "hovertemplate": "%{fullData.name}: %{x:,.0f} ms<extra></extra>"},
        {"type": "bar", "orientation": "h", "name": "PartialNode RandomCompute", "color": "blue", "y": ["PartialNode"], "x": [1036.5], "texttemplate": "%{x:,.0f} ms", "textposition": "outside", "cliponaxis": false, "constraintext": "none", "textfont": {"size": 12, "color": "#1f2328"}, "hovertemplate": "%{fullData.name}: %{x:,.0f} ms<extra></extra>"}
      ],
      "layout": {"xaxis": {"title": {"text": "Milliseconds"}, "range": [0, 6400]}}
    }
    {{< /plotly >}}
  </figure>
  <figure class="fig-plot">
    <div class="fig-plot-title">Prefill throughput</div>
    <div class="fig-plot-sub">Higher is better</div>
    {{< plotly height="260" alt="Horizontal bars of prefill throughput in tokens per second: LRU 55,176, RandomCompute 14,043, PartialNode RandomCompute 65,569." >}}
    {
      "table": false,
      "data": [
        {"type": "bar", "orientation": "h", "name": "LRU", "color": "red", "y": ["LRU"], "x": [55176.4], "texttemplate": "%{x:,.0f}", "textposition": "outside", "cliponaxis": false, "constraintext": "none", "textfont": {"size": 12, "color": "#1f2328"}, "hovertemplate": "%{fullData.name}: %{x:,.0f} tokens/s<extra></extra>"},
        {"type": "bar", "orientation": "h", "name": "RandomCompute", "color": "amber", "y": ["RandomCompute"], "x": [14043.4], "texttemplate": "%{x:,.0f}", "textposition": "outside", "cliponaxis": false, "constraintext": "none", "textfont": {"size": 12, "color": "#1f2328"}, "hovertemplate": "%{fullData.name}: %{x:,.0f} tokens/s<extra></extra>"},
        {"type": "bar", "orientation": "h", "name": "PartialNode RandomCompute", "color": "blue", "y": ["PartialNode"], "x": [65568.5], "texttemplate": "%{x:,.0f}", "textposition": "outside", "cliponaxis": false, "constraintext": "none", "textfont": {"size": 12, "color": "#1f2328"}, "hovertemplate": "%{fullData.name}: %{x:,.0f} tokens/s<extra></extra>"}
      ],
      "layout": {"xaxis": {"title": {"text": "Tokens per second"}, "range": [0, 80000]}}
    }
    {{< /plotly >}}
  </figure>
</div>
{{< /diagram >}}

Real-hardware runs on an NVIDIA H200 GPU running vLLM with Qwen3-Coder-30B and a 48 GiB cache show how costly that fragmentation is ([Figure 7](#fig-e2e)). Across 10,000 FreeInference requests, block-granular RandomCompute made average TTFT 4.0x slower than LRU and cut prefill throughput by 3.9x.

Partial-node eviction eliminates that fragmentation penalty. Compared to LRU, it cuts average TTFT by 19.9% and raises prefill throughput by 18.8%. Although median TTFT increases slightly from 112 ms to 171 ms because shallow blocks are recomputed, 99th-percentile TTFT drops from 26.0 seconds to 16.8 seconds.

**Takeaway:** Ranking blocks by recompute cost beats hit-optimal eviction on long sequences, but only when evictions happen in contiguous chunks, because scattered block drops fragment prefixes and erase the savings.

### Match eviction granularity to the memory tier

Once evictions must be contiguous, the design question shifts from how to rank blocks to what unit to evict.

At cluster scale, tracking every 16-token block creates heavy metadata overhead, since a 12 TiB pool holds 8.4 million blocks. Production pool systems such as Mooncake and LMCache already group blocks into 256- to 512-token chunks to cut that bookkeeping. Evicting whole sessions at once shrinks metadata even further, though whether it works depends on the memory tier.
- **GPU HBM requires block-level eviction.** Because session footprints are heavily skewed, dropping an entire session forces an all-or-nothing choice on giant conversations and evicts shared system prompts still needed by other active sessions. At 24 GiB, session-level eviction costs LRU 10.5 points of hit ratio and RandomCompute 18.7 points of compute savings, though the penalty shrinks quickly as capacity grows.
- **Global memory pools can use session-level eviction.** Large secondary pools absorb giant sessions easily, so the performance gap between block-level and session-level eviction becomes negligible.

**Takeaway:** Use block-level eviction in tight GPU HBM to trim large sessions without dropping shared prefixes, and consider coarse or session-level eviction only in large secondary pools to save metadata.

## Summary

These findings suggest a modular recipe for LLM serving caches. Keep LRU as the baseline, and enable extra mechanisms only when your workload calls for them.

| Start with | Add | When |
| --- | --- | --- |
| **LRU** | — | Always. No online algorithm we tested beat it by more than 1.3 points, and it needs the least metadata. |
| | **Quick demotion** (S3-FIFO) | Only when single-turn prompts arrive in high enough volume that their footprint threatens capacity. Measure first. |
| | **Compute-aware eviction** (PartialNode RandomCompute) | When sequences are long and per-block recompute cost varies. Test it by running Belady against BeladyCompute on a trace sample. Evict contiguous chunks rather than sampled blocks: that half is required, not optional. |
| | **Session-level eviction** | Only in a large pool, where it costs nothing and saves metadata. Never in HBM. |

When combining quick demotion with compute-aware eviction, apply compute-aware scoring only to the main cache. Scoring blocks by compute intensity inside the probationary queue evicts cheap, shallow blocks before they ever have a chance to earn a second hit.

## Traces and simulator

- **Simulator:** [github.com/cacheMon/PrefixSim](https://github.com/cacheMon/PrefixSim) (Apache-2.0)
- **Traces:** [huggingface.co/datasets/harvardMadsys/2026_prefixcache](https://huggingface.co/datasets/harvardMadsys/2026_prefixcache) (CC BY 4.0), as `freeinference.lcp.zst` and `chutes.lcp.zst`
- **Paper:** [When Fancy Eviction Fails: Rethinking Cache Replacement For LLM Prefix Reuse](https://arxiv.org/abs/2609.28870)

Both traces include global per-block identities across sessions alongside multi-turn agentic traffic, which existing public datasets lacked. Both the traces and PrefixSim are open source, and we welcome feedback from anyone building or testing new policies on them.
