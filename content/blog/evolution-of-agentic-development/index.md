+++
title = "From agents that code to supervised agents"
date = 2027-01-20T14:00:00Z
author = "Juncheng Yang"
draft = false
tags = ["freeinference", "agents", "opinion"]
series = ["FreeInference with agents"]
summary = "We started by asking agents to write scripts that we ran ourselves. Today, agents propose and act across development and operations, and a person approves at the gate."
# No math here, and KaTeX would read dollar amounts ("$") as math.
math = false
+++

*Originally posted on the [HybridInference blog](https://blog.hybridinference.org/posts/evolution-of-agentic-development/).*

The debate about AI agents is often framed as a question of trust: do you let the agent act, or not? Running [FreeInference](https://freeinference.org/) taught me that this is the wrong question. The useful questions are which actions an agent may take, who approves the rest, and how cheaply a mistake can be undone.

This is the last of three posts. The [first](/blog/building-freeinference-with-agents/) covered how we develop FreeInference with agents, and the [second](/blog/operating-freeinference-with-agents/) covered how we operate it. This one steps back to look at how we got here and where I think it is going.

## Two routes

When we started, we used agents in two separate ways.

**Route 1: the agent codes.** The agent writes a script, and a person runs it. For example, an agent wrote a script that checks for duplicate accounts, and we ran it ourselves. The agent proposes; the person acts. This is where most teams start, and it is a natural extension of an AI coding assistant.

**Route 2: the agent acts within a limited space.** The agent takes action on its own, but only on fixed inputs with a narrow set of outputs. On our servers, it watches **admin actions** and alerts on or blocks the dangerous ones. On **service and server metrics**, it filters out the noise and sends alerts. The agent does act here, but a person has decided in advance what it looks at and what it may do.

## Fusion: the supervised agent

Over time, the two routes merged. The same kind of agent now both proposes and acts, in development and in operations, and a person approves at a single gate.

![Route 1: an agent writes a script and a human runs it. Route 2: fixed inputs such as admin actions and metrics are filtered, and an agent alerts or blocks. Fusion for development: an agent opens issues and PRs, a human approves the deploy, and the agent ships to production. Fusion for operations: an agent monitors production, a human approves on Slack, and the agent changes production.](acting-to-gating.svg "*Figure 1.* The human moves from acting to gating. In Route 1, a person does the acting. In Fusion, the agent proposes and acts, and the person only supervises.")

[In development](/blog/building-freeinference-with-agents/#three-levels-of-review), agents use the service, file issues, and open, review and merge PRs; the human gate is the deploy to production. [In operations](/blog/operating-freeinference-with-agents/#analysts-report-operators-ask), agents monitor and manage the service and change production; the human gate is an approval in Slack for each exact command.

The person is still in charge. They just no longer run anything. They decide.

## Next: the self-evolving agent

![Four stages. Route 1: the agent writes a script and a human runs it. Route 2: the agent acts on fixed inputs, and a human sets the inputs and limits. Fusion: a supervised agent proposes and acts, and a human approves at the gate. Ongoing: a self-evolving agent learns what is always approved and curates a whitelist, which a human reviews.](agent-evolution.svg "*Figure 2.* At each step the agent takes on more work, and the person moves from running things to approving them.")

Approving every command works, but many approvals are routine. If a maintainer has approved the same kind of command a hundred times, the hundred-and-first approval adds nothing.

The step we are working on now is a **self-evolving agent**. It watches which proposals are always approved and curates a whitelist of rules and actions it may take without asking. People stop reviewing each action and review the whitelist instead. Our [admin agent](/blog/operating-freeinference-with-agents/#the-admin-agent-learns-from-admins) is an early version: it already keeps a playbook learned from the admin audit log, and it already runs read-only commands without asking.

## The actions it can take matter most

We have built our monitoring agent three ways. The biggest difference between them was not the model or the prompt. It was what actions the agent could take.

![From least to most freedom: a fixed workflow where a state machine runs the steps and the agent only reasons and posts; an agent that runs a set of deterministic workflows and scripts; and a free-form agent that picks its own actions within an explicit allow and deny list. We started with the first two and now run the third.](monitoring-agent-designs.svg "*Figure 3.* Three ways to build a monitoring agent, from least to most freedom.")

1. **A fixed workflow plus reasoning.** A small state machine runs the steps; the agent only reasons over the results and posts to Slack.
2. **An agent that runs set workflows.** The agent chooses among common, deterministic workflows and scripts.
3. **A free-form agent.** The agent picks its own actions within an explicit allow and deny list, and learns what it can and cannot do.

We started with the first two and now run the third. The first two are predictable, but they can only do what we scripted in advance. The free-form agent chooses its own next step; its limits come from the allow and deny list, not from a fixed workflow.

## Make most changes two-way doors

A **one-way door** is a change that is hard to undo. A **two-way door** is one you can walk back through, so a mistake costs little. Giving agents more freedom works only if almost every change they make is a two-way door.

![A one-way door is hard to undo: once a change is through, a mistake stays. A two-way door is easy to undo: you can walk back through, so a mistake costs little. Three practices keep agent changes two-way doors: every agent operation ships with its rollback, staging takes over if production fails, and backups restore service quickly after an incident.](two-way-doors.svg "*Figure 4.* One-way and two-way doors, and the three practices that keep agent changes reversible.")

There are two reasons. First, agents make mistakes. Humans make even more, but that does not make agent mistakes free. Second, agents work faster, so their mistakes add up faster too.

We cannot prevent every mistake, so we make each one easy to undo. Every agent operation ships with its undo step. Staging can take over if production fails. Production backups with fast recovery restore service quickly after an incident.

> Making agents perfect is not the goal. Making their mistakes cheap is.

## Owners and staging tests make this work

Two practices hold the rest together.

**Extensive testing in staging.** Every change runs in staging first, so problems stay internal.

**Everyone owns a piece.** We trust each owner to make the best judgment for their part of the system.

| Owner | Area |
|---|---|
| Juncheng | Architecture, and everything else |
| Murphy | Architecture, and everything else |
| Yiyu | Batch and on-demand models |
| Haoran | [RouteWise](/blog/routewise-eurosys27/) |
| Glen | [Nimbus](/blog/nimbus-admission-control/) |

## Open questions

Two questions remain open for us.

**Which model should run operations?** For development, we always prefer the largest models. Operations agents run around the clock, and many of their tasks are routine. It is not obvious that the largest model is still the right choice.

**How do we keep operations agents affordable?** Each [scheduled agent](/blog/building-freeinference-with-agents/#every-week-scheduled-agents) gets one in-depth run per week to control cost. The best way to trade cost against coverage and reaction time is still an open problem.

## Takeaways

Agents do most of the work. People decide what to do and approve the risky steps.

[In development](/blog/building-freeinference-with-agents/), agents review every PR, people review architecture changes, weekly agents audit security and performance and keep the code and docs simple, and browser agents use and manage the service like real users. [In operations](/blog/operating-freeinference-with-agents/), analyst agents only report, AI filters their findings down to what needs action, operator agents ask before they act, and the admin agent learns its playbook from the admin audit log.

None of this required a breakthrough. It required clear limits on what each agent can do, a person at every gate that matters, and an undo for every action. The best agents are not the ones we trust the most. They are the ones whose mistakes we can afford.
