+++
title = "How agents operate FreeInference"
date = 2027-01-08T14:00:00Z
author = "Juncheng Yang"
draft = false
tags = ["freeinference", "agents", "operations"]
series = ["FreeInference with agents"]
summary = "Agents watch FreeInference’s servers, service, security and users around the clock. Analysts report and never act; operators act only after a maintainer approves the exact command in Slack."
# No math here, and KaTeX would read dollar amounts ("$") as math.
math = false
+++

*Originally posted on the [HybridInference blog](https://blog.hybridinference.org/posts/operating-freeinference-with-agents/).*

Operations is usually treated as a staffing problem: more services need more people on call. In practice, most operations work is not acting. It is gathering information and deciding what to do. Agents are good at the first part, and with the right limits, they can propose the second.

This is the second of three posts on how we run [FreeInference](https://freeinference.org/), our free LLM inference service, with agents. The [first](/blog/building-freeinference-with-agents/) covered development. This one covers operations: keeping the service healthy, secure and fair once the code is in production. The [third](/blog/evolution-of-agentic-development/) looks at how our approach has changed.

## Why operations is hard for people

Ask how managers, directors and VPs spend their day, and the answer is mostly decision making. Operating a service should look the same. Much of it instead wears people down, for four reasons.

1. **It is boring.** Routine work, such as checking the health of many systems, repeats every hour of every day.
2. **Mistakes are unavoidable.** Sooner or later, someone runs `rm -rf` on the wrong path.
3. **Gathering information takes time.** One decision can require logs and metrics from several systems.
4. **Coordination takes time.** Everyone on the team has to agree on what is happening and who is doing what.

Agents can do all of this. They do not get bored, they can read every log, and they post their findings in one place for everyone. They also make mistakes, so we built the system around one split: agents gather information and propose actions; people make the decisions.

## Analysts report, operators ask

We run two kinds of operations agents.

![Analyst agents (host and service monitor, user activity, measurement) report to Slack, a private repo and GitHub issues and PRs, and never act on production. Operator agents for service ops and admin ops post each command to a Slack gate; a maintainer approves the exact command and it runs once in production.](ops-workflow.svg "*Figure 1.* How agents operate FreeInference. Analysts (blue) can only write reports, issues and PRs. Operators (crimson) reach production one approved command at a time.")

**Analyst agents** look and report. A host and service monitor runs health and security checks every hour. A user-activity agent summarizes usage by user every day. A measurement agent studies production in depth every week. They post security findings, daily digests and reports to Slack and a private repo, and they file GitHub issues and PRs. None of them can change production.

**Operator agents** act. Service ops handles health, jobs and releases; admin ops handles signups, quotas and users. When an operator wants to run a command, it posts the exact command to Slack, together with why it wants to run it and how risky it is. A maintainer replies *approve* or *reject*. An approved command runs once. If the agent wants to run it again, it asks again.

A typical request looks like this. The admin-ops agent proposed lowering one user’s daily quota from $8 to $2. It cited the maintainer rule it was applying—users who mainly send benchmarks or one-turn questions get $2 a day—and the evidence: about **100,000 requests** in the last seven days, **99%** of them with at most two turns. It rated the risk as low to medium, because a batch job in progress would stop at $2. Then it tagged a maintainer to approve or reject the one command, quoted in full in the thread.

> The agent does not need permission to think. It needs permission to act.

## Monitoring that improves itself

Our monitoring has two layers.

A **heuristic script** runs continuously. It measures the health of the fleet (the hardware) and of the service, and it sends urgent alerts to Slack.

A **monitoring agent** reads the logs every hour and sends a summary every day. It also **revises the heuristic scripts every day**, based on what it sees in the logs. It can add a check for a failure the script missed, or tune a check that keeps firing on harmless events. The script stays cheap and fast, and it keeps improving without anyone rewriting it by hand. We have built this agent three ways; the [third post](/blog/evolution-of-agentic-development/#the-actions-it-can-take-matter-most) compares them.

When an alert lands in Slack, a person takes the action.

## AI filters security activity

Security monitoring produces far more events than anyone can read, so we let AI decide what deserves a person’s attention. We watch three areas.

**Servers.** Every hour, an agent checks logins, privilege use and signs of tampering. An AI filter posts only *new* findings to the security channel, so the same harmless event does not reappear every hour. In one case, the host monitor flagged administrator access to staging from an address the account had not used in the previous 30 days, along with the host, the time window and the sign-in count.

**The service.** Sensitive actions trigger an alert right away; a daily report covers the rest.

**Users.** We build a portrait of each user on the day their usage passes $1, $10 and $100. The portraits go into a daily report in a private repo, and a digest goes to Slack at 08:00.

## Filter before you surface

Agents produce a lot of output. If every agent posted everything it saw, we would have traded one firehose, the raw logs, for another, agent chatter. Every stream therefore goes through the same funnel.

![Raw logs and agent output pass through AI-based filtering, which drops noise. What remains becomes a daily report and dashboard, or, if it needs action now, an urgent Slack alert. A human operator takes the action.](filter-pipeline.svg "*Figure 2.* AI turns every log line and agent run into the few items a person needs to act on.")

Most findings end up in a daily report and dashboard with an AI-written visual summary. Only what needs action now becomes an urgent Slack alert. The goal is not to show people everything. It is to make every alert worth acting on.

## An agent measures production directly

Our weekly measurement agent looks for bugs and improvement opportunities in the running system. It reads the **service logs**, profiles **CPU counters** to see where time goes, analyzes the **code** behind what it finds, and checks the **database** for consistency, redundant data and garbage that should have been cleaned up.

It never changes production. It files issues and opens PRs that fix them, and those PRs follow the [same path as any other change](/blog/building-freeinference-with-agents/): the agent merges its own PR only after CI is green and another agent has reviewed it.

This matters for an inference service. In [our PR data](/blog/building-freeinference-with-agents/#why-bugs-got-through), **18%** of the bugs we fixed only showed up with real traffic, real models or real GPUs. An agent that reads production is one way to catch that class of bug before users do.

## The admin agent learns from admins

Admin work is repetitive: approving signups, changing quotas, suspending or tagging users. We automated it in three steps.

1. **Manual process.** Admins approve signups, change quotas, and suspend or tag users by hand. Each action lands in the admin audit log.
2. **Learn from the log.** The agent reads the admin audit log and keeps a playbook of what admins did and why.
3. **Propose, then act.** The agent proposes each action in Slack, citing the playbook rule it is following, and a maintainer approves the exact command. The [third post](/blog/evolution-of-agentic-development/#next-the-self-evolving-agent) describes where this is heading.

The permissions are explicit.

| | Commands |
|---|---|
| **Runs freely** | Read-only commands |
| **Waits for approval in Slack, then runs once** | Every other admin command |
| **Never allowed** | Changing admin roles or passwords; anything outside the admin API |

## Every operation needs an undo

Letting agents near production is reasonable only if their mistakes are cheap to reverse. Every agent operation therefore has a rollback, and two safety nets sit underneath: **staging failover**, so staging can take over if production fails, and **production backups with fast recovery**, so we can restore service quickly after an incident. Every change also runs in staging first, so most problems stay internal.

Agents will make mistakes in production; so will we. The question is not whether a mistake happens. It is how much it costs. The [next post](/blog/evolution-of-agentic-development/#make-most-changes-two-way-doors) explains why we treat reversibility as the foundation for giving agents more autonomy.
