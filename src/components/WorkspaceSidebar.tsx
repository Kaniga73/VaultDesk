import React, { useState } from "react";
import { 
  Folder, 
  Plus, 
  Trash2, 
  BookOpen, 
  ChevronDown, 
  ChevronRight, 
  Grid,
  Star,
  Clock,
  Tag,
  CircleDot,
  BookMarked,
  LogOut,
  User,
  ChevronLeft,
  ChevronUp,
  X,
  Menu
} from "lucide-react";
import { Workspace, Topic } from "../types";
import { WORKSPACE_COLORS, WORKSPACE_ICONS, WorkspaceColorName, WorkspaceIconName } from "../utils";

interface WorkspaceSidebarProps {
  workspaces: Workspace[];
  topics: Topic[];
  selectedWorkspaceId: string | 'all' | 'recent' | 'pinned';
  onSelectWorkspace: (id: any) => void;
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  onCreateWorkspace: (name: string, color: string, icon: string) => Promise<void>;
  onDeleteWorkspace: (id: string) => Promise<void>;
  user: { email: string } | null;
  onLogout: () => void;
  selectedTopicId?: string | null;
  onSelectTopic?: (topicId: string, workspaceId: string) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function WorkspaceSidebar({
  workspaces,
  topics,
  selectedWorkspaceId,
  onSelectWorkspace,
  selectedTag,
  onSelectTag,
  onCreateWorkspace,
  onDeleteWorkspace,
  user,
  onLogout,
  selectedTopicId,
  onSelectTopic,
  isMobileOpen = false,
  onCloseMobile = () => {}
}: WorkspaceSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [selectedColor, setSelectedColor] = useState<WorkspaceColorName>("indigo");
  const [selectedIconName, setSelectedIconName] = useState<WorkspaceIconName>("Folder");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Expanded Workspaces state to show matching topics inside the sidebar
  const [expandedWorkspaces, setExpandedWorkspaces] = useState<Record<string, boolean>>({});

  const toggleWorkspaceExpand = (wsId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedWorkspaces(prev => ({
      ...prev,
      [wsId]: !prev[wsId]
    }));
  };

  // Extract all unique tags across all topics for filtration
  const allTags = Array.from(
    new Set(topics.flatMap((t) => t.tags || []))
  ).sort();

  // Calculate statistics per workspace (for progress bars)
  const getWorkspaceStats = (workspaceId: string) => {
    const wsTopics = topics.filter((t) => t.workspaceId === workspaceId);
    if (wsTopics.length === 0) return { total: 0, mastered: 0, percentage: 0 };
    const mastered = wsTopics.filter((t) => t.revisionStatus === "MASTERED").length;
    const inProgress = wsTopics.filter((t) => t.revisionStatus === "IN_PROGRESS").length;
    const percentage = Math.round((mastered / wsTopics.length) * 100);
    return {
      total: wsTopics.length,
      mastered,
      inProgress,
      percentage,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;
    try {
      await onCreateWorkspace(newWorkspaceName.trim(), selectedColor, selectedIconName);
      setNewWorkspaceName("");
      setIsCreating(false);
    } catch (err) {
      console.error(err);
    }
  };

  const getAvatarLetter = () => {
    if (!user || !user.email) return "U";
    return user.email.charAt(0).toUpperCase();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0E111A] text-slate-800 dark:text-slate-100 select-none">
      
      {/* Platform Branding Header */}
      <div className="h-16 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-4 sm:px-5 flex-shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-9 h-9 min-w-9 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-700 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
            <BookMarked className="w-4.5 h-4.5" />
          </div>
          {!isCollapsed && (
            <div className="animate-fade-in">
              <h1 className="text-sm font-bold text-slate-900 dark:text-white leading-tight tracking-tight">
                VaultDesk
              </h1>
              <span className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block mt-0.5">
                Knowledge Engine
              </span>
            </div>
          )}
        </div>

        {/* Global Collapse Toggle inside desktop sidebar */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Mobile close button inside mobile drawer */}
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          title="Close Sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main directories and customizable Workspaces list */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin">
        
        {/* Quick Directories Filter */}
        <div>
          {!isCollapsed && (
            <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-2.5 mb-2 block">
              Default Vaults
            </h3>
          )}
          <ul className="space-y-1">
            <li>
              <button
                onClick={() => {
                  onSelectWorkspace("all");
                  onSelectTag(null);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                  selectedWorkspaceId === "all" && !selectedTag
                    ? "bg-indigo-50/80 dark:bg-indigo-950/25 text-indigo-600 dark:text-indigo-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/20"
                }`}
                title="All Topics"
              >
                <span className="flex items-center gap-2.5">
                  <Grid className="w-4 h-4 text-indigo-500" /> 
                  {!isCollapsed && <span className="truncate">All Topics</span>}
                </span>
                {!isCollapsed && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 font-bold font-mono">
                    {topics.length}
                  </span>
                )}
              </button>
            </li>

            <li>
              <button
                onClick={() => {
                  onSelectWorkspace("pinned");
                  onSelectTag(null);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                  selectedWorkspaceId === "pinned"
                    ? "bg-indigo-50/80 dark:bg-indigo-950/25 text-indigo-600 dark:text-indigo-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/20"
                }`}
                title="Pinned Topics"
              >
                <span className="flex items-center gap-2.5">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" /> 
                  {!isCollapsed && <span className="truncate">Pinned Topics</span>}
                </span>
                {!isCollapsed && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 font-bold font-mono">
                    {topics.filter((t) => t.isPinned).length}
                  </span>
                )}
              </button>
            </li>

            <li>
              <button
                onClick={() => {
                  onSelectWorkspace("recent");
                  onSelectTag(null);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                  selectedWorkspaceId === "recent"
                    ? "bg-indigo-50/80 dark:bg-indigo-950/25 text-indigo-600 dark:text-indigo-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/20"
                }`}
                title="Recent Studies"
              >
                <span className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-emerald-500" /> 
                  {!isCollapsed && <span className="truncate">Recently Studied</span>}
                </span>
                {!isCollapsed && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 font-bold font-mono">
                    {topics.filter((t) => t.lastVisitedAt).length}
                  </span>
                )}
              </button>
            </li>
          </ul>
        </div>

        {/* Workspaces Section */}
        <div>
          <div className="flex items-center justify-between px-2 mb-2 min-h-6">
            {!isCollapsed ? (
              <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                Workspaces
              </h3>
            ) : (
              <div className="w-full h-px bg-slate-100 dark:bg-slate-800/50 mb-2" />
            )}
            {!isCollapsed && (
              <button
                onClick={() => setIsCreating(!isCreating)}
                className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-350 hover:bg-slate-200 dark:hover:bg-slate-850 transition shrink-0"
                title="Add Workspace"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* New Workspace form */}
          {isCreating && !isCollapsed && (
            <form
              onSubmit={handleSubmit}
              className="mb-4 p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 animate-fade-in"
            >
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Workspace Title
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  placeholder="e.g. Algorithms"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#0E1119] border border-slate-200 dark:border-slate-800 text-xs rounded-lg text-slate-900 dark:text-white placeholder-slate-450 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Color swatches */}
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Accent Color
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(WORKSPACE_COLORS) as WorkspaceColorName[]).map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setSelectedColor(col)}
                      className={`w-4.5 h-4.5 rounded-full border border-slate-200 dark:border-transparent transition-all ${
                        selectedColor === col
                          ? "ring-2 ring-indigo-500 scale-110"
                          : "opacity-75"
                      } ${WORKSPACE_COLORS[col].banner}`}
                    />
                  ))}
                </div>
              </div>

              {/* Icon selection */}
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Pick Icon
                </label>
                <div className="grid grid-cols-5 gap-1 bg-white dark:bg-[#0E1119] p-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  {(Object.keys(WORKSPACE_ICONS) as WorkspaceIconName[]).slice(0, 10).map((iconKey) => {
                    const IconComp = WORKSPACE_ICONS[iconKey];
                    return (
                      <button
                        key={iconKey}
                        type="button"
                        onClick={() => setSelectedIconName(iconKey)}
                        className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition ${
                          selectedIconName === iconKey ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-500" : "text-slate-400"
                        }`}
                        title={iconKey}
                      >
                        <IconComp className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-2.5 py-1 text-[10px] font-bold text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-[10px] font-bold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Create
                </button>
              </div>
            </form>
          )}

          {/* List of Workspaces */}
          <ul className="space-y-1">
            {workspaces.map((ws) => {
              const IconComponent = WORKSPACE_ICONS[ws.icon as WorkspaceIconName] || Folder;
              const colorInfo = WORKSPACE_COLORS[ws.color as WorkspaceColorName] || WORKSPACE_COLORS.indigo;
              const isSelected = selectedWorkspaceId === ws.id;
              const isExpanded = !!expandedWorkspaces[ws.id];
              const wsTopics = topics.filter((t) => t.workspaceId === ws.id);
              const stats = getWorkspaceStats(ws.id);

              return (
                <li key={ws.id} className="group relative">
                  <div 
                    className={`flex items-center justify-between w-full rounded-lg transition-all text-left select-none relative ${
                      isSelected
                        ? "bg-indigo-50/80 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 font-bold"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/20"
                    }`}
                  >
                    {/* Collapser caret trigger for showing topics inline */}
                    {!isCollapsed && (
                      <button
                        onClick={(e) => toggleWorkspaceExpand(ws.id, e)}
                        className="p-1.5 ml-1 rounded-md text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 transition-all shrink-0"
                        title={isExpanded ? "Collapse topics list" : "Expand topics list"}
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                      </button>
                    )}

                    {/* Primary trigger */}
                    <div
                      className="flex-1 flex flex-col py-2 px-1 relative cursor-pointer truncate min-w-0"
                      onClick={() => {
                        onSelectWorkspace(ws.id);
                        onSelectTag(null);
                        onCloseMobile();
                      }}
                    >
                      <div className="flex items-center gap-2.5 font-semibold text-xs truncate">
                        <span className={`p-1.5 rounded-lg ${colorInfo.bg} ${colorInfo.text} shrink-0`}>
                          <IconComponent className="w-3.5 h-3.5" />
                        </span>
                        {!isCollapsed && <span className="truncate">{ws.name}</span>}
                      </div>

                      {/* Micro visual progress line */}
                      {!isCollapsed && (
                        <div className="mt-1.5 pl-1.5 flex items-center pr-3 gap-2">
                          <div className="flex-1 h-0.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full ${colorInfo.banner} transition-all duration-300`}
                              style={{ width: `${stats.percentage}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* ALWAYS visible on hover desktop, and visible directly on mobile layout! */}
                    <div className="flex items-center pr-2.5 shrink-0 z-10">
                      {confirmDeleteId === ws.id ? (
                        <div className="flex items-center gap-1 bg-white dark:bg-[#090C14] border border-rose-200 dark:border-rose-900/60 rounded px-1.5 py-0.5 text-[10px] shadow-sm animate-fade-in absolute right-1">
                          <span className="text-rose-500 font-bold">Delete?</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteWorkspace(ws.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-rose-600 font-semibold hover:underline px-0.5"
                          >
                            Yes
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                            }}
                            className="text-slate-400 font-semibold hover:underline px-0.5"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(ws.id);
                          }}
                          className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 text-slate-400 hover:text-rose-500 transition duration-150"
                          title="Delete Workspace"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible Topics in Sidebar */}
                  {!isCollapsed && isExpanded && (
                    <ul className="pl-6 mt-1 mb-2 space-y-0.5 border-l border-slate-100 dark:border-slate-800/80 ml-5 animate-slide-down">
                      {wsTopics.map((topic) => {
                        const isTopicSelected = selectedTopicId === topic.id;
                        let statusColor = "bg-slate-400";
                        if (topic.revisionStatus === "IN_PROGRESS") statusColor = "bg-amber-400";
                        if (topic.revisionStatus === "MASTERED") statusColor = "bg-emerald-400";

                        return (
                          <li key={topic.id}>
                            <button
                              onClick={() => {
                                onSelectWorkspace(ws.id);
                                onSelectTopic?.(topic.id, ws.id);
                                onCloseMobile();
                              }}
                              className={`w-full text-left truncate flex items-center gap-2 px-2.5 py-1 text-[11px] font-medium rounded-lg transition-all ${
                                isTopicSelected
                                  ? "bg-slate-100 dark:bg-slate-800/60 text-slate-900 dark:text-white font-bold"
                                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-250 hover:bg-slate-50/50 dark:hover:bg-slate-800/10"
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${statusColor} shrink-0`} />
                              <span className="truncate">{topic.title}</span>
                            </button>
                          </li>
                        );
                      })}
                      {wsTopics.length === 0 && (
                        <li className="text-[10px] text-slate-450 dark:text-slate-500 px-2 py-0.5 italic">
                          (Empty workspace)
                        </li>
                      )}
                    </ul>
                  )}
                </li>
              );
            })}

            {workspaces.length === 0 && !isCollapsed && (
              <p className="text-[10px] text-slate-400 dark:text-slate-500 px-3 py-4 text-center">
                Click "+" to create a Workspace
              </p>
            )}
          </ul>
        </div>

        {/* Browse tags */}
        {allTags.length > 0 && !isCollapsed && (
          <div className="pt-2 animate-fade-in">
            <div className="flex items-center gap-1.5 px-2.5 mb-2">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Browse Tags
              </h3>
            </div>
            
            <div className="flex flex-wrap gap-1 px-1">
              <button
                onClick={() => {
                  onSelectTag(null);
                  onCloseMobile();
                }}
                className={`text-[9px] px-2 py-0.5 font-bold rounded-md transition ${
                  selectedTag === null
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white"
                    : "bg-slate-100 dark:bg-slate-900/60 text-slate-450 hover:bg-slate-200"
                }`}
              >
                #all
              </button>

              {allTags.map((tag) => {
                const isSelected = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    onClick={() => {
                      onSelectTag(isSelected ? null : tag);
                      onSelectWorkspace("all");
                      onCloseMobile();
                    }}
                    className={`text-[9px] px-2 py-0.5 font-bold rounded-md transition ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100"
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* FIXED Bottom user info profile block */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 min-w-9 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-600 p-0.5 flex items-center justify-center text-white font-bold select-none shadow text-xs">
            {getAvatarLetter()}
          </div>
          
          {!isCollapsed && (
            <div className="flex-1 min-w-0 pr-1 leading-tight animate-fade-in">
              <span className="block text-xs font-bold text-slate-800 dark:text-white truncate">
                {user?.email ? user.email.split("@")[0] : "Student Guest"}
              </span>
              <span className="block text-[9px] text-slate-400 dark:text-slate-500 truncate" title={user?.email}>
                {user?.email || "guest@vaultdesk.cloud"}
              </span>
            </div>
          )}

          {!isCollapsed && (
            <button
              onClick={onLogout}
              className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-955/15 transition shrink-0"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
        
        {!isCollapsed && (
          <div className="mt-3 flex items-center justify-between text-[9px] text-slate-400 font-medium px-1">
            <span className="flex items-center gap-1">
              <CircleDot className="w-2 h-2 text-emerald-500 animate-pulse" /> Cloud synced
            </span>
            <span className="font-mono">v1.3</span>
          </div>
        )}
      </div>

    </div>
  );

  return (
    <>
      <aside 
        className={`hidden lg:block h-full border-r border-slate-200 dark:border-slate-800/80 flex-shrink-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-16" : "w-80"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* 2. Mobile slide-out drawer with overlap backdrop */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300"
            onClick={onCloseMobile}
          />
          {/* Drawer content */}
          <div className="relative flex-1 flex flex-col max-w-xs w-80 h-full bg-white dark:bg-[#0E111A] shadow-xl animate-slide-right">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
