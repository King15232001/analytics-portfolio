const teams = { Admissions: 60, Accounts: 36, Residence: 24 };
const routes = [
  { name: "Primary", units: 3 },
  { name: "Reserve", units: 2 },
];
state.events ??= [];
state.teams ??= {};
state.health ??= {};
state.cases ??= [];
function account(team) {
  if (!Object.hasOwn(teams, team)) throw Error("Unknown team");
  const now = clock(),
    day = new Date(now).toISOString().slice(0, 10);
  let a = state.teams[team];
  if (!a || a.day !== day) a = state.teams[team] = { day, used: 0, tokens: 5, time: now };
  a.tokens = Math.min(5, a.tokens + Math.max(0, now - a.time) / 6000);
  a.time = now;
  return a;
}
function event(team, provider, status, ms, units) {
  state.events.unshift({ team, provider, status, ms, units, time: clock() });
  state.events.length = Math.min(150, state.events.length);
  save(state);
}
// Reserve before awaiting I/O so concurrent calls cannot spend the same units.
async function route(team, prompt, scenario = "normal") {
  const a = account(team);
  if (a.tokens < 1) {
    event(team, "Gate", "Rate limit", 0, 0);
    throw Error("Rate limit reached. One request refills every six seconds.");
  }
  a.tokens--;
  let failure = "No route available";
  for (const { name, units } of routes) {
    if ((state.health[name]?.until || 0) > clock()) {
      event(team, name, "Cooling down", 0, 0);
      continue;
    }
    if (a.used + units > teams[team]) {
      failure = "Daily team allowance reached";
      event(team, name, "Budget limit", 0, 0);
      continue;
    }
    a.used += units;
    save(state);
    const start = clock();
    try {
      const answer = await call(name, prompt, scenario);
      if (typeof answer !== "string" || !answer.trim()) throw Error("Empty response");
      state.health[name] = { failed: 0, until: 0 };
      event(team, name, "Served", clock() - start, units);
      return { answer, provider: name };
    } catch (e) {
      a.used -= units;
      const failed = (state.health[name]?.failed || 0) + 1;
      state.health[name] = { failed, until: failed >= 2 ? clock() + 30000 : 0 };
      event(team, name, "Failed", clock() - start, 0);
      failure = "Providers unavailable. Review the route log.";
    }
  }
  throw Error(failure);
}
