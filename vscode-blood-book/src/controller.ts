import * as fs from "fs";
import * as path from "path";
import { spawn } from "child_process";
import * as vscode from "vscode";
import { BloodNotebook, BookOutput, normalizeNotebook } from "./format";
import { outputToVscodeItems } from "./serializer";

export function resolveBloodBookBinary(notebookFsPath?: string): string {
  const cfg = vscode.workspace.getConfiguration("bloodBook").get<string>("binaryPath", "blood-book");
  if (cfg && cfg !== "blood-book" && fs.existsSync(cfg)) {
    return cfg;
  }
  const candidates: string[] = [];
  if (notebookFsPath) {
    let dir = path.dirname(notebookFsPath);
    for (let i = 0; i < 4; i++) {
      candidates.push(path.join(dir, "blood-book"));
      candidates.push(path.join(dir, "blood_book", "blood-book"));
      dir = path.dirname(dir);
    }
  }
  for (const folder of vscode.workspace.workspaceFolders ?? []) {
    candidates.push(path.join(folder.uri.fsPath, "blood-book"));
    candidates.push(path.join(folder.uri.fsPath, "blood_book", "blood-book"));
  }
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      return c;
    }
  }
  return cfg || "blood-book";
}

function runCli(bin: string, args: string[], cwd: string): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const proc = spawn(bin, args, { cwd });
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("error", (err) => resolve({ code: 1, stdout, stderr: err.message }));
    proc.on("close", (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

export class BloodBookController {
  readonly controllerId = "blood-book-kernel";
  readonly notebookType = "blood-book";
  readonly label = "Blood-Book (Native)";
  readonly supportedLanguages = ["blood"];

  private readonly controller: vscode.NotebookController;
  private execOrder = 0;

  constructor() {
    this.controller = vscode.notebooks.createNotebookController(
      this.controllerId,
      this.notebookType,
      this.label,
    );
    this.controller.supportedLanguages = this.supportedLanguages;
    this.controller.supportsExecutionOrder = true;
    this.controller.description = "Compiled Blood kernel via blood-book CLI";
    this.controller.executeHandler = this.execute.bind(this);
  }

  dispose(): void {
    this.controller.dispose();
  }

  private async execute(
    cells: vscode.NotebookCell[],
    notebook: vscode.NotebookDocument,
    _controller: vscode.NotebookController,
  ): Promise<void> {
    if (cells.length === 0) return;
    if (notebook.isDirty) {
      await notebook.save();
    }
    const nbPath = notebook.uri.fsPath;
    const bin = resolveBloodBookBinary(nbPath);
    const useCache = vscode.workspace.getConfiguration("bloodBook").get<boolean>("useCache", true);
    const meta = (notebook.metadata ?? {}) as Partial<BloodNotebook>;

    const execs = cells.map((cell) => {
      const ex = this.controller.createNotebookCellExecution(cell);
      ex.executionOrder = ++this.execOrder;
      ex.start(Date.now());
      return { cell, ex };
    });

    const args = ["run", nbPath];
    if (!useCache) args.push("--no-cache");
    if (meta.release) args.push("--release");

    const res = await runCli(bin, args, path.dirname(nbPath));

    let updated: BloodNotebook | null = null;
    try {
      updated = normalizeNotebook(JSON.parse(fs.readFileSync(nbPath, "utf8")));
    } catch {
      updated = null;
    }

    if (!updated) {
      const msg = res.stderr.trim() || res.stdout.trim() || `blood-book exited with code ${res.code}`;
      for (const { ex } of execs) {
        await ex.replaceOutput([
          new vscode.NotebookCellOutput(outputToVscodeItems({ kind: "error", data: msg })),
        ]);
        ex.end(false, Date.now());
      }
      return;
    }

    const edit = new vscode.WorkspaceEdit();
    const nbEdits: vscode.NotebookEdit[] = [];
    for (const { cell, ex } of execs) {
      const cellData = updated.cells[cell.index];
      const outs: BookOutput[] = cellData?.outputs ?? [];
      const hasErr = outs.some((o) => o.kind === "error") || res.code !== 0;

      if (outs.length > 0) {
        await ex.replaceOutput(outs.map((o) => new vscode.NotebookCellOutput(outputToVscodeItems(o))));
      } else {
        await ex.clearOutput();
      }

      nbEdits.push(
        vscode.NotebookEdit.updateCellMetadata(cell.index, {
          ...cell.metadata,
          exec_count: cellData?.exec_count ?? ex.executionOrder,
          elapsed_ms: cellData?.elapsed_ms ?? 0,
          prefix_hash: cellData?.prefix_hash ?? "",
          raw_outputs: outs,
        }),
      );

      ex.end(!hasErr, Date.now());
    }
    edit.set(notebook.uri, nbEdits);
    await vscode.workspace.applyEdit(edit);
  }
}
