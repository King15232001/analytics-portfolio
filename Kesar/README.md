# Kesar • Admissions operations
Yogesh Gupta | Three connected services

A student pays the same fee twice. The admissions office needs the right payment rule, evidence from the account and a person to check the transaction. If a model endpoint is unavailable, staff should still be able to read the policy. This is the problem behind Kesar.

All procedures, dates, account IDs and amounts are invented. This is an independent demonstration. It contains no employer material or actual applicant records.

## Start with a three-minute walkthrough

Open **Kesar.html** directly in Chrome or Edge. No installation, login or API key is needed. Use fictional details only. The local browser uses exact handbook text and deterministic agents. It simulates provider behaviour. It makes no network calls and sends no messages.

1. **Policy library** — Compare “Seat vs hostel deposit” with “What is the deposit?”. The former shows INR 15,000 and INR 5,000 with two different sources. The latter asks for clarification. Open a ranked passage to read the handbook. Try “What are the tuition fees for 2027?” to see an unsupported request.
2. **Case desk** — Select Duplicate fee and process J-4821. The ledger shows two payments. Seeing two entries does not prove that a refund is due. Add a review note such as “Accounts to reconcile both references” and return the draft. Reload and check the history. Try Housing with J-5934, then choose J-8072 and send the same question. Compare the two outcomes. Follow-ups beginning with “And” or “What about” include the last question for the selected ID.
3. **Model routing** — Choose Primary fails, then Run route. The primary reservation is released and the reserve route consumes two units. Repeat, then try Healthy. The primary stays out of service for 30 seconds after its second failure. Try Both fail once the routes recover. No failed request should consume units.

Browser history uses local storage when available. Open the same file in the same browser to resume. The server keeps separate state.

![Find a policy](Library.png)

## Project 1 • Local model gateway

The routing module in src/gateway.js is shared by the query and case paths. Each team gets a daily UTC allowance of abstract service units. These do not represent API prices. A token bucket holds five requests and refills by one every six seconds. Requests reserve units synchronously, then await the provider. On failure the reservation is released before the next route runs. A route costs three units on the primary or two on the reserve. A team with two units left can still use the reserve.

The dashboard shows the last 150 attempts. The server exposes daily usage and pending review gauges at /metrics. Logs exclude prompts. Case history separately stores the entered question and staff decisions. This single-process implementation is designed for local evaluation. Production use would require access controls, transactional shared state, recovery of interrupted reservations, retention limits and real provider accounting.

![Routing log](Routing.png)

## Project 2 • Hybrid policy retrieval and grounded generation

The four Markdown handbooks in policies/ are the source of truth. build.py preserves section boundaries, boosts headings and calculates TF-IDF vectors. NumPy SVD reduces these to 12 latent dimensions. The browser combines cosine and BM25 rankings by reciprocal rank fusion, then reranks using term coverage and title matches. The domain vocabulary is deliberately small. There is no external vector database.

In the portable version, the answer is an extract with section links. When the local model service is running, submitting a search requests a generated answer from the selected source material. Invalid or missing reference IDs cause a fallback to source text. Matching IDs do not prove factual correctness. Read the quoted policy before using a draft. The initial example always loads as an extract and spends no units.

The 27 development questions in evaluate.cjs cover 20 answerable and seven ambiguous or unsupported requests. The first run selected the correct first passage for 19/20 and withheld answers for 6/7. After improving move-in wording and adding scope checks, the same set scored 20/20 and 7/7. These examples informed development. They do not measure accuracy on new student questions or evaluate generated wording. The next test would collect unseen paraphrases and conflicting policy revisions.

## Project 3 • Applicant case workflow

src/workflow.js coordinates a planner, record lookup, policy search, writer and supervisor. Planning can request payment counts or seat status. In model mode the planner requests structured JSON and the writer calls the model separately. Rule checks remain mandatory. The supervisor flags financial issues, ambiguous policy, exceptions, unconfirmed housing eligibility, unknown records and generated drafts. The review note and final decision stay with the case. Clearing a draft does not change the ledger or issue a refund.

The offline implementation uses functions and a three-record fixture. Memory is limited to the previous question per applicant on explicit follow-ups. There is no background worker or independent autonomous decision maker. This keeps each handoff inspectable.

![Staff workflow](Case.png)

## Optional local models

Use Node.js 20+ from the extracted project directory. Run `node server.cjs` and visit http://127.0.0.1:8791 in a browser. Use that exact loopback address. Stop the server with Ctrl+C. The service uses Node built-ins. The server mode does not simulate successful model calls.

- Primary accepts an OpenAI-compatible chat completions request on 127.0.0.1 port 11434, with model name qwen2.5:0.5b by default. Set KESAR_PRIMARY to the name of your installed model.
- Reserve uses the same protocol on port 8080, with model name local-model. Set KESAR_RESERVE to the name served by a second local endpoint.
- Both expect /v1/chat/completions without authentication and a non-streamed response. No model weights are bundled. The timeout is 25 seconds per endpoint. An unavailable provider leads to failover or a source-only reply. The model service has no access to real campus systems.
- POST /api accepts JSON. Example requests are {"op":"ask","q":"I paid twice"} and {"op":"route","team":"Accounts","q":"Summarise the purpose of a fee receipt"}. Keep the service on loopback. State is saved in desk-state.json, excluded by .gitignore. It is a local demo without user authentication.

## Reproduce and test

Run from the project directory. The checked-in HTML and JavaScript are ready to run.

    node tests.cjs
    node evaluate.cjs

The first command checks 14 behaviours including overlapping requests, fallback, cooldown, independent rate limits, mandatory review, citation rejection and mocked model transport. The second prints retrieval counts. For the optional browser test, install Playwright in the project and have Google Chrome installed. Run `node browser-check.cjs` to exercise all three screens and refresh the screenshots.

To rebuild with Python 3.10+ and NumPy, run `python -m pip install numpy` then `python build.py`. This regenerates src/index.json, src/core.js and Kesar.html from the Markdown files, three source modules, desk.in, page.html and ui.js. Keep unique section IDs using one letter followed by digits. The intake-specific exceptions refer to current section IDs. Update them and the examples if you replace the policies.

Local smoke test with Qwen 2.5 0.5B on CPU: the seat deposit answer included F1, and the duplicate payment case went to Accounts for review. With this small model only exact, cited extracts are accepted. Other answers fall back to source text. Provider failover was tested by simulation. No second model is required for the browser demo.
