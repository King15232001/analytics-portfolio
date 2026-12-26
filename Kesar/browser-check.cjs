const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1320, height: 920 } });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(pathToFileURL(process.cwd() + "/Kesar.html").href);
    const click = (s) => p.getByRole("button", { name: s, exact: true }).click();
    const shot = (name) => p.screenshot({ path: name + ".png", fullPage: true });
    await p.waitForSelector(".result");
    await shot("Library");
    await click("Seat vs hostel deposit");
    assert.match(await p.innerText(".result"), /5,000/);
    await p.locator(".evidence").first().click();
    await click("Close");
    await click("What is the deposit?");
    assert.match(await p.innerText(".result"), /Which deposit/);
    await click("Case desk");
    await click("Process case →");
    await p.waitForSelector("#note");
    await shot("Case");
    await p.fill("#note", "Ask Accounts to reconcile both references.");
    await click("Return to desk");
    await p.reload();
    await click("Case desk");
    assert.match(await p.innerText("#ticket"), /reconcile/);
    await click("Housing");
    await click("Process case →");
    assert.match(await p.innerText("#ticket"), /Ready/);
    await click("Model routing");
    await click("Run route →");
    await p.waitForSelector("td");
    await shot("Routing");
    assert.match(await p.innerText("table"), /Reserve/);
    await p.setViewportSize({ width: 390, height: 840 });
    for (const t of ["Model routing", "Case desk", "Policy library"]) {
      await click(t);
      console.log(t, await p.evaluate(() => document.documentElement.scrollWidth));
    }
    assert.deepEqual(errors, []);
    console.log("Browser checks passed");
  } finally {
    await b.close();
  }
})();
