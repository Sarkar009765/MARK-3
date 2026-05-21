export interface Note {
  id: string;
  projectId: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  authorId: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  ownerId: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  noteId: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface Milestone {
  id: string;
  projectId: string;
  name: string;
  status: 'planned' | 'in_progress' | 'completed';
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}

