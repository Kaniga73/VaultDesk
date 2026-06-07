import React, { useState } from "react";
import { 
  Search, 
  Trash2, 
  Edit3, 
  Pin, 
  ChevronRight, 
  ChevronDown, 
  Copy, 
  Check, 
  Download, 
  BookOpen, 
  Plus, 
  HelpCircle, 
  Calendar,
  Grid,
  Sparkles,
  Award,
  BookMarked,
  Maximize2
} from "lucide-react";
import { Topic, Workspace, RevisionStatus } from "../types";
import { REVISION_STATUS_LABELS, copyToClipboard, printTopic } from "../utils";

interface TopicMainContainerProps {
  topics: Topic[];
  workspaces: Workspace[];
  selectedWorkspaceId: string | 'all' | 'recent' | 'pinned';
  onSelectWorkspace: (id: any) => void;
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onUpdateTopic: (id: string, updates: Partial<Topic>) => Promise<void>;
  onDeleteTopic: (id: string) => Promise<void>;
  onTriggerNewTopic: () => void;
  onTriggerEditTopic: (topic: Topic) => void;
  onTriggerFocusTopic: (topic: Topic) => void;
}

export default function TopicMainContainer({
  topics,
  workspaces,
  selectedWorkspaceId,
  onSelectWorkspace,
  selectedTag,
  onSelectTag,
  searchQuery,
  onSearchQueryChange,
  onUpdateTopic,
  onDeleteTopic,
  onTriggerNewTopic,
  onTriggerEditTopic,
  onTriggerFocusTopic,
}: TopicMainContainerProps) {
  // Local state to keep track of which topic cards are expanded
  const [expandedTopicIds, setExpandedTopicIds] = useState<Record<string, boolean>>({});
  const [copiedSnippetId, setCopiedSnippetId] = useState<string | null>(null);
  const [confirmDeleteTopicId, setConfirmDeleteTopicId] = useState<string | null>(null);

  const toggleExpand = (topicId: string, isNowExpanded?: boolean) => {
    setExpandedTopicIds((prev) => {
      const nextVal = isNowExpanded !== undefined ? isNowExpanded : !prev[topicId];
      
      // If expanding, notify the API that we visited this topic (to update "Recently Studied" timestamp)
      if (nextVal) {
        fetch(`/api/topics/${topicId}/visit`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${localStorage.getItem("vaultdesk_token") || ""}`,
          }
        }).catch(err => console.warn("Failed tracking topic visit:", err));
      }

      return {
        ...prev,
        [topicId]: nextVal,
      };
    });
  };

  const handleCopyCode = async (snippetId: string, code: string) => {
    const success = await copyToClipboard(code);
    if (success) {
      setCopiedSnippetId(snippetId);
      setTimeout(() => setCopiedSnippetId(null), 1800);
    }
  };

  const activeWorkspace = workspaces.find((w) => w.id === selectedWorkspaceId);

  // Filter topics based on search, active workspace, active tag etc.
  const filteredTopics = topics.filter((topic) => {
    // 1. Search Query filtration
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      const matchTitle = topic.title.toLowerCase().includes(query);
      const matchNotes = topic.richNotes.toLowerCase().includes(query);
      const matchTags = topic.tags.some((t) => t.toLowerCase().includes(query));
      const matchCode = topic.codeSnippets.some(
        (cs) => cs.code.toLowerCase().includes(query) || cs.caption.toLowerCase().includes(query)
      );
      if (!matchTitle && !matchNotes && !matchTags && !matchCode) {
        return false;
      }
    }

    // 2. Tab Filter / Workspace selection filtration
    if (selectedWorkspaceId === "pinned") {
      if (!topic.isPinned) return false;
    } else if (selectedWorkspaceId === "recent") {
      if (!topic.lastVisitedAt) return false;
    } else if (selectedWorkspaceId !== "all") {
      if (topic.workspaceId !== selectedWorkspaceId) return false;
    }

    // 3. Tag filtration
    if (selectedTag) {
      if (!topic.tags.includes(selectedTag)) return false;
    }

    return true;
  });

  // Sort logic
  const sortedTopics = [...filteredTopics].sort((a, b) => {
    // Keep pins at the very top of lists
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;

    // Default newest first or recently checked first
    if (selectedWorkspaceId === "recent") {
      return new Date(b.lastVisitedAt || 0).getTime() - new Date(a.lastVisitedAt || 0).getTime();
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Calculate stats for the currently selected filter/workspace
  const totalInFilter = sortedTopics.length;
  const masteredInFilter = sortedTopics.filter((t) => t.revisionStatus === "MASTERED").length;
  const inProgressInFilter = sortedTopics.filter((t) => t.revisionStatus === "IN_PROGRESS").length;
  const masteryPercentage = totalInFilter > 0 ? Math.round((masteredInFilter / totalInFilter) * 100) : 0;

  const handleStatusChange = async (topicId: string, newStatus: RevisionStatus) => {
    try {
      await onUpdateTopic(topicId, { revisionStatus: newStatus });
    } catch (err) {
      console.error(err);
    }
  };

  const handleTogglePin = async (topic: Topic) => {
    try {
      await onUpdateTopic(topic.id, { isPinned: !topic.isPinned });
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportPDF = (topic: Topic) => {
    const wsName = workspaces.find((w) => w.id === topic.workspaceId)?.name || "General Workspace";
    printTopic(topic.title, wsName, topic.richNotes, topic.codeSnippets, topic.tags);
  };

  return (
    <div className="flex-1 bg-slate-50 dark:bg-slate-950 flex flex-col h-full overflow-hidden transition-colors duration-200">
      
      {/* Top action header */}
      <header className="h-16 border-b border-slate-200/60 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-6 flex items-center justify-between gap-4 z-10">
        
        {/* Dynamic header label */}
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-slate-800 dark:text-white capitalize">
            {selectedWorkspaceId === "all" && "All Topics Vault"}
            {selectedWorkspaceId === "pinned" && "Pinned Knowledge"}
            {selectedWorkspaceId === "recent" && "Recently Studied"}
            {activeWorkspace && activeWorkspace.name}
            {selectedTag && ` / Tag: #${selectedTag}`}
          </h2>
          {selectedTag && (
            <button
              onClick={() => onSelectTag(null)}
              className="text-[10px] font-bold text-indigo-500 hover:underline"
            >
              (clear tag)
            </button>
          )}
        </div>

        {/* Unified Search Engine */}
        <div className="flex-1 max-w-sm relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search topics, notes, tags or code..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
          />
        </div>

        {/* Topic creation launcher */}
        <button
          onClick={onTriggerNewTopic}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer select-none"
        >
          <Plus className="w-4 h-4" /> New Topic
        </button>
      </header>

      {/* Main scrolling section */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Overview Stats Dashboard Card */}
        {totalInFilter > 0 && (
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-center transition-colors">
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <BookBooked className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Selected Scope</span>
                <span className="font-bold text-sm text-slate-800 dark:text-wide select-none">
                  {totalInFilter} {totalInFilter === 1 ? 'Topic' : 'Topics'} Found
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 border-y border-dashed border-slate-100 dark:border-transparent py-2 md:py-0 md:border-y-0 md:border-x md:border-slate-100 dark:md:border-slate-800 md:px-4">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Award className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mastery Ratio</span>
                <span className="font-bold text-sm text-slate-800 dark:text-white select-none">
                  {masteredInFilter} mastered &bull; {inProgressInFilter} in progress
                </span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                <span>Total Readiness</span>
                <span className="text-indigo-600 dark:text-indigo-400">{masteryPercentage}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                <div 
                  className="absolute top-0 left-0 h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500 rounded-full"
                  style={{ width: `${masteryPercentage}%` }}
                />
              </div>
            </div>

          </div>
        )}

        {/* Topics List */}
        <div className="space-y-4">
          {sortedTopics.map((topic) => {
            const isExpanded = !!expandedTopicIds[topic.id];
            const matchingWorkspace = workspaces.find((w) => w.id === topic.workspaceId);
            const statusConfig = REVISION_STATUS_LABELS[topic.revisionStatus];

            return (
              <div
                key={topic.id}
                id={`topic-card-${topic.id}`}
                className={`bg-white dark:bg-slate-900 border ${
                  topic.isPinned 
                    ? "border-indigo-300 dark:border-indigo-800 bg-indigo-50/10 dark:bg-indigo-950/10 shadow-indigo-50/30" 
                    : "border-slate-200 dark:border-slate-800/80 shadow-xs"
                } rounded-xl overflow-hidden transition-all duration-150`}
              >
                {/* Topic Card Primary Row */}
                <div 
                  className="p-4 flex items-center justify-between gap-4 cursor-pointer select-none"
                  onClick={() => toggleExpand(topic.id)}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Collapser indicator trigger */}
                    <span className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded transition">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 pointer-events-none" />
                      ) : (
                        <ChevronRight className="w-4 h-4 pointer-events-none" />
                      )}
                    </span>

                    {/* Pin block button in layout */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTogglePin(topic);
                      }}
                      className={`p-1 rounded-sm transition ${
                        topic.isPinned
                          ? "text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/20"
                          : "text-slate-300 hover:text-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-800/30"
                      }`}
                      title={topic.isPinned ? "Unpin Study Topic" : "Pin Study Topic"}
                    >
                      <Pin className={`w-3.5 h-3.5 ${topic.isPinned ? 'fill-current' : ''}`} />
                    </button>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="text-sm font-bold text-slate-800 dark:text-white leading-tight">
                          {topic.title}
                        </h3>

                        {/* Workspace small tag indicator list */}
                        {selectedWorkspaceId === "all" || selectedWorkspaceId === "pinned" || selectedWorkspaceId === "recent" ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 max-w-[120px] truncate">
                            {matchingWorkspace?.name || "Workspace"}
                          </span>
                        ) : null}
                      </div>

                      {/* Tag badges inline */}
                      {topic.tags && topic.tags.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap">
                          {topic.tags.map((tag) => (
                            <button
                              key={tag}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectTag(tag);
                                onSelectWorkspace("all");
                              }}
                              className="text-[9px] font-semibold text-indigo-500 dark:text-indigo-400 hover:underline bg-indigo-50/50 dark:bg-indigo-950/20 px-1 rounded"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions & controls inside the primary row */}
                  <div className="flex items-center gap-3 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    
                    {/* Revision Status Picker direct interaction */}
                    <div className="relative">
                      <select
                        value={topic.revisionStatus}
                        onChange={(e) => handleStatusChange(topic.id, e.target.value as RevisionStatus)}
                        className={`text-[11px] font-bold px-3 py-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-lg cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500`}
                      >
                        <option value="NOT_STARTED">⚪ Not Started</option>
                        <option value="IN_PROGRESS">🟡 In Progress</option>
                        <option value="MASTERED">🟢 Mastered</option>
                      </select>
                    </div>

                    {/* Focus button */}
                    <button
                      onClick={() => onTriggerFocusTopic(topic)}
                      className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition"
                      title="Open in Distraction-Free Focus Mode (F)"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Edit button */}
                    <button
                      onClick={() => onTriggerEditTopic(topic)}
                      className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-350 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition"
                      title="Edit Study Topic"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {/* PDF print export button */}
                    <button
                      onClick={() => handleExportPDF(topic)}
                      className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-350 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition"
                      title="Export Topic as PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete button */}
                    {confirmDeleteTopicId === topic.id ? (
                      <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg px-2 py-1 text-[10px] shadow-sm animate-fade-in relative z-20">
                        <span className="text-rose-600 dark:text-rose-400 font-bold">Delete?</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTopic(topic.id);
                            setConfirmDeleteTopicId(null);
                          }}
                          className="text-rose-600 dark:text-rose-450 text-rose-600 dark:text-rose-400 font-semibold hover:underline bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/40 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteTopicId(null);
                          }}
                          className="text-slate-400 dark:text-slate-200 font-semibold hover:underline bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteTopicId(topic.id);
                        }}
                        className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                        title="Delete Topic"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Collapsible content block (Study notes, Code samples) */}
                {isExpanded && (
                  <div className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/40 px-6 py-5 select-text">
                    
                    {/* Notes block */}
                    <div className="prose prose-sm dark:prose-invert max-w-none mb-6">
                      <h4 className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                        Study Notes & Documentation
                      </h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed bg-white dark:bg-slate-900/60 p-4 rounded-xl font-sans">
                        {topic.richNotes.trim() || (
                          <span className="text-slate-400 italic">No notes created yet. Click edit button on custom cards.</span>
                        )}
                      </p>
                    </div>

                    {/* Code snippets section */}
                    {topic.codeSnippets && topic.codeSnippets.length > 0 && (
                      <div className="space-y-4">
                        <h4 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                          Active Code Snippets ({topic.codeSnippets.length})
                        </h4>

                        <div className="grid grid-cols-1 gap-4">
                          {topic.codeSnippets.map((cs) => (
                            <div
                              key={cs.id}
                              className="border border-slate-200 dark:border-slate-800/85 rounded-xl overflow-hidden bg-white dark:bg-slate-950"
                            >
                              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/90 px-4 py-2 border-b border-rose-100 dark:border-slate-800/80 text-[11px] font-mono font-bold text-slate-500">
                                <span>
                                  {cs.language.toUpperCase()} &bull; {cs.caption || "Snippet Sample"}
                                </span>

                                <button
                                  onClick={() => handleCopyCode(cs.id, cs.code)}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-800 rounded-md transition shadow-2xs cursor-pointer select-none"
                                >
                                  {copiedSnippetId === cs.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied!
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" /> Copy Code
                                    </>
                                  )}
                                </button>
                              </div>

                              <pre className="p-4 bg-zinc-950 overflow-x-auto whitespace-pre scrollbar-thin text-emerald-400 font-mono text-xs leading-relaxed text-left max-h-96 w-full max-w-full block">
                                <code className="whitespace-pre">{cs.code || "// empty code snippet block"}</code>
                              </pre>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Footer timestamp */}
                    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/50 flex justify-between items-center text-[10px] text-slate-400 font-mono">
                      <span>Created: {new Date(topic.createdAt).toLocaleString()}</span>
                      {topic.lastVisitedAt && (
                        <span>Last Opened: {new Date(topic.lastVisitedAt).toLocaleString()}</span>
                      )}
                    </div>

                  </div>
                )}
              </div>
            );
          })}

          {sortedTopics.length === 0 && (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 select-none transition-colors">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-500 mx-auto mb-3">
                <BookOpen className="w-6 h-6 animate-pulse" />
              </div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                Store your information
              </h4>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto">
                {searchQuery.trim() 
                  ? "We couldn't find anything matching your search query. Try another keyword!"
                  : "Begin expanding your knowledge base inside this workspace. Write revision logs and capture study snippets!"}
              </p>
              {!searchQuery.trim() && (
                <button
                  onClick={onTriggerNewTopic}
                  className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow transition tracking-wide cursor-pointer"
                >
                  Create Your First Topic
                </button>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

// Little custom inline BookMarked component to resolve icon rendering securely
function BookBooked(props: React.SVGProps<SVGSVGElement>) {
  return <BookMarked className="w-5 h-5" />;
}
