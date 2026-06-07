import React, { useState, useEffect } from "react";
import { 
  X, 
  Save, 
  ArrowLeft, 
  CheckCircle, 
  Code, 
  Plus, 
  Trash2, 
  Play, 
  BookOpen, 
  Sparkles,
  Zap,
  Maximize2,
  Minimize2
} from "lucide-react";
import { Topic, CodeSnippet, RevisionStatus, Workspace } from "../types";

interface FullPageFocusViewProps {
  topic: Topic | null;
  workspaces: Workspace[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (topicData: any) => Promise<void>;
  onUpdateTopicDirect: (id: string, updates: Partial<Topic>) => Promise<void>;
}

export default function FullPageFocusView({
  topic,
  workspaces,
  isOpen,
  onClose,
  onSave,
  onUpdateTopicDirect
}: FullPageFocusViewProps) {
  // Sync state with incoming topic
  const [title, setTitle] = useState(topic?.title || "");
  const [notes, setNotes] = useState(topic?.richNotes || "");
  const [revisionStatus, setRevisionStatus] = useState<RevisionStatus>(topic?.revisionStatus || "NOT_STARTED");
  const [codeSnippets, setCodeSnippets] = useState<CodeSnippet[]>(topic?.codeSnippets || []);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "changed" | "saving" | "synced">("synced");
  const [workspaceName, setWorkspaceName] = useState("");
  const [isPreviewActive, setIsPreviewActive] = useState(false);

  // New Code Snippet states
  const [newLanguage, setNewLanguage] = useState("javascript");
  const [newCaption, setNewCaption] = useState("");
  const [newCode, setNewCode] = useState("");
  const [isAddingSnippet, setIsAddingSnippet] = useState(false);
  const [customLanguage, setCustomLanguage] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    if (!topic) return;
    setTitle(topic.title);
    setNotes(topic.richNotes);
    setRevisionStatus(topic.revisionStatus);
    setCodeSnippets(topic.codeSnippets || []);
    setSaveStatus("synced");

    const ws = workspaces.find((w) => w.id === topic.workspaceId);
    setWorkspaceName(ws ? ws.name : "Personal Space");
  }, [topic, workspaces]);

  // Hook up global ESC and shortcut handlers 
  useEffect(() => {
    if (!isOpen || !topic) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape key to close Focus view
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      
      // Ctrl + S (or Cmd + S) to save
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleManualSave();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, topic, title, notes, revisionStatus, codeSnippets]);

  if (!isOpen || !topic) return null;

  // Mark status as changed when typing
  const handleNotesChange = (val: string) => {
    setNotes(val);
    setSaveStatus("changed");
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    setSaveStatus("changed");
  };

  const handleStatusChangeInFocus = async (newStatus: RevisionStatus) => {
    setRevisionStatus(newStatus);
    setSaveStatus("changed");
    // Direct trigger for immediate status updates
    try {
      await onUpdateTopicDirect(topic.id, { revisionStatus: newStatus });
      setSaveStatus("synced");
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddSnippet = () => {
    if (!newCode.trim()) return;
    const finalLanguage = newLanguage === "other" ? (customLanguage.trim() || "other") : newLanguage;
    const added: CodeSnippet = {
      id: "snippet_" + Date.now(),
      code: newCode,
      language: finalLanguage,
      caption: newCaption || "Example Snip"
    };
    setCodeSnippets([...codeSnippets, added]);
    setNewCode("");
    setNewCaption("");
    setCustomLanguage("");
    setNewLanguage("javascript");
    setIsAddingSnippet(false);
    setSaveStatus("changed");
  };

  const handleDeleteSnippet = (snippetId: string) => {
    setCodeSnippets(codeSnippets.filter((cs) => cs.id !== snippetId));
    setSaveStatus("changed");
  };

  const handleManualSave = async () => {
    setIsSaving(true);
    setSaveStatus("saving");
    try {
      const updatedTopicData = {
        title: title.trim(),
        workspaceId: topic.workspaceId,
        isPinned: topic.isPinned,
        tags: topic.tags,
        revisionStatus: revisionStatus,
        richNotes: notes,
        codeSnippets: codeSnippets
      };
      await onSave(updatedTopicData);
      setSaveStatus("synced");
    } catch (err) {
      console.error(err);
      setSaveStatus("changed");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-50 dark:bg-[#090C15] text-slate-900 dark:text-[#F3F4F6] z-50 flex flex-col transition-all duration-300 overflow-hidden font-sans">
      
      {/* Distraction Free Top Bar */}
      <header className="h-16 border-b border-slate-200/60 dark:border-slate-800/50 bg-white dark:bg-[#111625] px-6 flex items-center justify-between gap-4 flex-shrink-0">
        
        {/* Leaving Action */}
        <div className="flex items-center gap-3">
          <button 
            onClick={onClose}
            className="p-2 -ml-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white transition-all flex items-center gap-2 cursor-pointer"
            title="Exit distraction free mode (Esc)"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline text-xs font-semibold">Exit Focus View</span>
          </button>
          
          <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          {/* Context Badge */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/72 border border-indigo-100 dark:border-indigo-900/40 text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider">
            <Zap className="w-3 h-3" /> {workspaceName}
          </span>
        </div>

        {/* Sync / Saving feedback bar */}
        <div className="flex items-center gap-3">
          
          {saveStatus === "synced" && (
            <span className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold px-2 py-1 bg-emerald-50 dark:bg-emerald-950/20 rounded-lg border border-emerald-100 dark:border-emerald-900/30">
              <CheckCircle className="w-3.5 h-3.5" /> All synced
            </span>
          )}
          {saveStatus === "changed" && (
            <span className="text-xs text-amber-600 dark:text-amber-400 font-bold px-2 py-1 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-100 dark:border-amber-900/20 shrink-0">
              Modified &bull; Ctrl+S to save
            </span>
          )}
          {saveStatus === "saving" && (
            <span className="text-xs text-slate-400 dark:text-slate-500 animate-pulse font-semibold">
              Saving to Vault...
            </span>
          )}

          {/* Revision Dropdown inside menu */}
          <select
            value={revisionStatus}
            onChange={(e) => handleStatusChangeInFocus(e.target.value as RevisionStatus)}
            className="text-xs font-bold px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900/80 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="NOT_STARTED">⚪ Not Started</option>
            <option value="IN_PROGRESS">🟡 Study Active</option>
            <option value="MASTERED">🟢 Mastered</option>
          </select>

          {/* Save trigger button */}
          <button
            onClick={handleManualSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-600/10 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </header>

      {/* Main Focus Content Frame */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Notes Writing Area (Spacious & Clean) */}
        <div className="flex-1 flex flex-col group border-r border-slate-200/60 dark:border-slate-800/50 bg-white dark:bg-[#0B0F19]">
          <div className="p-4 bg-slate-50 dark:bg-[#0E1321] border-b border-slate-200/60 dark:border-slate-800/50 flex items-center justify-between">
            <div className="flex-1 pr-4">
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Topic Title..."
                className="w-full bg-transparent border-none text-lg sm:text-xl font-bold text-slate-900 dark:text-white focus:outline-none placeholder-slate-400 dark:placeholder-slate-600"
              />
            </div>
            {/* View Swapper */}
            <button
              onClick={() => setIsPreviewActive(!isPreviewActive)}
              className="text-xs px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg font-bold select-none transition cursor-pointer"
            >
              {isPreviewActive ? "Markdown Editor" : "Preview Notes"}
            </button>
          </div>

          {!isPreviewActive ? (
            <div className="flex-1 flex flex-col p-6 sm:p-8 space-y-4">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">
                Study Journal Markdown Space &bull; Scroll to enter multi-line text
              </span>
              <textarea
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="Type your structured notes, markdown guides or formulas here..."
                className="w-full flex-1 bg-transparent resize-none border-none outline-none text-slate-800 dark:text-slate-100 font-sans text-sm md:text-md leading-relaxed placeholder-slate-400 dark:placeholder-slate-600 focus:ring-0"
              />
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-4 bg-slate-50/50 dark:bg-slate-950/20">
              <span className="text-[10px] font-bold text-indigo-600 dark:text-[#A5B4FC] uppercase tracking-widest block">
                Reading View
              </span>
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <h1 className="text-slate-900 dark:text-white text-3xl font-extrabold pb-2 border-b border-slate-200 dark:border-slate-800">
                  {title || "Untitled Topic"}
                </h1>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {notes.trim() || <span className="text-slate-400 dark:text-slate-505 italic">No notes created yet.</span>}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Collapsible Panel: Interactive Code Snippets */}
        <div className="w-80 md:w-96 bg-slate-50 dark:bg-[#0E1321] flex flex-col flex-shrink-0 overflow-y-auto border-l border-slate-200/60 dark:border-slate-800/50 p-5 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
              <Code className="w-4 h-4 text-indigo-500 dark:text-indigo-400" /> Focus Code Snippets
            </h3>
            <button
              onClick={() => setIsAddingSnippet(!isAddingSnippet)}
              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-white transition cursor-pointer"
            >
              {isAddingSnippet ? "Cancel" : "Add Snip"}
            </button>
          </div>

          {/* Interactive Snippet Form */}
          {isAddingSnippet && (
            <div className="bg-white dark:bg-[#121A2E] border border-slate-200 dark:border-slate-700/60 p-4 rounded-xl space-y-3 animate-fade-in shadow-xs">
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                  Snippet Caption / File Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. index.ts"
                  value={newCaption}
                  onChange={(e) => setNewCaption(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#090C15] border border-slate-200 dark:border-slate-700 text-xs rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                  Programming Language
                </label>
                <select
                  value={newLanguage}
                  onChange={(e) => setNewLanguage(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#090C15] border border-slate-200 dark:border-slate-700 text-xs rounded-lg text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="javascript">JavaScript / TS</option>
                  <option value="python">Python</option>
                  <option value="cpp">C++</option>
                  <option value="html">HTML5</option>
                  <option value="css">CSS3/Tailwind</option>
                  <option value="sql">SQL Query</option>
                  <option value="rust">Rust</option>
                  <option value="bash">Shell Scripts</option>
                  <option value="other">Other / Plain Text</option>
                </select>

                {newLanguage === "other" && (
                  <div className="mt-2 text-left animate-fade-in">
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400 mb-1">
                      Specify Other Language
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Go, Ruby, Swift..."
                      value={customLanguage}
                      onChange={(e) => setCustomLanguage(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-[#090C15] border border-slate-200 dark:border-slate-700 text-xs rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 animate-pulse"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                  Source Code
                </label>
                <textarea
                  placeholder="Paste or write code segment here..."
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  rows={6}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#090C15] border border-slate-250 dark:border-slate-700 text-xs rounded-lg text-emerald-600 dark:text-emerald-450 font-mono focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <button
                type="button"
                onClick={handleAddSnippet}
                className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition cursor-pointer"
              >
                Insert Snippet
              </button>
            </div>
          )}

          {/* Snippets Scroll */}
          <div className="flex-1 space-y-4">
            {codeSnippets.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl px-4">
                <p className="text-xs text-slate-400 dark:text-slate-500 italic">No code snapshots declared for this topic.</p>
                <button
                  type="button"
                  onClick={() => setIsAddingSnippet(true)}
                  className="mt-3 text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer"
                >
                  Create Your First Snippet
                </button>
              </div>
            ) : (
              codeSnippets.map((cs) => (
                <div 
                  key={cs.id}
                  className="bg-white dark:bg-[#0A0D18] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs"
                >
                  <div className="bg-slate-50 dark:bg-[#111728] px-3.5 py-1.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-bold font-mono">
                    <span className="truncate max-w-[150px]">
                      {cs.language.toUpperCase()} &bull; {cs.caption}
                    </span>
                    {deleteConfirmId === cs.id ? (
                      <div className="flex items-center gap-1.5 animate-pulse text-amber-500 font-sans">
                        <span>Remove?</span>
                        <button
                          onClick={() => {
                            handleDeleteSnippet(cs.id);
                            setDeleteConfirmId(null);
                          }}
                          className="px-1.5 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[9px] cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(null)}
                          className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded text-[9px] cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirmId(cs.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 dark:hover:text-rose-450 transition cursor-pointer"
                        title="Delete code chunk"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <pre className="p-3 overflow-x-auto bg-slate-950 dark:bg-[#05070E] text-emerald-400 font-mono text-xs max-h-56 rounded-b-xl text-left">
                    <code>{cs.code}</code>
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Keyboard Helper Footer */}
      <footer className="h-8 bg-white dark:bg-[#090C15] border-t border-slate-200 dark:border-slate-800/80 px-6 flex items-center justify-between text-[10px] text-slate-500 font-semibold transition-colors">
        <span>Press <kbd className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-slate-600 dark:text-slate-300">Esc</kbd> anytime to save and return safely</span>
        <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
          <Sparkles className="w-3 h-3 text-indigo-500 dark:text-indigo-400" /> Auto-save active
        </span>
      </footer>
    </div>
  );
}
