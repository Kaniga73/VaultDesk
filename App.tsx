import { useState, useEffect } from "react";
import { 
  Folder, 
  Plus, 
  Trash2, 
  BookOpen, 
  LogOut, 
  Moon, 
  Sun, 
  Cpu, 
  User,
  ChevronRight,
  Sparkles,
  Search,
  BookMarked,
  Menu
} from "lucide-react";
import { User as UserType, Workspace, Topic, RevisionStatus } from "./types";
import AuthScreen from "./components/AuthScreen";
import WorkspaceSidebar from "./components/WorkspaceSidebar";
import TopicMainContainer from "./components/TopicMainContainer";
import TopicEditorModal from "./components/TopicEditorModal";
import FullPageFocusView from "./components/FullPageFocusView";

export default function App() {
  const [user, setUser] = useState<UserType | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | 'all' | 'recent' | 'pinned'>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Focus View and responsivity states
  const [isMobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [focusedTopic, setFocusedTopic] = useState<Topic | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  // Topic editor modal state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);

  // Load token and system user profile on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("vaultdesk_token");
    const mode = localStorage.getItem("vaultdesk_dark_mode") === "true";
    setIsDarkMode(mode);
    if (mode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    if (savedToken) {
      setToken(savedToken);
      fetchUserProfile(savedToken);
    } else {
      setIsInitialLoading(false);
    }
  }, []);

  const fetchUserProfile = async (authToken: string) => {
    try {
      const resp = await fetch("/api/auth/me", {
        headers: {
          "Authorization": `Bearer ${authToken}`
        }
      });
      if (resp.ok) {
        const userData = await resp.json();
        setUser(userData);
        // Load operational databases
        await Promise.all([
          fetchWorkspaces(authToken),
          fetchTopics(authToken)
        ]);
      } else {
        // Stale or invalid token, discard it
        handleLogout();
      }
    } catch (err) {
      console.error("Authentication check failed", err);
      // Fallback offline state if server is momentarily sleeping/unreachable
      handleLogout();
    } finally {
      setIsInitialLoading(false);
    }
  };

  const fetchWorkspaces = async (authToken: string) => {
    try {
      const resp = await fetch("/api/workspaces", {
        headers: {
          "Authorization": `Bearer ${authToken}`
        }
      });
      if (resp.ok) {
        const ws = await resp.json();
        setWorkspaces(ws);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTopics = async (authToken: string) => {
    try {
      const resp = await fetch("/api/topics", {
        headers: {
          "Authorization": `Bearer ${authToken}`
        }
      });
      if (resp.ok) {
        const top = await resp.json();
        setTopics(top);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAuthSuccess = (userData: UserType, authToken: string) => {
    localStorage.setItem("vaultdesk_token", authToken);
    setToken(authToken);
    setUser(userData);
    setIsInitialLoading(true);
    fetchUserProfile(authToken);
  };

  const handleLogout = () => {
    localStorage.removeItem("vaultdesk_token");
    setToken(null);
    setUser(null);
    setWorkspaces([]);
    setTopics([]);
    setSelectedWorkspaceId("all");
    setSelectedTag(null);
  };

  const toggleDarkMode = () => {
    const nextMode = !isDarkMode;
    setIsDarkMode(nextMode);
    localStorage.setItem("vaultdesk_dark_mode", String(nextMode));
    if (nextMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  // --- Workspaces CRUD Trigger APIs ---
  const handleCreateWorkspace = async (name: string, color: string, icon: string) => {
    if (!token) return;
    try {
      const resp = await fetch("/api/workspaces", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ name, color, icon })
      });
      if (resp.ok) {
        const newWS = await resp.json();
        setWorkspaces([...workspaces, newWS]);
        setSelectedWorkspaceId(newWS.id); // Automatically transition selection context
      } else {
        const errData = await resp.json();
        alert(errData.error || "Failed to create workspace.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteWorkspace = async (workspaceId: string) => {
    if (!token) return;
    try {
      const resp = await fetch(`/api/workspaces/${workspaceId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (resp.ok) {
        setWorkspaces(workspaces.filter((w) => w.id !== workspaceId));
        // Reset view panel context
        if (selectedWorkspaceId === workspaceId) {
          setSelectedWorkspaceId("all");
        }
        // Cascade remove matching topics in UI state
        setTopics(topics.filter((t) => t.workspaceId !== workspaceId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- Topics CRUD Trigger APIs ---
  const handleSaveFocusedTopic = async (topicData: any) => {
    if (!token || !focusedTopic) return;
    try {
      const resp = await fetch(`/api/topics/${focusedTopic.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(topicData)
      });
      if (resp.ok) {
        const updated = await resp.json();
        setTopics(topics.map((t) => t.id === updated.id ? updated : t));
        setFocusedTopic(updated);
      } else {
        const errData = await resp.json();
        throw new Error(errData.error || "Failed to update study topic in focus mode.");
      }
    } catch (err: any) {
      throw err;
    }
  };

  const handleSaveTopic = async (topicData: any) => {
    if (!token) return;
    try {
      if (editingTopic) {
        // UPDATE operation
        const resp = await fetch(`/api/topics/${editingTopic.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(topicData)
        });
        if (resp.ok) {
          const updated = await resp.json();
          setTopics(topics.map((t) => t.id === updated.id ? updated : t));
          if (focusedTopic && focusedTopic.id === updated.id) {
            setFocusedTopic(updated);
          }
        } else {
          const errData = await resp.json();
          throw new Error(errData.error || "Failed to update study topic.");
        }
      } else {
        // CREATE operation
        const resp = await fetch("/api/topics", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify(topicData)
        });
        if (resp.ok) {
          const created = await resp.json();
          setTopics([created, ...topics]);
          setSelectedWorkspaceId(created.workspaceId); // automatically switch context to relevant workspace
        } else {
          const errData = await resp.json();
          throw new Error(errData.error || "Failed to create study topic.");
        }
      }
    } catch (err: any) {
      throw err;
    }
  };

  const handleUpdateTopicDirect = async (topicId: string, updates: Partial<Topic>) => {
    if (!token) return;
    try {
      const resp = await fetch(`/api/topics/${topicId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
      if (resp.ok) {
        const updated = await resp.json();
        setTopics(topics.map((t) => t.id === updated.id ? updated : t));
        if (focusedTopic && focusedTopic.id === topicId) {
          setFocusedTopic(updated);
        }
      }
    } catch (err) {
      console.error("Failed to update topic status:", err);
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    if (!token) return;
    try {
      const resp = await fetch(`/api/topics/${topicId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (resp.ok) {
        setTopics(topics.filter((t) => t.id !== topicId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- Modal orchestration triggers ---
  const triggerNewTopic = () => {
    setEditingTopic(null);
    setIsEditorOpen(true);
  };

  const triggerEditTopic = (topic: Topic) => {
    setEditingTopic(topic);
    setIsEditorOpen(true);
  };

  // Under loading transition state
  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center transition-colors">
        <div className="text-center p-8 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl shadow-slate-200/40 dark:shadow-none max-w-sm w-full mx-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-700 shadow-xl shadow-indigo-500/25 inline-flex items-center justify-center text-white text-3xl font-black animate-pulse">
            <BookMarked className="w-8 h-8 text-white" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white tracking-tight">
              VaultDesk
            </h2>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-widest">
              Unlocking Knowledge Vault
            </p>
          </div>
          <div className="w-32 h-1 bg-slate-100 dark:bg-slate-800 rounded-full mx-auto overflow-hidden">
            <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 animate-loading-bar w-1/2 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  // Not logged in -> Show elegant Auth screen
  if (!token || !user) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      
      {/* Dynamic Header Block with User Profile & Theme switcher */}
      <nav className="h-16 bg-white dark:bg-[#0E111A] border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-6 z-20 flex-shrink-0 transition-colors">
        <div className="flex items-center gap-3">
          {/* Mobile sidebar hamburger menu button */}
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-xl text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-700 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <BookMarked className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <span className="text-sm font-bold text-slate-800 dark:text-white leading-tight tracking-tight block">
                VaultDesk
              </span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs font-semibold text-slate-400 dark:text-slate-500">
            <span className="text-slate-400 dark:text-slate-500">Workspace</span>
            <span className="text-slate-300 dark:text-slate-705">/</span>
            <span className="bg-slate-100 dark:bg-slate-800/80 text-indigo-600 dark:text-indigo-400 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider">
              {selectedWorkspaceId === "all" && "All Topics"}
              {selectedWorkspaceId === "pinned" && "Pinned Knowledge"}
              {selectedWorkspaceId === "recent" && "Recently Studied"}
              {workspaces.find((w) => w.id === selectedWorkspaceId)?.name}
            </span>
          </div>
        </div>

        {/* Global Toolbar buttons */}
        <div className="flex items-center gap-3">
          
          {/* Theme Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            title="Toggle Light/Dark Theme"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-500" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {/* Separation boundary */}
          <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800" />

          {/* Sign Out Trigger */}
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-955/25 rounded-lg transition"
            title="Log out of Vault"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </nav>

      {/* Main Framework split pane */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Workspace Manager Sidebar */}
        <WorkspaceSidebar
          workspaces={workspaces}
          topics={topics}
          selectedWorkspaceId={selectedWorkspaceId}
          onSelectWorkspace={setSelectedWorkspaceId}
          selectedTag={selectedTag}
          onSelectTag={setSelectedTag}
          onCreateWorkspace={handleCreateWorkspace}
          onDeleteWorkspace={handleDeleteWorkspace}
          user={user}
          onLogout={handleLogout}
          selectedTopicId={selectedTopicId}
          onSelectTopic={(topicId, wsId) => {
            setSelectedTopicId(topicId);
            setSelectedWorkspaceId(wsId);
            const matched = topics.find((t) => t.id === topicId);
            if (matched) {
              setFocusedTopic(matched);
            }
          }}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        {/* Selected View panel content container */}
        <TopicMainContainer
          topics={topics}
          workspaces={workspaces}
          selectedWorkspaceId={selectedWorkspaceId}
          onSelectWorkspace={setSelectedWorkspaceId}
          selectedTag={selectedTag}
          onSelectTag={setSelectedTag}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onUpdateTopic={handleUpdateTopicDirect}
          onDeleteTopic={handleDeleteTopic}
          onTriggerNewTopic={triggerNewTopic}
          onTriggerEditTopic={triggerEditTopic}
          onTriggerFocusTopic={(topic) => {
            setFocusedTopic(topic);
            setSelectedTopicId(topic.id);
          }}
        />

      </div>

      {/* Unified Revision Topic Modal (creates and edits) */}
      <TopicEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        topic={editingTopic}
        currentWorkspaceId={String(selectedWorkspaceId)}
        workspaces={workspaces.map((w) => ({ id: w.id, name: w.name }))}
        onSave={handleSaveTopic}
        onCreateWorkspace={handleCreateWorkspace}
      />

      {/* 4. Full Page distraction-free focus notes editor */}
      <FullPageFocusView
        topic={focusedTopic}
        workspaces={workspaces}
        isOpen={!!focusedTopic}
        onClose={() => setFocusedTopic(null)}
        onSave={handleSaveFocusedTopic}
        onUpdateTopicDirect={handleUpdateTopicDirect}
      />
    </div>
  );
}
