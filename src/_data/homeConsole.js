// Data for the homepage hero console: a `show directory brief` table and a
// `show logging` tail, both computed from the directory and ecosystem data so
// they stay current with every research pass.
//
// Log lines: an entry with `dateAdded` produces an ADDED event on that date;
// an entry verified after it was added (or with no dateAdded) produces a
// VERIFIED event on its dateVerified. The newest events are shown.
const agents = require("./agents.json");
const categories = require("./categories.json");
const ecosystem = require("./ecosystem.js")();

const LOG_LINES = 5;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const parts = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, mon: MONTHS[m - 1], d };
};
const syslogDate = (iso) => {
  const { y, mon, d } = parts(iso);
  return `*${mon} ${String(d).padStart(2)} ${y}:`;
};
const shortName = (name) => name.replace(/\s*\([^)]*\)\s*/g, " ").trim();

module.exports = () => {
  const rows = categories.map((c) => {
    const list = agents.filter((a) => a.category === c.id);
    const n = (status) => list.filter((a) => a.statusClass === status).length || "-";
    return {
      id: c.id,
      pad: " ".repeat(Math.max(1, 14 - c.id.length)),
      cols:
        String(list.length).padStart(7) +
        String(n("shipping")).padStart(10) +
        String(n("active")).padStart(8) +
        String(n("experimental")).padStart(5),
    };
  });
  const header = "Category".padEnd(14) + "Entries".padStart(7) + "Shipping".padStart(10) + "Active".padStart(8) + "Exp".padStart(5);

  const events = [];
  const collect = (items, facility, section, label) => {
    for (const item of items) {
      const href = `/${section}/#${String(item.id).toLowerCase()}`;
      if (item.dateAdded) events.push({ date: item.dateAdded, kind: "ADDED", facility, href, label: label(item) });
      if (!item.dateAdded || item.dateVerified > item.dateAdded)
        events.push({ date: item.dateVerified, kind: "VERIFIED", facility, href, label: label(item) });
    }
  };
  collect(agents, "DIR", "directory", (a) => `${a.id} ${shortName(a.name)}`);
  collect(ecosystem, "ECO", "ecosystem", (e) => shortName(e.name));
  const rank = (e) => (e.kind === "ADDED" ? 0 : 1) * 10 + (e.facility === "DIR" ? 0 : 1);
  events.sort((a, b) => b.date.localeCompare(a.date) || rank(a) - rank(b) || a.label.localeCompare(b.label));

  const all = agents.concat(ecosystem);
  const latest = all.reduce((m, i) => (i.dateVerified > m ? i.dateVerified : m), "");
  const { y, mon, d } = parts(latest);

  return {
    header,
    rows,
    agentCount: agents.length,
    ecosystemCount: ecosystem.length,
    lastVerified: `${String(d).padStart(2, "0")}-${mon}-${y}`,
    log: events.slice(0, LOG_LINES).map((e) => ({
      ts: syslogDate(e.date),
      mnemonic: `%${e.facility}-5-${e.kind}:`,
      label: e.label,
      href: e.href,
    })),
  };
};
