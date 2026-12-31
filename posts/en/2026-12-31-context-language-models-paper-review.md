---
title: Context Language Models Paper Review: Letting the Model Edit Its Own Context
date: 2026-12-31
readingTime: 12 min
summary: Keep the context in a file and let the model edit it. When that saves compute, when it backfires, and five demos to try.
tags: PaperReview, ContextManagement, HarnessEngineering
demos: clm
art: context
---

# Context Language Models Paper Review: Letting the Model Edit Its Own Context

> Paper: **Context Language Models**, arXiv:2609.37725, 29 September 2026
>
> Authors: Rulin Shao and 12 co-authors, from the University of Washington, Meta Superintelligence Labs, MIT and Trillium Labs
>
> Code: https://github.com/facebookresearch/context-language-models

---

## 1. The short version

The longer an agent runs, the longer its context gets. The usual fix is a program around the model: when the context is nearly full, summarize it and carry on.

This paper hands that job back to the model. The context is a file, and the model writes code to decide what to delete, what to rewrite and what to note down. The authors call a model used this way a Context Language Model, or CLM. It needs no retraining; existing models work as they are.

Three conclusions:

1. **With a capable model, it is more accurate and cheaper.** With Qwen3.6-27B and a 32K context, CLM comes first or ties for first on all three benchmarks, using 9% to 30% less compute than summarizing when nearly full, which is what Codex does.
2. **With a small model, the advantage disappears.** With Qwen3.5-9B, some other method is more accurate on every benchmark, and on one of them CLM does worse than managing nothing.
3. **The earlier the edit, the more it costs.** Everything cached after the edit is lost. In the paper’s example, an edit at the very start makes that turn cost 7.7 times as much as appending. So delete things while they are still at the end.

In [Meta-Harness](/en/post.html?file=%2Fposts%2Fen%2F2026-05-31-meta-harness-paper-review.md), which I covered earlier, an agent rewrites harness code from the outside. This paper goes a step further: the model edits what it sees while it runs.

---

## 2. The problem: a context can only grow

An ordinary language model has one way to update its context, which is to add new text at the end:

$$
c_{t+1} = c_t \oplus f_\theta^{\mathrm{LM}}(c_t)
$$

$c_t$ is the context at turn $t$ and $\oplus$ is concatenation. Search results, error messages and files that were read all stay there until the space runs out.

Existing fixes fall into three groups:

- **Fixed from outside**: summarize at a set length, or rewrite the whole context every turn. The program decides when and how.
- **A few tools**: the model chooses when to compress, store or fetch, but those are the only moves it has.
- **Held in a variable**: long input goes into a variable and is read on demand. Whatever is read still gets added at the end.

To test context management on its own, the authors built a diagnostic called ContextBench. One of its tasks is Needle Retention. The environment pushes in text chunk by chunk, about 4K tokens each. In every chunk, 2–8 lines are marked to be kept word for word and the other 140 are marked for deletion. The score is how many of the marked lines are still in the context at the end.

<figure class="demo" data-demo="lanes">
<figcaption>Figure 1: Needle Retention. Retention rates are the measured values in the paper’s Figure 2 (GPT-5.4, 32K limit, input at 0.97, 2.91 and 11.66 times the limit). The steps in between are drawn from the task setup and are illustrative.</figcaption>
</figure>

With input at 3 times the limit, summarizing keeps only 11% of the lines, fewer than the 36% kept by doing nothing. A summary keeps the gist, and this task wants the exact text. CLM keeps 100% at all three sizes.

It isn’t the only method that does well. RLM, the “held in a variable” approach above, also keeps 100% at 3 times the limit, then drops to 86% at 12 times.

The task isn’t hard, since the input says exactly which lines to delete. What most methods lack is a way to delete just those lines.

---

## 3. The idea: the context is a file

CLM changes one thing. The next context is no longer “the old one plus something new”; the model produces it directly.

$$
c_{t+1} = f_\theta^{\mathrm{CLM}}(c_t)
$$

The implementation is plain:

- The context is mirrored to a text file. Each turn starts with a marker line such as `[[CTX_TURN 3 role=tool]]`, and the system prompt gives the file’s path.
- The model edits that file with Bash or Python, like any other file. Once it is saved, the next turn sees the edited version.
- If the model edits nothing, new text is added at the end as usual.

Multi-agent support comes along for free. Each context is one file, so creating a file starts a subagent and deleting it ends one.

<figure class="demo" data-demo="file">
<figcaption>Figure 2: The question and its contents are made up. The techniques come from real excerpts in the paper’s Figure 3: replacing search results with one line, inventing a notes role, and writing a function to reuse. The three snippets run as they are in a single Python session. They also take a few hundred tokens themselves, which are not counted here.</figcaption>
</figure>

The paper picks out several things models came up with on their own:

- A role called `notes`, which isn’t in the template, used only for notes.
- A `compact_turns` function, reused 37 times.
- A scoreboard kept in context while coordinating subagents. It was edited in place 163 times, and the context stayed at 6–8K tokens.

---

## 4. The cost: one edit, and everything after it is recomputed

Inference servers save work with prefix caching. If this turn starts the same way as the last one, the stored results are reused. From the first token that differs, everything is computed again.

The paper writes the cost of one turn as:

$$
F_t = C_{\mathrm{token}}\,(P_t - R_t + G_t) + C_{\mathrm{attn}}\left[\tfrac{1}{2}\left(P_t^2 - R_t^2\right) + G_t P_t + \tfrac{1}{2} G_t^2\right]
$$

- $P_t$ is the input length, $R_t$ is how much of the start comes from cache, and $G_t$ is the generated length.
- $C_{\mathrm{token}}$ is the fixed cost per token, and $C_{\mathrm{attn}}$ is the cost of attention per pair of tokens. For Qwen3.6-27B they are $4.87\times10^{10}$ and $3.93\times10^{5}$ floating-point operations.

The paper’s example has 20,000 input tokens and 500 generated. Appending costs 0.14 PFLOPs for the turn (1 PFLOPs is $10^{15}$ operations). An edit in the middle costs 0.57. An edit at the start costs 1.08, which is 7.7 times as much as appending.

The authors also patched the SGLang server with something called Suffix Cache Reuse (SCR). Text after the edit that didn’t change keeps its old state, moved to its new position, and only newly written text is computed. This is an approximation, because those states were computed against the context before the edit. On 830 questions accuracy stayed at 60.2% and compute fell by 35%.

<figure class="demo" data-demo="cache">
<figcaption>Figure 3: 20,000 input tokens, of which 2,000 are new this turn, and 500 generated. One old passage is replaced by 300 tokens. “Standard prefix cache” uses the formula above. The SCR row is my own extension of the same formula; the paper only reports the overall 35% saving.</figcaption>
</figure>

Most of what SCR saves has little to do with context edits, though. It reuses an extra 7.8% of the input. Of that, 5.3 points come from the chat template removing old reasoning, and only 2.5 points come from the model’s own edits. In other words, it would help ordinary reasoning-model serving too.

### How many turns until a deletion pays off

This part is my own estimate and is not in the paper. Delete $D$ tokens that have $S$ unchanged tokens after them. This turn recomputes those $S$ tokens, and every later turn carries $D$ fewer. If cached input costs $r$ times the normal price, the number of turns to break even is roughly:

$$
n \approx \left(\frac{1}{r} - 1\right)\frac{S}{D}
$$

If cached input costs a tenth of the normal price ($r = 0.1$), that is $9S/D$. Take 4K of search results. With 8K after them, deleting them takes 18 turns to pay off. Delete them while they are still at the end, and nothing is recomputed, so the saving starts on the next turn.

If you host the model yourself and count only compute, cached tokens cost almost nothing, so it takes longer. Using the formula above with 3,000 new and generated tokens per turn, it comes to about $41S/D$ turns. So the reason to edit further back is usually not to save money. It is to stay under the limit and keep old material from getting in the way.

The rule is simple: **delete things while they are at the end, and save up earlier edits to make them all at once.**

---

## 5. Results: more accurate and cheaper at 27B

All with a 32K context and Qwen3.6-27B:

| Benchmark | CLM | Codex-style summary | Managing nothing | Compute saved vs. summary |
|---|---|---|---|---|
| BrowseComp-Plus (research) | **59.4%** | 53.3% | 26.5% | 21.5% |
| TerminalBench 2.1 (terminal coding) | **53.4%** | **53.4%** | 48.3% | 29.5% |
| TBLite (terminal coding) | **73.7%** | 67.0% | 62.9% | 9% |
| EdgeBench-10 (12 hours on a repository, out of 100) | **44.6** | 42.3 | 21.8 | 59% |

<figure class="demo" data-demo="pareto">
<figcaption>Figure 4: Points were read from the vector graphics of the paper’s Figures 5 and 19, and match the numbers given in its text. The line is the frontier: for a method on it, nothing with the same or less compute is more accurate. Base manages nothing, and Summary is the Codex-style summary. The paper’s 9B plots have no RLM, and the TBLite one also lacks MEM1 and Self-Compact.</figcaption>
</figure>

Two other kinds of task used different models:

- **Six agents working together** (GPT-5.6-Sol, 272K context): each agent looks after one Python repository for more than 24 hours. At the same spend, CLM made downstream code 4.4% faster and summarizing made it 2.6% faster.
- **Four math optimization problems** (Claude 4.6 Sonnet, 32K): these include circle packing and the Heilbronn triangle problem. CLM beat OpenEvolve, a specialized evolutionary search tool, on all four, though each method was run only once.

---

## 6. Teaching it to manage better

Once context management is something the model does, it can be taught like any other skill. The paper tries three ways, from lightest to heaviest.

**Say so in one sentence.** Adding a line after the task is enough. With Claude 4.6 Sonnet, asking it to compress only when a sub-question is finished raised how often it did so from 40% to 88%. Asking it to back up before every edit raised that from 0 to 68%.

**Evolve a guide.** A stronger model reads the run logs and keeps rewriting a guide to managing context, and only versions that are more accurate or cheaper survive. One ContextBench task, KV Store, is to take in a large batch of key–value pairs and look some of them up later. Starting from no guide at all, Qwen3.6-27B went from 38.3% to 74.2% on the held-out test set.

**Reinforcement learning.** The hard part is what to reward. Reward only correct answers, and the model can’t tell which run was cheaper. Reward deleting more, and it may delete at random to raise its score. The paper compares cost only among runs that got the answer right:

$$
A_i^{\mathrm{eff}} =
\begin{cases}
\operatorname{clip}\left(\dfrac{\bar{c} - c_i}{\bar{c}},\ -1,\ 1\right), & \text{run } i \text{ is correct} \\[8pt]
0, & \text{otherwise}
\end{cases}
$$

$$
A_i = A_i^{\mathrm{out}} + 0.25\,A_i^{\mathrm{eff}}
$$

$c_i$ is the compute used by run $i$, $\bar{c}$ is the mean over correct runs, and $A_i^{\mathrm{out}}$ depends only on right or wrong. With fewer than two correct runs, the efficiency term is 0 for all of them. In training, this term is applied only to the tokens that edit the context.

<figure class="demo" data-demo="reward">
<figcaption>Figure 5: The eight runs are made up. The calculation is the paper’s Eq. (6) with weight 0.25. The signal is the right-or-wrong part plus the compute bonus.</figcaption>
</figure>

After training, Qwen3.5-9B went from 28.8% to 42.5% on BrowseComp-Plus, and compute per question fell from 1.52 to 1.34 PFLOPs. The summary method was trained too, rewarded only for correct answers, and reached 42.1% at 2.19 PFLOPs. Accuracy is level, and CLM uses nearly 40% less compute.

---

## 7. What to watch for when reading it

1. **Most percentages in the abstract are relative.** “11.4% higher accuracy” is 53.3% to 59.4%, or 6.1 points. The 47.6% gain from reinforcement learning is 13.7 points. “65% greater improvement” on the 24-hour task is 4.4% against 2.6%.
2. **The small model’s weak spots are in an appendix figure.** In Figure 19, CLM at 9B trails Self-Compact on BrowseComp-Plus (39.9% vs. 42.3%) while using ten times the compute. On TerminalBench 2.1 its 20.7% is below the 23.9% from managing nothing. The text beside the figure mentions only the comparison CLM wins, against summarizing.
3. **Reinforcement learning starts from a low baseline.** For the same 9B model and the same benchmark, the score before training is 28.8%, yet Figure 19 has 39.9%. The turn limit and context budget differ between the two, and the paper doesn’t explain the gap. Set beside Figure 19, the trained 42.5% is about the same as Self-Compact with no training (42.3%).
4. **“The efficiency reward doesn’t hurt accuracy” isn’t true for summarizing.** The main text says neither method clearly loses accuracy with it. In Figure 29, however, summarizing falls from 34.8% to 2% by step 40 once the reward is added. The CLM curve has no such problem.
5. **With enough context, scores even out.** On EdgeBench with a 128K budget, CLM scores 47.3 and summarizing 47.8, and it takes subagents to reach 50.2. The compute advantage remains: 142 PFLOPs for CLM and 222 for summarizing.
6. **The outer program hasn’t gone away.** It reminds the model to tidy up 2,048 tokens before the limit. On BrowseComp-Plus, going over the limit rolls back the last turn and retries, and turns spent editing don’t count toward the 100-turn cap.
7. **ContextBench is an open-book exam.** In Figure 1 every method was given a guide, and CLM’s spells out which command to use. That shows the interface is sufficient, not that the model would think of it unprompted. With no guide (Qwen3.6-27B, development set), it still gets 97.6% on Needle Retention, but only 22.3% on KV Store and 0% on another task, Log Triage.

---

## 8. If you want to try it, start here

1. **Keep accounts first.** Log input, cached and generated tokens for every turn, then use the formula in section 4, or just read your bill. If you don’t know where the money goes, you don’t know what to delete.
2. **Mirror the context to a file.** Put a marker line before each turn and let saved edits take effect on the next one. Make the system prompt and the task read-only.
3. **Return the current token count with every tool result.** Appendix G shows that models estimate their own context length poorly, and that giving them a number helps a lot.
4. **Write one rule before you train anything.** For example: “Delete search results once you’ve read them and keep one line of findings. Back up before every edit. Above 16K, compress to 4K.”
5. **Delete freely at the end, and batch edits further back.** When unsure, work out $9S/D$.
6. **Choose by model size.** With a small model, start with off-the-shelf compression, and open this up when you move to a stronger one.
7. **Leave yourself a way back.** Back up before edits, and roll back and retry when over the limit. A context that can be edited can also be edited by injection: once a planted instruction gets into the notes, it stays there. Treat notes you read back as outside input, never as commands.

---

## 9. TL;DR

- The context is a file and the model edits it with code. If it doesn’t edit, text is added at the end as before.
- At 27B this is more accurate and cheaper. At 9B it has no edge. Test it on your own model before switching.
- Earlier edits cost more. With cached input at a tenth of the price, breaking even takes about $9S/D$ turns, so delete things while they are at the end.
- Most percentages in the paper are relative. Convert them to absolute numbers before quoting them.

---

## References

- Paper: [arXiv:2609.37725](https://arxiv.org/abs/2609.37725), CC BY 4.0. Every number here not marked as an estimate or illustration comes from it.
- Code: [facebookresearch/context-language-models](https://github.com/facebookresearch/context-language-models)
- Related: [Meta-Harness paper review](/en/post.html?file=%2Fposts%2Fen%2F2026-05-31-meta-harness-paper-review.md)
