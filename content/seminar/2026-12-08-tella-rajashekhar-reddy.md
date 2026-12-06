+++
title = 'XWind: A Cross-site Router for Large Language Model Inference Serving at Renewable Energy Farms'
date = 2026-12-05T23:00:00-05:00
eventTime = 2026-12-08T12:45:00-05:00
speaker = 'Tella Rajashekhar Reddy (Harvard University)'
location = "SEC 4.307 & 4.308"
summary = "AI power demand is growing faster than power grids can keep up, while abundant renewable energy at the source goes unmatched to demand. Tella Rajashekhar Reddy will present XWind, a router that serves LLM inference across wind-powered sites using only real-time signals, cutting P99 latency by up to 98% over power-capping and GPU-idling baselines."
draft = false
+++

## Abstract

AI power demand is growing at an unprecedented rate while power grids are often ailing and struggle to keep up. Grid expansion comes with high capital expenditure and long distance transmission losses, yet there is abundant renewable energy at the source, just not matched to demand. This paper proposes a complementary AI infrastructure deployment model, AI Greeninferencing, that brings modular AI compute to renewable energy sources, focusing on wind, allowing AI footprint expansion, generating local behind-the-meter demand for renewable sites, and helping ease the growing strain on power utilities. Our feasibility analysis shows that 890+ GW of wind capacity lies within 50 ms network round trip time of Azure data centers, and that sitewise right-sizing combined with spatial complementarity of wind energy keeps aggregate fleet utilization on par with traditional deployments. To serve inference requests under variable wind power, we build XWind, a lightweight, reactive, and workload-agnostic AI inference router that uses only real-time signals: inference latency, KV-cache utilization, and queue depth, to dynamically configure sites and distribute requests. Evaluated on a real 64-GPU A100 testbed emulating three wind-powered sites with Azure production traces, XWind reduces P99 end-to-end latency by up to 52% over the strongest contender (also our idea) and by up to 98% over baselines such as power-capping and GPU idling, with consistent gains across workload types, load levels, and GPU generations.

## Bio

Tella Rajashekhar Reddy is a first-year CS PhD student at Harvard University, advised by Prof. Minlan Yu. Right now, his research explores the intersection between LLM serving and power. He received his Bachelor's degree from the Indian Institute of Technology Dharwad, and has previously published work at SoCC 2026.
