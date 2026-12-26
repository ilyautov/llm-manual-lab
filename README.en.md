# LLM Theory and AI Lab Practice (in Russian)

<a href="https://github.com/ilyautov/llm-manual-lab/releases/download/v1.8/Teoriya_LLM_polnyj_manual.pdf"><img align="right" src="book/Cover.jpg" width="150" alt="Теория LLM и практика AI-лаборатории"></a>

**[Book in Russian (PDF, 260 pages)](https://github.com/ilyautov/llm-manual-lab/releases/download/v1.8/Teoriya_LLM_polnyj_manual.pdf)** · [Mobile edition (HTML)](https://github.com/ilyautov/llm-manual-lab/releases/download/v1.8/LLM-mobile.html) · [Lab (ZIP)](https://github.com/ilyautov/llm-manual-lab/releases/download/labs-2026.12.26-r11/01-LLM.zip) · [Foreword in Russian](book/Foreword.md)

Read the foreword and the guide, then choose a network for a pickup point on page 1. Write down your prediction before checking the solution on page 2. The first chapter starts on page 6. Use the printed page numbers in the PDF. To try the learning-rate experiment offline, save the HTML file and open chapter 7 in a browser.

For the chapter labs and assessment, extract `01-LLM.zip` and open `START.html`.

**[Download the complete trilogy · LLM-Goro.zip](https://github.com/ilyautov/llm-manual-lab/releases/download/trilogy-2026.12.26-r9/LLM-Goro.zip)** · [Contents and checksums](https://github.com/ilyautov/llm-manual-lab/releases/tag/trilogy-2026.12.26-r9)

Extract the archive and open `START.html`. Choose a PDF or mobile edition, try a first lesson or open the lab for any volume. The bundle includes the workbook, shift log and joint capstone. All three books are in Russian.

[Lab release 11 for volume I](https://github.com/ilyautov/llm-manual-lab/releases/tag/labs-2026.12.26-r11) accompanies v1.8. Check both [order counts](labs/order-facts/README.md) and [receipt verification costs](labs/defence/README.md). Compare both instructions on eight training cases and record the acceptance rule before opening the four controls. See [exercise 7](docs/exercises.md#7-две-инструкции-и-отложенная-проверка).

A Russian-language textbook on how large language models work and what surrounds them in a product: tokenization, attention, pretraining, SFT, RLHF, DPO, RLVR, LoRA, inference, KV cache, RAG, tool calls, prompt injection, evaluation. Comes with a reproducible TypeScript laboratory and an optional live lab on a local Ollama model.

- [Interactive atlas](interactive/index.html) · [Changelog](CHANGELOG.md) · [Report an error](https://github.com/ilyautov/llm-manual-lab/issues/new/choose)
- The book itself is Russian-only for now; this file explains the repository for international visitors.

## Volume I · v1.8 · 2026.12.26

For ordinary reading open the PDF and full lab together. For independent assessment open [START.md](START.md) in llm-start.zip, save dated predictions, and then open [CODE.md](CODE.md) in llm-code.zip. Engineers save three student.ts files and their own tests. Managers complete the printed sheets 01-Manager.pdf and 02-Manager.pdf without code. Only then open the book and full lab. Copy only the three student.ts files to their corresponding paths for the engineering assessment. Save the first discrepancy and defend your decision on a new case.

The 260-page edition includes a three-part capstone on parcel acceptance. Start with [the original workflow](labs/parcel/README.md), then [compare model builds](labs/generations/README.md) on the same cases. Run `npm run models -- list` before opening the [offline viewer](interactive/models.html). The student exercise `npm run defence` is expected to fail until you implement `assess`. Save both plans before revealing the first key. Finish with [the independent exercise](labs/defence/README.md) and `npm run project -- show 42`. The three levels are reproduction, controlled change and independent design with an oral defence.

## The laboratory

```bash
npm test          # deterministic tests, no network, no dependencies
npm run demo      # "я люблю чай" → token IDs → logits → softmax → loss → gradient
npm run attention # one causal attention head, computed by hand
npm run selector  # train a small causal transformer and compare learning objectives
npm run families  # replay the saved Qwen2.5 parcel experiment
npm run controls  # check the additional starts, rounding and distillation
npm run review -- inputs  # inspect the three exercises before grading
npm run review    # check your answers and paired budgets
npm run parcel -- dev  # four practice cases before the held-out assignment
npm run live      # optional Ollama exercise after local-only setup
```

The [final assignment](labs/parcel/README.md) compares a form with two ways of reading free-form Russian messages. Its two offline snapshots contain 80 responses from Qwen2.5-7B. The optional live exercise needs local weights and [cloud features disabled](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features). A loopback address alone does not establish where inference runs.

The [manual/](manual/README.md) directory contains the working manuscript and fonts. The edited PDF, mobile HTML and lab archive are in [book/](book/).

## Series

1. LLM Theory and AI Lab Practice (this repo)
2. [Agent Engineering](https://github.com/ilyautov/agents-manual-lab)
3. [RAG: Search, Context, Answer](https://github.com/ilyautov/rag-manual-lab)

## Licenses

Book text: CC BY-NC 4.0. Laboratory code: MIT. Fonts: SIL OFL 1.1 / free licenses.

## Building the book

`python manual/build_manual.py` creates a working PDF. The downloadable edition in `book/` has a separate layout and illustrations. See [release instructions](RELEASE.md).
