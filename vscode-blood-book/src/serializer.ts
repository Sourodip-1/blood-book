import * as vscode from "vscode";
import { BloodNotebook, BookCell, BookOutput, normalizeNotebook, renderGeistTableHtml } from "./format";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function outputToVscodeItems(o: BookOutput): vscode.NotebookCellOutputItem[] {
  switch (o.kind) {
    case "stdout":
      return [vscode.NotebookCellOutputItem.stdout(o.data)];
    case "stderr":
      return [vscode.NotebookCellOutputItem.stderr(o.data)];
    case "md":
      return [vscode.NotebookCellOutputItem.text(o.data, "text/markdown")];
    case "svg":
      return [vscode.NotebookCellOutputItem.text(o.data, "image/svg+xml")];
    case "html":
      return [vscode.NotebookCellOutputItem.text(o.data, "text/html")];
    case "table":
      return [vscode.NotebookCellOutputItem.text(renderGeistTableHtml(o.data), "text/html")];
    case "json":
      return [vscode.NotebookCellOutputItem.json(safeJson(o.data))];
    case "png":
      return [new vscode.NotebookCellOutputItem(Buffer.from(o.data, "base64"), "image/png")];
    case "error":
      return [
        vscode.NotebookCellOutputItem.error({
          name: "BloodError",
          message: o.data.split("\n")[0] || "Execution failed",
          stack: o.data,
        }),
      ];
    default:
      return [vscode.NotebookCellOutputItem.text(o.data, "text/plain")];
  }
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return { raw };
  }
}

export class BloodBookSerializer implements vscode.NotebookSerializer {
  deserializeNotebook(content: Uint8Array): vscode.NotebookData {
    const text = decoder.decode(content).trim();
    const parsed: BloodNotebook = text ? normalizeNotebook(JSON.parse(text)) : normalizeNotebook({});

    const cells = parsed.cells.map((c, idx) => {
      const kind = c.kind === "markdown" ? vscode.NotebookCellKind.Markup : vscode.NotebookCellKind.Code;
      const lang = c.kind === "markdown" ? "markdown" : "blood";
      const cell = new vscode.NotebookCellData(kind, c.source ?? "", lang);
      cell.metadata = {
        id: c.id || `c${idx + 1}`,
        exec_count: c.exec_count ?? 0,
        elapsed_ms: c.elapsed_ms ?? 0,
        prefix_hash: c.prefix_hash ?? "",
        raw_outputs: c.outputs ?? [],
      };
      if (c.kind === "code" && Array.isArray(c.outputs) && c.outputs.length > 0) {
        cell.outputs = c.outputs.map((o) => new vscode.NotebookCellOutput(outputToVscodeItems(o)));
      }
      if (c.kind === "code" && (c.exec_count ?? 0) > 0) {
        cell.executionSummary = {
          executionOrder: c.exec_count,
          success: !(c.outputs ?? []).some((o) => o.kind === "error"),
        };
      }
      return cell;
    });

    const data = new vscode.NotebookData(cells);
    data.metadata = {
      version: parsed.version,
      title: parsed.title,
      release: parsed.release,
      extra_fails: parsed.extra_fails,
      deps: parsed.deps,
    };
    return data;
  }

  serializeNotebook(data: vscode.NotebookData): Uint8Array {
    const meta = (data.metadata ?? {}) as Partial<BloodNotebook>;
    const cells: BookCell[] = data.cells.map((c, idx) => {
      const cm = (c.metadata ?? {}) as Partial<BookCell> & { raw_outputs?: BookOutput[] };
      const isMd = c.kind === vscode.NotebookCellKind.Markup;
      return {
        id: typeof cm.id === "string" && cm.id ? cm.id : `c${idx + 1}`,
        kind: isMd ? "markdown" : "code",
        source: c.value,
        exec_count: typeof cm.exec_count === "number" ? cm.exec_count : 0,
        elapsed_ms: typeof cm.elapsed_ms === "number" ? cm.elapsed_ms : 0,
        prefix_hash: typeof cm.prefix_hash === "string" ? cm.prefix_hash : "",
        outputs: isMd ? [] : Array.isArray(cm.raw_outputs) ? cm.raw_outputs : [],
      };
    });

    const nb: BloodNotebook = normalizeNotebook({
      version: meta.version,
      title: meta.title,
      release: meta.release,
      extra_fails: meta.extra_fails,
      deps: meta.deps,
      cells,
    });
    return encoder.encode(JSON.stringify(nb, null, 2) + "\n");
  }
}
