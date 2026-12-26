const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
async function main() {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1320, height: 850 } });
    const url =
      process.argv[2] ||
      require("node:url").pathToFileURL(process.cwd() + "/index.html").href;
    await p.goto(url, { waitUntil: "load" });
    const links = await p
      .locator("nav a")
      .evaluateAll((nodes) => nodes.map((a) => a.href));
    assert.equal(new Set(links).size, 12);
    assert(
      await p.evaluate(
        () =>
          document.images.length === 6 &&
          Array.from(document.images).every((x) => x.naturalWidth > 0),
      ),
    );
    for (let i = 0; i < 12; i += 2)
      assert.equal(
        new URL(links[i]).pathname.split("/")[1],
        new URL(links[i + 1]).pathname.split("/")[2],
      );
    for (const [i, count] of [
      [1, 3],
      [2, 3],
      [0, 6],
    ]) {
      await p.locator("button").nth(i).click();
      assert.equal(
        await p.locator("article[data-area]:visible").count(),
        count,
      );
    }
    if (process.env.PREVIEW)
      await p.screenshot({ path: process.env.PREVIEW, fullPage: true });
    await p.setViewportSize({ width: 390, height: 800 });
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
    console.log(
      "Six previews, six matching pairs of URLs and mobile width passed",
    );
  } finally {
    await b.close();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
