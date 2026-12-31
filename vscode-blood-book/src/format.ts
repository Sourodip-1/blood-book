export interface BookDep {
  name: string;
  path?: string;
  git_url?: string;
  git_tag?: string;
  git_path?: string;
  allow_ffi?: boolean;
}

export interface BookOutput {
  kind: string;
  data: string;
}

export interface BookCell {
  id: string;
  kind: "code" | "markdown";
  source: string;
  exec_count?: number;
  elapsed_ms?: number;
  prefix_hash?: string;
  outputs?: BookOutput[];
}

export interface BloodNotebook {
  version: number;
  title: string;
  release: boolean;
  extra_fails: string[];
  deps: BookDep[];
  cells: BookCell[];
}

export function escHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Minimal Vercel Geist-styled table renderer for VS Code's built-in text/html notebook renderer
export function renderGeistTableHtml(rawJson: string): string {
  try {
    const parsed = JSON.parse(rawJson) as { headers?: unknown[]; rows?: unknown[][] };
    const headers = Array.isArray(parsed.headers) ? parsed.headers : [];
    const rows = Array.isArray(parsed.rows) ? parsed.rows : [];
    const head = headers.map((h) => `<th>${escHtml(String(h))}</th>`).join("");
    const body = rows
      .map(
        (r) =>
          `<tr>${(Array.isArray(r) ? r : [])
            .map((v) => `<td>${escHtml(String(v))}</td>`)
            .join("")}</tr>`,
      )
      .join("");
    return `<div style="overflow:auto;border:1px solid var(--vscode-panel-border,#262626);border-radius:6px"><table style="width:100%;border-collapse:collapse;font:12px 'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums"><thead style="background:var(--vscode-editorWidget-background,rgba(127,127,127,0.08))"><tr>${head}</tr></thead><tbody>${body}</tbody></table></div><style>table th,table td{padding:6px 10px;text-align:left;border-bottom:1px solid var(--vscode-panel-border,#262626)}table tbody tr:last-child td{border-bottom:none}</style>`;
  } catch {
    return `<pre>${escHtml(rawJson)}</pre>`;
  }
}

export function normalizeNotebook(raw: Partial<BloodNotebook>): BloodNotebook {
  return {
    version: typeof raw.version === "number" ? raw.version : 1,
    title: typeof raw.title === "string" ? raw.title : "Untitled Blood-Book",
    release: Boolean(raw.release),
    extra_fails: Array.isArray(raw.extra_fails) ? raw.extra_fails : [],
    deps: Array.isArray(raw.deps) ? raw.deps : [],
    cells: Array.isArray(raw.cells) ? raw.cells : [],
  };
}

export function makeStarterNotebookJson(title: string): BloodNotebook {
  return {
    version: 1,
    title,
    release: false,
    extra_fails: [],
    deps: [],
    cells: [
      {
        id: "c1",
        kind: "markdown",
        source: `# ${title}\n\nCompiled Blood notebook (\`.bbook\`) — press \`Shift+Enter\` to run cells.`,
        exec_count: 0,
        elapsed_ms: 0,
        prefix_hash: "",
        outputs: [],
      },
      {
        id: "c2",
        kind: "code",
        source: `let xs: Vec<f64> = [1.0f64, 2.0f64, 3.0f64, 4.0f64]\nlet total: f64 = 0.0f64\nfor v in xs.view_of() { total = total + v }\nstd.sys.Stdio.write_out("sum = $total\\n")?`,
        exec_count: 0,
        elapsed_ms: 0,
        prefix_hash: "",
        outputs: [],
      },
    ],
  };
}
