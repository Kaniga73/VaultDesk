/**
 * Types and interfaces for VaultDesk
 */

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  userId: string;
  name: string;
  color: string; // Tailwind hex or class color
  icon: string;  // Name of lucide icon
  createdAt: string;
}

export type RevisionStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'MASTERED';

export interface CodeSnippet {
  id: string;
  code: string;
  language: string; // e.g. Javascript, Python, C++, Java, Rust
  caption: string;  // Optional filename or brief description
}

export interface Topic {
  id: string;
  workspaceId: string;
  userId: string;
  title: string;
  isPinned: boolean;
  tags: string[];
  revisionStatus: RevisionStatus;
  richNotes: string; // Markdown / Plaintext notes
  codeSnippets: CodeSnippet[];
  lastVisitedAt: string;
  createdAt: string;
}

export interface AppState {
  user: User | null;
  token: string | null;
  workspaces: Workspace[];
  topics: Topic[];
  selectedWorkspaceId: string | 'all' | 'recent' | 'pinned';
  selectedTopicId: string | null;
  searchQuery: string;
  selectedTag: string | null;
  isDarkMode: boolean;
}
