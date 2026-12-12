const { test } = require("node:test");
const a = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const g = {
  TLManagerLife: { date: d => String(d) },
  TLClubUI: { esc: v => String(v ?? ""), art: () => "" },
  TLData: { seedFor: () => 1 },
  TLCareerEntry: { portrait: () => "<svg></svg>" },
};
vm.runInNewContext(fs.readFileSync(require.resolve("../src/office-organiser"), "utf8"), { window: g });
test("Inbox is a two-pane newsroom with message previews and a full reader", () => {
  const html = g.TLOfficeOrganiser.inbox({ id: "newsroom-test", day: 4, mail: [
    { day: 4, from: "Club accountant", subject: "Monthly accounts", text: "The club accounts are ready." },
    { day: 3, from: "Training ground", subject: "Training report", text: "The players trained this morning.", opened: true },
  ] }, {});
  a.match(html, /class="inbox-message-column"/);
  a.match(html, /class="inbox-reader"/);
  a.match(html, /class="inbox-message-preview"/);
  a.match(html, /Monthly accounts/);
  a.match(html, /The club accounts are ready/);
  a.doesNotMatch(html, /inbox-context-rail|fm-inbox-tabs/);
  a.match(html, /<details class="inbox-filter-menu">/);
});
test("Inbox selection and unread filtering do not mark messages as read", () => {
  const s = { id: "newsroom-state", day: 4, mail: [
    { day: 4, from: "Club accountant", subject: "Accounts", text: "Ready" },
    { day: 3, from: "Training ground", subject: "Training", text: "Done", opened: true },
  ] };
  const unread = g.TLOfficeOrganiser.inbox(s, { filter: "Unread" });
  a.match(unread, /Accounts/);
  a.doesNotMatch(unread, /Training/);
  a.equal(s.mail[0].opened, undefined);
  const selected = g.TLOfficeOrganiser.inbox(s, { mail: s.mail[1].mailId });
  a.match(selected, /Training/);
  a.equal(s.mail[1].opened, true);
});
