export function parseUserAgent(ua = "") {
  const s = String(ua || "");

  let browser = "Unknown";
  if (/Edg\//i.test(s)) browser = "Microsoft Edge";
  else if (/OPR\//i.test(s) || /Opera/i.test(s)) browser = "Opera";
  else if (/Chrome\//i.test(s) && !/Chromium/i.test(s)) browser = "Google Chrome";
  else if (/Firefox\//i.test(s)) browser = "Mozilla Firefox";
  else if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) browser = "Safari";

  let operatingSystem = "Unknown";
  if (/Windows NT 10\.0/i.test(s)) operatingSystem = "Windows 10/11";
  else if (/Windows/i.test(s)) operatingSystem = "Windows";
  else if (/Android/i.test(s)) operatingSystem = "Android";
  else if (/iPhone|iPad|iPod/i.test(s)) operatingSystem = "iOS";
  else if (/Mac OS X/i.test(s)) operatingSystem = "macOS";
  else if (/Linux/i.test(s)) operatingSystem = "Linux";

  let device = "Desktop";
  if (/Tablet|iPad/i.test(s)) device = "Tablet";
  else if (/Mobile|Android|iPhone|iPod/i.test(s)) device = "Mobile";

  return { browser, operatingSystem, device };
}

export function extractClientIp(request) {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

export function formatDateParts(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const d = new Date(date);
  return {
    dateStr: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    timeStr: `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
  };
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  if (s < 60) return `${s}s`;
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${secs}s`;
}
