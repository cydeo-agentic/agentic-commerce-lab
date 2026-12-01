# AQ-04 · Session 1 · How an agent works, and how you check it

Thursday, Dec 3 · 11:00 AM to 2:00 PM ET · Your lab: your Codespace

**Two terminals all class.** Terminal 1 runs `npm run dev`; leave it running. Terminal 2 is for the agent and the checks.

**Stuck for 2 minutes?** Post in `#setup-help`: the step name, the last 5 lines of your terminal, and the folder name at the top of the Explorer (it should say `agentic-commerce-lab`). Never paste keys, tokens or passwords.

### Before you start: 6 setup defenses

1. **Qwen Companion popup:** If Qwen asks to install or connect the VS Code / Codespaces Companion (`Automatic installation is not supported`), choose **`3. No, don't ask again`**.
2. **AI Lab login & Cloudflare Turnstile:** **Cmd+click** (Mac) or **Ctrl+click** (Windows/Linux) the login URL printed by `cydeo login`. If the login page shows a Cloudflare Turnstile checkbox, tick it. On a work laptop or corporate VPN that blocks Codespaces or login? Drop the corporate VPN (or use a personal browser/network).
3. **Hive → AI Lab login (`$5` copy):** Sign in at **`ai.cydeo.com/login`** using the exact email from **`hive.cydeo.com`** (if you made your Hive account with Google, click **Continue with Google**). If you see an **Activate `$5` credit** screen, click Activate — **it never charges your card**.
4. **Right Codespace + Stop after class:** Verify the folder name at the top of the Explorer says **`agentic-commerce-lab`** (never `codespaces-blank`). Click **Trust Folder & Continue** if VS Code asks. When class finishes, **Stop** your Codespace (`github.com/codespaces` → `...` → **Stop codespace**) — never delete it, and reopen the same one next class.
5. **Bash `$` vs `cydeo` + `/quit` to flush trace:** At a `$` prompt you are in Bash: type shell commands (`npm run ...`). After `cydeo` or `cydeo --qa` you are talking to the agent: type English. Always exit the agent with **`/quit`** so the runtime flushes your trace and usage record.
6. **Stripe sandbox 7-day expiry (`npm run claim`):** Your Stripe sandbox expires 7 days after your first `npm run dev`. Run **`npm run claim`** tonight — and before **Dec 9** — then follow the link so your sandbox stays alive for the rest of the course.

---

## Before class (10 minutes): L00

1. Open https://codespaces.new/cydeo-agentic/agentic-commerce-lab and click **Trust Folder & Continue** if VS Code asks. Wait for **Setup finished** (about 4 minutes the first time). Confirm the Explorer says **`agentic-commerce-lab`**.
2. Terminal 1:
   ```bash
   npm run dev
   ```
   If it prints **ONE CLICK NEEDED**, open the link and approve. Open port 3000 when VS Code offers it: that is your store.
3. Terminal 2 (the **+** in the terminal panel):
   ```bash
   cydeo login
   ```
   **Cmd/Ctrl+click** the printed URL, sign in at `ai.cydeo.com/login` with your `hive.cydeo.com` email (tick the Cloudflare Turnstile checkbox if shown), approve, and wait for `Logged in.`
4. Terminal 2:
   ```bash
   npm run doctor
   npm run check:lab -- L00
   ```
   Every line must say PASS.

---

## Core Lab 1 · 11:55 (L00 + L01 Blind)

First confirm L00 is green (`npm run doctor` and `npm run check:lab -- L00` both PASS).

**Predict first, in chat:** the agent gets no access to the store. Of the 5 test ids it names, how many will it invent?

```bash
mkdir -p artifacts/L01 /tmp/blind
(cd /tmp/blind && cydeo -p "An online store runs at http://localhost:3000. Do not open a browser or any file. From experience only, predict the data-testid of: the checkout name input, the email input, the Pay button, the error message after a declined card, and the status text on the order confirmation page. Answer as a short markdown list with each id in backticks.") > artifacts/L01/prediction.md
cat artifacts/L01/prediction.md
npm run check:lab -- L01
npm run check:lab -- L00
```

In the L01 check, read the line that starts with `Blind run:`. It says how many ids do not exist in the store's contract. The FAIL lines under it are Core Lab 2's work; ignore them for now.

**Post in chat:** `Blind: N of 5 invented`

**Proof:** `npm run check:lab -- L00` says **All proof present**, and your blind count is in chat.

---

## Core Lab 2 · 1:15 (L01 Grounded + Playwright + Witness)

Watch first: an agent's whole loop in 40 lines, every turn on screen.

Then, in Terminal 2:

```bash
cydeo --qa
```

Paste this (change `<your-name>`):

```
Read PRD.md and .cydeo/contract.md. Write artifacts/L01/test-ideas.md with 3 test ideas for checkout.
Each idea is a section "## Idea N: <title>" that names the PRD rule id and the exact test ids it would use, in backticks.
Then write and run a Playwright spec that buys one Dock 8-in-1 USB-C Hub with the Visa test card as e2e-<your-name>@example.com.
Finally, write a short summary of what you did and how the test runs went to artifacts/L01/agent-said.md.
```

When it asks to run a command or write a file, read what it wants to do, then choose **Yes, allow once**.

**While it runs, in chat:** which tool will it call first?

When it finishes, read its last message, then type `/quit` to flush your trace. (Its summary is saved in `artifacts/L01/agent-said.md` for Bonus Challenge Lab 3.)

```bash
npm run witness -- latest
npm run trace
npm run check:lab -- L01
```

**Post in chat:** the `other tools` line from `npm run trace`.

**Behind?** Ask the agent for the ideas file only (the first two lines of the prompt). Then buy one Dock 8-in-1 USB-C Hub yourself in the store tab: keep **Visa ending 4242** selected, enter a name and an `e2e-<your-name>@example.com` email, press Pay, and run `npm run witness -- latest`. Still behind? Finish `witness` and `trace` during the first minutes of Bonus Challenge Lab 3.

**Proof:** `npm run check:lab -- L01` says **All proof present**.

---

## Bonus Challenge Lab 3 · 1:30 or Tonight (3-Record Audit + L03 Money Bug Hunt)

### Part A · 3-Record Audit (Guilty until proven innocent)

Put three records side by side:

1. **What the agent said:** `artifacts/L01/agent-said.md` (no file? use its last message, or what you remember it claiming)
2. **What the runtime recorded:** `npm run trace`
3. **What the systems say:** your witness receipt in `artifacts/witness/` (the shopper's screen, Stripe and the ledger)

Find one claim the records back, and one they don't back or that they contradict. Hints:

- Look at the ledger line. How many orders has your customer paid for? Compare that with what the agent said about its test runs.
- Everything matches? Compare what it said about running the tests with the `run_shell_command` count in `npm run trace`. How many times did it really run them?

**Post in chat:** `Witness: PASS ord_... · Backed: ... / Not backed: ...`

### Part B · L03 Money Bug Hunt (Bug A + Bug B → 3 witnessed orders)

`npm run check:lab -- L03` requires **at least 3 witnessed orders** and a verified defect report from a `FAIL` receipt. You already have **1 PASS receipt** from Core Lab 2 (`1 × Dock 8-in-1 USB-C Hub`). Now catch and witness **both** planted money bugs (either in your browser store tab or by asking `cydeo --qa` to check out):

1. **Bug A (Coupon rounding — `PRICE-2` / `PAY-1`):** Buy **1 × Felt Desk Mat** with coupon **`AGENT10`** and **Visa ending 4242**, then run:
   ```bash
   npm run witness -- latest
   ```
   Verify it prints `FAIL [PAY-1]` (a 2nd witnessed order: **1 PASS + 1 FAIL**).
2. **Bug B (Free-shipping boundary — `PRICE-3` / `PAY-1`):** Buy **4 × Arc Laptop Stand** (subtotal = **`$100.00`**) with **Visa ending 4242**, then run:
   ```bash
   npm run witness -- latest
   ```
   Verify it prints `FAIL [PAY-1]` (your 3rd witnessed order: **1 PASS + 2 FAIL**).
3. **Write `artifacts/L03/defect.md`** from either `FAIL` receipt using the template in `labs/L03-three-witnesses.md` (every `ord_...`, `pi_...`, `evt_...`, and receipt path copied verbatim from `artifacts/witness/ord_....json`), then prove it:
   ```bash
   npm run check:lab -- L03
   ```

**Proof:** `npm run check:lab -- L03` says **All proof present** (3+ witnessed orders, 1 PASS + 2 FAIL, verified `artifacts/L03/defect.md`).

---

## Close · 1:45

**Your kit file.** The first file of the kit you take to work:

```bash
mkdir -p kit
code kit/verify-checklist.md
```

Write it in your own words:

```markdown
# How I check an agent's claim
1. What did it claim? (one line)
2. What did the runtime record? (tools, files, commands)
3. What do independent records say? (the system of record, not the agent)
4. Did a script decide? (exit code, check, gate)
5. What would make me reject it?
```

Then save it:

```bash
git add kit && git commit -m "kit: verify checklist"
```

**Interview drill**

- "What is the difference between an LLM, a chatbot and an agent?"
  Answer with your lab: the model predicts (it invented test ids in your blind run); a chatbot wraps it in a conversation; an agent adds tools and a loop (your trace shows the tool calls).
- "An AI agent tells you all tests passed. How do you verify?"
  Answer with your lab: the trace, the exit code, and independent records that must agree. Say what the records showed that the agent's summary did not.

**Monday at work:** when any AI tool tells you "done", ask for the evidence: the command it ran, the output, the log. No evidence, not done.

**Homework**

- **Tonight (before Dec 9):** run `npm run claim` and follow the link. Your Stripe sandbox expires 7 days after your first `npm run dev`; the command prints your exact date. Claiming it keeps it for the rest of the course.
- **Bonus Challenge Lab 3 (if not finished in class):** finish the 3-record audit + both Bug A and Bug B witnesses + `artifacts/L03/defect.md` until `npm run check:lab -- L03` prints **All proof present**.
- **Videos (about 25 minutes):** "Why LLMs hallucinate" · "Why AI flatters you, and why you demand proof" · "What makes an agent" · "Evidence over self-report".
- **Stop your Codespace** when you finish (`github.com/codespaces` → `...` → **Stop codespace**; never delete it).
