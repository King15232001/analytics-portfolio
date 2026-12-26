const { chromium } = require("playwright"),
  { pathToFileURL } = require("url"),
  assert = require("assert");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 1100 } });
    await p.goto(pathToFileURL(process.cwd() + "/Admissions.html").href);
    console.log(await p.innerText("#cards"), await p.innerText("#back"));
    assert.deepEqual(await p.locator("#cards strong").allTextContents(), [
      "3,849",
      "949",
      "24.7%",
      "1,050",
    ]);
    await p.screenshot({ path: "Preview.png", fullPage: true });
    for (let i = 1; i <= 4; i++) {
      await p.selectOption("#prog", { index: i });
      for (let j = 1; j <= 8; j++) {
        await p.selectOption("#state", { index: j });
        assert.equal(await p.locator("#rows tr").count(), 1);
        assert(!/undefined|NaN/.test(await p.innerText("body")));
      }
    }
    let dl = p.waitForEvent("download");
    await p.click("#export");
    assert.equal(
      require("fs")
        .readFileSync(await (await dl).path(), "utf8")
        .trim()
        .split("\n").length,
      7,
    );
    await p.click("#reset");
    assert.equal(await p.locator("#rows tr").count(), 4);
    await p.setViewportSize({ width: 380, height: 800 });
    console.log(await p.evaluate(() => document.documentElement.scrollWidth));
  } finally {
    await b.close();
  }
})();
