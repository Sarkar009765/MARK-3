import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Monitor, 
  Book, 
  Code, 
  Settings, 
  ChevronRight, 
  Bot, 
  Folder,
  FolderOpen,
  Trash2,
  FileText,
  LogOut,
  Sparkles,
  Command as CommandIcon,
  LogIn,
  Menu,
  X,
  Bell,
  History,
  HelpCircle,
  Play,
  Cpu,
  Tv,
  CheckCircle2,
  Zap,
  Check,
  Activity,
  ChevronDown,
  Terminal,
  Share2,
  Database,
  Star,
  FileCode,
  Square,
  RefreshCw,
  ExternalLink,
  Key,
  Eye,
  EyeOff
} from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import ReactMarkdown from 'react-markdown';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  deleteDoc, 
  orderBy 
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User
} from 'firebase/auth';
import { db, auth } from './lib/firebase';
import { Note, Project, Message, Task, Milestone } from './types';
import { generateAIResponse, extractTasksFromNote } from './services/geminiService';
import { cn } from './lib/utils';
import { format } from 'date-fns';

export default function App() {
  // Core States
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  
  // Navigation & View Mode ('dashboard' | 'workspace' | 'library' | 'models' | 'settings')
  const [activeTab, setActiveTab] = useState<'dashboard' | 'workspace' | 'library' | 'models' | 'settings'>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Firestore Error Handler compliance
  enum OperationType {
    CREATE = 'create',
    UPDATE = 'update',
    DELETE = 'delete',
    LIST = 'list',
    GET = 'get',
    WRITE = 'write',
  }

  interface FirestoreErrorInfo {
    error: string;
    operationType: OperationType;
    path: string | null;
    authInfo: {
      userId?: string | null;
      email?: string | null;
      emailVerified?: boolean | null;
    }
  }

  const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
      },
      operationType,
      path
    };
    console.error('Firestore Secure Handled Error:', JSON.stringify(errInfo));
    showError(errInfo.error);
    throw new Error(JSON.stringify(errInfo));
  };

  // Workspace-Specific States
  const [editorContent, setEditorContent] = useState<string>('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  // Scrum Agile Board states
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Notebook execution state
  const [isExecutingCell, setIsExecutingCell] = useState(false);
  const [cellExecutionFinished, setCellExecutionFinished] = useState(false);
  const [executionLogs, setExecutionLogs] = useState<string[]>([]);
  
  // Workspace AI panel states
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(true);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [hasAppliedOptimization, setHasAppliedOptimization] = useState(false);

  // Template Library states
  const [librarySearch, setLibrarySearch] = useState('');
  const [languageFilter, setLanguageFilter] = useState('All Languages');
  const [modelFilter, setModelFilter] = useState('Any Model');
  const [selectedTemplateForRun, setSelectedTemplateForRun] = useState<any | null>(null);
  const [templateRunOutput, setTemplateRunOutput] = useState<string>('');
  const [isTemplateRunning, setIsTemplateRunning] = useState(false);
  const [showAuraBanner, setShowAuraBanner] = useState(true);

  // Dashboard Live Training simulation state
  const [isTrainingLive, setIsTrainingLive] = useState(true);
  const [trainingEpoch, setTrainingEpoch] = useState(1);
  const [trainingLoss, setTrainingLoss] = useState(0.85);
  const [trainingAcc, setTrainingAcc] = useState(0.35);
  const [trainingHistory, setTrainingHistory] = useState<{ epoch: number; loss: number; acc: number }[]>([
    { epoch: 1, loss: 0.85, acc: 0.35 }
  ]);

  // Cognito Flow execution simulation
  const [cogniCodeInput, setCogniCodeInput] = useState<string>('agent.invoke({"query": "analyze_pipeline"})');
  const [cogniOutput, setCogniOutput] = useState<string>('Output: Execution successful.');
  const [isCogniRunning, setIsCogniRunning] = useState(false);
  
  // Dashboard mock states
  const [apiCredits, setApiCredits] = useState(1240);
  const [gpuLoad, setGpuLoad] = useState([35, 42, 38, 59, 41, 30, 22]);
  const [activityLogs, setActivityLogs] = useState([
    { id: '1', time: '14:02:11', desc: 'Inference node synchronized.', color: 'text-accent-emerald' },
    { id: '2', time: '13:45:04', desc: 'Batch processing completed: 420 items.', color: 'text-accent-blue' },
    { id: '3', time: '12:30:58', desc: 'Model weights updated from main.', color: 'text-accent-purple' },
  ]);

  // User Personal Gemini API Key configuration
  const [userApiKey, setUserApiKey] = useState<string>(() => {
    return (typeof window !== "undefined" && localStorage.getItem("user_gemini_api_key")) || "";
  });
  const [apiKeyTier, setApiKeyTier] = useState<'free' | 'paid'>(() => {
    return (typeof window !== "undefined" && (localStorage.getItem("user_gemini_api_tier") as 'free' | 'paid')) || "free";
  });
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testResult, setTestResult] = useState<string>('');

  const [tempApiKey, setTempApiKey] = useState<string>(userApiKey);
  const [tempApiTier, setTempApiTier] = useState<'free' | 'paid'>(apiKeyTier);

  // Synchronize temp value when userApiKey changes
  useEffect(() => {
    setTempApiKey(userApiKey);
  }, [userApiKey]);

  useEffect(() => {
    setTempApiTier(apiKeyTier);
  }, [apiKeyTier]);

  const handleTestKey = async (keyToTest: string) => {
    if (!keyToTest.trim()) {
      setTestStatus('error');
      setTestResult('Internal Error: Please provide an API Key check sequence first.');
      return;
    }
    setTestStatus('testing');
    setTestResult('');
    try {
      const { testAPIKey } = await import('./services/geminiService');
      const res = await testAPIKey(keyToTest.trim());
      if (res.success) {
        setTestStatus('success');
        setTestResult('Success: Your personal key is valid & accepted by core!');
      } else {
        setTestStatus('error');
        setTestResult(res.error || 'Verification declined: Key is invalid.');
      }
    } catch (err: any) {
      setTestStatus('error');
      setTestResult(err.message || 'Network check declined.');
    }
  };

  const handleSaveKey = (keyToSave: string, tier: 'free' | 'paid') => {
    localStorage.setItem("user_gemini_api_key", keyToSave.trim());
    localStorage.setItem("user_gemini_api_tier", tier);
    setUserApiKey(keyToSave.trim());
    setApiKeyTier(tier);
    
    // Log to simulated logs
    const timeStr = new Date().toLocaleTimeString();
    setActivityLogs(logs => [
      {
        id: `key-save-${Date.now()}`,
        time: timeStr,
        desc: `Custom Gemini API Key (${tier === 'free' ? 'Free' : 'Paid'}) active & persistent.`,
        color: 'text-accent-emerald'
      },
      ...logs.slice(0, 5)
    ]);
  };

  const handleClearKey = () => {
    localStorage.removeItem("user_gemini_api_key");
    localStorage.removeItem("user_gemini_api_tier");
    setUserApiKey("");
    setApiKeyTier("free");
    setTempApiKey("");
    setTestStatus('idle');
    setTestResult('');
    
    const timeStr = new Date().toLocaleTimeString();
    setActivityLogs(logs => [
      {
        id: `key-clear-${Date.now()}`,
        time: timeStr,
        desc: "Custom API key removed. Workspace restored to fallback developer client credentials.",
        color: 'text-accent-purple'
      },
      ...logs.slice(0, 5)
    ]);
  };

  // Modals / Dropdowns
  const [isConnectingGithub, setIsConnectingGithub] = useState(false);
  const [githubRepoInput, setGithubRepoInput] = useState('');
  const [isConnectedGithub, setIsConnectedGithub] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [isRefillingCredits, setIsRefillingCredits] = useState(false);

  const showError = (msg: string | any) => {
    const errorMsg = typeof msg === 'object' ? (msg.message || JSON.stringify(msg)) : msg;
    setAppError(errorMsg);
    setTimeout(() => setAppError(null), 5000);
  };

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    }, (error) => {
      console.error("Auth Error:", error);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Fetch Projects from Firestore
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'projects'),
      where('ownerId', '==', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const p = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
      const sorted = p.sort((a, b) => b.updatedAt - a.updatedAt);
      setProjects(sorted);
      setActiveProjectId(prev => {
        if (sorted.length > 0 && !prev) {
          return sorted[0].id;
        }
        return prev;
      });
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'projects');
    });
    return unsubscribe;
  }, [user]);

  // Auto-initialize default project if none exist
  useEffect(() => {
    if (!user || loading) return;
    if (projects.length === 0) {
      const initDefaultProject = async () => {
        try {
          await addDoc(collection(db, 'projects'), {
            name: "Aura System Sandbox",
            description: "Default sandboxed developer node workspace",
            createdAt: Date.now(),
            updatedAt: Date.now(),
            ownerId: user.uid
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'projects');
        }
      };
      initDefaultProject();
    }
  }, [user, projects.length, loading]);

  // Fetch Notes from Firestore
  useEffect(() => {
    if (!user || !activeProjectId) return;
    const q = query(
      collection(db, 'notes'),
      where('authorId', '==', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const n = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as Note))
        .filter(doc => doc.projectId === activeProjectId);
      const sorted = n.sort((a, b) => b.updatedAt - a.updatedAt);
      setNotes(sorted);
      setActiveNote(prev => {
        if (sorted.length > 0 && (!prev || !sorted.find(x => x.id === prev.id))) {
          return sorted[0];
        } else if (sorted.length === 0) {
          return null;
        }
        return prev;
      });
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'notes');
    });
    return unsubscribe;
  }, [user, activeProjectId]);

  // Auto-seed default notes if a project has zero nodes
  useEffect(() => {
    if (!user || !activeProjectId || loading) return;
    if (projects.length > 0 && notes.length === 0) {
      const seedDefaultFiles = async () => {
        try {
          // Seed main.ipynb
          await addDoc(collection(db, 'notes'), {
            projectId: activeProjectId,
            title: 'main.ipynb',
            content: `import torch\nimport torch.nn as nn\n\n# Define a simple transformer-based head\nclass NeuralHeads(nn.Module):\n    def __init__(self, input_dim, hidden_dim):\n        super().__init__()\n        self.layer = nn.Linear(input_dim, hidden_dim)\n        \n    def forward(self, x):\n        return torch.relu(self.layer(x))`,
            tags: ['notebook', 'python'],
            authorId: user.uid,
            createdAt: Date.now(),
            updatedAt: Date.now()
          });

          // Seed utils.py
          await addDoc(collection(db, 'notes'), {
            projectId: activeProjectId,
            title: 'utils.py',
            content: `# Utility functions for neural optimization\nimport time\nimport numpy as np\n\ndef calculate_learning_rate(epoch):\n    base_lr = 0.001\n    min_lr = 1e-6\n    max_epochs = 100\n    return min_lr + 0.5 * (base_lr - min_lr) * (1 + np.cos(np.pi * epoch / max_epochs))\n\ndef log_system_perf():\n    print("System Check completed: CPU load 12%, GPU Temp 68C")`,
            tags: ['utils', 'python'],
            authorId: user.uid,
            createdAt: Date.now(),
            updatedAt: Date.now()
          });

          // Seed .env
          await addDoc(collection(db, 'notes'), {
            projectId: activeProjectId,
            title: '.env',
            content: `# Aura Studio Workspace Environment Variables\nGEMINI_API_KEY=********\nPROJECT_ENVIRONMENT=development\nAURA_OPTIMIZATION_LEVEL=high\nGPU_ACCELERATION=true`,
            tags: ['config', 'env'],
            authorId: user.uid,
            createdAt: Date.now(),
            updatedAt: Date.now()
          });
        } catch (err: any) {
          handleFirestoreError(err, OperationType.CREATE, 'notes');
        }
      };
      seedDefaultFiles();
    }
  }, [user, activeProjectId, notes.length, projects.length, loading]);

  // Sync activeNote selected contents with editorContent buffer
  useEffect(() => {
    if (activeNote) {
      setEditorContent(activeNote.content);
    } else {
      setEditorContent('');
    }
  }, [activeNote]);

  // Fetch Tasks from Firestore with real-time sync
  useEffect(() => {
    if (!user || !activeProjectId) return;
    const q = query(
      collection(db, 'tasks'),
      where('projectId', '==', activeProjectId),
      where('createdBy', '==', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const t = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setTasks(t);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'tasks');
    });
    return unsubscribe;
  }, [user, activeProjectId]);

  // Fetch Milestones from Firestore
  useEffect(() => {
    if (!user || !activeProjectId) return;
    const q = query(
      collection(db, 'milestones'),
      where('projectId', '==', activeProjectId),
      where('createdBy', '==', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const m = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Milestone));
      setMilestones(m);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'milestones');
    });
    return unsubscribe;
  }, [user, activeProjectId]);

  // Dashboard Live training loop simulation
  useEffect(() => {
    let interval: any;
    if (isTrainingLive) {
      interval = setInterval(() => {
        setTrainingEpoch(prev => {
          if (prev >= 100) {
            return 1; // cycle back
          }
          const next = prev + 1;
          const nextLoss = Math.max(0.01, parseFloat((0.85 * Math.exp(-next / 15) + Math.random() * 0.02).toFixed(4)));
          const nextAcc = Math.min(0.99, parseFloat((0.35 + 0.63 * (1 - Math.exp(-next / 15)) + Math.random() * 0.01).toFixed(4)));
          
          setTrainingLoss(nextLoss);
          setTrainingAcc(nextAcc);
          setTrainingHistory(hist => [...hist.slice(-15), { epoch: next, loss: nextLoss, acc: nextAcc }]);
          
          // Append dynamic log sometimes
          if (next % 5 === 0) {
            const timeStr = new Date().toLocaleTimeString();
            const logItem = {
              id: `${next}-${Date.now()}-${Math.random()}`,
              time: timeStr,
              desc: `Epoch ${next}/100: Loss improved to ${nextLoss}`,
              color: next % 10 === 0 ? 'text-accent-purple' : 'text-accent-emerald'
            };
            setActivityLogs(logs => [logItem, ...logs.slice(0, 5)]);
          }

          return next;
        });
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isTrainingLive]);

  // Auth Operations
  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error(err);
      showError("Authentication failed: " + err.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const createProject = async () => {
    if (!user || !newProjectName.trim()) {
      setIsCreatingProject(false);
      return;
    }
    try {
      const docRef = await addDoc(collection(db, 'projects'), {
        name: newProjectName.trim(),
        description: 'Developer workspace node',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        ownerId: user.uid
      });
      setIsCreatingProject(false);
      setNewProjectName('');
      setActiveProjectId(docRef.id);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.CREATE, 'projects');
    }
  };

  // Notebook cell executor helper (writes cell state automatically to Firestore before compilation)
  const executeNotebookCell = async () => {
    if (activeNote) {
      try {
        await updateDoc(doc(db, 'notes', activeNote.id), {
          content: editorContent,
          updatedAt: Date.now()
        });
      } catch (err) {
        console.error("Cell auto-save failed", err);
      }
    }
    setIsExecutingCell(true);
    setCellExecutionFinished(false);
    setExecutionLogs(["[Aura GPU Engine] Initializing kernel...", "[Aura GPU Engine] Device selected: NVIDIA A100 Tensor Core", "[Aura CUDA Loader] Copying Weights model tensors to GPU memory..."]);
    
    let count = 0;
    const interval = setInterval(() => {
      count++;
      if (count === 1) {
        setExecutionLogs(prev => [...prev, "Epoch 10/100 | Step 250/250 - loss: 0.281 - lr: 0.00095"]);
      } else if (count === 2) {
        setExecutionLogs(prev => [...prev, "Epoch 50/100 | Step 250/250 - loss: 0.103 - lr: 0.00050"]);
      } else if (count === 3) {
        setExecutionLogs(prev => [...prev, "Epoch 100/100 | Step 250/250 - loss: 0.034 - lr: 0.00001", "✓ Optimization checks verified.", "✓ Model compiled with PyTorch 2.1 JIT acceleration."]);
        setIsExecutingCell(false);
        setCellExecutionFinished(true);
        clearInterval(interval);
      }
    }, 800);
  };

  // Run cogni-flow simulation
  const runCogniSimulation = () => {
    setIsCogniRunning(true);
    setCogniOutput('Executing statement...');
    setTimeout(() => {
      setCogniOutput(`Finished.
Return code: 0
Output context: {
  "status_code": 200,
  "agent_decision": "integrate_pipeline_modules",
  "reasoning_depth": "98.4%",
  "execution_metrics": "finished in 12ms"
}`);
      setIsCogniRunning(false);
    }, 800);
  };

  // Save the currently active document to Firestore
  const saveActiveNote = async () => {
    if (!user || !activeNote) return;
    setIsSavingNote(true);
    try {
      await updateDoc(doc(db, 'notes', activeNote.id), {
        content: editorContent,
        updatedAt: Date.now()
      });
      
      const logItem = {
        id: Date.now().toString(),
        time: new Date().toLocaleTimeString(),
        desc: `Commited & Saved note: ${activeNote.title}`,
        color: 'text-accent-blue'
      };
      setActivityLogs(logs => [logItem, ...logs.slice(0, 5)]);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.UPDATE, `notes/${activeNote.id}`);
    } finally {
      setIsSavingNote(false);
    }
  };

  // Delete file node
  const deleteNote = async (noteId: string) => {
    if (!window.confirm("Are you sure you want to delete this file node?")) return;
    try {
      await deleteDoc(doc(db, 'notes', noteId));
      if (activeNote?.id === noteId) {
        setActiveNote(null);
      }
      setActivityLogs(logs => [
        { id: Date.now().toString(), time: new Date().toLocaleTimeString(), desc: `Deleted file node shard.`, color: 'text-accent-pink' },
        ...logs.slice(0, 5)
      ]);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `notes/${noteId}`);
    }
  };

  const [isExtractingTasks, setIsExtractingTasks] = useState(false);
  const extractAITasks = async () => {
    if (!activeNote || !activeProjectId || !user) return;
    setIsExtractingTasks(true);
    try {
      const results = await extractTasksFromNote(editorContent);
      if (results && results.length > 0) {
        // Feed them into Firestore automatically!
        for (const item of results) {
          await addDoc(collection(db, 'tasks'), {
            projectId: activeProjectId,
            title: item.title,
            description: '',
            priority: item.priority || 'medium',
            status: 'todo',
            createdBy: user.uid,
            noteId: activeNote.id,
            createdAt: Date.now(),
            updatedAt: Date.now()
          });
        }
        
        // Add success notification chat bubble from Aura Agent
        setChatMessages(prev => [
          ...prev,
          {
            role: 'model',
            content: `🎯 **Excellent Sprints!** I processed the notebook node *${activeNote.title}*, identified **${results.length} core developer challenges**, and successfully synchronized them to your real-time **Agile Sprint Board**! 🚀`,
            timestamp: Date.now()
          }
        ]);
        
        setActivityLogs(logs => [
          { id: Date.now().toString(), time: new Date().toLocaleTimeString(), desc: `Extracted ${results.length} action items via AI.`, color: 'text-accent-purple' },
          ...logs.slice(0, 5)
        ]);
      } else {
        showError("No structured action tickets were parsed in this note context.");
      }
    } catch(err: any) {
      console.error(err);
      showError("Dynamic action items extractor failed to map inputs. " + err.message);
    } finally {
      setIsExtractingTasks(false);
    }
  };

  // Gemini AI Chat triggers with precise note context integrations
  const handleAiSubmit = async () => {
    if (!aiInput.trim()) return;
    const userMsg: Message = {
      role: 'user',
      content: aiInput.trim(),
      timestamp: Date.now()
    };
    setChatMessages(prev => [...prev, userMsg]);
    setAiInput('');
    setIsAiLoading(true);

    try {
      // Create context of active selection OR active files metadata
      const context = activeNote ? `Active file: ${activeNote.title}
File Contents:
${editorContent}
Current Tab: Workspace` : `No active note selected.`;

      const responseText = await generateAIResponse(userMsg.content, context, chatMessages);
      
      const assistantMsg: Message = {
        role: 'model',
        content: responseText,
        timestamp: Date.now()
      };
      setChatMessages(prev => [...prev, assistantMsg]);
    } catch (error: any) {
      console.error(error);
      const isApiKeyError = error.message?.includes("API key") || error.message?.includes("API_KEY") || error.message?.includes("INVALID_ARGUMENT");
      const friendlyDetails = isApiKeyError 
        ? "⚠️ **Google GenAI API Key Configuration Required**\n\nThe API key configured in **Settings > Secrets** is missing or invalid. Please configure your API key in the AI Studio Settings menu to resume AI operations."
        : `⚠️ **Server Communication Error**\n\n${error.message || "An unexpected error occurred. Please try again."}`;
        
      const errorMsg: Message = {
        role: 'model',
        content: friendlyDetails,
        timestamp: Date.now()
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Applying suggestions automatically to active note code
  const acceptAuraOptimization = async () => {
    const optimizedVal = `import torch\nimport torch.nn as nn\n\n# Optimized MLP with BatchNorm & Dropout suggested by Aura AI\nclass NeuralHeads(nn.Module):\n    def __init__(self, input_dim, hidden_dim):\n        super().__init__()\n        self.layer1 = nn.Linear(input_dim, hidden_dim)\n        self.bn1 = nn.BatchNorm1d(hidden_dim)\n        self.dropout = nn.Dropout(p=0.2)\n        self.layer2 = nn.Linear(hidden_dim, hidden_dim // 2)\n        self.bn2 = nn.BatchNorm1d(hidden_dim // 2)\n        self.classifier = nn.Linear(hidden_dim // 2, 10)\n        \n    def forward(self, x):\n        x = torch.relu(self.bn1(self.layer1(x)))\n        x = self.dropout(x)\n        x = torch.relu(self.bn2(self.layer2(x)))\n        return self.classifier(x)`;
    
    setEditorContent(optimizedVal);
    setHasAppliedOptimization(true);
    
    if (activeNote) {
      try {
        await updateDoc(doc(db, 'notes', activeNote.id), {
          content: optimizedVal,
          updatedAt: Date.now()
        });
      } catch (err: any) {
        handleFirestoreError(err, OperationType.UPDATE, `notes/${activeNote.id}`);
      }
    }
    
    // Add success chat bubble from Aura
    setChatMessages(prev => [
      ...prev,
      {
        role: 'model',
        content: "⚡ Perfect! I've injected the optimized 3-Core MLP architecture (NeuralHeads with BatchNorm & Dropout layers) directly into your active editor session and committed changes to Firestore. Ready to compile!",
        timestamp: Date.now()
      }
    ]);
  };

  // Run Template triggers
  const runTemplateCodeSimulation = (template: any) => {
    setSelectedTemplateForRun(template);
    setIsTemplateRunning(true);
    setTemplateRunOutput(`Aura AI compiling template node: ${template.title}...
[System Core] Linking libraries: [${template.tags.join(', ')}]...`);
    
    setTimeout(() => {
      setTemplateRunOutput(prev => prev + `\n[Generation Completed in ${template.stats.includes('avg') ? '1.2s' : '400ms'}!]
Generating fully annotated template module implementation structure:

\`\`\`typescript
/**
 * Developer Template: ${template.title}
 * Compiled for accelerated project execution.
 */
import { GoogleGenAI } from "@google/genai";

export async function runTemplateModule() {
  console.log("Kernel execution started successfully.");
  // Template parameters synced safely.
}
\`\`\``);
      setIsTemplateRunning(false);
    }, 1200);
  };

  // Curated Template list data
  const TEMPLATES_DATA = [
    {
      id: 'rest-api',
      title: 'REST API Generator',
      badge: 'HIGH PERF',
      desc: 'Generates secure, documented FastAPI or Express endpoints from database models & schemas.',
      tags: ['Python', 'Node.js', 'JSON'],
      stats: '⚡ 1.2s avg'
    },
    {
      id: 'sql-opt',
      title: 'SQL Query Optimizer',
      badge: 'ADVANCED',
      desc: 'Refactors complex queries for optimized index matching, shard balancing, and minimal latency.',
      tags: ['PostgreSQL', 'SQL'],
      stats: 'Used 4k times'
    },
    {
      id: 'auth-logic',
      title: 'Auth Logic Boilerplate',
      badge: 'UTILITY',
      desc: 'Implements multi-tenant JWT credentials, OAuth2 protocols, and fine-grained RBAC mechanisms.',
      tags: ['TypeScript', 'Go'],
      stats: '⭐ 4.9/5'
    },
    {
      id: 'dockerize',
      title: 'Dockerize My App',
      badge: 'SHELL',
      desc: 'Configures optimized Dockerfiles containing multi-stage size trims and environment profiles.',
      tags: ['DevOps', 'Bash'],
      stats: '⚡ Instant'
    },
    {
      id: 'unit-test',
      title: 'Unit Test Architect',
      badge: 'AI CORE',
      desc: 'Formulates comprehensive unit test scripts targeting edge-cases and path coverage via Jest/Pytest.',
      tags: ['Jest', 'Pytest'],
      stats: 'Lab Tested'
    },
    {
      id: 'arch-vis',
      title: 'Architecture Visualizer',
      badge: 'DESIGN',
      desc: 'Translates architectural annotations into beautiful high-fidelity visual diagrams.',
      tags: ['Markdown', 'Mermaid'],
      stats: 'Visual'
    }
  ];

  // Filters logic
  const filteredTemplates = TEMPLATES_DATA.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(librarySearch.toLowerCase()) || 
                          t.desc.toLowerCase().includes(librarySearch.toLowerCase());
    
    const matchesLanguage = languageFilter === 'All Languages' || 
                            t.tags.some(tag => tag.toLowerCase() === languageFilter.toLowerCase());
                            
    return matchesSearch && matchesLanguage;
  });

  // Github connection simulation
  const connectGithubRepo = () => {
    if (!githubRepoInput.trim()) return;
    setIsConnectingGithub(true);
    setTimeout(() => {
      setIsConnectedGithub(true);
      setIsConnectingGithub(false);
      // add dynamic log
      setActivityLogs(logs => [
        {
          id: 'gh-connect',
          time: new Date().toLocaleTimeString(),
          desc: `Connected server repo: ${githubRepoInput}`,
          color: 'text-accent-blue'
        },
        ...logs
      ]);
    }, 1500);
  };

  // Refill claim simulation
  const handleRefillCredits = () => {
    setIsRefillingCredits(true);
    setTimeout(() => {
      setApiCredits(prev => Math.min(5000, prev + 1000));
      setIsRefillingCredits(false);
    }, 1000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050b14] text-accent-blue font-mono text-xs uppercase tracking-[0.4em] animate-pulse">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 rounded-full border-2 border-accent-blue border-t-transparent animate-spin"></div>
          Initializing_Aura_Notebook_System...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050b14] p-4 font-sans relative overflow-hidden cyber-grid">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent-blue/5 rounded-full filter blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-purple/5 rounded-full filter blur-[120px] animate-pulse"></div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-slate-950/70 border border-white/5 p-8 rounded-2xl shadow-2xl relative overflow-hidden backdrop-blur-xl"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-blue via-accent-purple to-accent-pink"></div>
          
          <div className="flex items-center gap-2 mb-8">
            <div className="w-2.5 h-2.5 rounded-full bg-accent-blue animate-ping"></div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8] mono">System Authorization Req</span>
          </div>

          <div className="w-14 h-14 bg-gradient-to-tr from-accent-blue/15 to-accent-purple/15 border border-accent-blue/20 rounded-2xl flex items-center justify-center mb-6 cyber-glow">
            <Cpu size={26} className="text-accent-blue" />
          </div>
          
          <h1 className="text-2xl font-bold text-white mb-2 font-display tracking-tight uppercase italic flex items-center gap-2">
            Aura <span className="text-accent-blue font-normal not-italic font-sans">Notebook</span>
          </h1>
          <p className="text-slate-400 mb-8 text-xs leading-relaxed mono">
            [ACCESS_RESTRICTED] // Please authenticate with Google authorization protocol or credentials to claim project space nodes.
          </p>

          <button 
            onClick={handleGoogleLogin} 
            className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-accent-blue to-accent-blue/90 hover:from-accent-blue hover:to-accent-purple text-slate-950 font-bold font-sans py-3 px-4 rounded-xl shadow-lg shadow-accent-blue/15 hover:shadow-accent-purple/15 transition-all text-xs cursor-pointer active:scale-98"
          >
            <LogIn size={16} />
            AUTHORIZE WITH GOOGLE SECURE
          </button>

          <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-mono">NODE: AP-SOUTHEAST-1</span>
            <span className="text-[10px] text-slate-500 font-mono">SSL PINNED</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#050b14] text-text-main overflow-hidden font-sans relative cyber-grid">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none cyber-radial z-0"></div>
      
      {/* GLOBAL ERROR DISP */}
      <AnimatePresence>
        {appError && (
          <motion.div 
            initial={{ y: -50, opacity: 0 }} 
            animate={{ y: 0, opacity: 1 }} 
            exit={{ y: -50, opacity: 0 }} 
            className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-950/80 text-red-200 px-6 py-3 rounded-xl shadow-lg border border-red-500/30 flex items-center gap-3 font-mono text-xs backdrop-blur-md"
          >
            <span className="text-red-400 font-bold font-sans">[!] ERROR:</span> {appError}
          </motion.div>
        )}
      </AnimatePresence>

      {/* SIDEBAR - AURA PLATFORM VIEWSELECTOR */}
      <aside className={cn(
        "w-64 border-r border-white/5 bg-slate-950/70 backdrop-blur-md flex flex-col shrink-0 z-40 transition-transform duration-300 relative h-full",
        isMobileMenuOpen ? "translate-x-0 absolute" : "-translate-x-full md:translate-x-0 md:relative"
      )}>
        {/* HEADER BRAND */}
        <div className="p-5 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-accent-blue/20 to-accent-purple/20 border border-accent-blue/30 flex items-center justify-center">
              <Cpu size={16} className="text-accent-blue" />
            </div>
            <div>
              <span className="font-bold tracking-tight text-white font-display text-sm block">Aura Notebook</span>
              <span className="text-[9px] text-slate-500 font-mono tracking-wider block uppercase">AURA CORE v2.4</span>
            </div>
          </div>
          {isMobileMenuOpen && (
            <button className="md:hidden p-1.5 text-slate-400 hover:text-white" onClick={() => setIsMobileMenuOpen(false)}>
              <X size={16} />
            </button>
          )}
        </div>

        {/* PROJECTS ACCORDION */}
        <div className="px-4 py-3 border-b border-white/5 bg-white/[0.02]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase">Active Project</span>
            <button onClick={() => setIsCreatingProject(true)} className="text-accent-blue hover:text-white transition-colors" title="Launch new project">
              <Plus size={14} />
            </button>
          </div>
          
          <div className="relative">
            <select 
              value={activeProjectId || ''} 
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="w-full bg-slate-900 border border-white/5 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-accent-blue/50 font-medium tracking-tight appearance-none pr-8 shadow-inner"
            >
              {projects.length === 0 ? (
                <option value="">No Active Nodes</option>
              ) : (
                projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))
              )}
            </select>
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* SIDEBAR NAVIGATION LINKS */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1.5 no-scrollbar">
          <button 
            onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all relative font-display",
              activeTab === 'dashboard' 
                ? "bg-gradient-to-r from-accent-purple/15 to-transparent border-l-2 border-accent-purple text-white font-bold" 
                : "text-slate-400 hover:bg-white/[0.02] hover:text-white"
            )}
          >
            <Monitor size={15} className={activeTab === 'dashboard' ? 'text-accent-purple' : 'text-slate-400'} />
            Dashboard
          </button>

          <button 
            onClick={() => { setActiveTab('workspace'); setIsMobileMenuOpen(false); }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all relative font-display",
              activeTab === 'workspace' 
                ? "bg-gradient-to-r from-accent-blue/15 to-transparent border-l-2 border-accent-blue text-white font-bold" 
                : "text-slate-400 hover:bg-white/[0.02] hover:text-white"
            )}
          >
            <Code size={15} className={activeTab === 'workspace' ? 'text-accent-blue' : 'text-slate-400'} />
            Workspace
          </button>

          <button 
            onClick={() => { setActiveTab('library'); setIsMobileMenuOpen(false); }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all relative font-display",
              activeTab === 'library' 
                ? "bg-gradient-to-r from-accent-pink/15 to-transparent border-l-2 border-accent-pink text-white font-bold" 
                : "text-slate-400 hover:bg-white/[0.02] hover:text-white"
            )}
          >
            <Book size={15} className={activeTab === 'library' ? 'text-accent-pink' : 'text-slate-400'} />
            Template Library
          </button>
          
          <button 
            onClick={() => { setActiveTab('models'); setIsMobileMenuOpen(false); }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all relative font-display",
              activeTab === 'models' 
                ? "bg-gradient-to-r from-accent-emerald/15 to-transparent border-l-2 border-accent-emerald text-white font-bold" 
                : "text-slate-400 hover:bg-white/[0.02] hover:text-white"
            )}
          >
            <Bot size={15} className={activeTab === 'models' ? 'text-accent-emerald' : 'text-slate-400'} />
            Neural Models
          </button>

          <button 
            onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all relative font-display",
              activeTab === 'settings' 
                ? "bg-gradient-to-r from-accent-blue/15 to-transparent border-l-2 border-accent-blue text-white font-bold" 
                : "text-slate-400 hover:bg-white/[0.02] hover:text-white"
            )}
          >
            <Settings size={15} className={activeTab === 'settings' ? 'text-accent-blue' : 'text-slate-400'} />
            Settings
          </button>
        </div>

        {/* BOTTOM USER INFO & GPU UTILIZATION BAR */}
        <div className="p-4 border-t border-white/5 bg-slate-900/30 space-y-4">
          {/* GPU UTILIZATION CONTAINER */}
          <div className="bg-slate-950/80 border border-white/5 rounded-xl p-3 shadow-inner">
            <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 mb-1.5 font-bold">
              <span className="flex items-center gap-1">
                <Activity size={10} className="text-accent-emerald animate-pulse" />
                GPU UTILIZATION
              </span>
              <span className="text-accent-emerald">41% TEMP 68°C</span>
            </div>
            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-accent-emerald to-accent-blue rounded-full transition-all duration-1000" style={{ width: '41%' }}></div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <img 
                src={user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.displayName}`} 
                alt="Avatar" 
                className="w-9 h-9 rounded-xl border border-accent-blue/15 shadow-md bg-accent-blue/5"
                referrerPolicy="no-referrer"
              />
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-slate-200 truncate leading-tight tracking-tight">{user.displayName || 'Dev Engine'}</span>
                <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">WORKSPACE FREE</span>
              </div>
            </div>
            <button onClick={handleLogout} className="text-slate-500 hover:text-accent-pink transition-colors p-1.5 rounded-lg hover:bg-white/[0.02]" title="Shutdown login session">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* INDEPENDENT WORKSPACE WRAPPER */}
      <section className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        
        {/* TOP COMPREHENSIVE WINDOW HEADER */}
        <header className="h-[64px] border-b border-white/5 bg-slate-950/50 backdrop-blur-md flex items-center justify-between px-6 shrink-0 z-30">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 text-slate-400 hover:text-white" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono text-[#38bdf8] uppercase tracking-widest font-bold">Aura //</span>
              <h2 className="text-md font-display font-bold text-white uppercase tracking-tight">
                {activeTab === 'dashboard' && 'Developer Dashboard'}
                {activeTab === 'workspace' && 'Interactive Notebook Node'}
                {activeTab === 'library' && 'Curated Template Library'}
                {activeTab === 'models' && 'Neural Models Hub'}
                {activeTab === 'settings' && 'System Parameters'}
              </h2>
            </div>
          </div>

          {/* MAIN HEADER HORIZONTAL VIEW SWITCHER */}
          <div className="hidden md:flex bg-slate-900/60 p-1 rounded-xl border border-white/5 max-w-sm">
            <button 
              onClick={() => setActiveTab('dashboard')} 
              className={cn("px-4 py-1.5 text-xs font-semibold rounded-lg transition-all font-display", activeTab === 'dashboard' ? "bg-bg-surface text-white hover:text-white cyber-glow" : "text-slate-400 hover:text-slate-200")}
            >
              Dashboard
            </button>
            <button 
              onClick={() => setActiveTab('workspace')} 
              className={cn("px-4 py-1.5 text-xs font-semibold rounded-lg transition-all font-display", activeTab === 'workspace' ? "bg-bg-surface text-white hover:text-white cyber-glow" : "text-slate-400 hover:text-slate-200")}
            >
              Workspace
            </button>
            <button 
              onClick={() => setActiveTab('library')} 
              className={cn("px-4 py-1.5 text-xs font-semibold rounded-lg transition-all font-display", activeTab === 'library' ? "bg-bg-surface text-white hover:text-white cyber-glow" : "text-slate-400 hover:text-slate-200")}
            >
              Library
            </button>
          </div>

          {/* HEADER OPTIONS */}
          <div className="flex items-center gap-2">
            <div className="relative hidden md:block">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input 
                type="text" 
                placeholder="Search workspace..."
                className="bg-slate-900/80 border border-white/5 rounded-full pl-8 pr-4 py-1 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-accent-blue/30 w-44 transition-all"
              />
            </div>

            <button className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.02] rounded-lg transition-all relative">
              <Bell size={16} />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent-purple animate-ping"></span>
            </button>

            <button className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.02] rounded-lg transition-all">
              <History size={16} />
            </button>

            <button className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.02] rounded-lg transition-all">
              <HelpCircle size={16} />
            </button>
          </div>
        </header>

        {/* COMPILATION VIEWS RENDER ZONE */}
        <div className="flex-1 overflow-y-auto no-scrollbar relative z-10 flex flex-col">
          
          {/* ==================== 1. DASHBOARD TAB VIEW ==================== */}
          {activeTab === 'dashboard' && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 md:p-8 space-y-8 flex-1 max-w-7xl w-full mx-auto"
            >
              {/* API KEY CONFIGURATION REMINDER BANNER */}
              {!userApiKey && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-r from-accent-blue/10 via-accent-purple/10 to-transparent border border-accent-blue/20 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg shadow-accent-blue/5"
                >
                  <div className="flex items-start md:items-center gap-4">
                    <div className="w-10 h-10 bg-accent-blue/10 rounded-xl border border-accent-blue/30 flex items-center justify-center text-accent-blue shrink-0">
                      <Key size={18} className="animate-pulse" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm flex items-center gap-2">
                        Customize Your Gemini AI Key
                        <span className="bg-accent-blue/20 text-accent-blue text-[9px] px-2 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider">Free & Paid Support</span>
                      </h4>
                      <p className="text-slate-350 text-xs mt-1 leading-relaxed">
                        To guarantee high-throughput, private streams, and full access, configure your personal Google Gemini API key. Restores fast response metrics!
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 self-start md:self-auto">
                    <button 
                      onClick={() => setActiveTab('settings')}
                      className="px-4 py-2 bg-accent-blue hover:bg-accent-blue/90 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all active:scale-98 cursor-pointer"
                    >
                      <Settings size={13} />
                      Set Up Key Now
                    </button>
                  </div>
                </motion.div>
              )}

              {/* TOP HERO ANNOUNCEMENT GRID */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* 1ST HERO ACTION BLOCK */}
                <div 
                  onClick={() => setActiveTab('workspace')}
                  className="bg-gradient-to-br from-bg-surface to-bg-card border border-white/5 p-6 rounded-2xl group hover:border-accent-blue/40 shadow-xl relative overflow-hidden transition-all duration-300 cursor-pointer"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-accent-blue/5 rounded-full filter blur-2xl group-hover:bg-accent-blue/10 transition-all"></div>
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 bg-accent-blue/10 rounded-2xl border border-accent-blue/20 flex items-center justify-center text-accent-blue shadow-inner group-hover:scale-105 transition-transform">
                      <Plus size={20} className="animate-pulse" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-md tracking-tight group-hover:text-accent-blue transition-colors">Create New AI Notebook</h3>
                      <p className="text-slate-400 text-xs mt-1">Boot a fresh Jupyter-style neural node config on A100 kernel.</p>
                    </div>
                  </div>
                </div>

                {/* 2ND HERO ACTION BLOCK */}
                <div 
                  onClick={() => {
                    if(!isConnectedGithub) {
                      setGithubRepoInput('shan2099/aura-transformer-kernel');
                      setIsConnectingGithub(true);
                    }
                  }}
                  className="bg-gradient-to-br from-bg-surface to-bg-card border border-white/5 p-6 rounded-2xl group hover:border-accent-purple/40 shadow-xl relative overflow-hidden transition-all duration-300 cursor-pointer"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-accent-purple/5 rounded-full filter blur-2xl group-hover:bg-accent-purple/10 transition-all"></div>
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 bg-accent-purple/10 rounded-2xl border border-accent-purple/20 flex items-center justify-center text-accent-purple shadow-inner group-hover:scale-105 transition-transform">
                      <Database size={18} />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-md tracking-tight group-hover:text-accent-purple transition-colors">
                        {isConnectedGithub ? 'Repo Linked ✓' : 'Connect GitHub'}
                      </h3>
                      <p className="text-slate-400 text-xs mt-1">
                        {isConnectedGithub ? 'Active stream: aura-transformer-kernel' : 'Sync code notebooks & register CI/CD deployment logic.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3RD HERO ACTION BLOCK: API CREDITS */}
                <div className="bg-gradient-to-br from-bg-surface to-bg-card border border-white/5 p-6 rounded-2xl shadow-xl relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-white/5 pb-2 mb-3">
                    <span className="font-bold">API CREDITS</span>
                    <button 
                      onClick={handleRefillCredits} 
                      disabled={isRefillingCredits}
                      className="text-accent-blue hover:text-white hover:underline transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {isRefillingCredits ? <RefreshCw size={10} className="animate-spin" /> : <Zap size={10} />}
                      REFILL
                    </button>
                  </div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-2xl font-bold font-display text-white tracking-tight">{apiCredits.toLocaleString()}</span>
                    <span className="text-slate-500 text-xs">/ 5,000 requests</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-accent-blue via-accent-purple to-accent-pink rounded-full transition-all duration-700" style={{ width: `${(apiCredits / 5000) * 100}%` }}></div>
                  </div>
                </div>
              </div>

              {/* CENTER COMPLEX RECENT PROJECTS HEADER */}
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold font-display tracking-tight text-white flex items-center gap-2">
                  <span className="w-1 px-1 h-5 bg-accent-blue rounded"></span>
                  Recent Workspace Nodes
                </h3>
                <button onClick={() => setActiveTab('library')} className="text-xs font-mono text-slate-400 hover:text-accent-blue flex items-center gap-1 transition-colors">
                  View compile assets <ChevronRight size={14} />
                </button>
              </div>

              {/* EXPANDED PROJECT FLOWS Bento Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* CONTAINER CARD 1: NEURAL-SYNC-V4 (TRAINING LOOP SIMULATOR) */}
                <div className="bg-bg-surface/60 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all flex flex-col relative h-[320px]">
                  <div className="absolute top-4 right-4 flex items-center gap-2">
                    <span className="bg-accent-emerald/10 text-accent-emerald text-[9px] px-2 py-0.5 rounded-full font-mono font-bold animate-pulse flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-accent-emerald"></span>
                      TRAINING
                    </span>
                  </div>

                  <h4 className="font-bold text-white text-md tracking-tight mb-1 font-display">Neural-Sync-V4</h4>
                  <p className="text-[11px] text-slate-500 font-mono mb-4">Last edited 2m ago</p>

                  {/* ACTIVE PREVIEW METRICS CONSOLE BOX */}
                  <div className="flex-1 bg-black/50 border border-white/5 rounded-xl p-3 font-mono text-[10px] text-accent-blue/80 overflow-y-auto space-y-1.5 no-scrollbar shadow-inner select-none">
                    <div className="text-slate-400 flex justify-between">
                      <span>Epoch: {trainingEpoch}/100</span>
                      <span className="text-slate-500">A100 Tensor</span>
                    </div>
                    <div className="text-[#38bdf8]">
                      &gt; model.fit(train_data, epochs=100)
                    </div>
                    <div className="text-[#38bdf8] border-t border-white/5 pt-1.5">
                      loss: <span className="text-accent-purple font-bold">{trainingLoss}</span>
                    </div>
                    <div className="text-[#38bdf8]">
                      acc: <span className="text-accent-pink font-bold">{trainingAcc}</span>
                    </div>
                    <div className="w-full bg-slate-900 h-1 rounded-full mt-2 overflow-hidden">
                      <div className="bg-accent-purple h-full transition-all duration-300" style={{ width: `${trainingEpoch}%` }}></div>
                    </div>
                  </div>

                  {/* FOOTER ACTIONS */}
                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                    <div className="flex -space-x-1.5">
                      <span className="w-5 h-5 rounded-full bg-accent-blue/15 border border-slate-900 flex items-center justify-center text-[8px] font-bold text-accent-blue font-mono">U1</span>
                      <span className="w-5 h-5 rounded-full bg-accent-purple/15 border border-slate-900 flex items-center justify-center text-[8px] font-bold text-accent-purple font-mono">AI</span>
                    </div>
                    <button 
                      onClick={() => setIsTrainingLive(!isTrainingLive)}
                      className={cn(
                        "p-1.5 rounded-lg border text-[10px] uppercase font-mono tracking-wider transition-all cursor-pointer flex items-center gap-1",
                        isTrainingLive 
                          ? "bg-amber-950/20 text-amber-300 border-amber-500/20 hover:bg-amber-500/10"
                          : "bg-accent-emerald/10 text-accent-emerald border-accent-emerald/20 hover:bg-accent-emerald/20"
                      )}
                    >
                      {isTrainingLive ? <Square size={10} /> : <Play size={10} />}
                      {isTrainingLive ? 'Pause Sync' : 'Resume Sync'}
                    </button>
                  </div>
                </div>

                {/* CONTAINER CARD 2: COGNITO FLOW PLAYGROUND */}
                <div className="bg-bg-surface/60 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all flex flex-col relative h-[320px]">
                  <div className="absolute top-4 right-4 flex items-center gap-2">
                    <span className="bg-accent-blue/10 text-accent-blue text-[9px] px-2 py-0.5 rounded-full font-mono font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse"></span>
                      READY
                    </span>
                  </div>

                  <h4 className="font-bold text-white text-md tracking-tight mb-1 font-display">Cogni-Flow-LLM</h4>
                  <p className="text-[11px] text-slate-500 font-mono mb-4">Last edited 4h ago</p>

                  <div className="flex-1 flex flex-col gap-2">
                    <div className="bg-slate-900/60 p-2 border border-white/5 rounded-lg">
                      <input 
                        type="text" 
                        value={cogniCodeInput}
                        onChange={(e) => setCogniCodeInput(e.target.value)}
                        className="w-full bg-transparent border-none text-[10px] font-mono text-slate-200 focus:outline-none"
                      />
                    </div>
                    <div className="flex-1 bg-black/60 border border-white/5 rounded-xl p-3 font-mono text-[9px] text-[#38bdf8] overflow-y-auto no-scrollbar shadow-inner leading-relaxed whitespace-pre">
                      {cogniOutput}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button className="text-slate-500 hover:text-slate-300 text-xs">
                        <Share2 size={13} />
                      </button>
                    </div>
                    <button 
                      onClick={runCogniSimulation}
                      disabled={isCogniRunning}
                      className="px-2.5 py-1.5 bg-accent-blue/10 hover:bg-accent-blue/20 text-accent-blue border border-accent-blue/20 rounded-lg text-[10px] font-semibold tracking-tight transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      {isCogniRunning ? <RefreshCw size={10} className="animate-spin" /> : <Play size={10} />}
                      Run Code
                    </button>
                  </div>
                </div>

                {/* CONTAINER CARD 3: DATAVIZ ACTIVE COMPONENT */}
                <div className="bg-bg-surface/60 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all flex flex-col relative h-[320px]">
                  <div className="absolute top-4 right-4 flex items-center gap-2">
                    <span className="bg-slate-800 text-slate-400 text-[9px] px-2 py-0.5 rounded-full font-mono font-bold">
                      IDLE
                    </span>
                  </div>

                  <h4 className="font-bold text-white text-md tracking-tight mb-1 font-display">DataViz-Module</h4>
                  <p className="text-[11px] text-slate-500 font-mono mb-4">Last edited 2d ago</p>

                  <div className="flex-1 flex flex-col items-center justify-center p-2 bg-slate-950/40 border border-white/5 rounded-xl relative overflow-hidden">
                    {/* SVG GRAPH PLOTTING DIRECTLY */}
                    <svg className="w-full h-24 stroke-accent-blue fill-none" viewBox="0 0 100 40">
                      <path d="M 0 35 Q 20 20, 40 30 T 80 5 T 100 25" strokeWidth="2" />
                      <line x1="0" y1="35" x2="100" y2="35" stroke="rgba(255,255,255,0.05)" />
                    </svg>
                    <span className="text-[9px] font-mono text-slate-500 mt-2">loss decay convergence viz</span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>v2.1.4 Stable</span>
                    <button className="text-slate-400 hover:text-white" title="View details">
                      <History size={13} />
                    </button>
                  </div>
                </div>
              </div>

              {/* BOTTOM TWO PANELS SECTION */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                
                {/* SCRUM AGILE COLLABORATIVE BOARD AND WORKSPACE TASK MANAGER */}
                <div className="bg-bg-surface/60 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all flex flex-col h-[280px] overflow-hidden">
                  <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2 shrink-0">
                    <span className="text-[10px] text-accent-purple font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Database size={11} className="text-accent-purple animate-pulse" />
                      AGILE SPRING BOARD
                    </span>
                    <button 
                      onClick={() => setIsCreatingTask(true)}
                      className="text-[10px] text-accent-blue hover:text-white uppercase font-bold tracking-tight transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={11} /> Create Ticket
                    </button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 py-1 select-text">
                    {tasks.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-4">
                        <span className="text-slate-600 text-[10px] italic">No active agile sprint issues found in database. Create custom sprint tasks!</span>
                      </div>
                    ) : (
                      tasks.map(task => {
                        const isTodo = task.status === 'todo';
                        const isProgress = task.status === 'in_progress';
                        const isDone = task.status === 'done';
                        
                        return (
                          <div 
                            key={task.id} 
                            className="bg-slate-900/40 border border-white/5 rounded-xl p-3 hover:border-white/10 transition-all space-y-2 relative group/task"
                          >
                            <div className="flex items-start justify-between">
                              <span className="font-bold text-xs text-white leading-snug tracking-tight select-text">{task.title}</span>
                              <div className="flex items-center gap-1">
                                <span className={cn(
                                  "text-[8px] font-mono font-bold px-1.5 py-0.5 rounded uppercase border",
                                  task.priority === 'high' 
                                    ? "bg-accent-pink/10 text-accent-pink border-accent-pink/20" 
                                    : task.priority === 'medium'
                                    ? "bg-accent-blue/10 text-accent-blue border-accent-blue/20"
                                    : "bg-slate-800 text-slate-400 border-transparent"
                                )}>
                                  {task.priority || 'medium'}
                                </span>
                                <button 
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if(window.confirm("Delete agile issue ticket?")) {
                                      try {
                                        await deleteDoc(doc(db, 'tasks', task.id));
                                      } catch(err) {
                                        console.error(err);
                                      }
                                    }
                                  }}
                                  className="opacity-0 group-hover/task:opacity-100 text-slate-500 hover:text-accent-pink transition-all p-0.5 cursor-pointer"
                                  title="Delete task ticket"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </div>
                            
                            {task.description && (
                              <p className="text-[10px] text-slate-400 leading-normal select-text">{task.description}</p>
                            )}

                            <div className="flex items-center justify-between pt-1 border-t border-white/[0.03] text-[9px]">
                              <span className={cn(
                                "font-mono font-bold rounded px-1.5 py-0.5 uppercase",
                                isTodo && "bg-slate-800 text-slate-400",
                                isProgress && "bg-accent-purple/20 text-accent-purple",
                                isDone && "bg-accent-emerald/20 text-accent-emerald"
                              )}>
                                {task.status.replace('_', ' ')}
                              </span>

                              <div className="flex items-center gap-1.5">
                                {!isDone && (
                                  <button 
                                    onClick={async () => {
                                      const nextStatus = isTodo ? 'in_progress' : 'done';
                                      try {
                                        await updateDoc(doc(db, 'tasks', task.id), { status: nextStatus });
                                      } catch(err) {
                                        console.error(err);
                                      }
                                    }}
                                    className="text-accent-blue hover:text-white font-mono hover:underline font-bold cursor-pointer"
                                  >
                                    Advance ➔
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* DYNAMIC LOGS ACTIVITY STREAM */}
                <div className="md:col-span-2 bg-bg-surface/60 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all flex flex-col h-[280px]">
                  <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
                    <span className="text-xs font-bold font-display tracking-tight text-white uppercase italic">System Activity Stream</span>
                    <span className="text-[9px] text-slate-500 font-mono">SOCKET CONNECTED</span>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-2.5 no-scrollbar py-1">
                    {activityLogs.map(log => (
                      <div key={log.id} className="flex items-start gap-3 border-b border-white/[0.02] pb-2 text-[11px] font-mono leading-relaxed">
                        <span className="text-slate-500 shrink-0">{log.time}</span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={cn("text-[8px] animate-pulse shrink-0", log.color)}>●</span>
                          <span className="text-slate-300 truncate">{log.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* DECORATIVE SVG BEZIER WAVE */}
                  <div className="h-6 overflow-hidden relative opacity-35 mt-2">
                    <svg className="w-full h-full stroke-accent-purple stroke-[1] fill-none" viewBox="0 0 200 20" preserveAspectRatio="none">
                      <path d="M0,10 C40,5 60,18 100,6 C140,5 160,15 200,8" />
                    </svg>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== 2. WORKSPACE TAB VIEW ==================== */}
          {activeTab === 'workspace' && (
            <div className="flex-1 flex overflow-hidden relative">
              
              {/* FILES TREE COLLAPSED DRAWER BOX */}
              <div className="w-60 border-r border-white/5 bg-slate-950/20 flex flex-col shrink-0 overflow-y-auto no-scrollbar">
                
                {/* FILES HEADER */}
                <div className="p-4 border-b border-white/5 flex items-center justify-between bg-slate-900/30">
                  <span className="text-[10px] text-slate-400 font-mono font-bold tracking-wider uppercase flex items-center gap-1.5">
                    <Folder size={12} className="text-accent-blue" />
                    FILES Explorer
                  </span>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => { setIsCreatingFile(true); setNewFileName(''); }}
                      className="text-slate-500 hover:text-white transition-colors cursor-pointer hover:scale-105" 
                      title="Create file node"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                {/* DYNAMIC FIRESTORE FILE TREE COMPONENT */}
                <div className="p-3 space-y-1 overflow-y-auto no-scrollbar max-h-[calc(100vh-180px)]">
                  {notes.length === 0 ? (
                    <div className="text-[10px] text-slate-500 font-mono italic p-2">
                      No files loaded. Click "+" above to boot a file node!
                    </div>
                  ) : (
                    notes.map(note => {
                      const isIpynb = note.title.endsWith('.ipynb');
                      const isPy = note.title.endsWith('.py');
                      const isEnv = note.title.endsWith('.env') || note.title === '.env';
                      const isActive = activeNote?.id === note.id;
                      
                      return (
                        <div 
                          key={note.id}
                          className={cn(
                            "group/file w-full flex items-center justify-between py-1.5 px-2 rounded-lg text-xs font-mono transition-all cursor-pointer border",
                            isActive 
                              ? "bg-accent-blue/10 text-[#38bdf8] font-bold border-accent-blue/15 shadow-inner" 
                              : "text-slate-400 hover:text-slate-200 border-transparent hover:bg-white/[0.01]"
                          )}
                          onClick={() => setActiveNote(note)}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            {isIpynb && <FileText size={12} className={isActive ? "text-[#38bdf8]" : "text-slate-500"} />}
                            {!isIpynb && isPy && <FileCode size={12} className={isActive ? "text-[#38bdf8]" : "text-slate-500"} />}
                            {!isIpynb && !isPy && isEnv && <Settings size={12} className={isActive ? "text-[#38bdf8]" : "text-slate-500"} />}
                            {!isIpynb && !isPy && !isEnv && <FileCode size={12} className={isActive ? "text-[#38bdf8]" : "text-slate-500"} />}
                            
                            <span className="truncate">{note.title}</span>
                          </span>
                          
                          <div className="flex items-center gap-1 shrink-0">
                            {isIpynb && (
                              <span className="text-[8px] bg-accent-blue/20 text-[#38bdf8] px-1 rounded uppercase font-bold text-center">IPY</span>
                            )}
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteNote(note.id);
                              }}
                              className="opacity-0 group-hover/file:opacity-100 p-0.5 text-slate-500 hover:text-accent-pink transition cursor-pointer"
                              title="Delete file node"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* CENTER ACTIVE EDITOR DISPLAY ZONE */}
              <div className="flex-1 flex flex-col bg-slate-950/40 relative overflow-hidden">
                
                {activeNote == null ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
                    <span className="w-12 h-12 rounded-full border border-dashed border-slate-700 flex items-center justify-center text-slate-500 text-lg">📁</span>
                    <div>
                      <h4 className="text-white text-sm font-semibold">No Dynamic File Selected</h4>
                      <p className="text-slate-500 text-xs mt-1">Bootstrap or select a file node on the sidebar explorer to initialize core development.</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col overflow-hidden">
                    
                    {/* CUSTOM EDITOR TOOLBAR AND DYNAMIC SAVE ACTIONS */}
                    <div className="p-4 border-b border-white/5 bg-slate-950/60 flex items-center justify-between shrink-0">
                      <div>
                        <h2 className="text-md font-bold font-display text-white select-text">{activeNote.title}</h2>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {activeNote.title.endsWith('.ipynb') ? 'Interactive Jupyter AI cell engine' : 'Accelerated code execution node'}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {/* EXTRACT ACTION ITEMS VIA AI TASK EXTRACTOR */}
                        <button 
                          onClick={extractAITasks}
                          disabled={isExtractingTasks}
                          className="px-2.5 py-1 bg-gradient-to-r from-accent-purple/15 to-accent-pink/15 hover:from-accent-purple hover:to-accent-pink text-accent-purple hover:text-slate-950 border border-accent-purple/20 hover:border-transparent rounded-lg text-[10.5px] font-bold tracking-tight transition-all cursor-pointer flex items-center gap-1.5 disabled:pointer-events-none"
                          title="Extract tasks from note using Gemini AI"
                        >
                          <Bot size={11} className={isExtractingTasks ? "animate-spin" : "animate-pulse"} />
                          {isExtractingTasks ? 'Extracting...' : 'Extract AI Tasks ⚡'}
                        </button>

                        {/* SAVE FILE */}
                        <button 
                          onClick={saveActiveNote}
                          disabled={isSavingNote}
                          className="px-3 py-1 bg-accent-blue hover:bg-accent-blue/90 text-slate-950 font-bold font-sans rounded-lg text-[10.5px] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isSavingNote ? <RefreshCw size={11} className="animate-spin" /> : <Check size={11} />}
                          Save Changes
                        </button>
                      </div>
                    </div>

                    {/* RENDER MODE: NOTEBOOK VIEW */}
                    {activeNote.title.endsWith('.ipynb') ? (
                      <div className="flex-1 flex flex-col overflow-y-auto no-scrollbar p-6 space-y-6">
                        
                        {/* CELL ACCELERATED PYTHON BLOCK */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h1 className="text-xl font-bold text-white font-display tracking-tight">Transformer Architecture Hyperparameters</h1>
                            <span className="text-[9px] font-mono text-slate-500 uppercase bg-slate-900 border border-white/5 px-2 py-0.5 rounded">
                              SHIELD HARDENED ACTIVATED
                            </span>
                          </div>
                          <p className="text-slate-400 text-xs leading-relaxed max-w-4xl font-sans">
                            Hyperparameter customization node. Type python declarations, execute model optimization grids, and view convergence losses.
                          </p>
                        </div>

                        {/* CORE CELL IN NOTEBOOK */}
                        <div className="border border-white/5 bg-[#070e1b]/80 rounded-2xl overflow-hidden shadow-2xl relative">
                          <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-slate-950/60 font-mono text-[10px] text-slate-500">
                            <div className="flex items-center gap-2">
                              <span className="text-accent-blue font-bold">CELL [1] · PYTHON 3.10</span>
                              <span>(GPU dynamic compiler ready)</span>
                            </div>
                            <button 
                              onClick={executeNotebookCell}
                              disabled={isExecutingCell}
                              className="px-2.5 py-1 bg-accent-blue hover:bg-accent-blue/90 text-slate-950 font-bold font-sans rounded-md text-[10px] transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {isExecutingCell ? <RefreshCw size={10} className="animate-spin" /> : <Play size={9} fill="currentColor" />}
                              Execute Cell
                            </button>
                          </div>

                          <div className="relative">
                            <textarea 
                              value={editorContent}
                              onChange={(e) => setEditorContent(e.target.value)}
                              className="w-full h-44 bg-transparent text-xs text-white p-4 font-mono focus:outline-none focus:ring-0 leading-relaxed border-b border-white/5 resize-none no-scrollbar"
                              spellCheck="false"
                            />
                          </div>

                          {/* EXECUTION LOG CODES */}
                          <div className="p-4 bg-black/50 font-mono text-[10px] text-[#38bdf8] leading-relaxed border-b border-white/5 space-y-1 select-text">
                            {isExecutingCell && (
                              <div className="flex items-center gap-1.5 text-accent-blue animate-pulse">
                                <RefreshCw size={11} className="animate-spin" />
                                <span>Evaluating network gradients over tensor layers...</span>
                              </div>
                            )}
                            {executionLogs.map((log, idx) => (
                              <div key={idx} className={idx === executionLogs.length - 1 ? "text-accent-emerald font-bold" : "text-[#38bdf8]/80"}>
                                {log}
                              </div>
                            ))}
                            {!isExecutingCell && executionLogs.length === 0 && (
                              <span className="text-slate-500 italic">No output rendered yet. Click "Execute Cell" above to run code metrics.</span>
                            )}
                          </div>

                          {cellExecutionFinished && (
                            <div className="px-4 py-1 bg-accent-emerald/5 flex justify-between font-mono text-[9px] text-accent-emerald">
                              <span>✓ Cell execution verified</span>
                              <span>Convergence stable (0.4s)</span>
                            </div>
                          )}
                        </div>

                        {/* VISUAL CURVE AT LEAST RENDER CODES */}
                        <div className="space-y-3">
                          <h3 className="text-xs font-bold text-white font-display tracking-tight uppercase italic flex items-center gap-2">
                            <Activity size={12} className="text-accent-blue animate-pulse" />
                            Visualization of Training Curves
                          </h3>
                          
                          <div className="bg-bg-surface/60 border border-white/5 p-6 rounded-2xl shadow-xl flex flex-col items-center justify-center relative overflow-hidden h-40">
                            <div className="absolute inset-0 bg-[#0c1426] opacity-[0.06] cyber-grid pointer-events-none"></div>
                            
                            {cellExecutionFinished ? (
                              <div className="w-full flex items-center gap-12 justify-around animate-fade-in">
                                <div className="h-full flex flex-col justify-center">
                                  <span className="text-[10px] text-slate-500 font-mono">STABILITY CHECK</span>
                                  <span className="text-xl font-bold font-display text-white tracking-tight mt-1">Loss Curve Stable</span>
                                  <span className="text-accent-emerald text-xs font-mono mt-1 flex items-center gap-1 font-bold">
                                    <Check size={12} />
                                    Optimized convergence
                                  </span>
                                </div>
                                
                                <div className="w-64 h-24 relative flex items-center">
                                  <svg className="w-full h-full stroke-accent-blue stroke-[2.5] fill-none" viewBox="0 0 100 40">
                                    <path d="M 0 35 C 20 25, 40 10, 60 5 T 100 2" className="animate-pulse" />
                                    <circle cx="100" cy="2" r="3" className="fill-accent-purple animate-ping" />
                                  </svg>
                                  <span className="absolute bottom-1 right-1 text-[8px] font-mono text-slate-500">Loss: 0.034</span>
                                </div>
                              </div>
                            ) : (
                              <div className="text-center space-y-2">
                                <span className="w-8 h-8 rounded-full border border-dashed border-slate-500 flex items-center justify-center text-slate-500 text-xs mx-auto">?</span>
                                <p className="text-slate-500 text-xs font-mono italic">Waiting for active kernel session run. Execute CELL[1] to render curves.</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* RENDER MODE: GENERAL TEXT/CODE EDITOR */
                      <div className="flex-1 flex flex-col p-6 space-y-4 overflow-hidden">
                        <div className="flex-1 bg-slate-950/70 border border-white/5 rounded-2xl overflow-hidden flex flex-col shadow-inner">
                          <textarea 
                            value={editorContent} 
                            onChange={(e) => setEditorContent(e.target.value)}
                            className="flex-1 p-6 bg-transparent text-xs text-slate-100 font-mono focus:outline-none resize-none leading-relaxed no-scrollbar"
                            spellCheck="false"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT COLLAPSIBLE AI PANEL: THE HERO AURA AI ASSISTANT */}
              <AnimatePresence>
                {isAiPanelOpen && (
                  <motion.aside 
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 340, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    className="border-l border-white/5 bg-slate-950/60 flex flex-col overflow-hidden z-20 relative shadow-2xl shrink-0"
                  >
                    {/* AURA SIDE DRAWER INTERIOR HEADER */}
                    <div className="p-4 border-b border-white/5 flex items-center justify-between shrink-0 bg-slate-950/50">
                      <span className="text-[11px] text-white font-mono font-bold tracking-wider uppercase flex items-center gap-1.5">
                        <Bot size={14} className="text-accent-blue animate-pulse" />
                        Aura AI Assistant
                      </span>
                      <button onClick={() => setIsAiPanelOpen(false)} className="text-slate-500 hover:text-white pointer-events-auto">
                        <X size={15} />
                      </button>
                    </div>

                    {/* INTERACTIVE FLOATING BOX: CORE CODE SUGGESTION SYSTEM */}
                    {!hasAppliedOptimization && activeNote?.title === 'main.ipynb' && (
                      <div className="p-4 mx-4 mt-4 bg-gradient-to-br from-bg-surface to-bg-card border border-white/5 rounded-2xl shadow-xl space-y-3 relative overflow-hidden shrink-0">
                        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-accent-purple to-accent-pink"></div>
                        
                        <p className="text-xs text-slate-300 leading-relaxed font-sans">
                          I noticed your <code className="bg-slate-900 border border-white/5 px-1 py-0.5 text-accent-blue text-[11px] font-mono rounded">NeuralHeads</code> model uses a single linear layers structure. Would you like to introduce an optimized MLP with BatchNorm &amp; Dropout?
                        </p>

                        <div className="space-y-2">
                          {/* OPTIMIZE ACTION CHAT TRIGGERS */}
                          <button 
                            onClick={acceptAuraOptimization}
                            className="w-full py-1.5 px-3 bg-accent-purple/10 border border-accent-purple/20 hover:bg-accent-purple/20 text-accent-purple hover:text-white rounded-lg text-[10px] font-bold tracking-tight transition-all cursor-pointer text-left flex items-center justify-between group active:scale-98"
                          >
                            <span>Yes, optimize class definition above</span>
                            <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* DYNAMIC SHADOWED PORTAL CARD */}
                    {hasAppliedOptimization && (
                      <div className="p-4 mx-4 mt-4 bg-accent-emerald/5 border border-accent-emerald/20 rounded-2xl shadow-xl space-y-1.5 shrink-0 animate-fade-in">
                        <span className="text-[10px] text-accent-emerald font-mono font-bold uppercase flex items-center gap-1">
                          <CheckCircle2 size={11} />
                          OPTIMIZATION ACTIVE
                        </span>
                        <p className="text-xs text-slate-300 leading-relaxed font-sans">
                          Cuda graph JIT structures compiled. Epoch execution latency projected to fall by 41.2% with loss ceiling reductions.
                        </p>
                      </div>
                    )}

                    {/* AI ASSISTANT CHAT FEED SCROLLABLE AREA */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar select-text">
                      
                      {/* INITIATING SPEECH MESSAGE */}
                      <div className="flex items-start gap-2.5">
                        <div className="w-6.5 h-6.5 rounded-lg bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center text-accent-blue font-mono text-[9px]">
                          AO
                        </div>
                        <div className="bg-slate-900/60 border border-white/5 rounded-2xl px-3.5 py-2.5 max-w-[85%] text-xs text-slate-200 leading-relaxed">
                          Hello developer! I've loaded your workspace environment. I can assist in tuning hyperparameters, generating testing frameworks, or converting complex schemas. Ask me anything.
                        </div>
                      </div>

                      {/* CHAT CHUNK ITERATION */}
                      {chatMessages.map((msg, index) => (
                        <div key={index} className={cn("flex items-start gap-2.5", msg.role === 'user' ? "justify-end" : "justify-start")}>
                          {msg.role !== 'user' && (
                            <div className="w-6.5 h-6.5 rounded-lg bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center text-accent-blue font-mono text-[9px]">
                              AO
                            </div>
                          )}
                          <div className={cn(
                            "rounded-2xl px-3.5 py-2.5 max-w-[85%] text-xs leading-relaxed font-sans whitespace-pre-wrap select-text markdown-body",
                            msg.role === 'user' 
                              ? "bg-accent-blue text-slate-950 font-medium" 
                              : "bg-slate-900/60 border border-white/5 text-slate-200"
                          )}>
                            {msg.role === 'user' ? msg.content : <ReactMarkdown>{msg.content}</ReactMarkdown>}
                          </div>
                        </div>
                      ))}

                      {isAiLoading && (
                        <div className="flex items-center gap-2 text-slate-500 font-mono text-[10px] pl-3 py-1">
                          <RefreshCw size={11} className="animate-spin text-accent-blue" />
                          <span>Aura is calculating query nodes...</span>
                        </div>
                      )}
                    </div>

                    {/* SUGGESTED CHAT MACRO COMMAND CARD */}
                    <div className="px-4 py-2 border-t border-white/5 bg-slate-950/20 grid grid-cols-3 gap-1.5 shrink-0">
                      <button 
                        onClick={() => { setAiInput("Optimize the current neural model parameters for faster execution on 12G limits."); }}
                        className="py-1 bg-slate-900 hover:bg-slate-800 text-[9px] font-semibold text-slate-400 hover:text-white border border-white/5 rounded transition-all cursor-pointer truncate"
                      >
                        Optimize Code
                      </button>
                      <button 
                        onClick={() => { setAiInput("Inspect the workspace cells and locate any potential memory leaks or model bottlenecks."); }}
                        className="py-1 bg-slate-900 hover:bg-slate-800 text-[9px] font-semibold text-slate-400 hover:text-white border border-white/5 rounded transition-all cursor-pointer truncate"
                      >
                        Debug Cells
                      </button>
                      <button 
                        onClick={() => { setAiInput("Describe the PyTorch transformer or MLP network model design."); }}
                        className="py-1 bg-slate-900 hover:bg-slate-800 text-[9px] font-semibold text-slate-400 hover:text-white border border-white/5 rounded transition-all cursor-pointer truncate"
                      >
                        Explain Cell
                      </button>
                    </div>

                    {/* INPUT FORM ZONE */}
                    <div className="p-3 bg-slate-950/80 border-t border-white/5 shrink-0">
                      <div className="relative flex items-center">
                        <textarea 
                          value={aiInput}
                          onChange={(e) => setAiInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleAiSubmit();
                            }
                          }}
                          placeholder="Ask Aura anything..."
                          className="w-full bg-slate-900 border border-white/5 rounded-xl py-2.5 pl-4 pr-11 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-accent-blue/30 max-h-16 resize-none no-scrollbar h-10 select-text"
                        />
                        <button 
                          onClick={handleAiSubmit}
                          disabled={!aiInput.trim() || isAiLoading}
                          className="absolute right-1 text-accent-blue hover:text-white disabled:opacity-30 p-2 transition-all cursor-pointer active:scale-95 text-xs"
                        >
                          <SendIcon size={14} />
                        </button>
                      </div>
                    </div>
                  </motion.aside>
                )}
              </AnimatePresence>

              {/* COLLAPSED FLOATING SIDE HANDLE FOR AI PANEL */}
              {!isAiPanelOpen && (
                <button 
                  onClick={() => setIsAiPanelOpen(true)}
                  className="absolute right-4 bottom-4 w-12 h-12 rounded-full bg-gradient-to-tr from-accent-blue/20 to-accent-purple/20 border border-accent-blue/30 flex items-center justify-center text-accent-blue hover:text-white transition-all shadow-xl hover:scale-105 cursor-pointer z-20 cyber-glow"
                  title="Unlock Aura AI"
                >
                  <Bot size={18} className="animate-pulse" />
                </button>
              )}
            </div>
          )}

          {/* ==================== 3. LIBRARY TAB VIEW ==================== */}
          {activeTab === 'library' && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 md:p-8 space-y-6 flex-1 max-w-7xl w-full mx-auto"
            >
              {/* COMPREHENSIVE SEARCH FILTERS SECTION */}
              <div className="bg-bg-surface/60 border border-white/5 p-6 rounded-2xl shadow-xl space-y-5">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-bold font-display text-white tracking-tight">Template Library</h1>
                    <p className="text-slate-400 text-xs mt-0.5">Accelerate your workflow with pre-built prompts and executable neural compiler models.</p>
                  </div>
                  
                  {/* LANGUAGE AND MODEL DROPDOWNS */}
                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:flex-initial">
                      <select 
                        value={languageFilter} 
                        onChange={(e) => setLanguageFilter(e.target.value)}
                        className="bg-slate-900 border border-white/5 rounded-xl px-4 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-accent-blue/30 w-full md:w-44 appearance-none shadow-inner"
                      >
                        <option value="All Languages">Language: All Languages</option>
                        <option value="Python">Python</option>
                        <option value="Node.js">Node.js</option>
                        <option value="TypeScript">TypeScript</option>
                        <option value="Go">Go</option>
                        <option value="DevOps">Bash / DevOps</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                    </div>

                    <div className="relative flex-1 md:flex-initial">
                      <select 
                        value={modelFilter}
                        onChange={(e) => setModelFilter(e.target.value)}
                        className="bg-slate-900 border border-white/5 rounded-xl px-4 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-accent-blue/30 w-full md:w-40 appearance-none shadow-inner"
                      >
                        <option value="Any Model">Model: Any Model</option>
                        <option value="Gemini 3.5 Flash">Gemini 3.5 Flash</option>
                        <option value="Gemini 3.5 Pro">Gemini 3.5 Pro</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* SEARCH INPUT */}
                <div className="relative w-full">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                  <input 
                    type="text" 
                    placeholder="Search templates, modules, optimization patterns..."
                    value={librarySearch}
                    onChange={(e) => setLibrarySearch(e.target.value)}
                    className="w-full bg-slate-900 border border-white/5 rounded-xl pl-11 pr-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-accent-blue/30 shadow-inner"
                  />
                </div>
              </div>

              {/* TEMPLATES BENTO-GRID */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {filteredTemplates.map(item => (
                  <div key={item.id} className="bg-bg-surface/60 border border-white/5 p-5 rounded-2xl hover:border-white/10 transition-all flex flex-col justify-between h-[230px] group relative">
                    <div className="absolute top-4 right-4 text-slate-400 group-hover:text-white transition-colors">
                      <ExternalLink size={13} />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="bg-accent-blue/10 text-[#38bdf8] text-[8px] font-mono font-bold uppercase px-2 py-0.5 rounded">
                          {item.badge}
                        </span>
                      </div>
                      
                      <h3 className="font-bold text-white text-md tracking-tight font-display mb-1.5 group-hover:text-accent-blue transition-colors">{item.title}</h3>
                      <p className="text-slate-400 text-xs leading-relaxed">{item.desc}</p>
                    </div>

                    <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {item.tags.map(tag => (
                          <span key={tag} className="text-[10px] font-mono text-slate-500 bg-slate-900 border border-white/5 px-2 py-0.5 rounded-md">
                            {tag}
                          </span>
                        ))}
                      </div>
                      
                      <button 
                        onClick={() => runTemplateCodeSimulation(item)}
                        className="px-3 py-1.5 bg-accent-blue/15 hover:bg-accent-blue hover:text-slate-950 font-semibold rounded-lg text-[10px] text-[#38bdf8] tracking-tight transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Zap size={10} />
                        Quick Run ⚡
                      </button>
                    </div>
                  </div>
                ))}
                
                {filteredTemplates.length === 0 && (
                  <div className="md:col-span-3 text-center py-12 text-slate-500 font-mono text-xs italic">
                    No template parameters match index keys. Try again.
                  </div>
                )}
              </div>

              {/* DISMISSABLE AURA V2.4 EDGE PROMO BANNER */}
              {showAuraBanner && (
                <div className="bg-gradient-to-r from-accent-purple/15 via-accent-pink/5 to-transparent border border-accent-purple/20 p-6 rounded-2xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden mt-8">
                  <button className="absolute top-4 right-4 text-slate-500 hover:text-white" onClick={() => setShowAuraBanner(false)}>
                    <X size={15} />
                  </button>
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-accent-purple"></div>
                  
                  <div className="space-y-1">
                    <span className="text-[9px] font-mono font-bold tracking-widest text-accent-purple uppercase">ACTIVE RELEASE: AURA V2.4 EDGE</span>
                    <h3 className="text-md font-bold font-display text-white tracking-tight">Our latest design model optimized for CUDA calculations is live.</h3>
                    <p className="text-xs text-slate-400">Experience 40% faster compile-tuning response rates with local snapshot capabilities.</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button className="bg-accent-purple hover:bg-[#c084fc]/90 text-slate-950 font-bold font-sans py-2 px-4 rounded-xl text-xs shadow-lg shadow-accent-purple/15 transition-all cursor-pointer active:scale-95">
                      Update Kernel
                    </button>
                    <button className="bg-transparent hover:bg-white/[0.02] border border-white/10 text-slate-300 font-bold font-sans py-2 px-4 rounded-xl text-xs transition-all cursor-pointer">
                      Read specs
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ==================== 4. NEURAL MODELS TAB VIEW ==================== */}
          {activeTab === 'models' && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 md:p-8 space-y-6 flex-1 max-w-5xl w-full mx-auto"
            >
              <div className="bg-bg-surface/60 border border-white/5 p-6 rounded-2xl shadow-xl">
                <span className="text-[9px] font-mono text-accent-emerald font-bold tracking-widest uppercase block mb-1">AURA COMPILING CORE</span>
                <h1 className="text-2xl font-bold font-display text-white tracking-tight">Registered LLM Tensors</h1>
                <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">View and choose the active baseline architectures loaded dynamically on the sandboxed A100 GPU limits.</p>
                
                <div className="mt-8 space-y-4">
                  <div className="p-4 bg-slate-900/50 border border-white/5 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center text-accent-blue font-mono font-bold text-xs shadow-inner">
                        A3
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">gemini-3.5-flash</h4>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">ACTIVE PARAM // BASELINE CORE DEPLOYED</p>
                      </div>
                    </div>
                    <span className="bg-accent-emerald/10 text-accent-emerald border border-accent-emerald/20 text-[9px] px-2.5 py-1 rounded-full font-mono font-bold animate-pulse">
                      ● SYSTEM SELECTED
                    </span>
                  </div>

                  <div className="p-4 bg-slate-900/10 border border-white/5 rounded-xl flex items-center justify-between opacity-50">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-center text-accent-purple font-mono font-bold text-xs">
                        T2.6
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">aura-transformer-v2.6-deep</h4>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">70B Parameter dynamic execution block</p>
                      </div>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">STANDBY REGISTERED</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== 5. SETTINGS SYSTEM CONFIGS ==================== */}
          {activeTab === 'settings' && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 md:p-8 space-y-6 flex-1 max-w-4xl w-full mx-auto"
            >
              {/* === 1. PERSONAL GEMINI API CONFIGURATION === */}
              <div className="bg-bg-surface/60 border border-white/5 p-6 rounded-2xl shadow-xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
                      <Key className="text-accent-blue" size={18} />
                      Gemini API Key Configuration
                    </h2>
                    <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">
                      Configure your own free or paid Google Gemini key. User keys are securely cached purely inside your browser localStorage.
                    </p>
                  </div>
                  <div className="shrink-0 flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-full border border-white/5 text-[10px] font-mono">
                    <span className="text-slate-400">Status:</span>
                    {userApiKey ? (
                      <span className="text-accent-emerald uppercase font-bold">● Active Custom ({apiKeyTier})</span>
                    ) : (
                      <span className="text-accent-purple uppercase font-bold">● Shared Workspace Default</span>
                    )}
                  </div>
                </div>

                <div className="border-t border-white/5 pt-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* API Key Input */}
                    <div className="md:col-span-2 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] text-slate-400 font-mono font-bold uppercase block">Personal API Key</label>
                        <button 
                          onClick={() => setShowApiKey(!showApiKey)}
                          className="text-slate-500 hover:text-white font-normal text-[10px] lowercase tracking-tight flex items-center gap-1"
                          type="button"
                        >
                          {showApiKey ? (
                            <>
                              <EyeOff size={11} /> hide key
                            </>
                          ) : (
                            <>
                              <Eye size={11} /> preview key
                            </>
                          )}
                        </button>
                      </div>
                      <div className="relative">
                        <input 
                          type={showApiKey ? "text" : "password"}
                          value={tempApiKey}
                          onChange={(e) => setTempApiKey(e.target.value)}
                          placeholder={userApiKey ? "••••••••••••••••••••••••••••••••" : "Paste your Gemini API key (AI Studio / Cloud)..."}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl pl-4 pr-10 py-2 text-xs text-slate-200 focus:outline-none focus:border-accent-blue/40 font-mono" 
                        />
                        <Key size={12} className="absolute right-3.5 top-3.5 text-slate-500 pointer-events-none" />
                      </div>
                    </div>

                    {/* Tier Selection */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 font-mono font-bold uppercase block">API Key Tier</label>
                      <select 
                        value={tempApiTier} 
                        onChange={(e) => setTempApiTier(e.target.value as 'free' | 'paid')}
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none appearance-none cursor-pointer"
                      >
                        <option value="free">Free Tier (Standard Rates)</option>
                        <option value="paid">Paid Premium (High Resource Limit)</option>
                      </select>
                    </div>
                  </div>

                  {/* Actions & Connection Tests */}
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/40 p-4 border border-white/5 rounded-xl">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleSaveKey(tempApiKey, tempApiTier)}
                        disabled={!tempApiKey}
                        className="px-4 py-2 bg-accent-blue hover:bg-accent-blue/90 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all active:scale-98 cursor-pointer"
                      >
                        <Check size={13} />
                        Apply & Save Key
                      </button>

                      <button
                        onClick={() => handleTestKey(tempApiKey)}
                        disabled={!tempApiKey || testStatus === 'testing'}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        {testStatus === 'testing' ? (
                          <>
                            <RefreshCw size={13} className="animate-spin" />
                            Verifying...
                          </>
                        ) : (
                          <>
                            <Zap size={13} className="text-accent-yellow" />
                            Test Connection
                          </>
                        )}
                      </button>

                      {userApiKey && (
                        <button
                          onClick={handleClearKey}
                          className="px-4 py-2 border border-red-500/20 text-red-400 hover:bg-red-500/10 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Trash2 size={13} />
                          Clear Custom Key
                        </button>
                      )}
                    </div>

                    {/* Connection Test Result Messages */}
                    {testStatus !== 'idle' && (
                      <div className={cn(
                        "text-xs px-3 py-1.5 rounded-lg font-mono border",
                        testStatus === 'success' ? "bg-accent-emerald/10 border-accent-emerald/20 text-accent-emerald" :
                        testStatus === 'error' ? "bg-red-500/10 border-red-500/20 text-red-405" :
                        "bg-accent-blue/10 border-accent-blue/20 text-accent-blue animate-pulse"
                      )}>
                        {testResult || "Verifying endpoints..."}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* === 2. SYSTEM PARAMETERS === */}
              <div className="bg-bg-surface/60 border border-white/5 p-6 rounded-2xl shadow-xl space-y-6">
                <div>
                  <h1 className="text-lg font-bold font-display text-white">CUDA System Parameters</h1>
                  <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">Modify compile scales, cache metrics, and memory layout configurations.</p>
                </div>

                <div className="border-t border-white/5 pt-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 font-mono font-bold uppercase block">CUDA CACHE REFRESH RATES</label>
                      <input 
                        type="text" 
                        defaultValue="800ms"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none" 
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 font-mono font-bold uppercase block">AURA ACCELERATION SCALE</label>
                      <select className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none appearance-none">
                        <option>Maximum (A100 JIT Pinned)</option>
                        <option>Standard balance mode</option>
                        <option>Power save (Low latency)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {/* CONNECT GITHUB FLOW SLIDING DIALOG */}
      <AnimatePresence>
        {isConnectingGithub && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setIsConnectingGithub(false)}></div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-slate-950 border border-white/10 p-6 rounded-2xl shadow-2xl space-y-4 text-left z-10"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h3 className="text-md font-bold font-display text-white">Connect GitHub Repository</h3>
                <button onClick={() => setIsConnectingGithub(false)} className="text-slate-500 hover:text-white">
                  <X size={15} />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">REPOSITORY SHARD VALUE</label>
                <input 
                  type="text" 
                  value={githubRepoInput}
                  onChange={(e) => setGithubRepoInput(e.target.value)}
                  placeholder="username/repository-name"
                  className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent-blue/30 shadow-inner"
                />
              </div>

              <button 
                onClick={connectGithubRepo}
                className="w-full py-2.5 bg-accent-blue text-slate-950 font-bold font-sans rounded-xl text-xs tracking-tight transition-all cursor-pointer hover:bg-accent-purple hover:text-white flex items-center justify-center gap-1.5 active:scale-98"
              >
                <Database size={13} />
                LINK CORE REPO
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* QUICK RUN SIMULATION MODAL */}
      <AnimatePresence>
        {selectedTemplateForRun && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setSelectedTemplateForRun(null)}></div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-2xl bg-slate-950 border border-white/10 p-6 rounded-2xl shadow-2xl space-y-4 text-left z-10"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <h3 className="text-md font-bold font-display text-white">Compile Output: {selectedTemplateForRun.title}</h3>
                  <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider mt-0.5 block">TEMPORARY LOCAL RUN DATA</span>
                </div>
                <button onClick={() => setSelectedTemplateForRun(null)} className="text-slate-500 hover:text-white">
                  <X size={15} />
                </button>
              </div>

              <div className="bg-black/80 border border-white/5 p-4 rounded-xl h-96 overflow-y-auto no-scrollbar font-mono text-[10.5px] text-[#38bdf8] whitespace-pre leading-relaxed shadow-inner scroll-smooth select-text">
                {isTemplateRunning ? (
                  <div className="flex items-center gap-2 animate-pulse">
                    <RefreshCw size={12} className="animate-spin" />
                    <span>Aura parser executing steps...</span>
                  </div>
                ) : (
                  templateRunOutput
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button 
                  onClick={() => {
                    // Copy text simulation
                    navigator.clipboard.writeText(templateRunOutput);
                  }}
                  className="px-4 py-2 hover:bg-white/[0.02] border border-white/10 text-slate-300 font-bold font-sans rounded-xl text-xs transition-all cursor-pointer"
                >
                  Copy code snippet
                </button>
                <button 
                  onClick={() => {
                    const compiledText = selectedTemplateForRun.id === 'rest-api' 
                      ? "import fastapi\n\n# REST API generated from Template Library\napp = fastapi.FastAPI()\n\n@app.get(\"/items\")\nasync def read_items():\n    return [{\"item_id\": \"Aura-Sync-1\"}]"
                      : `# Compiled from template resource: ${selectedTemplateForRun.title}\nprint("Initializing running baseline...")`;

                    setEditorContent(compiledText);
                    if (activeNote) {
                      updateDoc(doc(db, 'notes', activeNote.id), {
                        content: compiledText,
                        updatedAt: Date.now()
                      }).catch(console.error);
                    }
                    setSelectedTemplateForRun(null);
                    setActiveTab('workspace');
                  }}
                  className="px-4 py-2 bg-accent-blue text-slate-950 font-bold font-sans rounded-xl text-xs transition-all cursor-pointer hover:bg-accent-purple hover:text-white"
                >
                  Incorporate to Workspace
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CREATE FILE NODE DIALOG */}
      <AnimatePresence>
        {isCreatingFile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setIsCreatingFile(false)}></div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm bg-slate-950 border border-white/10 p-6 rounded-2xl shadow-2xl space-y-4 text-left z-10"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h3 className="text-md font-bold font-display text-white">Create File Node Shard</h3>
                <button onClick={() => setIsCreatingFile(false)} className="text-slate-500 hover:text-white cursor-pointer">
                  <X size={15} />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">FILE NAME WITH EXTENSION</label>
                <input 
                  type="text" 
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  placeholder="e.g. training.py or logs.env"
                  className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent-blue/30 shadow-inner"
                />
              </div>

              <button 
                onClick={async () => {
                  if (!user || !activeProjectId || !newFileName.trim()) {
                    setIsCreatingFile(false);
                    return;
                  }
                  try {
                    await addDoc(collection(db, 'notes'), {
                      authorId: user.uid,
                      projectId: activeProjectId,
                      title: newFileName.trim(),
                      content: `# Code module: ${newFileName.trim()}\n`,
                      createdAt: Date.now(),
                      updatedAt: Date.now(),
                      tags: [newFileName.trim().split('.').pop() || 'txt']
                    });
                    setIsCreatingFile(false);
                    setNewFileName('');
                  } catch(err) {
                    handleFirestoreError(err, OperationType.CREATE, 'notes');
                  }
                }}
                className="w-full py-2.5 bg-accent-blue text-slate-950 font-bold font-sans rounded-xl text-xs tracking-tight transition-all cursor-pointer hover:bg-accent-purple hover:text-white flex items-center justify-center gap-1.5 active:scale-98"
              >
                <Plus size={13} />
                CREATE FILE NODE
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CREATE AGILE SPRINT INTERACTIVE TICKET */}
      <AnimatePresence>
        {isCreatingTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setIsCreatingTask(false)}></div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm bg-slate-950 border border-white/10 p-6 rounded-2xl shadow-2xl space-y-4 text-left z-10"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h3 className="text-md font-bold font-display text-white">Create Agile Issue Ticket</h3>
                <button onClick={() => setIsCreatingTask(false)} className="text-slate-500 hover:text-white cursor-pointer">
                  <X size={15} />
                </button>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">TICKET TITLE</label>
                  <input 
                    type="text" 
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="e.g. Deploy transformer models to Edge"
                    className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-accent-blue/30 shadow-inner"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">DESCRIPTION</label>
                  <textarea 
                    value={newTaskDesc}
                    onChange={(e) => setNewTaskDesc(e.target.value)}
                    placeholder="e.g. Resolve baseline layer compile conflicts"
                    className="w-full h-20 bg-slate-900 border border-white/5 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-accent-blue/30 shadow-inner resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">PRIORITY LEVEL</label>
                  <select 
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as any)}
                    className="w-full bg-slate-900 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                </div>
              </div>

              <button 
                onClick={async () => {
                  if (!user || !activeProjectId || !newTaskTitle.trim()) {
                    setIsCreatingTask(false);
                    return;
                  }
                  try {
                    await addDoc(collection(db, 'tasks'), {
                      projectId: activeProjectId,
                      title: newTaskTitle.trim(),
                      description: newTaskDesc.trim(),
                      priority: newTaskPriority,
                      status: 'todo',
                      createdBy: user.uid,
                      noteId: activeNote ? activeNote.id : "",
                      createdAt: Date.now(),
                      updatedAt: Date.now()
                    });
                    setIsCreatingTask(false);
                    setNewTaskTitle('');
                    setNewTaskDesc('');
                    setNewTaskPriority('medium');
                  } catch(err) {
                    handleFirestoreError(err, OperationType.CREATE, 'tasks');
                  }
                }}
                className="w-full py-2.5 bg-accent-blue text-slate-950 font-bold font-sans rounded-xl text-xs tracking-tight transition-all cursor-pointer hover:bg-accent-purple hover:text-white flex items-center justify-center gap-1.5 active:scale-98"
              >
                <Plus size={13} />
                COMMIT NEW TICKET
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CREATE NEW PROJECT MODAL */}
      <AnimatePresence>
        {isCreatingProject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setIsCreatingProject(false)}></div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm bg-slate-950 border border-white/10 p-6 rounded-2xl shadow-2xl space-y-4 text-left z-10"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h3 className="text-md font-bold font-display text-white">Create New Project Shard</h3>
                <button onClick={() => setIsCreatingProject(false)} className="text-slate-500 hover:text-white">
                  <X size={15} />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">PROJECT SHARD NAME</label>
                <input 
                  type="text" 
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Neural-Sync-V5"
                  className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent-blue/30 shadow-inner"
                />
              </div>

              <button 
                onClick={createProject}
                className="w-full py-2.5 bg-accent-blue text-slate-950 font-bold font-sans rounded-xl text-xs tracking-tight transition-all cursor-pointer hover:bg-accent-purple hover:text-white flex items-center justify-center gap-1.5 active:scale-98"
              >
                <Plus size={13} />
                CREATE SHARD INDEX
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

// Custom simple inline send icon
function SendIcon({ size }: { size: number }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}
