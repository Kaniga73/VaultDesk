import React, { useState, useEffect } from "react";
import { 
  X, 
  Plus, 
  Trash2, 
  Code, 
  BookOpen
} from "lucide-react";
import { Topic, CodeSnippet, RevisionStatus } from "../types";
import { FILE_LANGUAGES } from "../utils";

interface TopicEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  topic?: Topic | null; // If present, we are editing. Otherwise, creating.
  currentWorkspaceId: string;
  workspaces: Array<{ id: string; name: string }>;
  onSave: (topicData: any) => Promise<void>;
  onCreateWorkspace?: (name: string, color: string, icon: string) => Promise<any>;
}

export default function TopicEditorModal({
  isOpen,
  onClose,
  topic,
  currentWorkspaceId,
  workspaces,
  onSave,
  onCreateWorkspace,
}: TopicEditorModalProps) {
  const [title, setTitle] = useState("");
  const [targetWorkspaceId, setTargetWorkspaceId] = useState("");
  const [revisionStatus, setRevisionStatus] = useState<RevisionStatus>("NOT_STARTED");
  const [richNotes, setRichNotes] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [codeSnippets, setCodeSnippets] = useState<CodeSnippet[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Inline Workspace creation states
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [newWorkspaceColor, setNewWorkspaceColor] = useState("#6366F1");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleInlineCreateWorkspace = async () => {
    if (!newWorkspaceName.trim() || !onCreateWorkspace) return;
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const created = await onCreateWorkspace(newWorkspaceName.trim(), newWorkspaceColor, "folder");
      if (created && created.id) {
        setTargetWorkspaceId(created.id);
        setIsCreatingWorkspace(false);
        setNewWorkspaceName("");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create inline workspace.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (topic) {
      setTitle(topic.title);
      setTargetWorkspaceId(topic.workspaceId);
      setRevisionStatus(topic.revisionStatus);
      setRichNotes(topic.richNotes);
      setTags(topic.tags || []);
      setCodeSnippets(topic.codeSnippets || []);
      setTagInput("");
    } else {
      setTitle("");
      // Default to the user's currently active workspace in the view (if it's a real workspace ID)
      const defaultWS = workspaces.some(w => w.id === currentWorkspaceId) 
        ? currentWorkspaceId 
        : (workspaces[0]?.id || "");
      setTargetWorkspaceId(defaultWS);
      setRevisionStatus("NOT_STARTED");
      setRichNotes("");
      setTags([]);
      setCodeSnippets([]);
      setTagInput("");
    }
    setErrorMsg(null);
  }, [topic, isOpen, currentWorkspaceId, workspaces]);

  if (!isOpen) return null;

  const handleAddTag = () => {
    if (!tagInput.trim()) return;
    const cleanTag = tagInput.trim().toLowerCase().replace("#", "");
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
    }
    setTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleAddSnippet = () => {
    const newSnippet: CodeSnippet = {
      id: crypto.randomUUID(),
      code: "",
      language: "javascript",
      caption: "",
    };
    setCodeSnippets([...codeSnippets, newSnippet]);
  };

  const handleUpdateSnippet = (id: string, key: keyof CodeSnippet, val: string) => {
    setCodeSnippets(
      codeSnippets.map((cs) => {
        if (cs.id === id) {
          return { ...cs, [key]: val };
        }
        return cs;
      })
    );
  };

  const handleRemoveSnippet = (id: string) => {
    setCodeSnippets(codeSnippets.filter((cs) => cs.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Topic title is required.");
      return;
    }
    if (!targetWorkspaceId) {
      setErrorMsg("Please select a target workspace for this topic.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const payload = {
        title: title.trim(),
        workspaceId: targetWorkspaceId,
        revisionStatus,
        richNotes,
        tags,
        codeSnippets,
      };
      await onSave(payload);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save topic session.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs select-none">
      <div 
        className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] flex flex-col transition-colors duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">
              {topic ? "Edit Study Topic" : "Create New Study Topic"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 text-xs rounded-xl font-medium border border-rose-200 dark:border-rose-900/50">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Scrollable Form body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-5 pr-2">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Topic Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Balanced Binary Search Trees"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-950 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Target Workspace select */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Workspace Destination
                </label>
                {onCreateWorkspace && (
                  <button
                    type="button"
                    onClick={() => setIsCreatingWorkspace(!isCreatingWorkspace)}
                    className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Create Workspace
                  </button>
                )}
              </div>

              {isCreatingWorkspace && onCreateWorkspace && (
                <div className="mb-3 p-3 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 animate-fade-in text-left">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                      New Workspace Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Artificial Intelligence"
                      value={newWorkspaceName}
                      onChange={(e) => setNewWorkspaceName(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                        Workspace Color
                      </span>
                      <div className="flex gap-1.5">
                        {["#6366F1", "#EC4899", "#10B981", "#F59E0B", "#EF4444"].map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setNewWorkspaceColor(col)}
                            style={{ backgroundColor: col }}
                            className={`w-4 h-4 rounded-full border border-transparent transition-all cursor-pointer ${
                              newWorkspaceColor === col ? "ring-2 ring-indigo-500 scale-115" : "opacity-75 hover:opacity-100"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingWorkspace(false);
                          setNewWorkspaceName("");
                        }}
                        className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 rounded-md hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleInlineCreateWorkspace}
                        disabled={!newWorkspaceName.trim()}
                        className="px-2.5 py-1 bg-indigo-600 text-white text-[10px] font-bold rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <select
                required
                value={targetWorkspaceId}
                onChange={(e) => setTargetWorkspaceId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-950 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="" disabled>Select a Workspace...</option>
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Revision status switch */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Revision Status
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-50 dark:bg-slate-950/50 rounded-lg border border-slate-200/60 dark:border-slate-800">
                {(["NOT_STARTED", "IN_PROGRESS", "MASTERED"] as RevisionStatus[]).map((status) => {
                  const isActive = revisionStatus === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setRevisionStatus(status)}
                      className={`py-1.5 text-[10px] font-bold rounded-md transition ${
                        isActive
                          ? "bg-indigo-600 text-white shadow"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                      }`}
                    >
                      {status === "NOT_STARTED" && "Not Started"}
                      {status === "IN_PROGRESS" && "In Progress"}
                      {status === "MASTERED" && "Mastered"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tags Input */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Topic Tags (e.g. recursion, arrays)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter tag name..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-950 dark:text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition"
                >
                  Add
                </button>
              </div>

              {/* Tag Badges list */}
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/60 rounded-md"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-200"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* study rich text notes */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Study Notes & Explanations
              </label>
              <span className="text-[10px] text-slate-400">Plaintext with simple spacing</span>
            </div>
            <textarea
              rows={5}
              placeholder="Structure your thoughts here. Detail core mechanics, runtimes (e.g., O(log N)), edge cases, and personal insights..."
              value={richNotes}
              onChange={(e) => setRichNotes(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-950 dark:text-white font-sans focus:outline-none focus:border-indigo-500 leading-relaxed placeholder-slate-400"
            />
          </div>

          {/* code snippets list */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-4">
              <div className="flex items-center gap-1.5">
                <Code className="w-4 h-4 text-indigo-500" />
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Code Snippets & Examples ({codeSnippets.length})
                </h4>
              </div>
              <button
                type="button"
                onClick={handleAddSnippet}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Snippet
              </button>
            </div>

            <div className="space-y-4">
              {codeSnippets.map((cs, idx) => (
                <div
                  key={cs.id}
                  className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/85 dark:border-slate-800 relative space-y-3"
                >
                  <div className="flex items-center gap-3">
                    {/* Index */}
                    <span className="text-[10px] font-bold text-slate-400 w-5">
                      #{idx + 1}
                    </span>

                    {/* Language pick */}
                    <div className="w-36">
                      <select
                        value={FILE_LANGUAGES.includes(cs.language) ? cs.language : "other"}
                        onChange={(e) => handleUpdateSnippet(cs.id, "language", e.target.value)}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-[11px] text-slate-950 dark:text-white focus:outline-none"
                      >
                        {FILE_LANGUAGES.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Show custom manual language input if "other" (or anything not in pre-defined list) is chosen */}
                    {(!FILE_LANGUAGES.includes(cs.language) || cs.language === "other") && (
                      <input
                        type="text"
                        placeholder="Type Lang"
                        value={cs.language === "other" ? "" : cs.language}
                        onChange={(e) => handleUpdateSnippet(cs.id, "language", e.target.value || "other")}
                        className="w-24 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-[11px] text-indigo-600 dark:text-indigo-400 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    )}

                    {/* Caption description */}
                    <input
                      type="text"
                      placeholder="Snippet Caption (e.g. Iterative Approach)"
                      value={cs.caption}
                      onChange={(e) => handleUpdateSnippet(cs.id, "caption", e.target.value)}
                      className="flex-1 px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-[11px] text-slate-950 dark:text-white focus:outline-none"
                    />

                    {/* Remove snippet button */}
                    {deleteConfirmId === cs.id ? (
                      <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/20 px-1.5 py-0.5 border border-rose-100 dark:border-rose-900/40 rounded-md text-[10px] text-rose-600 animate-pulse font-sans shrink-0">
                        <span>Remove?</span>
                        <button
                          type="button"
                          onClick={() => {
                            handleRemoveSnippet(cs.id);
                            setDeleteConfirmId(null);
                          }}
                          className="px-1.5 py-0.5 bg-rose-600 text-white font-bold rounded-md hover:bg-rose-700 transition cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(null)}
                          className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-350 font-bold rounded-md hover:bg-slate-300 transition cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(cs.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition shadow-xs cursor-pointer"
                        title="Delete Snippet"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Code Editor */}
                  <textarea
                    rows={4}
                    placeholder={`// Write or paste your ${cs.language} code here...`}
                    value={cs.code}
                    onChange={(e) => handleUpdateSnippet(cs.id, "code", e.target.value)}
                    className="w-full p-2.5 bg-zinc-950 text-emerald-400 text-[11px] font-mono rounded-lg border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-normal"
                  />
                </div>
              ))}

              {codeSnippets.length === 0 && (
                <div className="text-center p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-slate-400 text-[11px]">
                  No code snippets added for this topic. Click "Add Snippet" above to add interactive code blocks!
                </div>
              )}
            </div>
          </div>

          {/* Spacer */}
          <div className="h-6" />
        </form>

        {/* Footer actions */}
        <div className="flex gap-2 justify-end border-t border-slate-100 dark:border-slate-800 pt-4 bg-white dark:bg-slate-900 z-10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md transition disabled:opacity-50 flex items-center gap-1.5"
          >
            {isLoading ? "Saving..." : "Save Topic"}
          </button>
        </div>
      </div>
    </div>
  );
}
