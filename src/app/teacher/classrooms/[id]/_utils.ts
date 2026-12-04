export function getLocalDateTimeString(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getOffsetEndOfDayString(daysOffset: number): string {
  const d = new Date(Date.now() + daysOffset * 86400 * 1000);
  d.setHours(23, 59, 0, 0);
  return getLocalDateTimeString(d);
}

export function formatCountdown(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function openNativeDatePicker(input: HTMLInputElement | null): void {
  if (!input) return;
  const pickerInput = input as HTMLInputElement & { showPicker?: () => void };
  if (typeof pickerInput.showPicker !== "function") {
    input.focus();
    return;
  }
  try {
    pickerInput.showPicker();
  } catch {
    input.focus();
  }
}

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
