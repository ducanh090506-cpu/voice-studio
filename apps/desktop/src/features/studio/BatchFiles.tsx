import { useRef, useState } from "react";

type Row = { name: string; status: string; url?: string };

export function BatchFiles({
  disabled,
  generate,
}: {
  disabled: boolean;
  generate: (text: string) => Promise<string>;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const stop = useRef(false);

  const run = async (list: FileList | null) => {
    const files = Array.from(list ?? [])
      .filter((f) => /\.(txt|md|srt)$/i.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (!files.length) return;
    setBusy(true);
    stop.current = false;
    setRows(files.map((f) => ({ name: f.webkitRelativePath || f.name, status: "Đang chờ" })));
    const update = (i: number, patch: Partial<Row>) =>
      setRows((old) => old.map((r, n) => (n === i ? { ...r, ...patch } : r)));

    for (let i = 0; i < files.length && !stop.current; i++) {
      update(i, { status: "Đang tạo…" });
      try {
        let text = await files[i].text();
        if (/\.srt$/i.test(files[i].name)) {
          text = text.replace(/\r/g, "").replace(/^\d+\n.*-->.*$/gm, "").replace(/<[^>]+>/g, "");
        }
        if (!text.trim()) throw new Error("File trống");
        update(i, { url: await generate(text.trim()), status: "Xong" });
      } catch (e) {
        update(i, { status: `Lỗi: ${e instanceof Error ? e.message : String(e)}` });
      }
    }
    setBusy(false);
  };

  const picker = (label: string, folder: boolean) => (
    <label className="cursor-pointer rounded-full border border-separator px-4 py-1.5 text-sm">
      {label}
      <input
        type="file"
        hidden
        multiple
        accept=".txt,.md,.srt"
        disabled={disabled || busy}
        {...(folder ? { webkitdirectory: "" } : {})}
        onChange={(e) => {
          void run(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );

  return (
    <div className="mt-3 max-h-64 overflow-auto rounded-2xl bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        {picker("Thêm file văn bản", false)}
        {picker("Thêm thư mục", true)}
        {busy && (
          <button type="button" className="text-sm underline" onClick={() => (stop.current = true)}>
            Dừng sau file này
          </button>
        )}
      </div>
      {rows.map((r) => (
        <div key={r.name} className="mt-3 text-sm">
          <div>{r.name}: {r.status}</div>
          {r.url && <audio controls preload="none" src={r.url} className="w-full" />}
        </div>
      ))}
    </div>
  );
}
