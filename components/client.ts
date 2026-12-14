export type MenuItem = { id: number; label: string; icon: string };
export type Snapshot = {
  page: number;
  unread: number;
  clinic: string;
  start: string;
  end: string;
  provider: string;
  providers: string[];
  range: number;
  menu: { name: string; items: MenuItem[] }[];
};
export type PracticeAPI = {
  snapshot: Snapshot;
  icons: Record<string, string>;
  render(): void;
  go(id: number): void;
  search(): void;
  locationMenu(): void;
  taskModal(): void;
  book(): void;
  changeDates(start: string, end: string): void;
  setPeriod(days: number): void;
  setProvider(value: string): void;
};
declare global {
  interface Window {
    infiDental?: PracticeAPI;
    practiceBoot?: Promise<PracticeAPI>;
  }
}
const modules = [
  "icons",
  "app",
  "practice",
  "rx",
  "visits",
  "booking",
  "bridge",
];
async function startClient() {
  // Classic scripts share scope so existing local form actions continue to work.
  for (const name of modules) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/practice/" + name + ".js";
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Could not load " + name));
      document.body.appendChild(script);
    });
  }
  if (!window.infiDental?.snapshot)
    throw new Error("Could not start the practice workspace");
  return window.infiDental;
}
export function loadClient() {
  return (window.practiceBoot ??= startClient());
}
