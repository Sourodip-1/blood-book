import * as path from "path";
import * as fs from "fs";
import { spawn } from "child_process";
import * as vscode from "vscode";
import { makeStarterNotebookJson } from "./format";
import { BloodBookSerializer } from "./serializer";
import { BloodBookController, resolveBloodBookBinary } from "./controller";

function activeBloodNotebook(): vscode.NotebookDocument | undefined {
  const ed = vscode.window.activeNotebookEditor;
  if (ed && ed.notebook.notebookType === "blood-book") {
    return ed.notebook;
  }
  return undefined;
}

async function exportActive(fmt: "md" | "html" | "blood"): Promise<void> {
  const nb = activeBloodNotebook();
  if (!nb) {
    vscode.window.showWarningMessage("Open a .bbook notebook first.");
    return;
  }
  if (nb.isDirty) await nb.save();
  const nbPath = nb.uri.fsPath;
  const bin = resolveBloodBookBinary(nbPath);
  const defaultOut = nbPath.replace(/\.bbook$/i, "") + `.${fmt}`;
  const outUri = await vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.file(defaultOut),
    saveLabel: `Export .${fmt}`,
  });
  if (!outUri) return;

  await new Promise<void>((resolve) => {
    const proc = spawn(bin, ["export", nbPath, "--to", fmt, "-o", outUri.fsPath], {
      cwd: path.dirname(nbPath),
    });
    let stderr = "";
    let settled = false;
    const finish = (ok: boolean, msg: string): void => {
      if (settled) return;
      settled = true;
      if (ok) {
        vscode.window.showInformationMessage(msg);
      } else {
        vscode.window.showErrorMessage(msg);
      }
      resolve();
    };
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("error", (err) => finish(false, `Export failed (${bin}): ${err.message}`));
    proc.on("close", (code) => {
      if (code === 0) {
        finish(true, `Exported ${path.basename(outUri.fsPath)}`);
      } else {
        finish(false, `Export failed: ${stderr.trim() || `exit ${code}`}`);
      }
    });
  });
}

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.workspace.registerNotebookSerializer("blood-book", new BloodBookSerializer(), {
      transientOutputs: false,
      transientCellMetadata: {},
    }),
  );

  const controller = new BloodBookController();
  context.subscriptions.push(controller);

  context.subscriptions.push(
    vscode.commands.registerCommand("bloodBook.newNotebook", async () => {
      const folder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.env.HOME ?? ".";
      const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(path.join(folder, "untitled.bbook")),
        filters: { "Blood-Book": ["bbook"] },
        saveLabel: "Create Blood-Book",
      });
      if (!uri) return;
      const title = path.basename(uri.fsPath, ".bbook");
      const content = JSON.stringify(makeStarterNotebookJson(title), null, 2) + "\n";
      fs.writeFileSync(uri.fsPath, content, "utf8");
      const doc = await vscode.workspace.openNotebookDocument(uri);
      await vscode.window.showNotebookDocument(doc);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("bloodBook.toggleRelease", async () => {
      const nb = activeBloodNotebook();
      if (!nb) return;
      const next = !Boolean((nb.metadata as { release?: boolean } | undefined)?.release);
      const edit = new vscode.WorkspaceEdit();
      edit.set(nb.uri, [vscode.NotebookEdit.updateNotebookMetadata({ ...nb.metadata, release: next })]);
      await vscode.workspace.applyEdit(edit);
      vscode.window.showInformationMessage(`Blood-Book mode: ${next ? "release native (AVX2/FMA)" : "dev (fast compile)"}`);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("bloodBook.exportMd", () => exportActive("md")),
    vscode.commands.registerCommand("bloodBook.exportHtml", () => exportActive("html")),
    vscode.commands.registerCommand("bloodBook.exportBlood", () => exportActive("blood")),
    vscode.commands.registerCommand("bloodBook.openWebUi", async () => {
      const nb = activeBloodNotebook();
      if (!nb) return;
      if (nb.isDirty) await nb.save();
      const bin = resolveBloodBookBinary(nb.uri.fsPath);
      const term = vscode.window.createTerminal("Blood-Book UI");
      term.show();
      term.sendText(`"${bin}" serve "${nb.uri.fsPath}" --port 8888`);
    }),
  );
}

export function deactivate(): void {}
