# PortScope

[Open the live demo](https://navish-dev.github.io/PortScope/). The hosted build is static, so report viewing, import, search, notes and export work there. Local listener scans and the monitor need the development server described below.

PortScope started as a Python networking lab. The original output in `scan_report.txt` lists 12 open ports out of 1,024 checked. The React app makes that text easier to search and answers a second question: which TCP ports changed between two snapshots of the same computer?

## Follow one result through the code

1. In **Overview**, expand **View original Python output**. Find the line `53 OPEN domain`.
2. In `src/reports.js`, `parseReport` reads the port number and keeps `domain` as the original label. It checks that the number of distinct ports matches the report summary. An incomplete file could otherwise look like a change.
3. In `src/main.jsx`, `rowsFor` looks up port 53 in the `services` table. The UI displays **DNS**. Select the row to see the original label. Neither label identifies the running software with certainty.

The local monitor uses a separate data source. `vite.config.js` reads the operating system's listener list. `listeners` in `src/reports.js` counts a port once even when it appears on multiple interfaces. That makes comparisons simple, but a change of interface alone won't show up.

## Small experiment

Save a local snapshot. Start a second local copy of the app with `npm run dev -- --port 5180 --strictPort`. In the **original** browser tab, save another snapshot and open **Compare**. Select the first snapshot as the baseline. Check whether 5180 appears under Added. Stop the second copy with Ctrl+C and repeat. Other programs can also change the results.

Why compare sets instead of totals? Two snapshots can have the same number of listeners even when one disappeared and a different one appeared. `tests/reports.test.js` covers that case.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production build, run `npm run build` and then `npm run preview`.

## Working with reports

- **New scan → Scan this computer** reads the local operating system’s listener list using Windows `netstat` or Linux `ss`. The dashboard counts unique TCP port numbers across interfaces. Listening does not imply access from another computer.
- **New scan → Import report** reads a `.txt` report in the bundled Python project's format. The file date is used as the report timestamp. Imports stay in the browser.
- Select a chart legend entry, search the table, or open a port row. Service labels represent conventional assignments.
- **Export CSV** downloads every row in the current report, including those outside the current filter.
- **Scan history** stores snapshots and imports in local browser storage. Clearing site data removes saved history.
- **Monitor** tracks local listeners at 2, 5, 15 or 30 second intervals. The chart retains 60 readings and the log retains 50 changes. Pause or save the latest snapshot before leaving this tab.
- **Compare** highlights added, removed and unchanged port numbers between two records for the same host and source type. File reports can cover different ranges, even if the totals match.
- **Port map** switches to color-coded tiles. Stars and notes are specific to each report. Search includes notes. `N` opens New scan, `/` focuses search, and `?` opens Help.
- **Matches** exports only filtered results. Print or save as PDF from the overview for a full report including notes.

Local snapshots require the included Vite server running on the same machine. A static deployment of `dist/` supports report viewing and import only.

## Checks

`npm test` runs the parser tests. With the development server at `http://127.0.0.1:5173`, run `npm run test:browser` for the browser workflow. It uses installed Microsoft Edge by default; set `BROWSER_CHANNEL=chrome` to use installed Chrome.
