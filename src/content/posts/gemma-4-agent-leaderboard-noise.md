---
title: "Picking finals under noise: what Kaggle's Gemma 4 agent competition taught me"
description: "Building a coding agent on Gemma 4, measuring how noisy the leaderboard really was, and the final-selection call that cost me a likely bronze."
pubDatetime: 2026-12-04T12:00:00Z
draft: false
featured: false
tags:
  - agents
  - machine-learning
  - kaggle
readingTime: "6 min read"
---

This autumn I entered Kaggle's [Gemma 4 Developer Agent](https://www.kaggle.com/competitions/gemma-4-developer-agent) competition, hosted by Google DeepMind. I went in solo, built a coding agent, and wrote a [paper-track entry](https://www.kaggle.com/competitions/gemma-4-developer-agent-paper/writeups/new-writeup-1794239936181) on how to evaluate agents honestly when the leaderboard is noisy.

The final rank was 5,012th of 7,238, and that number hides most of the story. Three of my submissions scored 0.17 on the private leaderboard, the same score as the last bronze place. The one I picked as my final scored 0.12.

This post covers what I built, how noisy the leaderboard turned out to be, and the final-selection call I'd make differently.

## The setup

You build a coding agent on Gemma 4 that fixes real bugs in Python repositories. You don't submit code. You submit a config: a system prompt, a set of tools, sampling settings and limits on calls and time. Kaggle runs it on hidden tasks, applies each patch, and runs that task's tests. Your score is the fraction of tasks that pass.

A few rules shaped everything:

- **About 58 tasks on each leaderboard.** One task is worth about 0.017.
- **One submission a day.** So about one data point a day.
- **12 hours for the whole run**, on 4 NVIDIA L4 GPUs.
- **Two final selections.** Only those two count for the private leaderboard.
- **A $10k bonus for the small model (E4B)**, but only if an E4B submission is one of your two finals.

## What I built

My agent ran Gemma 4 31B with six tools: run a shell command, read a file, edit a file, write a file, check `git status`, and submit the patch. Most of the work went into getting it to stop exploring and actually make an edit.

The most useful setting was the tool-call budget. The harness only tells the model "finalize your edits and call submit_patch soon" when 10 or fewer calls are left. With 28 calls, that nudge arrives at call 18. With the early default of 100, it never arrived inside the time limit, and the agent would read code until it timed out with nothing submitted.

My best public submission, v27, was v12 plus one change: a fixed test command the agent could copy, so it stopped wasting calls getting pytest to run.

The paper-track entry covers the rest: a bug in how the harness escaped quotes that broke most edits, context compaction quietly throwing away everything the agent had read, and a 1,254-task held-out pool I mined for local testing.

## How noisy it was

I spent a lot of the competition measuring this, and it's the part of my work I'm happiest with.

**The same package scored twice.** I resubmitted an unchanged package to check the noise. It scored 0.12 the first time and 0.08 the second. Nothing changed except luck.

**Local runs were just as noisy.** On a fixed 12-task set, one config solved 6, 6, 7, 9 and 4 tasks across five seeds. Another solved 10, 4, 6, 10 and 7.

**My predictions said the same.** Before each submission I committed a predicted score and range to Git. All 14 scores landed inside their ranges, and the spread worked out at about ±2 tasks. In score terms that's ±0.035.

So any gap smaller than about 0.04 meant nothing. That's the main finding of my paper-track entry.

## Picking the finals

On the last day I had to choose two. The small-model slot was easy: my best E4B submission, for the bonus. The 31B slot came down to v27 against a handful of close rivals.

The case for v27 was two numbers:

- **Public score 0.20**, my highest. v12, the version it was built on, scored 0.18. That's a gap of one task.
- **Local score 26 of 87** tasks, against 25 of 87 for v12. Also one task.

My newer versions, v64 and v65, stacked several changes on top, and I was nervous they were too risky. v27 was one small change on a base I knew well, with my best public score. It felt like the solid, safe choice.

The problem is what "safe" meant. Both of v27's leads were one task, well inside the noise I'd measured myself. So its 0.20 wasn't evidence that it was safe. It was mostly a good draw.

Here's what happened on the private leaderboard:

<figure class="not-prose my-8"><svg viewBox="0 0 480 330" role="img" aria-label="Dot chart of public and private scores for eleven 31B submissions. v27 had the highest public score, 0.20, but scored 0.12 private. v12, v15 and v64 scored 0.17 private." style="width:100%;max-width:600px;height:auto;font-family:inherit;font-size:14px"><g aria-hidden="true"><text x="0" y="18" style="fill:var(--foreground);font-weight:600">Public vs private score, 31B submissions</text><circle cx="6" cy="38" r="5" style="fill:var(--accent);fill-opacity:.4"/><text x="16" y="43" style="fill:var(--foreground)">Public</text><circle cx="86" cy="38" r="5" style="fill:var(--accent)"/><text x="96" y="43" style="fill:var(--foreground)">Private</text><line x1="40" x2="472" y1="270.0" y2="270.0" style="stroke:var(--muted-foreground);stroke-opacity:.25" stroke-width="1"/><text x="34" y="275.0" text-anchor="end" style="fill:var(--muted-foreground)">0.00</text><line x1="40" x2="472" y1="226.2" y2="226.2" style="stroke:var(--muted-foreground);stroke-opacity:.25" stroke-width="1"/><text x="34" y="231.2" text-anchor="end" style="fill:var(--muted-foreground)">0.05</text><line x1="40" x2="472" y1="182.5" y2="182.5" style="stroke:var(--muted-foreground);stroke-opacity:.25" stroke-width="1"/><text x="34" y="187.5" text-anchor="end" style="fill:var(--muted-foreground)">0.10</text><line x1="40" x2="472" y1="138.8" y2="138.8" style="stroke:var(--muted-foreground);stroke-opacity:.25" stroke-width="1"/><text x="34" y="143.8" text-anchor="end" style="fill:var(--muted-foreground)">0.15</text><line x1="40" x2="472" y1="95.0" y2="95.0" style="stroke:var(--muted-foreground);stroke-opacity:.25" stroke-width="1"/><text x="34" y="100.0" text-anchor="end" style="fill:var(--muted-foreground)">0.20</text><line x1="40" x2="472" y1="121.2" y2="121.2" style="stroke:var(--foreground);stroke-opacity:.5" stroke-dasharray="4 4" stroke-width="1.5"/><text x="472" y="115.2" text-anchor="end" style="fill:var(--muted-foreground);font-size:12px">bronze line ≈ 0.17</text><line x1="59.6" x2="59.6" y1="112.5" y2="121.2" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="59.6" cy="112.5" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v12 public: 0.18</title></circle><circle cx="59.6" cy="121.2" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v12 private: 0.17</title></circle><text x="59.6" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v12</text><line x1="98.9" x2="98.9" y1="121.2" y2="165.0" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="98.9" cy="121.2" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v13 public: 0.17</title></circle><circle cx="98.9" cy="165.0" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v13 private: 0.12</title></circle><text x="98.9" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v13</text><line x1="138.2" x2="138.2" y1="138.8" y2="121.2" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="138.2" cy="138.8" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v15 public: 0.15</title></circle><circle cx="138.2" cy="121.2" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v15 private: 0.17</title></circle><text x="138.2" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v15</text><line x1="177.5" x2="177.5" y1="112.5" y2="165.0" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="177.5" cy="112.5" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v18 public: 0.18</title></circle><circle cx="177.5" cy="165.0" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v18 private: 0.12</title></circle><text x="177.5" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v18</text><line x1="216.7" x2="216.7" y1="121.2" y2="165.0" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="216.7" cy="121.2" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v19 public: 0.17</title></circle><circle cx="216.7" cy="165.0" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v19 private: 0.12</title></circle><text x="216.7" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v19</text><line x1="256.0" x2="256.0" y1="121.2" y2="165.0" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="256.0" cy="121.2" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v20 public: 0.17</title></circle><circle cx="256.0" cy="165.0" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v20 private: 0.12</title></circle><text x="256.0" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v20</text><line x1="295.3" x2="295.3" y1="95.0" y2="165.0" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="295.3" cy="95.0" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v27 public: 0.20</title></circle><circle cx="295.3" cy="165.0" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v27 private: 0.12</title></circle><text x="295.3" y="290" text-anchor="middle" style="font-weight:700;fill:var(--foreground);font-size:12px">v27</text><text x="295.3" y="306" text-anchor="middle" style="fill:var(--foreground);font-size:12px">picked</text><line x1="334.5" x2="334.5" y1="138.8" y2="165.0" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="334.5" cy="138.8" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v61 public: 0.15</title></circle><circle cx="334.5" cy="165.0" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v61 private: 0.12</title></circle><text x="334.5" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v61</text><line x1="373.8" x2="373.8" y1="165.0" y2="200.0" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="373.8" cy="165.0" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v63 public: 0.12</title></circle><circle cx="373.8" cy="200.0" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v63 private: 0.08</title></circle><text x="373.8" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v63</text><line x1="413.1" x2="413.1" y1="121.2" y2="121.2" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="413.1" cy="121.2" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v64 public: 0.17</title></circle><circle cx="413.1" cy="121.2" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v64 private: 0.17</title></circle><text x="413.1" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v64</text><line x1="452.4" x2="452.4" y1="156.2" y2="182.5" style="stroke:var(--accent);stroke-opacity:.5" stroke-width="2"/><circle cx="452.4" cy="156.2" r="5.5" style="fill:var(--accent);fill-opacity:.4;stroke:var(--background)" stroke-width="2"><title>v65 public: 0.13</title></circle><circle cx="452.4" cy="182.5" r="5.5" style="fill:var(--accent);stroke:var(--background)" stroke-width="2"><title>v65 private: 0.10</title></circle><text x="452.4" y="290" text-anchor="middle" style="fill:var(--muted-foreground);font-size:12px">v65</text><line x1="40" x2="472" y1="270" y2="270" style="stroke:var(--muted-foreground)" stroke-width="1"/></g></svg></figure>

v27 dropped to 0.12. v12, v15 and v64 each scored **0.17**. On the final leaderboard, the last bronze place (724th, the top 10%) was also 0.17. Ties decide things at that point, so I can't say for certain any of them would have medalled, but it would have been close.

## Why the top score let me down

This has a name: the winner's curse. If you have eleven scores that are each the true score plus some noise, and you pick the highest, you're mostly picking the one with the luckiest noise. On the next draw the luck goes away.

That's exactly what the chart shows. Across my 31B submissions the average public score was 0.163 and the average private was 0.128. Everything dropped a bit, and v27, which had the most luck on public, dropped the most.

The submissions that held up were the ones with steady evidence. v12 scored 0.18 public and 0.17 private. If I'd defined "safe" as "scores about the same everywhere" rather than "scored highest once", v12 was the safe pick. Ironically, even v64, the version I was nervous about, held up.

## What didn't work

**Stacking prompt rules.** Four packages in a row, each adding more instructions, all landed at 0.17–0.18 public. After a point, more rules didn't change anything.

**The small model.** E4B scored between 0.03 and 0.06. Graph search tools, a shorter prompt and forcing an early edit didn't move it. I picked it as a final for the bonus, and it scored 0.03 private.

**Greedy decoding.** My last submission switched to temperature 0 for consistency. It scored 0.13 public and 0.10 private, lower than the version it was built on.

## What I'd do now

- **Treat any gap smaller than your noise as a tie.** I knew mine was about two tasks. A one-task lead wasn't a lead.
- **When the top candidates tie, split them.** With two finals, I could have taken v27 _and_ v12 and covered both. Instead one slot went to the small-model bonus. That was a fair gamble, but it left my main-track pick with no hedge.
- **Trust steady evidence over a spike.** A version that scores about the same everywhere is a better bet than one with a single high score.
- **Decide what "safe" means before the last day.** For me it should have meant consistent, not highest.

## What I took away

- **Measuring noise only helps if it drives the decision.** The measurement was right. I just didn't apply it to the last choice.
- **The highest score is the least trustworthy one.** Picking the maximum picks the luckiest draw.
- **Spread your final picks.** Two different strong candidates beat the best one plus a long shot.

I'm in Kaggle's [Name That LLM](https://www.kaggle.com/competitions/name-that-llm) competition now, which closes on 13 January. Its organisers say the public and private leaderboards use different mixes of models, so the same trap is there. This time I'm picking on cross-validation, not on the public score.
