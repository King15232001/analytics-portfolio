# Yogesh Gupta · Analytics portfolio

A collection of six demos organised around retail reporting and university admissions. The data and policy documents are fictional. Open **index.html** from the downloaded repository to try every demo in a browser.

| Project | Question to try | Implementation |
| --- | --- | --- |
| [University admissions](Admissions/README.md) | Why did enrolment fall when more people applied? | Pandas, NumPy, forecast backtesting |
| [Retail dashboard](RetailLab/README.md) | Which channel grew fastest at a lower margin? | SQLite, JavaScript, Excel, Power Query and DAX source |
| [Retail assistant](RetailLab/server.py) | Which marketplace category has the highest return rate? | Python, validated SQL, optional Ollama |
| [Policy search](Kesar/src/retrieval.js) | Is the hostel deposit the same as the seat deposit? | BM25, truncated SVD, rank fusion |
| [Case workflow](Kesar/src/workflow.js) | Who checks a duplicate payment? | Record lookup, model-assisted planning and staff decisions |
| [Model gateway](Kesar/src/gateway.js) | What happens if a provider fails twice? | Node.js, per-team quotas and fallback routing |

## Findings worth checking

- **Admissions.** In the 2025 holdout, repeating the previous year's enrolment beat the linear forecast. The two predictions missed by five and 86 students respectively.
- **Retail.** Marketplace wearables had a 4.85% contribution margin. The order data supports a comparison across channels but cannot show how many visitors left without ordering.
- **Kesar.** A missing citation is enough to withhold a generated draft. The staff desk can still inspect the policy text and record a review decision.

## Run locally

The browser versions need no installation. They run calculations and simulations on the device. GitHub Pages cannot run the Python or Node services. Follow the [retail guide](RetailLab/README.md) and [Kesar guide](Kesar/README.md) for local inference.

Use Python 3.10+ and Node 20+ for development. The admissions and Kesar builders use NumPy, and admissions also uses pandas. The browser checks require Google Chrome and the Playwright npm package.

    python -m pip install numpy pandas
    npm install --no-save --package-lock=false playwright
    cd Admissions
    node browser-check.cjs
    cd ../RetailLab
    node test_ui.cjs
    python verify.py --http
    cd ../Kesar
    node tests.cjs
    node evaluate.cjs
    node browser-check.cjs

Use fictional inputs only. Local case history stays in browser storage or in an ignored state file. No personal records, credentials or model weights belong in this repository.
