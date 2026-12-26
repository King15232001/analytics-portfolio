const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const hosted = location.protocol === "http:" && location.host === "127.0.0.1:8791";
const cache = "kesar-v1";
let local = {},
  persistent = true;
try {
  local = JSON.parse(localStorage.getItem(cache) || "{}");
} catch {
  persistent = false;
}
function save(s) {
  try {
    localStorage.setItem(cache, JSON.stringify(s));
  } catch {
    persistent = false;
  }
}
async function simulate(provider, q, scenario) {
  await new Promise((done) => setTimeout(done, provider === "Primary" ? 115 : 165));
  if (scenario === "both" || (scenario === "fail" && provider === "Primary"))
    throw Error("Test outage");
  if (scenario === "slow" && provider === "Primary") {
    await new Promise((done) => setTimeout(done, 650));
    throw Error("Test timeout");
  }
  const hit = desk.search(q);
  return hit.reason || desk.get(hit.results[0].id).body;
}
const desk = createDesk(index, hosted ? {} : local, simulate, hosted ? () => {} : save);
const pages = ["library", "cases", "routing"];
let tab = Math.max(0, pages.indexOf(location.hash.slice(1))),
  selected = 0,
  busy = false,
  answer = null,
  lastQuery = "How much is the seat deposit?",
  team = "Admissions",
  scenario = "fail",
  routeText = "What if I paid twice?",
  result = null;
const cases = [
  ["J-4821", "I paid the same fee twice. Can Accounts check the duplicate payment?"],
  ["J-5934", "How do I apply for a hostel room?"],
  ["J-8072", "Can I get an extension to accept my offer?"],
];
const headings = [
  [
    "Reference desk",
    "Find a policy",
    "Search 19 sections across four handbooks and check the evidence.",
  ],
  [
    "Admissions operations",
    "Applicant cases",
    "Trace a request from intake to a draft reply and staff review.",
  ],
  [
    "Model operations",
    "Request routing",
    "Inspect team allowances, route decisions and provider failures.",
  ],
];
function showError(e) {
  $("alert").textContent = e?.message || String(e);
}
async function exec(op, params = {}) {
  if (!hosted) {
    if (op === "ask") return desk.ask(params.q);
    if (op === "case") return desk.openCase(params.app, params.q);
    if (op === "review") return desk.decide(params.id, params.note, params.action);
    if (op === "route") return desk.route(params.team, params.q, params.scenario);
  }
  const res = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, ...params }),
  });
  const obj = await res.json();
  Object.assign(desk.state, obj.state);
  if (obj.error) throw Error(obj.error);
  return obj.result;
}
async function run(fn) {
  if (busy) return;
  busy = true;
  $("alert").textContent = "";
  $("mode").textContent = "Working…";
  try {
    await fn();
  } catch (e) {
    showError(e);
  } finally {
    busy = false;
    $("mode").textContent = hosted
      ? "Local model routes"
      : persistent
        ? "Offline demo"
        : "Session only";
  }
}
function openSource(id) {
  const d = desk.get(id);
  $("modal").innerHTML =
    '<div class="spread"><span class="eyebrow">' +
    esc(d.book) +
    '</span><button class="minor" onclick="this.closest(\'dialog\').close()">Close</button></div>' +
    index.docs
      .filter((x) => x.book === d.book)
      .map(
        (x) =>
          '<div class="' +
          (x.id === id ? "quote" : "divider") +
          '" id="doc' +
          x.id +
          '"><b>' +
          x.id +
          " · " +
          esc(x.title) +
          '</b><p class="block">' +
          esc(x.body) +
          "</p></div>",
      )
      .join("") +
    '<div class="divider sub">' +
    esc(d.file) +
    " · " +
    esc(d.owner) +
    " · " +
    esc(d.date) +
    "</div>";
  $("modal").showModal();
  $("doc" + id).scrollIntoView({ block: "center" });
}
function ref(id) {
  return (
    '<button class="link" data-doc="' +
    id +
    '">' +
    id +
    " · " +
    esc(desk.get(id).title) +
    "</button>"
  );
}
document.addEventListener("click", (e) => {
  const doc = e.target.closest("[data-doc]");
  if (doc) openSource(doc.dataset.doc);
});
function draw() {
  for (const [i, b] of [...$("tabs").children].entries()) {
    b.className = tab === i ? "selected" : "";
    b.onclick = () => {
      if (!busy) {
        $("alert").textContent = "";
        tab = i;
        location.hash = pages[i];
        draw();
      }
    };
  }
  ["kicker", "heading", "intro"].forEach((k, i) => ($(k).textContent = headings[tab][i]));
  [library, inbox, routing][tab]();
}
function library() {
  const examples = [
    "Seat vs hostel deposit",
    "I paid twice",
    "Pending final results",
    "Upload file size",
    "What is the deposit?",
  ];
  $("main").innerHTML =
    '<form id="lookup" class="search"><div class="row"><input aria-label="Policy question" required maxlength="600" id="question" value="' +
    esc(lastQuery) +
    '"><button class="primary">Search →</button></div><div class="tools"><small>Try</small>' +
    examples
      .map(
        (q, i) => '<button type="button" class="minor" data-sample="' + i + '">' + q + "</button>",
      )
      .join("") +
    '</div></form><div class="grid" id="response"></div>' +
    '<details><summary>Browse all four handbooks</summary><div class="tools">' +
    index.docs
      .filter((d, i) => index.docs.findIndex((e) => e.book === d.book) === i)
      .map((d) => '<button class="minor" data-doc="' + d.id + '">' + esc(d.book) + "</button>")
      .join("") +
    "</div></details>";
  $("lookup").onsubmit = (e) => {
    e.preventDefault();
    findPolicy($("question").value);
  };
  document
    .querySelectorAll("[data-sample]")
    .forEach((b) => (b.onclick = () => findPolicy(examples[b.dataset.sample])));
  if (answer) displayAnswer();
}
function findPolicy(q) {
  run(async () => {
    if (!q.trim()) throw Error("Enter a question.");
    $("question").value = q;
    $("response").textContent = "Searching the handbooks…";
    answer = await exec("ask", { q });
    lastQuery = q;
    displayAnswer();
  });
}
function displayAnswer() {
  const a = answer;
  $("response").innerHTML =
    '<article><div class="spread"><span class="eyebrow">' +
    (a.reason ? "Clarification" : "Policy answer") +
    '</span><span class="badge">' +
    esc(a.mode || "No answer issued") +
    '</span></div><p class="result">' +
    esc(a.answer) +
    "</p>" +
    a.cites
      .map((id) => {
        let d = desk.get(id);
        return (
          '<div class="divider">' +
          ref(id) +
          '<p class="sub block">' +
          esc(d.book) +
          " &nbsp; / &nbsp; " +
          esc(d.owner) +
          " &nbsp; / &nbsp; " +
          esc(d.date) +
          "</p></div>"
        );
      })
      .join("") +
    '<details class="divider"><summary>How was this selected?</summary><p>BM25 and a 12-dimensional latent semantic index rank the passages separately. Reciprocal rank fusion combines the lists. Title matches and term coverage refine the order. Scores compare passages for this question only.</p><p>The offline view quotes handbook sections. Local model drafts require staff verification.</p></details></article>' +
    '<article><div class="spread"><h2>Evidence</h2><small>Ranked passages</small></div><p class="sub block">Select a passage to read the full handbook.</p><div class="block">' +
    a.results
      .map(
        (r) =>
          '<button class="evidence" data-doc="' +
          r.id +
          '"><span class="spread"><strong>' +
          r.id +
          " · " +
          esc(desk.get(r.id).title) +
          "</strong><b>" +
          r.score.toFixed(2) +
          '</b></span><div class="track"><div style="width:' +
          (100 * r.score) / a.results[0].score +
          '%"></div></div><small>BM25 ' +
          r.bm.toFixed(2) +
          " &nbsp; / &nbsp; Vector cosine " +
          r.dense.toFixed(2) +
          " &nbsp; / &nbsp; " +
          r.hits +
          " terms</small></button>",
      )
      .join("") +
    (a.results.length ? "" : "No matching terms.") +
    "</div></article>";
}
function inbox() {
  const list = desk.state.cases,
    c = list.find((c) => c.id === selected) || list[0];
  $("main").innerHTML =
    '<div class="grid case"><div><article><h2>New request</h2><div class="tools">' +
    cases
      .map(
        ([id], i) =>
          '<button class="minor" data-pick="' +
          i +
          '">' +
          ["Duplicate fee", "Housing", "Extension"][i] +
          "</button>",
      )
      .join("") +
    '</div><form id="new" class="divider"><label>Applicant <select id="app">' +
    cases.map(([id]) => "<option>" + id + "</option>").join("") +
    '<option>J-0000</option></select></label><textarea id="request" aria-label="Applicant request" maxlength="600" required rows="3">' +
    cases[0][1] +
    '</textarea><button class="primary">Process case →</button></form><p class="sub block">Use fictional details only. No reply is sent.</p></article>' +
    '<div class="spread divider"><h3>Case history</h3><small>' +
    list.filter((x) => x.status === "Review").length +
    ' pending</small></div><div class="list">' +
    list
      .map(
        (x) =>
          '<button class="' +
          (x.id === c.id ? "chosen" : "") +
          '" data-case="' +
          x.id +
          '"><span class="spread"><b>#' +
          x.id +
          " · " +
          x.app +
          '</b><span class="tag">' +
          x.status +
          "</span></span><p>" +
          esc(x.question.slice(0, 75)) +
          "</p></button>",
      )
      .join("") +
    '</div></div><article id="ticket"></article></div>';
  document.querySelectorAll("[data-pick]").forEach(
    (b) =>
      (b.onclick = () => {
        const [app, q] = cases[b.dataset.pick];
        $("app").value = app;
        $("request").value = q;
      }),
  );
  document.querySelectorAll("[data-case]").forEach(
    (b) =>
      (b.onclick = () => {
        selected = +b.dataset.case;
        inbox();
      }),
  );
  $("new").onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      const q = $("request").value.trim();
      if (!q) throw Error("Enter an applicant request.");
      const item = await exec("case", { q, app: $("app").value });
      selected = item.id;
      inbox();
    });
  };
  if (!c) {
    $("ticket").innerHTML =
      '<span class="eyebrow">Staff review</span><h2 class="block">Check a duplicate payment</h2><p class="block">Process the sample request to compare the account record with the policy. A financial issue always goes to a person.</p><div class="quote">The demo ledger has two payments for J-4821. It cannot tell whether a refund is due.</div>';
    return;
  }
  $("ticket").innerHTML =
    '<div class="spread"><span class="eyebrow">#' +
    c.id +
    " · " +
    c.app +
    " / " +
    esc(c.owner) +
    '</span><span class="tag">' +
    c.status +
    '</span></div><p class="prompt">' +
    esc(c.question) +
    "</p>" +
    (c.previous
      ? '<p class="sub block">Previous request for this applicant · #' + c.previous + "</p>"
      : "") +
    '<div class="divider">' +
    c.steps
      .map(
        ([name, detail]) =>
          '<div class="step"><b>' + esc(name) + "</b><span>" + esc(detail) + "</span></div>",
      )
      .join("") +
    '</div><div class="quote"><b>Draft reply</b><p class="block">' +
    esc(c.draft) +
    '</p></div><div class="tools">' +
    c.cites.map(ref).join("") +
    "</div>" +
    (c.status === "Review"
      ? '<form class="divider" id="review"><label>Staff review note<textarea required maxlength="600" rows="2" id="note" placeholder="Record what needs checking"></textarea></label><div class="row"><button class="primary" value="Cleared">Clear draft</button><button value="Returned">Return to desk</button></div></form>'
      : "") +
    '<button class="minor block" id="follow">Follow up on ' +
    c.app +
    "</button>";
  $("follow").onclick = () => {
    $("app").value = c.app;
    $("request").value = "";
    $("request").focus();
  };
  if ($("review"))
    $("review").onsubmit = (e) => {
      e.preventDefault();
      run(async () => {
        await exec("review", { id: c.id, note: $("note").value, action: e.submitter.value });
        inbox();
      });
    };
}
function routing() {
  const box = Object.entries(desk.teams)
    .map(([name, max]) => {
      const a = desk.account(name);
      return (
        '<article><div class="spread"><b>' +
        name +
        '</b><span class="number">' +
        a.used +
        "<small> / " +
        max +
        '</small></span></div><div class="track"><div style="width:' +
        (a.used / max) * 100 +
        '%"></div></div><small>Daily units · ' +
        Math.floor(a.tokens) +
        " / 5 requests ready</small></article>"
      );
    })
    .join("");
  $("main").innerHTML =
    '<div class="metrics">' +
    box +
    '</div><div class="grid case"><article><h2>Send a request</h2><form id="send"><div class="tools"><select id="team" aria-label="Team">' +
    Object.keys(desk.teams)
      .map((t) => "<option>" + t + "</option>")
      .join("") +
    "</select>" +
    (hosted
      ? ""
      : '<select id="scenario" aria-label="Scenario"><option value="normal">Healthy</option><option value="fail">Primary fails</option><option value="slow">Primary timeout</option><option value="both">Both fail</option></select>') +
    '</div><textarea id="prompt" aria-label="Model request" required rows="3" maxlength="600">' +
    esc(routeText) +
    '</textarea><button class="primary">Run route →</button></form>' +
    (result
      ? '<div class="quote"><b>' +
        esc(result.provider) +
        '</b><p class="block">' +
        esc(result.answer) +
        "</p></div>"
      : "") +
    '<p class="sub block">' +
    (hosted
      ? "Local endpoints · ports 11434 and 8080"
      : "Replay mode · simulated providers use handbook text.") +
    "</p><details><summary>Routing rules</summary><p>Primary costs 3 units. Reserve costs 2. Only successful replies consume units. Budgets reset at midnight UTC. Five requests can run in a burst. One slot returns every six seconds. Two consecutive failures pause a provider for 30 seconds.</p></details></article>" +
    '<article><div class="spread"><h2>Route log</h2><button id="refresh" class="minor">Refresh</button></div><p class="sub block">Newest first · last 150 attempts · local time</p><div class="scroll"><table><tr><th>Time</th><th>Team</th><th>Route</th><th>Outcome</th><th>ms</th><th>Units</th></tr>' +
    desk.state.events
      .map(
        (e) =>
          "<tr><td>" +
          new Date(e.time).toTimeString().slice(0, 8) +
          "</td><td>" +
          esc(e.team) +
          "</td><td>" +
          e.provider +
          '</td><td><span class="' +
          (e.status === "Served" ? "badge" : "tag") +
          '">' +
          e.status +
          "</span></td><td>" +
          e.ms +
          "</td><td>" +
          e.units +
          "</td></tr>",
      )
      .join("") +
    "</table></div>" +
    (desk.state.events.length
      ? ""
      : '<p class="quote">Run the first request to see which provider serves it.</p>') +
    "</article></div>";
  $("team").value = team;
  if (!hosted) $("scenario").value = scenario;
  $("refresh").onclick = () =>
    run(async () => {
      if (hosted) await exec("state");
      routing();
    });
  $("send").onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      team = $("team").value;
      routeText = $("prompt").value;
      scenario = $("scenario")?.value;
      result = null;
      try {
        result = await exec("route", { team, q: routeText, scenario });
      } finally {
        routing();
      }
    });
  };
}
run(async () => {
  if (hosted) await exec("state");
  answer = await desk.ask(lastQuery);
  draw();
});

window.addEventListener("hashchange", () => {
  if (!busy && pages[tab] !== location.hash.slice(1)) {
    tab = Math.max(0, pages.indexOf(location.hash.slice(1)));
    draw();
  }
});
