const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base =
  process.argv[2] ||
  require("node:url").pathToFileURL(process.cwd() + "/index.html").href;
async function run() {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    p.setDefaultTimeout(8000);
    await p.goto(base);
    await p.waitForSelector("nav a");
    assert(
      await p.evaluate(() =>
        [...document.images].every((i) => i.naturalWidth > 0),
      ),
    );
    if (process.env.PREVIEW_PATH)
      await p.screenshot({ path: process.env.PREVIEW_PATH, fullPage: true });
    const links = await p
      .locator("nav a")
      .evaluateAll((nodes) => nodes.map((a) => a.href));
    assert.equal(links.length, 6);
    const targets = [
      "#cards strong",
      ".big",
      "#answer h2",
      ".result",
      "#ticket",
      "#send",
    ];
    for (let i = 0; i < links.length; i++) {
      await p.goto(links[i]);
      await p.waitForSelector(targets[i]);
      console.log(
        links[i].split("/").at(-1),
        (await p.innerText(targets[i])).slice(0, 36),
      );
      if (i === 1) {
        await p.selectOption("#f3", "Marketplace");
        await p.selectOption("#f4", "Wearables");
        assert.equal((await p.locator(".big").allTextContents())[2], "4.8%");
        await p.selectOption('select[aria-label="Breakdown"]', "5");
        let download = p.waitForEvent("download");
        await p.getByText("↓ CSV").click();
        assert.match(
          require("fs").readFileSync(await (await download).path(), "utf8"),
          /Sport watch/,
        );
        await p.click("#reset");
      }
      if (i === 2) {
        for (let j = 0; j < 5; j++) {
          await p.locator(".examples button").nth(j).click();
          await p.waitForSelector("#answer h2");
        }
        assert.match(await p.innerText("#answer h2"), /Braided cable/);
      }
      await p.setViewportSize({ width: 390, height: 840 });
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= 390),
      );
      await p.setViewportSize({ width: 1280, height: 900 });
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
