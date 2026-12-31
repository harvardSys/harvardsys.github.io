+++
title = "How we build FreeInference with agents"
date = 2026-12-31T14:00:00Z
author = "Juncheng Yang"
draft = false
tags = ["freeinference", "agents", "development"]
series = ["FreeInference with agents"]
summary = "Agents plan, write, test, review and audit almost every change to FreeInference. People decide what to build. About 1,600 merged pull requests show where agent-written code breaks."
# No math here, and KaTeX would read dollar amounts ("$") as math.
math = false
+++

*Originally posted on the [HybridInference blog](https://blog.hybridinference.org/posts/building-freeinference-with-agents/).*

AI coding is usually described as a faster way to write code. For us, that is the smaller part of the story. Agents now do most of the engineering work on [FreeInference](https://freeinference.org/), and our own job has moved from writing code to deciding what is worth building and checking what was built.

FreeInference is a free LLM inference service. Most of its traffic comes from coding agents, and it serves roughly **18 billion tokens a day**. We keep it cheap with [HybridInference](https://www.hybridinference.org/): [Nimbus](/blog/nimbus-admission-control/) keeps requests on our own GPUs when they can be served on time, and [RouteWise](/blog/routewise-eurosys27/) picks a remote provider for the rest. A small lab team runs all of it.

This is the first of three posts. It covers development. The [second](/blog/operating-freeinference-with-agents/) covers operations, and the [third](/blog/evolution-of-agentic-development/) covers how our approach has changed.

## Every engineer becomes a director

A director does not write the code. A director sets goals for several teams, approves their plans and reviews what they deliver. With agent teams, each of us works the same way: one person directs a coding team, a review team and an ops team, and spends the day setting goals, approving risky steps, and reading PRs and reports.

The division of labor is simple. Agents do the work; people decide or approve.

| Stage | People steer | Agents deliver |
|---|---|---|
| **Decide** | Choose what to build; triage community issues | Raise issues from weekly audits |
| **Build** | Review architecture changes | Plan, code and test every PR |
| **Review** | Light weekly review of merged work; monthly system review | Review every PR and fix what they find |
| **Operate** | Approve each command; act on urgent alerts | Monitor, filter the noise, propose commands |

## Three levels of review

Code gets checked at three timescales: on every pull request, by agents every week, and by the team every week or month.

![Every pull request starts from an issue, is built by a core developer or an agent, and passes agent review and CI. If it changes the architecture, a core developer reviews it before it is merged into dev. Weekly auditor, browser and refactor agents raise issues and open PRs. The team reviews merged work weekly and the whole system monthly.](dev-workflow.svg "*Figure 1.* How a change reaches FreeInference. Community members file issues; agents or core developers turn them into PRs.")

### Every pull request

Each change starts as an issue: a bug, a feature or an RFC. A core developer or an agent opens a branch, and the agent plans the change, writes the code and writes the tests.

Every PR then gets one or more AI reviews. The authoring agent fixes what the reviewers find and iterates until CI passes. If the PR changes the architecture, a core developer reviews it. If it does not, it is squashed into the `dev` branch without a person reading every line.

Community members take part through issues, not PRs. Agents and core developers turn the issues we accept into code.

### Every week: scheduled agents

A PR reviewer sees one diff. Some problems only show up when you look at the whole system, so a second layer of agents runs on a schedule.

The **auditors** are read-only. They can read telemetry, the database and the code base, and they raise one issue per problem. Two of them look at performance and efficiency by measuring production directly: they read the service logs, profile where CPU time goes and check the database. A third audits security across the code and the systems. The [operations post](/blog/operating-freeinference-with-agents/#an-agent-measures-production-directly) describes the measurement agent in detail.

The **refactor agents** open PRs, which go through agent review like any other change. One simplifies the code and trims tests that no longer earn their keep. The other keeps the docs in step with the code.

The auditors and refactor agents each do one in-depth run per week, which keeps the cost down.

The **browser agents** use the service the way people do. An *agent user* opens a real browser and uses FreeInference as a customer would; an *agent admin* opens one and manages the service from the admin pages. Both run from time to time, raise issues for what they find, and fix those issues in the background.

### Every week and month: people

People review work after it merges. Once a week, the team takes a light pass over what merged, mostly so that everyone knows what changed. Once a month, we review the whole system—its design and where it is heading.

## People decide what to build

Agents build. People decide what is worth building.

To set direction, one of us writes a short feature or bug description in an issue or a prompt, and agents plan, code and test from there. Triage matters just as much. We choose which community requests agents should build, and we reject requests that would weaken security.

We learned this one the hard way. An agent once built a feature that a community member had asked for, and the feature could have opened a security hole. The agent did exactly what the issue said. Nobody had asked whether the issue should be built at all. Our [third post](/blog/evolution-of-agentic-development/#fusion-the-supervised-agent) explains why people now approve at the gates instead of doing the work.

> Agents are good at building what they are asked to build. Deciding what to ask for is still our job.

## Where agent-written code breaks

If agents write most of the code, we should know where that code breaks. We went through about **1,600 PRs** merged from March to December 2026 and checked, for each one, whether a later PR fixed, reverted or removed the change. **19.5%** of them did.

### Large PRs need fixes far more often

PRs that changed more than 3,000 lines needed a later fix **5×** as often as PRs under 50 lines.

![Share of PRs that later needed a fix, by lines changed: under 50, 8.5%; 50 to 199, 12.2%; 200 to 999, 19.5%; 1,000 to 2,999, 32.4%; 3,000 or more, 44.1%.](fix-rate-by-size.svg "*Figure 2.* Share of PRs that a later PR fixed, reverted or removed, by lines changed (added plus removed). The dashed line is the rate across all PRs.")

None of this is new for human-written code. What is new is how easy it has become to produce a large PR. An agent can write thousands of lines in one session, and no reviewer, human or AI, checks that much code closely.

### Feature PRs need fixes most often

We sorted PRs by the conventional-commit prefix in their title. **34.4%** of feature PRs later needed a fix, against **13.5%** of fix PRs.

![Share of PRs that later needed a fix, by kind. Feature 34.4%, no conventional type 22.4%, branch merge 21.5%, refactor 18.6%, fix 13.5%, chore 9.4%, test 8.9%, CI 7.7%, docs 5.3%, performance 0%, revert 0%.](fix-rate-by-kind.svg "*Figure 3.* Share of PRs that later needed a fix, by kind. PR counts are in brackets.")

A feature adds new code paths, new assumptions and new interactions with the rest of the system. A fix usually changes code that already has tests and a known expected behavior.

### What went wrong

For each bug that a later PR fixed, we recorded what went wrong.

| What went wrong | Share | Median days to fix | Fixed within a day |
|---|---:|---:|---:|
| Wrong belief about an outside system | 16% | 1.4 | 44% |
| Change made in some places but not all | 15% | 3.4 | 34% |
| Unusual input or condition not handled | 12% | 21.6 | 12% |
| Wrong belief about another part of this code | 11% | 3.8 | 34% |
| Built something that was not wanted | 8% | 6.7 | 21% |
| Security gap | 7% | 20.2 | 18% |
| Config or environment mismatch | 7% | 1.6 | 37% |
| Errors handled badly | 5% | 22.9 | 17% |
| Test was wrong, not the code | 5% | 15.3 | 35% |

Most of these are mistakes people make too; humans are excellent bug generators. The pattern that stands out for agents is **stale knowledge**. Wrong beliefs caused **27%** of the fixes: 16% about an outside system such as an API, a library or a provider, and 11% about another part of our own code. An agent works from what it learned in training and what fits in its context, and either can be out of date.

The fast and slow fixes split cleanly. Wrong beliefs about outside systems and config mismatches break quickly and are usually fixed within a day or two. Unhandled edge cases, security gaps and bad error handling stay hidden for three weeks or more.

### Why bugs got through

![Why fixed bugs got through: no test covered that path 42%; only shows with real traffic, models or GPUs 18%; dev, CI, staging and production differed 12%; what was wanted was unclear or changed 8%; tests faked the part that failed 7%; change too large to review closely 5%.](bug-escape-reasons.svg "*Figure 4.* Share of fixed bugs, by why the bug got past review and CI. Median days to fix: no test, 13.0; real traffic only, 7.5; environments differed, 3.5; unclear requirement, 7.3; faked tests, 2.0; too large, 5.5.")

**42%** of the bugs we fixed sat on a path no test covered. Another **18%** only show up with real traffic, real models or real GPUs, which is hard to reproduce in CI for an inference service—and is why an [agent that measures production directly](/blog/operating-freeinference-with-agents/#an-agent-measures-production-directly) is worth having. In 7% of cases, a test existed but mocked out exactly the part that later failed.

### How bugs were found

| How it was found | Share | Median days to fix |
|---|---:|---:|
| Not stated in the commits | 28% | 7.9 |
| Code audit | 16% | 5.0 |
| Code review | 13% | 0.5 |
| CI or test failure | 8% | 2.3 |
| User report | 8% | 6.7 |
| Noticed during other work | 8% | 56.2 |
| Production or staging incident | 8% | 27.2 |
| Monitoring or alert | 7% | 10.8 |

Code audits and code review found **at least 29%** of the bugs. That is a lower bound: 28% of fix commits did not say how the bug was found. Bugs caught in review were fixed in half a day on median. Bugs that someone stumbled on during unrelated work had been in the code for almost two months. Agent reviewers and auditors cost tokens. This table is why we keep paying for them.

### Stronger models help

![Share of PRs merged each month in 2026 that later needed a fix: March 26%, April 28%, May 22%, June 26%, July 20%, August 23%, September 16%, October 14%, November 16%, December 17%. May to August averaged 22.6%; September to December, 15.7%.](fix-rate-by-month.svg "*Figure 5.* Share of PRs merged each month that later needed a fix. March and April (gray) had few PRs. Recent months have had less time for fixes to show up, so part of the drop may shrink over time.")

The fix rate fell from **22.6%** for PRs merged between May and August to **15.7%** for those merged between September and December. Over that period, the models we develop with got stronger. Part of the drop is also an artifact: a PR merged in December has had only a few weeks for its bugs to surface.

## Four habits

The data points to four habits for anyone developing with agents, ourselves included.

1. **Keep PRs small.** The fix rate rises from 8.5% under 50 lines to 44.1% over 3,000 lines. Ask agents to split large changes into a series of small ones.
2. **Check beliefs about other systems and other code.** Wrong beliefs caused 27% of fixes. Have agents read the current docs and the current code instead of assuming how something works.
3. **Test the paths no test covers.** 42% of fixed bugs were on one. Do not let tests mock out the part most likely to fail.
4. **Give feature PRs extra review.** 34.4% of them needed a fix, against 13.5% of fix PRs.

None of these habits is specific to agents. Agents simply make it cheap to break all four at once. The [next post](/blog/operating-freeinference-with-agents/) applies the same division of labor to production, where mistakes cost more.
