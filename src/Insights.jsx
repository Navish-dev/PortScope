import React, { useState, useEffect } from "react";
import {
  Activity,
  Pause,
  Play,
  Camera,
  ArrowRightLeft,
  CalendarClock,
} from "lucide-react";
import { changes, services, snapshot } from "./reports";

const clock = (date) => new Date(date).toLocaleTimeString();
function PortList({ ports }) {
  const [limit, expand] = useState(40);
  return (
    <div className="chips">
      {!ports.length && <small>None</small>}
      {ports.slice(0, limit).map((p) => (
        <span key={p}>
          {p} {services[p]?.[0]}
        </span>
      ))}
      {ports.length > limit && (
        <button onClick={() => expand(limit + 100)}>Show more</button>
      )}
    </div>
  );
}
export function Compare({ reports, current, create }) {
  const [right, setRight] = useState(current.id);
  const [left, setLeft] = useState("");
  const after = reports.find((r) => r.id === right);
  const matches = reports.filter(
    (r) =>
      r.id !== right &&
      r.target === after.target &&
      !!r.total === !!after.total,
  );
  const before = matches.find((r) => r.id === left) || matches[0];
  const options = (list) =>
    list.map((r) => (
      <option key={r.id} value={r.id}>
        {r.target} · {r.source} #{reports.length - reports.indexOf(r)} ·{" "}
        {new Date(r.date).toLocaleString()}
      </option>
    ));
  const diff = before && changes(before.ports, after.ports);
  return (
    <section className="insight">
      <h3>Compare snapshots</h3>
      <p>
        Choose two records from the same host and source type. Differences show
        what each record contains, not whether a port closed.
      </p>
      <div className="pair">
        <label>
          Baseline
          <select
            disabled={!before}
            value={before?.id || ""}
            onChange={(e) => setLeft(e.target.value)}
          >
            {before ? options(matches) : <option>No matching record</option>}
          </select>
        </label>
        <button
          className="action"
          aria-label="Swap records"
          disabled={!before}
          onClick={() => {
            setRight(before.id);
            setLeft(right);
          }}
        >
          <ArrowRightLeft />
        </button>
        <label>
          Comparison
          <select
            value={right}
            onChange={(e) => {
              setRight(e.target.value);
              setLeft("");
            }}
          >
            {options(reports)}
          </select>
        </label>
      </div>
      {!diff ? (
        <div className="blank">
          <CalendarClock />
          <h3>One record for {after.target}</h3>
          <p>
            Import another report for this host, or save two local snapshots and
            select localhost.
          </p>
          <button className="action" onClick={create}>
            Add record
          </button>
        </div>
      ) : (
        <>
          {before.total !== after.total && (
            <p role="alert">The reports checked different numbers of ports.</p>
          )}
          <div className="differences">
            {Object.entries(diff).map(([key, ports]) => (
              <article key={key}>
                <h3>
                  {key} <b>{ports.length}</b>
                </h3>
                <PortList ports={ports} />
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function MonitorPanel({ save }) {
  const [delay, setDelay] = useState(5);
  const [paused, pause] = useState(false);
  const [error, warn] = useState("");
  const [{ samples, events }, setSession] = useState({
    samples: [],
    events: [],
  });
  useEffect(() => {
    if (paused) return;
    let timer;
    const controller = new AbortController();
    async function refresh() {
      try {
        const next = await snapshot(controller.signal);
        if (controller.signal.aborted) return;
        setSession(({ samples, events }) => {
          const prev = samples.at(-1);
          const diff = prev && changes(prev.ports, next.ports);
          const changed = diff && (diff.Added.length || diff.Removed.length);
          return {
            samples: [...samples.slice(-59), next],
            events: changed
              ? [{ ...diff, date: next.date }, ...events.slice(0, 49)]
              : events,
          };
        });
        timer = setTimeout(refresh, delay * 1000);
      } catch (e) {
        if (!controller.signal.aborted) {
          warn(e.message);
          pause(true);
        }
      }
    }
    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [paused, delay]);
  const last = samples.at(-1);
  const peak = Math.max(1, ...samples.map((s) => s.ports.length));
  return (
    <>
      <section className="insight">
        <div className="controls">
          <h3>
            <Activity /> Local TCP listeners
          </h3>
          <select
            aria-label="Refresh interval"
            value={delay}
            onChange={(e) => setDelay(+e.target.value)}
          >
            {[2, 5, 15, 30].map((s) => (
              <option key={s} value={s}>
                Every {s}s
              </option>
            ))}
          </select>
          <button
            className="action"
            onClick={() => {
              warn("");
              pause(!paused);
            }}
          >
            {paused ? (
              <>
                <Play />
                Resume
              </>
            ) : (
              <>
                <Pause />
                Pause
              </>
            )}
          </button>
          <button
            className="action primary"
            disabled={!last}
            onClick={() => save(last)}
          >
            <Camera />
            Save snapshot
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <h2>
          {last?.ports.length ?? "—"}{" "}
          <small>
            {paused
              ? "Paused"
              : last
                ? `Updated ${clock(last.date)}`
                : "Reading listeners…"}{" "}
            · localhost
          </small>
        </h2>
        <div className="chart">
          {samples.map((s) => (
            <div
              key={s.date}
              title={`${clock(s.date)} · ${s.ports.length} listeners`}
              style={{ height: `${(95 * s.ports.length) / peak}%` }}
            />
          ))}
        </div>
        <p>
          Last {samples.length} readings · peak{" "}
          {peak === 1 && !last ? "—" : peak} · session resets when you leave
          Monitor
        </p>
        {last && <PortList ports={last.ports} />}
      </section>
      <section className="insight">
        <h3>Change log</h3>
        {!events.length && <p>No changes recorded this session.</p>}
        {events.map((e) => (
          <div className="event" key={e.date}>
            <small>{clock(e.date)}</small>
            {!!e.Added.length && (
              <div className="green">Added: {e.Added.join(", ")}</div>
            )}
            {!!e.Removed.length && (
              <div className="removed">Removed: {e.Removed.join(", ")}</div>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
