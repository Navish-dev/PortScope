export const colors = {
  "Remote access": "#45e1bc",
  "File sharing": "#739cff",
  Infrastructure: "#b398ff",
  Web: "#ffb76a",
  Email: "#f080ab",
  Other: "#8295ab",
};

export const services = {
  20: ["FTP Data", "File sharing"],
  21: ["FTP", "File sharing"],
  22: ["SSH", "Remote access"],
  23: ["Telnet", "Remote access"],
  25: ["SMTP", "Email"],
  53: ["DNS", "Infrastructure"],
  80: ["HTTP", "Web"],
  110: ["POP3", "Email"],
  111: ["SunRPC", "Infrastructure"],
  135: ["MSRPC", "Infrastructure"],
  139: ["NetBIOS-SSN", "File sharing"],
  143: ["IMAP", "Email"],
  389: ["LDAP", "Infrastructure"],
  443: ["HTTPS", "Web"],
  445: ["SMB", "File sharing"],
  465: ["SMTPS", "Email"],
  512: ["Rexec", "Remote access"],
  513: ["Rlogin", "Remote access"],
  514: ["Rsh", "Remote access"],
  587: ["Submission", "Email"],
  993: ["IMAPS", "Email"],
  995: ["POP3S", "Email"],
  2049: ["NFS", "File sharing"],
  3389: ["RDP", "Remote access"],
  5900: ["VNC", "Remote access"],
  8080: ["HTTP Alt", "Web"],
  8443: ["HTTPS Alt", "Web"],
};

export function listeners(output) {
  const ports = new Set();
  for (const line of output.split("\n")) {
    const fields = line.trim().split(/\s+/);
    const address =
      fields[0] === "TCP" && fields[3] === "LISTENING"
        ? fields[1]
        : fields[0] === "LISTEN"
          ? fields[3]
          : null;
    const port = Number(address?.split(":").pop());
    if (port > 0 && port <= 65535) ports.add(port);
  }
  return [...ports].sort((a, b) => a - b);
}

export function parseReport(text) {
  const target = text.match(/^Target\s*:\s*([\w.:-]+)\s*$/m)?.[1];
  const summary = text.match(
    /Completed: (\d+) TCP ports checked; (\d+) open\./,
  );
  const total = Number(summary?.[1]);
  const entries = [...text.matchAll(/^(\d+)[ \t]+OPEN[ \t]+([\w.-]+)\s*$/gm)];
  const names = Object.fromEntries(
    entries.map(([, p, name]) => [Number(p), name]),
  );
  const ports = Object.keys(names).map(Number);
  if (
    !target ||
    !total ||
    total > 65535 ||
    ports.length !== Number(summary[2]) ||
    ports.length !== entries.length ||
    ports.length > total ||
    ports.some((p) => p < 1 || p > 65535)
  ) {
    throw new Error(
      "Choose a complete PortScanner text report with a target and matching port totals.",
    );
  }
  return { target, total, ports, names };
}
export function changes(before, after) {
  const old = new Set(before),
    current = new Set(after);
  return {
    Added: after.filter((p) => !old.has(p)),
    Removed: before.filter((p) => !current.has(p)),
    Unchanged: after.filter((p) => old.has(p)),
  };
}

export async function snapshot(signal) {
  const res = await fetch("/api/listeners", {
    method: "POST",
    headers: { "X-PortScope": "local" },
    signal,
  });
  if (!res.ok || !res.headers.get("content-type")?.includes("application/json"))
    throw new Error(
      "Cannot read local listeners. Run PortScope locally on Windows or Linux.",
    );
  return {
    ports: await res.json(),
    target: "localhost",
    source: "Local snapshot",
    date: Date.now(),
  };
}
