import { createHash } from "node:crypto";
import { isIPv6 } from "node:net";

// Names a visitor for the rate limit without storing the address itself.
// This hides the address from a casual look; it is not anonymous, because all IPv4 addresses can be tried.
export function addressKey(ip: string): string {
  return createHash("sha256").update(network(ip)).digest("base64url").slice(0, 22);
}

// One home or phone gets a whole /64 IPv6 network, so a single visitor could use endless addresses in it.
function network(ip: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return mapped[1]!;
  if (!isIPv6(ip)) return ip;
  const [head = "", tail] = ip.toLowerCase().split("%")[0]!.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? 0 : 8 - start.length - end.length;
  const groups = [...start, ...Array<string>(Math.max(zeros, 0)).fill("0"), ...end];
  return groups.slice(0, 4).map((group) => Number.parseInt(group, 16).toString(16)).join(":");
}
