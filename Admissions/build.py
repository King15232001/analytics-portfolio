"""Run with Python, pandas and numpy from this folder."""

import pandas as pd
import numpy as np
from pathlib import Path

rng = np.random.default_rng(2026)
programs = [
    "Hospital Management",
    "Public Health",
    "Health Informatics",
    "Pharma Management",
]
states = [
    "Rajasthan",
    "Uttar Pradesh",
    "Delhi",
    "Maharashtra",
    "Gujarat",
    "Madhya Pradesh",
    "Bihar",
    "Haryana",
]
frames = []
for i, year in enumerate(range(2020, 2026)):
    for j, program in enumerate(programs):
        n = int(
            [920, 710, 370, 580][j]
            * (1 + [0.065, 0.085, 0.19, 0.045][j]) ** i
            * rng.uniform(0.94, 1.06)
        )
        state = rng.choice(states, n, p=[0.32, 0.15, 0.12, 0.1, 0.09, 0.09, 0.07, 0.06])
        offer = rng.random(n) < [0.52, 0.54, 0.57, 0.49][j] - 0.013 * i
        enrol = offer & (
            rng.random(n)
            < np.array([0.52, 0.45, 0.5, 0.38])[j]
            + 0.09 * (state == "Rajasthan")
            + 0.01 * i
        )
        frames.append(
            pd.DataFrame(
                dict(
                    year=year,
                    programme=program,
                    state=state,
                    offered=offer.astype(int),
                    enrolled=enrol.astype(int),
                )
            )
        )
df = pd.concat(frames, ignore_index=True)
df.insert(0, "application", np.arange(100001, 100001 + len(df)))
assert df.application.is_unique and (df.enrolled <= df.offered).all()
df.to_csv("applications.csv", index=False)
g = (
    df.groupby(["year", "programme", "state"])
    .agg(
        applications=("application", "size"),
        offers=("offered", "sum"),
        enrolments=("enrolled", "sum"),
    )
    .reset_index()
)
assert len(g) == 192 and g.applications.sum() == len(df)


def summary(f):
    h = f.groupby("year")[["applications", "offers", "enrolments"]].sum()
    v = h.enrolments.to_numpy()
    print(h, "forecast", round(np.polyval(np.polyfit(np.arange(6), v, 1), 6)))


summary(g)
print(len(df), g[g.year == 2025].groupby("programme").sum(numeric_only=True))
if Path("layout.html").exists():
    Path("Admissions.html").write_text(
        Path("layout.html")
        .read_text(encoding="utf-8-sig")
        .replace("ROWS_HERE", g.to_json(orient="values")),
        encoding="utf8",
    )
