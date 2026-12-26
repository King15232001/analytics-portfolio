const assert = require("node:assert/strict");
const make = require("./src/core"),
  index = require("./src/index.json");
const { handle, generate } = require("./server.cjs");
const { EventEmitter } = require("node:events");
let passed = 0;
async function test(name, fn) {
  await fn();
  console.log("PASS", name);
  passed++;
}
const ok = async () => "Example [F2]";
const desk = (fn = ok) => make(index, {}, fn);
async function check() {
  await test("Both deposit citations", async () => {
    assert.deepEqual((await desk().ask("seat vs hostel deposit")).cites, ["F1", "H2"]);
  });
  await test("Missing source triggers clarification", async () => {
    assert.equal((await desk().ask("What is the deposit?")).cites.length, 0);
  });
  await test("Invalid generated citation falls back to original policy", async () => {
    const a = await desk(async () => "claim [F9]").ask("Paid twice", true);
    assert.match(a.answer, /transaction references/);
    assert.match(a.mode, /Citation/);
  });
  await test("Valid quoted reference accepted as draft", async () => {
    const a = await desk().ask("Paid twice", true);
    assert.match(a.mode, /draft/);
  });
  await test("Failure refunds units and reserve serves", async () => {
    const g = desk(async (p) => {
      if (p === "Primary") throw Error("outage");
      return "ok";
    });
    assert.equal((await g.route("Accounts", "x")).provider, "Reserve");
    assert.equal(g.account("Accounts").used, 2);
  });
  await test("Circuit opens then retries after cooldown", async () => {
    let t = 0,
      count = 0;
    const g = make(
      index,
      {},
      async (p) => {
        if (p === "Primary") {
          count++;
          throw Error("test");
        }
        return "backup";
      },
      () => {},
      () => t,
    );
    for (let i = 0; i < 3; i++) await g.route("Residence", "x");
    assert.equal(count, 2);
    t += 31000;
    await g.route("Residence", "x");
    assert.equal(count, 3);
  });
  await test("Rate limits are independent and refill", async () => {
    let now = 0;
    const g = make(
      index,
      {},
      ok,
      () => {},
      () => now,
    );
    for (let i = 0; i < 5; i++) await g.route("Accounts", "x");
    await assert.rejects(g.route("Accounts", "x"), /Rate limit/);
    await g.route("Residence", "x");
    now += 6001;
    await g.route("Accounts", "x");
  });
  await test("Budget reservation blocks overspending, resets the next day", async () => {
    let now = 0;
    const g = make(
      index,
      {},
      ok,
      () => {},
      () => now,
    );
    g.account("Residence").used = 21;
    const answers = await Promise.allSettled([
      g.route("Residence", "x"),
      g.route("Residence", "y"),
    ]);
    assert.equal(answers.filter((x) => x.status === "fulfilled").length, 1);
    assert.equal(g.account("Residence").used, 24);
    now += 86400000;
    assert.equal(g.account("Residence").used, 0);
  });
  await test("Both routes fail without charging", async () => {
    const g = desk(async () => {
      throw Error();
    });
    await assert.rejects(g.route("Accounts", "x"));
    assert.equal(g.account("Accounts").used, 0);
  });
  await test("Manual review, case memory and single decision", async () => {
    const g = desk(),
      c = await g.openCase("J-4821", "Paid twice");
    assert.equal(c.status, "Review");
    assert.match(c.steps[1][1], /2 posted/);
    assert.throws(() => g.decide(c.id, "", "Cleared"));
    g.decide(c.id, "Confirm transaction references", "Returned");
    assert.throws(() => g.decide(c.id, "again", "Cleared"));
    assert.equal((await g.openCase("J-4821", "And what happens next?")).previous, c.id);
    assert.equal(
      (await g.openCase("J-5934", "How do I apply for a hostel room?")).previous,
      undefined,
    );
  });
  await test("Unknown applicant and unconfirmed seat both escalate", async () => {
    for (const id of ["J-0000", "J-8072"])
      assert.equal((await desk().openCase(id, "Apply for hostel room")).status, "Review");
  });
  await test("Planner cannot turn off mandatory review", async () => {
    const g = desk(async (p, q) =>
      q.startsWith("Classify") ? '{"tool":"general","review":false}' : "Check with Accounts [F2]",
    );
    const c = await g.openCase("J-4821", "Paid twice", true);
    assert.equal(c.status, "Review");
    assert.equal(c.owner, "Accounts");
    assert.match(c.steps[0][1], /Primary/);
  });
  await test("Provider request and response framing with mock transport", async () => {
    const original = global.fetch;
    try {
      global.fetch = async (url, opts) => {
        assert.match(url, /11434/);
        assert.equal(JSON.parse(opts.body).messages[0].content, "ask");
        return { ok: true, json: async () => ({ choices: [{ message: { content: "reply" } }] }) };
      };
      assert.equal(await generate("Primary", "ask"), "reply");
    } finally {
      global.fetch = original;
    }
  });
  await test("HTTP handler returns state without opening a socket", async () => {
    const req = Object.assign(new EventEmitter(), {
      setEncoding() {},
      method: "POST",
      url: "/api",
      headers: { host: "127.0.0.1:8791", "content-type": "application/json" },
    });
    const body = await new Promise((resolve) => {
      handle(req, { writeHead() {}, end: resolve });
      req.emit("data", '{"op":"state"}');
      req.emit("end");
    });
    assert(Array.isArray(JSON.parse(body).state.events));
  });
  console.log(passed, "passed");
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
