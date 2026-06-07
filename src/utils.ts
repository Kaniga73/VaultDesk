/**
 * Helper utilities for VaultDesk
 */

import {
  Folder,
  BookOpen,
  Terminal,
  Brain,
  Database,
  Cpu,
  Code,
  Flame,
  CheckCircle2,
  ListTodo,
  TrendingUp,
  Compass,
  FileCode,
  Layers,
} from "lucide-react";

// Supported Lucide Icons for Workspaces
export const WORKSPACE_ICONS = {
  Folder,
  BookOpen,
  Terminal,
  Brain,
  Database,
  Cpu,
  Code,
  Flame,
  CheckCircle2,
  ListTodo,
  TrendingUp,
  Compass,
  FileCode,
  Layers,
};

export type WorkspaceIconName = keyof typeof WORKSPACE_ICONS;

// Preset Color Maps for Workspaces
export const WORKSPACE_COLORS = {
  indigo: {
    bg: "bg-indigo-50 dark:bg-indigo-950/40",
    border: "border-indigo-100 dark:border-indigo-900/60",
    text: "text-indigo-600 dark:text-indigo-400",
    banner: "bg-indigo-500",
    bullet: "bg-indigo-500",
    badge: "bg-indigo-100 dark:bg-indigo-900/55 text-indigo-700 dark:text-indigo-300",
    button: "bg-indigo-600 hover:bg-indigo-700 text-white",
  },
  emerald: {
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    border: "border-emerald-100 dark:border-emerald-900/60",
    text: "text-emerald-600 dark:text-emerald-400",
    banner: "bg-emerald-500",
    bullet: "bg-emerald-500",
    badge: "bg-emerald-100 dark:bg-emerald-900/55 text-emerald-700 dark:text-emerald-300",
    button: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
  sky: {
    bg: "bg-sky-50 dark:bg-sky-950/40",
    border: "border-sky-100 dark:border-sky-900/60",
    text: "text-sky-600 dark:text-sky-400",
    banner: "bg-sky-500",
    bullet: "bg-sky-500",
    badge: "bg-sky-100 dark:bg-sky-900/55 text-sky-700 dark:text-sky-300",
    button: "bg-sky-600 hover:bg-sky-700 text-white",
  },
  amber: {
    bg: "bg-amber-50 dark:bg-amber-950/40",
    border: "border-amber-100 dark:border-amber-900/60",
    text: "text-amber-600 dark:text-amber-400",
    banner: "bg-amber-500",
    bullet: "bg-amber-500",
    badge: "bg-amber-100 dark:bg-amber-900/55 text-amber-700 dark:text-amber-300",
    button: "bg-amber-600 hover:bg-amber-700 text-white",
  },
  rose: {
    bg: "bg-rose-50 dark:bg-rose-950/40",
    border: "border-rose-100 dark:border-rose-900/60",
    text: "text-rose-600 dark:text-rose-400",
    banner: "bg-rose-500",
    bullet: "bg-rose-500",
    badge: "bg-rose-100 dark:bg-rose-900/55 text-rose-700 dark:text-rose-300",
    button: "bg-rose-600 hover:bg-rose-700 text-white",
  },
  purple: {
    bg: "bg-purple-50 dark:bg-purple-950/40",
    border: "border-purple-100 dark:border-purple-900/60",
    text: "text-purple-600 dark:text-purple-400",
    banner: "bg-purple-500",
    bullet: "bg-purple-500",
    badge: "bg-purple-100 dark:bg-purple-900/55 text-purple-700 dark:text-purple-300",
    button: "bg-purple-600 hover:bg-purple-700 text-white",
  },
  slate: {
    bg: "bg-slate-50 dark:bg-slate-900/40",
    border: "border-slate-100 dark:border-slate-800/65",
    text: "text-slate-600 dark:text-slate-400",
    banner: "bg-slate-500",
    bullet: "bg-slate-500",
    badge: "bg-slate-100 dark:bg-slate-800/65 text-slate-700 dark:text-slate-300",
    button: "bg-slate-600 hover:bg-slate-700 text-white",
  },
};

export type WorkspaceColorName = keyof typeof WORKSPACE_COLORS;

// Predefined programming language highlights for snippets
export const FILE_LANGUAGES = [
  "javascript",
  "typescript",
  "html",
  "css",
  "python",
  "java",
  "cpp",
  "csharp",
  "rust",
  "go",
  "sql",
  "bash",
  "other",
];

// Human labels for revision status
export const REVISION_STATUS_LABELS = {
  NOT_STARTED: {
    label: "Not Started",
    color: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
    bullet: "bg-slate-400",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/60",
    bullet: "bg-amber-500",
  },
  MASTERED: {
    label: "Mastered",
    color: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60",
    bullet: "bg-emerald-500",
  },
};

/**
 * Safely copies text to the clipboard and gives user-friendly alerts.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator?.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback
    }
  }
  // Fallback copy
  try {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand("copy");
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    console.error("Clipboard copy fallback crashed", err);
    return false;
  }
}

/**
 * Triggers printing of the current topic to save/export it as PDF.
 * We can load a neat modal window dedicated back-to-basics for standard CSS-friendly browser printing.
 */
export function printTopic(topicTitle: string, workspaceName: string, notes: string, snippets: any[], tags: string[]) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow popups to export the topic as a print layout!");
    return;
  }

  const tagsString = tags.map(tag => `#${tag}`).join(" ");
  const snippetsHtml = snippets.map(snippet => `
    <div class="snippet-block" style="margin-top: 20px; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; page-break-inside: avoid;">
      <div class="snippet-header" style="background: #f8fafc; padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-size: 13px; font-weight: bold; color: #475569;">
        ${snippet.language.toUpperCase()} ${snippet.caption ? `- ${snippet.caption}` : ''}
      </div>
      <pre style="margin: 0; padding: 12px; overflow: auto; background: #fafafa; font-family: 'Courier New', Courier, monospace; font-size: 12px; line-height: 1.5; color: #1e293b; text-align: left; white-space: pre-wrap; word-break: break-all;"><code>${escapeHtml(snippet.code)}</code></pre>
    </div>
  `).join("");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${workspaceName} - ${topicTitle} (VaultDesk)</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          line-height: 1.6;
          color: #334155;
          max-width: 800px;
          margin: 40px auto;
          padding: 0 20px;
        }
        h1 {
          font-size: 28px;
          color: #1e293b;
          margin-bottom: 5px;
          border-bottom: 2px solid #e2e8f0;
          padding-bottom: 10px;
        }
        .meta {
          font-size: 14px;
          color: #64748b;
          margin-bottom: 25px;
        }
        .notes-section {
          white-space: pre-wrap;
          font-size: 15px;
          margin-bottom: 30px;
        }
        .tags {
          color: #4f46e5;
          font-weight: 500;
          margin-bottom: 20px;
        }
        @media print {
          body { margin: 20px; font-size: 12pt; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="no-print" style="background: #ecfdf5; border: 1px solid #10b981; padding: 12px; border-radius: 6px; margin-bottom: 25px; display: flex; justify-content: space-between; align-items: center;">
        <span style="color: #065f46; font-weight: 500;">Ready to Export: print this tab and select "Save as PDF" as your destination printer.</span>
        <button onclick="window.print()" style="background: #10b981; color: white; border: none; padding: 6px 12px; border-radius: 4px; font-weight: bold; cursor: pointer;">Print / Save as PDF</button>
      </div>
      <h1>${topicTitle}</h1>
      <div class="meta">
        <strong>Workspace:</strong> ${workspaceName} &nbsp;|&nbsp; 
        <strong>Export Date:</strong> ${new Date().toLocaleDateString()}
      </div>
      ${tags.length > 0 ? `<div class="tags"><strong>Tags:</strong> ${tagsString}</div>` : ""}
      <div class="notes-section">
        <h3>Study Notes</h3>
        <p style="white-space: pre-wrap; color: #1e293b;">${notes || "No study notes written yet."}</p>
      </div>
      ${snippets.length > 0 ? `<h3>Code Snippets</h3>${snippetsHtml}` : ""}
      <footer style="margin-top: 50px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px;">
        Generated by VaultDesk — Your distraction-free Student Knowledge Vault.
      </footer>
    </body>
    </html>
  `);
  printWindow.document.close();
}

function escapeHtml(text: string): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
