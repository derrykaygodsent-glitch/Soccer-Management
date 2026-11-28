const test = require("node:test"),
  a = require("node:assert/strict"),
  B = require("../src/manager-profile"),
  W = require("../src/manager-life");
function start() {
  return W.create(
    {
      name: "Nia <Bell>",
      age: 31,
      gender: "Female",
      nation: "Valdoria",
      job: "Community coach",
      marital: "Single",
      children: [],
      face: "Oval",
      skin: "Brown",
      path: "apply",
    },
    "file",
  );
}
test("private history recovers old memories and keeps later relationship choices and interviews even if source logs roll off", () => {
  let s = start();
  W.activate(s);
  s.household = {
    ...global.TLHousehold.read(s),
    log: [{ day: 0, text: "Walked home from the market." }],
  };
  s = W.act(s, "districtTravel", "cafe");
  s = W.act(s, "houseScene", "life");
  s = W.act(s, "houseScene", "numbers");
  s = W.act(s, "houseScene", "close");
  const name = s.household.partner.name;
  const club = W.invited(s)[0].name;
  s = W.act(s, "boardVisit", club);
  s = W.act(s, "answer", "academy");
  s.household.log = [];
  const rows = B.history(JSON.parse(JSON.stringify(s)));
  a.ok(
    rows.some(
      (r) =>
        r.kind === "football" &&
        r.text.includes(club) &&
        r.text.includes("youth"),
    ),
  );
  a.ok(
    rows.some(
      (r) =>
        r.kind === "social" &&
        r.text.includes(name) &&
        r.text.includes("exchange numbers"),
    ),
  );
  a.equal(
    rows.filter((r) => r.text === "Walked home from the market.").length,
    1,
  );
  a.deepEqual(B.history(s), rows);
  a.equal(B.history(start()).length, 1);
});
test("profile uses real identity and escaped biography, with navigable sections and category filtering", () => {
  const s = start();
  global.TLClubUI = {
    esc: (v) => String(v).replaceAll("<", "&lt;"),
    art: () => "",
  };
  global.TLCareerEntry = { portrait: () => "<svg></svg>" };
  a.match(B.render(s), /Nia &lt;Bell>/);
  a.match(B.render(s), /Save management/);
  a.match(
    B.render(s, { tab: "history", kind: "social" }),
    /No moments in this chapter yet/,
  );
  a.match(B.render(s, { tab: "history" }), /Opening chapter/);
});

test("the dossier is four named sections, and the archive is a page at a time", () => {
  const s = start();
  W.activate(s);
  global.TLClubUI = { esc: (v) => String(v).replaceAll("<", "&lt;"), art: () => "" };
  global.TLCareerEntry = { portrait: () => "<svg></svg>" };
  s.household = { ...global.TLHousehold.read(s), log: Array.from({ length: 40 }, (_, i) => ({ day: i, text: `Moment ${i}` })) };
  const tabs = [...B.render(s).matchAll(/data-profile-view="(\w+)" aria-pressed="(\w+)">([^<]+)</g)].map((m) => [m[1], m[2], m[3]]);
  a.deepEqual(tabs, [["profile", "true", "Profile"], ["career", "false", "Career"], ["life", "false", "Life"], ["history", "false", "History"]]);
  for (const tab of ["career", "life", "history"]) a.match(B.render(s, { tab }), new RegExp(`data-profile-view="${tab}" aria-pressed="true"`), `${tab} opens`);
  a.match(B.render(s, { tab: "nonsense" }), /data-profile-view="profile" aria-pressed="true"/, "an unknown section falls back to the profile");
  const history = B.render(s, { tab: "history" });
  a.match(history, /data-wire-stream="moments" data-wire-key="profile:moments" data-wire-size="10" data-wire-size-phone="6" data-wire-noun="moments"/);
  a.match(history, /Showing|Moment/, "the archive ships its rows");
  a.doesNotMatch(history, /data-profile-more/, "no show-more button when the archive pages itself");
  a.doesNotMatch(B.render(s), /<details/, "no collapsed disclosure left on the dossier");
  a.match(B.render(s, { tab: "life" }), /PERSONAL FINANCES/);
  a.doesNotMatch(B.render(s), /PERSONAL FINANCES/, "money lives in Life, not on the first screen");
});
