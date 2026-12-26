const fs = require("fs"),
  vm = require("vm"),
  assert = require("assert");
const nodes = {},
  el = (id) => (nodes[id] ??= { value: "", querySelector: () => ({}) });
const c = {
  document: { getElementById: el, querySelector: el, querySelectorAll: () => [{}, {}] },
  location: { protocol: "file:" },
};
for (const page of ["Dashboard", "Analyst"]) {
  const code = fs
    .readFileSync(page + ".html", "utf8")
    .split("<script>")[1]
    .split("</script>")[0];
  const run = (s) => vm.runInNewContext(code + ";" + s, { ...c });
  if (page == "Dashboard") {
    assert(run("download.slice(1).reduce((s,r)=>s+r[1],0)") == 32142262);
    console.log("Sales OK");
    run(" $('f2').value='West';paint(5)");
    assert(nodes.app.innerHTML.includes("Mini speaker"));
  } else {
    let a = run("examples.map(q=>local(parse(q)))");
    console.log(a.map((x) => x.rows[0]));
    fs.writeFileSync("examples.json", JSON.stringify(a, null, 2));
    if (process.argv[2])
      (async () => {
        for (let r of a) {
          let o = await (
            await fetch("http://127.0.0.1:8765/analyse", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ plan: r.plan }),
            })
          ).json();
          assert.deepStrictEqual(JSON.stringify(r.rows), JSON.stringify(o.rows));
        }
        console.log("SQL parity OK");
      })();
  }
}
