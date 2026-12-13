import argparse
import concurrent.futures
import ipaddress
import socket
import sys


COMMON_SERVICES = {
    20: "ftp-data",
    21: "ftp",
    22: "ssh",
    23: "telnet",
    25: "smtp",
    53: "domain",
    67: "bootps",
    68: "bootpc",
    69: "tftp",
    80: "http",
    110: "pop3",
    111: "sunrpc",
    123: "ntp",
    135: "msrpc",
    137: "netbios-ns",
    138: "netbios-dgm",
    139: "netbios-ssn",
    143: "imap",
    161: "snmp",
    389: "ldap",
    443: "https",
    445: "microsoft-ds",
    465: "smtps",
    512: "exec",
    513: "login",
    514: "cmd",
    587: "submission",
    631: "ipp",
    993: "imaps",
    995: "pop3s",
    1433: "ms-sql-s",
    1521: "oracle",
    2049: "nfs",
    3306: "mysql",
    3389: "ms-wbt-server",
    5432: "postgresql",
    5900: "vnc",
    6379: "redis",
    8080: "http-alt",
}


def parse_ports(value):
    """Parse values such as 1-1024 or 22,80,443 into a sorted list of ports."""
    if not value:
        return list(range(1, 1025))

    ports = set()

    for item in value.split(","):
        item = item.strip()
        if not item:
            continue

        if "-" in item:
            parts = item.split("-", 1)
            if len(parts) != 2:
                raise argparse.ArgumentTypeError("Invalid port range.")

            try:
                start = int(parts[0])
                end = int(parts[1])
            except ValueError:
                raise argparse.ArgumentTypeError("Ports must be numbers.")

            if start > end:
                raise argparse.ArgumentTypeError(
                    "The first port in a range must be less than or equal to the second."
                )

            if start < 1 or end > 65535:
                raise argparse.ArgumentTypeError("Ports must be between 1 and 65535.")

            ports.update(range(start, end + 1))

        else:
            try:
                port = int(item)
            except ValueError:
                raise argparse.ArgumentTypeError("Ports must be numbers.")

            if port < 1 or port > 65535:
                raise argparse.ArgumentTypeError("Ports must be between 1 and 65535.")

            ports.add(port)

    if not ports:
        raise argparse.ArgumentTypeError("No valid ports were supplied.")

    return sorted(ports)


def resolve_target(target):
    """
    Resolve the target and allow only localhost or one private IPv4 address.
    This keeps the project limited to the student's local/authorized lab.
    """
    if not target:
        target = "127.0.0.1"

    if target.lower() == "localhost":
        return "127.0.0.1"

    try:
        resolved = socket.gethostbyname(target)
        ip = ipaddress.ip_address(resolved)
    except (socket.gaierror, ValueError):
        raise ValueError("Could not resolve target to a valid IPv4 address.")

    if ip.version != 4:
        raise ValueError("This project supports IPv4 only.")

    if not (ip.is_loopback or ip.is_private):
        raise ValueError(
            "Safety restriction: target must be localhost or one private IPv4 address."
        )

    return str(ip)


def service_name(port):
    if port in COMMON_SERVICES:
        return COMMON_SERVICES[port]

    try:
        return socket.getservbyport(port, "tcp")
    except OSError:
        return "unknown"


def scan_port(target, port, timeout):
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(timeout)

    try:
        result = sock.connect_ex((target, port))
        if result == 0:
            return port, service_name(port)
    except OSError:
        pass
    finally:
        sock.close()

    return None


def main():
    parser = argparse.ArgumentParser(
        description="TCP scanner limited to localhost or one private VM IP."
    )

    parser.add_argument(
        "target",
        nargs="?",
        help="localhost or the single private IPv4 address of your own VM",
    )

    parser.add_argument(
        "-p",
        "--ports",
        type=parse_ports,
        default=parse_ports("1-1024"),
        help="ports/ranges, e.g. 1-1024 or 22,80,443 (default: 1-1024)",
    )

    parser.add_argument(
        "-t",
        "--timeout",
        type=float,
        default=0.5,
        help="connection timeout in seconds (default: 0.5)",
    )

    parser.add_argument(
        "-w",
        "--workers",
        type=int,
        default=50,
        help="maximum concurrent connection attempts (default: 50; max: 100)",
    )

    args = parser.parse_args()

    if args.timeout <= 0:
        parser.error("timeout must be greater than 0")

    if args.workers < 1 or args.workers > 100:
        parser.error("workers must be between 1 and 100")

    try:
        target = resolve_target(args.target)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        sys.exit(1)

    ports = args.ports

    print("=" * 58)
    print("SAFE TCP PORT SCANNER")
    print(f"Target : {target}")
    print(f"Ports  : {len(ports)} selected")
    print("Scope  : localhost / one private VM only")
    print("=" * 58)
    print()
    print("SCAN RESULTS")
    print("-" * 58)
    print(f"{'PORT':<10}{'STATE':<12}COMMON SERVICE")

    open_ports = []

    with concurrent.futures.ThreadPoolExecutor(
        max_workers=args.workers
    ) as executor:
        future_map = {
            executor.submit(scan_port, target, port, args.timeout): port
            for port in ports
        }

        for future in concurrent.futures.as_completed(future_map):
            result = future.result()
            if result is not None:
                open_ports.append(result)

    open_ports.sort(key=lambda item: item[0])

    for port, service in open_ports:
        print(f"{port:<10}{'OPEN':<12}{service}")

    print("-" * 58)
    print(f"Completed: {len(ports)} TCP ports checked; {len(open_ports)} open.")
    print(
        "Note: service names are common port assignments, "
        "not proof of the software actually running."
    )


if __name__ == "__main__":
    main()
