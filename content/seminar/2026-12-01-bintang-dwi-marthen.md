+++
title = 'AgentTax: Understanding AI Coding Agents as an Emerging Systems Workload'
date = 2026-11-29T15:00:00-05:00
eventTime = 2026-12-01T12:45:00-05:00
speaker = 'Bintang Dwi Marthen (Harvard University)'
location = "SEC 4.307 & 4.308"
summary = "AI coding agents now run commands, read the output, and fix errors on their own, making them a new kind of user on shared systems. Bintang Dwi Marthen will present a 26-day eBPF trace of Harvard's FAS-RC cluster showing that agent users, though a minority, account for 72% of GPU-hours, and measure the agent tax they impose on the cluster."
draft = false
+++

## Abstract

AI coding agents such as Claude Code and Codex no longer only suggest code: they run commands, read the output, and fix errors on their own. By utilizing the agentic loop, an agent thus becomes a new kind of system user. It uses the same interfaces as a person (the shell, the file system, and the scheduler), but it works with a different execution model. In this talk, we study these agents as a systems workload on a shared HPC cluster, where every user shares the login nodes, the scheduler, the storage, and the pool of compute nodes. We traced all eight login nodes of Harvard's FAS-RC cluster using eBPF for 26 days, attributing each process to the agent or person that started it, and linked each Slurm job back to its caller.

From our measurement, we find that today one in three login-node users has an agent run commands for them. While these users are a minority, they account for 72% of the cluster's GPU-hours, and 70% of them are non-CS users. We then measure the cost of having these agents as system users, which we call the agent tax: the load that an agent puts on the cluster beyond its useful work, compared with a person who does the same work.

## Bio

Bintang Dwi Marthen is a first-year CS PhD student at Harvard University, advised by Prof. Juncheng Yang. Right now, his research explores the intersection between agent and system, specifically agentic-HPC. He received his Bachelor's and Master's degrees from the Bandung Institute of Technology, and has previously published work at AgenticAI4HPC@SC.
