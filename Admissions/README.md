# University admissions and student analytics
Yogesh Gupta · Independent portfolio project

Open Admissions.html in a browser. No server or sign-in required. This case study uses a fictional Indian health sciences institution. No IIHMR records or personal student data are included.

![Dashboard](Preview.png)

## Why did enrolment slip when applications increased?

Between 2024 and 2025, applications rose from 3,605 to 3,849 while enrolment declined from 954 to 949. The offer rate fell from 48.7% to 46.2% and offer yield fell from 54.4% to 53.3%. Application-to-enrolment conversion dropped by 1.8 percentage points.

Review Pharma Management first. It converted 144 of 713 applications (20.2%) against 253 of 901 (28.1%) for Health Informatics. Before changing recruitment spend, compare available seats, eligibility rules and offer response times. The dataset does not establish what caused this gap. Rajasthan accounted for 344 of 949 enrolments. Use the state selector to compare programme mix before drawing conclusions about outreach.

## Demo
1. Filter to Health Informatics and inspect its trend and conversion.
2. Add Rajasthan to see the regional subset. Download the six-year selection as CSV.
3. Reset the filters and compare the 2026 baseline with the backtest under the chart.

## Forecast quality
The least-squares trend fitted to 2020–25 projects 1,050 enrolments for 2026. Fitting only 2020–24 predicted 1,035 for 2025, overshooting by 86 students (9.1%). Repeating 2024 enrolment would have missed by only five. Use the trend as a growth scenario and 949 as a flat scenario for planning. A single holdout does not establish reliable accuracy. Validate against capacity and several future cohorts before budgeting.

## Data and reproducibility
Each application has a synthetic ID, intake year, programme, home state or territory, offer flag and enrolment flag. Enrolment requires an offer. Counts are applications, not deduplicated people. The generator fixes the random seed, assumes changes in programme demand and models different offer and acceptance probabilities. Conversion = enrolled / applications. Offer rate = offers / applications. Yield = enrolled / offers.

Run these commands in the extracted directory to regenerate applications.csv and Admissions.html from build.py and layout.html. The script replaces both generated files.

    python -m pip install pandas numpy
    python build.py

The browser uses 192 aggregated year, programme and state groups. The source script checks unique IDs and funnel consistency. The browser recomputes forecasts for each selection. The 2026 result is an illustration rather than a university target.
