import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  History,
  CircleHelp,
  Download,
  Plus,
  Monitor,
  CalendarDays,
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ArrowUpDown,
  Upload,
  X,
  Trash2,
  Radar,
  FileText,
  Folder,
  Network,
  Globe,
  Mail,
  Terminal,
  Box,
  ArrowRight,
  Activity,
  GitCompare,
  Star,
  LayoutGrid,
  List,
  StickyNote,
  Printer,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import text from "../scan_report.txt?raw";
import { services, colors, parseReport, snapshot } from "./reports";
import { Compare, MonitorPanel } from "./Insights";
import "./insights.css";

const sample = {
  ...parseReport(text),
  id: "original",
  source: "Saved report",
  date: __REPORT_TIME__,
};
const icons = {
  "Remote access": Terminal,
  "File sharing": Folder,
  Infrastructure: Network,
  Web: Globe,
  Email: Mail,
  Other: Box,
};
const format = (date) =>
  new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const number = (n) => n.toLocaleString("en-US");
const key = "portscope.v1";
function load() {
  try {
    return JSON.parse(localStorage.getItem(key)) || { reports: [] };
  } catch {
    return { reports: [] };
  }
}
function rowsFor(report) {
  return report.ports.map((port) => {
    const assignment = report.names?.[port];
    const [name, category] = services[port] || [
      assignment || "Unknown",
      "Other",
    ];
    return { port, name, category, assignment };
  });
}
function download(report, rows = rowsFor(report)) {
  const lines = rows.map(({ port, name, category }) =>
    [
      report.target,
      port,
      "TCP",
      report.total ? "Open" : "Listening",
      name,
      category,
    ]
      .map((v) => String(v).replace(/^[=+@-]/, "'$&"))
      .join(","),
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [["Host,Port,Protocol,State,Service,Category", ...lines].join("\r\n")],
      { type: "text/csv" },
    ),
  );
  a.download = `portscope-${report.target}-${Math.floor(report.date)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Summary({ report, rows, filter, setFilter }) {
  const groups = Object.keys(colors)
    .map((category) => ({
      category,
      count: rows.filter((r) => r.category === category).length,
    }))
    .filter((g) => g.count)
    .sort((a, b) => b.count - a.count);
  return (
    <div className="summary">
      <section className="host">
        <div className="hostInfo">
          <div className="eyebrow">
            <Monitor />
            {report.id === sample.id
              ? "Lab report · scan_report.txt"
              : report.source}
          </div>
          <h2>{report.target}</h2>
          <div
            className="date"
            title={report.total ? "Report file date" : "Snapshot time"}
          >
            <CalendarDays />
            {report.total ? "File date: " : "Captured: "}
            {format(report.date)}
          </div>
          <div className="stats">
            {report.total ? (
              <div>
                Ports checked<strong>{number(report.total)}</strong>
              </div>
            ) : null}
            <div>
              {report.total ? "Open ports" : "Listeners"}
              <strong className="green">{number(rows.length)}</strong>
            </div>
            <div>
              Protocol<strong>TCP</strong>
            </div>
          </div>
        </div>
      </section>
      <section className="breakdown">
        <h3>Service breakdown</h3>
        <div className="distribution">
          <div className="legend">
            {groups.map(({ category, count }) => (
              <button
                key={category}
                aria-pressed={category === filter}
                onClick={() => setFilter(category === filter ? "" : category)}
              >
                {category}
                <span className="bar">
                  <span
                    style={{
                      width: `${(100 * count) / rows.length}%`,
                      background: colors[category],
                    }}
                  />
                </span>
                <b>{count}</b>
              </button>
            ))}
            {!groups.length && "No services"}
          </div>
        </div>
      </section>
    </div>
  );
}
function Dashboard({ report, open, annotations, annotate }) {
  const [grid, setGrid] = useState(false);
  const [starred, onlyStars] = useState(false);
  const pageSize = grid ? 24 : 10;
  const [query, search] = useState("");
  const [category, filter] = useState("");
  const [sort, order] = useState({ field: "port", direction: 1 });
  const [page, jump] = useState(0);
  const rows = rowsFor(report);
  const results = rows
    .filter(
      (r) =>
        (!category || r.category === category) &&
        (!starred || annotations[r.port]?.star) &&
        [...Object.values(r), annotations[r.port]?.note]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase().trim()),
    )
    .sort(
      (a, b) =>
        sort.direction *
        String(a[sort.field]).localeCompare(String(b[sort.field]), "en", {
          numeric: true,
        }),
    );
  function changeCategory(value) {
    filter(value);
    jump(0);
  }
  function column(field, label) {
    return (
      <th>
        <button
          onClick={() => {
            order({
              field,
              direction: sort.field === field ? -sort.direction : 1,
            });
            jump(0);
          }}
        >
          {label}
          <ArrowUpDown />
        </button>
      </th>
    );
  }
  const index = Math.min(
    page,
    Math.max(0, Math.ceil(results.length / pageSize) - 1),
  );
  const visible = results.slice(index * pageSize, (index + 1) * pageSize);
  return (
    <>
      <Summary
        report={report}
        rows={rows}
        filter={category}
        setFilter={changeCategory}
      />
      {report.id === sample.id && (
        <details className="source">
          <summary>View original Python output</summary>
          <pre>{text}</pre>
        </details>
      )}
      <section className="results">
        <div className="toolbar">
          <h3>
            {report.total ? "Open ports" : "Listening ports"}{" "}
            <span>{results.length}</span>
          </h3>
          <label className="search">
            <Search />
            <input
              aria-label="Search ports or services"
              placeholder="Search ports or services..."
              value={query}
              onChange={(e) => {
                search(e.target.value);
                jump(0);
              }}
            />
          </label>
          <label className="filter">
            <SlidersHorizontal />
            {category || "All categories"}
            <ChevronDown />
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => changeCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {[...new Set(rows.map((r) => r.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button
            className="tool"
            title="Bookmarked ports"
            aria-label="Bookmarked ports"
            aria-pressed={starred}
            onClick={() => {
              onlyStars(!starred);
              jump(0);
            }}
          >
            <Star />
          </button>
          <button
            className="tool"
            aria-label={grid ? "Table view" : "Port map"}
            title={grid ? "Table view" : "Port map"}
            aria-pressed={grid}
            onClick={() => {
              setGrid(!grid);
              jump(0);
            }}
          >
            {grid ? <List /> : <LayoutGrid />}
          </button>
        </div>
        {grid ? (
          <div className="portmap">
            {visible.map((row) => (
              <button
                key={row.port}
                style={{ "--tone": colors[row.category] }}
                onClick={() => open(row)}
              >
                <b>
                  {row.port}
                  {annotations[row.port]?.star ? " ★" : ""}
                </b>
                {row.name}
                <small>{row.category}</small>
              </button>
            ))}
          </div>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {column("port", "Port")}
                  <th>Protocol</th>
                  <th>State</th>
                  {column("name", "Service")}
                  {column("category", "Category")}
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => {
                  const Icon = icons[row.category];
                  return (
                    <tr key={row.port} onClick={() => open(row)}>
                      <td>
                        <div className="portcell">
                          <button
                            className="mark"
                            aria-label={`Bookmark ${row.port}`}
                            aria-pressed={!!annotations[row.port]?.star}
                            onClick={(e) => {
                              e.stopPropagation();
                              annotate(row.port, {
                                star: !annotations[row.port]?.star,
                              });
                            }}
                          >
                            <Star />
                          </button>
                          <button className="port">{row.port}</button>
                          {annotations[row.port]?.note && <StickyNote />}
                        </div>
                      </td>
                      <td>TCP</td>
                      <td>
                        <span className="badge">
                          <i />
                          {report.total ? "Open" : "Listening"}
                        </span>
                      </td>
                      <td className="service">{row.name}</td>
                      <td>
                        <div className="category">
                          <Icon color={colors[row.category]} />
                          {row.category}
                        </div>
                      </td>
                      <td>
                        <ChevronRight />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!results.length ? (
          <p className="empty">
            {rows.length
              ? "No matching ports. Try another service or category."
              : "No open ports in this report."}
          </p>
        ) : null}
        <footer>
          {results.length
            ? `Showing ${index * pageSize + 1}–${Math.min((index + 1) * pageSize, results.length)} of ${results.length}`
            : "0 results"}
          <button
            disabled={!results.length}
            onClick={() => download(report, results)}
            title="Export matching rows"
          >
            <Download />
            Matches
          </button>
          <button
            aria-label="Previous page"
            disabled={!index}
            onClick={() => jump(index - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next page"
            disabled={(index + 1) * pageSize >= results.length}
            onClick={() => jump(index + 1)}
          >
            <ChevronRight />
          </button>
        </footer>
      </section>
    </>
  );
}

function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="line">
        <h3>{title}</h3>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function App() {
  const [data, save] = useState(load);
  const [tab, navigate] = useState(0);
  const [historyQuery, find] = useState("");
  const tabs = ["Overview", "Monitor", "Compare", "Scan history"];
  const tabIcons = [LayoutDashboard, Activity, GitCompare, History];
  const [modal, setModal] = useState(null);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [notice, notify] = useState("");
  const reports = [...data.reports, sample];
  const current = reports.find((r) => r.id === data.id) || sample;
  const annotations = data.annotations?.[current.id] || {};
  function annotate(port, patch) {
    update({
      ...data,
      annotations: {
        ...data.annotations,
        [current.id]: {
          ...annotations,
          [port]: { ...annotations[port], ...patch },
        },
      },
    });
  }
  useEffect(() => {
    function shortcut(e) {
      if (
        modal ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)
      )
        return;
      if (e.key === "/") {
        e.preventDefault();
        document.querySelector(".search input")?.focus();
      }
      if (e.key === "n") open("new");
      if (e.key === "?") open("help");
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [modal]);
  function open(value) {
    warn("");
    setModal(value);
  }
  function close() {
    if (!busy) open(null);
  }
  function update(next) {
    save(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      notify("");
    } catch {
      notify(
        "Browser storage full or unavailable. Changes are in memory only.",
      );
    }
  }
  function view(report, list = data.reports) {
    update({ ...data, reports: list, id: report.id });
    navigate(0);
    find("");
    open(null);
  }
  function store(result) {
    const report = { ...result, id: crypto.randomUUID() };
    view(report, [report, ...data.reports]);
  }
  async function capture(file) {
    wait(true);
    warn("");
    try {
      let result;
      if (file) {
        if (file.size > 5000000)
          throw new Error("Select a report smaller than 5 MB.");
        const bytes = new Uint8Array(await file.arrayBuffer());
        const text = new TextDecoder(
          bytes[0] === 255 ? "utf-16le" : "utf-8",
        ).decode(bytes);
        result = {
          ...parseReport(text),
          source: "Imported report",
          date: file.lastModified,
        };
      } else {
        result = await snapshot();
      }
      store(result);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const filtered = reports.filter((r) =>
    [r.target, r.source, format(r.date)]
      .join(" ")
      .toLowerCase()
      .includes(historyQuery.trim().toLowerCase()),
  );
  return (
    <>
      <header>
        <div className="wrap">
          <button className="logo" onClick={() => navigate(0)}>
            <img src="/scope.svg" alt="" />
            PortScope
          </button>
          <nav>
            {tabs.map((name, i) => (
              <button
                key={name}
                className={tab === i ? "active" : ""}
                onClick={() => navigate(i)}
              >
                {React.createElement(tabIcons[i])}
                {name}
              </button>
            ))}
          </nav>
          <button
            className="help"
            aria-label="Help"
            onClick={() => open("help")}
          >
            <CircleHelp />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="title">
          <h1>
            {
              [
                "TCP port report",
                "Live monitor",
                "Compare reports",
                "Scan history",
              ][tab]
            }
          </h1>
          {tab === 0 && (
            <button
              className="tool"
              title="Print or save PDF"
              aria-label="Print or save PDF"
              onClick={() => window.print()}
            >
              <Printer />
            </button>
          )}
          {tab === 0 && (
            <button className="action" onClick={() => download(current)}>
              <Download />
              Export CSV
            </button>
          )}
          <button className="action primary" onClick={() => open("new")}>
            <Plus />
            New scan
          </button>
        </div>
        {notice && <p role="alert">{notice}</p>}
        {tab === 1 ? (
          <MonitorPanel save={store} />
        ) : tab === 2 ? (
          <Compare
            current={current}
            reports={reports}
            create={() => open("new")}
          />
        ) : tab === 3 ? (
          <section>
            <div className="toolbar">
              <h3>
                Saved records <span>{filtered.length}</span>
              </h3>
              <label className="search">
                <Search />
                <input
                  aria-label="Search history"
                  placeholder="Search host, source or date"
                  value={historyQuery}
                  onChange={(e) => find(e.target.value)}
                />
              </label>
            </div>
            {!filtered.length && (
              <p className="empty">No records match your search.</p>
            )}
            {filtered.map((r) => (
              <div className="history" key={r.id}>
                <button onClick={() => view(r)}>
                  <FileText />
                  <div>
                    <b>{r.target}</b>
                    <small>
                      {r.source} · {format(r.date)}
                    </small>
                  </div>
                  <span>
                    {r.ports.length} {r.total ? "open" : "listening"}
                  </span>
                  <ArrowRight />
                </button>
                {r.id !== sample.id && (
                  <button
                    aria-label="Delete report"
                    onClick={() => open({ remove: r })}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            ))}
          </section>
        ) : (
          <Dashboard
            key={current.id}
            report={current}
            open={open}
            annotations={annotations}
            annotate={annotate}
          />
        )}
        <p className="note">
          {tab !== 0
            ? "Saved reports and notes stay in this browser."
            : `${current.source} · Service names are common port assignments, not verified software.`}
        </p>
      </main>
      {tab === 0 && (
        <article className="paper">
          <h1>PortScope · {current.target}</h1>
          <p>
            {format(current.date)} · {current.source} · {current.ports.length}{" "}
            {current.total ? "open ports" : "listeners"}
          </p>
          {rowsFor(current).map((row) => (
            <p key={row.port}>
              {row.port}/TCP · {row.name} · {row.category}{" "}
              {annotations[row.port]?.star ? "★" : ""}{" "}
              {annotations[row.port]?.note}
            </p>
          ))}
        </article>
      )}
      {modal === "new" && (
        <Modal title="New scan" close={close}>
          <p>
            Capture TCP listening ports on this computer or open an existing
            scan report.
          </p>
          <button className="choice" disabled={busy} onClick={() => capture()}>
            <Radar />
            <div>
              {busy ? "Loading…" : "Scan this computer"}
              <small>Read the local TCP listener list</small>
            </div>
            <ChevronRight />
          </button>
          <label className="choice">
            <Upload />
            <div>
              Import report<small>PortScanner text file (.txt)</small>
            </div>
            <ChevronRight />
            <input
              disabled={busy}
              type="file"
              accept=".txt"
              onChange={(e) => {
                const f = e.target.files[0];
                e.target.value = "";
                if (f) capture(f);
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
      {modal === "help" && (
        <Modal title="About PortScope" close={close}>
          <p>
            Press N for a new scan, / to search, or ? for help. Use the star to
            bookmark ports and select a row to add a searchable note.
          </p>
          <p>
            Monitor shows local changes until you leave the tab. Save snapshots
            to compare them later.
          </p>
          <p>
            The first view uses the supplied lab report. Report dates come from
            file timestamps. Select New scan to import a report or capture this
            computer’s TCP listeners.
          </p>
          <p>
            A local snapshot lists unique listening ports. It doesn’t measure
            reachability from other computers.
          </p>
          <p>
            Select a service category to filter the table. Export CSV saves all
            ports in the current report.
          </p>
        </Modal>
      )}
      {modal?.port && (
        <Modal title={`Port ${modal.port} / TCP`} close={close}>
          <p>
            {current.target} · {current.total ? "Open" : "Listening"}
          </p>
          <h3>
            {modal.name} · {modal.category}
          </h3>
          {modal.assignment && <p>Report label: {modal.assignment}</p>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              annotate(modal.port, {
                note: e.target.elements.note.value.trim(),
                star: e.target.elements.star.checked,
              });
              close();
            }}
          >
            <label>
              <input
                type="checkbox"
                name="star"
                defaultChecked={annotations[modal.port]?.star}
              />{" "}
              Bookmark this port
            </label>
            <textarea
              name="note"
              aria-label="Port note"
              placeholder="Add a note to this report…"
              maxLength={500}
              defaultValue={annotations[modal.port]?.note}
            />
            <button className="action primary">Save changes</button>
          </form>
          <p>
            Service labels are based on conventional port assignments. The
            application using this port may differ.
          </p>
        </Modal>
      )}
      {modal?.remove && (
        <Modal title="Delete report?" close={close}>
          <p>
            Remove {modal.remove.target} ({format(modal.remove.date)}) from this
            browser?
          </p>
          <button
            className="action"
            onClick={() => {
              const notes = { ...data.annotations };
              delete notes[modal.remove.id];
              update({
                annotations: notes,
                id: current.id === modal.remove.id ? sample.id : current.id,
                reports: data.reports.filter((r) => r.id !== modal.remove.id),
              });
              close();
            }}
          >
            Delete report
          </button>
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
