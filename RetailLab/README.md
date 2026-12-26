# Retail Lab • Yogesh Gupta

Two portfolio projects built on 30,939 simulated Indian electronics orders across eight cities during 2024–25. All results describe this fictional business. Amounts are INR excluding GST.

## 1. Should we invest more in marketplace promotions?

Open **Dashboard.html** in Chrome after extracting the entire folder. Choose Marketplace, then Wearables. Switch the breakdown to product and download the CSV. Reset to see all sales.

![Sales performance](Sales.png)

### Decision memo

2025 sales grew 17.2% to ₹3.21 crore. Contribution grew only 10.3% to ₹72.84 lakh. Overall margin fell from 24.1% to 22.7%.

Marketplace sales grew 43.46%, well above website growth of 5.63%. The marketplace generated ₹12.55 million in sales but only ₹1.39 million in contribution. Stores earned almost twice as much contribution on ₹8.15 million in sales. A shift towards a lower-margin channel helps explain the gap between sales growth and contribution growth.

**Investigate wearables first.** On the marketplace, ₹35,93,195 in net sales yielded ₹1,74,246 in contribution (4.85%). Website wearables earned 22.16%. The simulated marketplace has a higher fee, deeper discounts and higher wearable returns. This comparison alone cannot isolate their individual effects.

**Proposed test.** Randomly assign eligible marketplace wearable shoppers to the current offer or a three-percentage-point smaller discount, holding listings and delivery promises constant. Compare contribution per eligible visitor after the return window. Track conversion and returns as guardrails. Collect exposure and visitor IDs first. The order data cannot measure lost conversions.

### Reproduce the BI report

- Open data/Monthly.xlsx for a 288-row monthly channel and regional extract. Calculate aggregate margin by dividing total contribution by total net sales. Do not average row percentages.
- In Power BI Desktop create a blank query, paste PowerQuery.m into Advanced Editor and change its file path to the extracted orders.csv. Name the query Orders and apply. Add each measure in Measures.dax separately. Format ratios as percentages.
- Use 2025 as the year filter, add region, channel and category slicers, and place Net Sales, Contribution, Contribution Margin and Kept Orders on cards. Plot month against Net Sales and Previous Sales. Add channel bars and a region matrix using the same measures. Check against ₹32,142,262 sales and 15,309 kept orders. Sales.png provides a layout reference. Power BI files are source instructions and expressions, with no native PBIX included.
- Run analysis.sql against data/retail.db in SQLite to reproduce channel growth and category comparisons.

## 2. Can a manager check an answer without writing SQL?

Open **Analyst.html**. Try “Return rate by category on Marketplace” and expand the equivalent SQL. Wearables lead at 11.77%. Export the result and compare it with the second query in analysis.sql.

![Question explorer](Assistant.png)

The offline browser uses a limited rule-based parser and embedded aggregates. Use one metric (sales, contribution, margin, returns, orders or return rate), one grouping (region, channel, category, city or product) and one year. Default is 2025 by region. Use exact filter names. Check the displayed interpretation because unsupported terms can be ignored. There is no forecasting or causal reasoning.

### Python and optional local AI

1. With Python 3.10+ installed, open a terminal inside this folder and run `python server.py`. Open http://127.0.0.1:8765/ and select Python + SQLite. Stop with Ctrl+C.
2. Optional AI mode requires Ollama running locally with the qwen2.5:0.5b model available. Set RETAIL_MODEL before launch to select a different installed model. Choose Ollama + SQLite and submit a new question. The model proposes a metric and grouping. The parser handles dates and filters. If the two disagree, the interface labels the rule-based result. Python validates fields, compiles parameterised SQL and runs it against a read-only database. The model never supplies executable SQL. Review the interpreted filters before relying on an answer.
3. Run `python verify.py` for checks on totals, keys, accounting identities, invalid dimensions and five browser versus SQLite results. Run `node test_ui.cjs` with Node 20+ to regenerate examples.json before rerunning verification. With the server stopped, `python verify.py --http` also tests loopback requests. Run `python check_model.py` with Ollama available. In the five-question trial, Qwen agreed with the parser on four. The marketplace return-rate question used the disclosed fallback. All five final answers matched SQLite.

## Data model and reproducibility

Run `python build.py` to regenerate the database, CSV, monthly JSON and HTML from template.html with a fixed seed. This replaces generated files. The supplied Excel snapshot is ready to open. The Excel file is a static copy of the same 288 groups. Regeneration leaves it unchanged.

Each id represents a single-product order with one or more units. The day, year and month refer to placement. Region and city describe the market. Channel describes the purchase route. Product rolls up to category. Gross is listed value before discount. Revenue is gross less discount for kept orders only. Returned stock is fully recoverable. Fees include shipping and channel charges, including reverse shipping for online returns. Cancelled orders have no revenue or costs. Profit in the database is contribution (revenue minus cost and fees), before fixed costs. Return rate is returned orders divided by kept plus returned orders. Outcomes are final and attributed to the order month.

Prices, promotions, seasonality, fees, regional mix and return probabilities are assumptions in build.py. No customer records or employer data were used.
