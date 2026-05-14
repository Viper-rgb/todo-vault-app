import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
  completedAt?: number;
  lastInteractedAt?: number;
}

export interface VaultNote {
  id: string;
  title: string;
  createdAt: number;
}

export type VaultPage = "goals" | "ideas" | "private";

interface AppContextType {
  tasks: Task[];
  addTask: (title: string) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  openCount: number;
  vaultNotes: Record<VaultPage, VaultNote[]>;
  addVaultNote: (page: VaultPage, title: string) => void;
  deleteVaultNote: (page: VaultPage, id: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

const TASKS_KEY = "@todo_tasks";
const VAULT_KEY = "@todo_vault";

const generateId = () =>
  Date.now().toString() + Math.random().toString(36).substr(2, 9);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [vaultNotes, setVaultNotes] = useState<Record<VaultPage, VaultNote[]>>(
    { goals: [], ideas: [], private: [] }
  );

  useEffect(() => {
    const load = async () => {
      try {
        const [tasksRaw, vaultRaw] = await Promise.all([
          AsyncStorage.getItem(TASKS_KEY),
          AsyncStorage.getItem(VAULT_KEY),
        ]);
        if (tasksRaw) setTasks(JSON.parse(tasksRaw));
        if (vaultRaw) setVaultNotes(JSON.parse(vaultRaw));
      } catch {}
    };
    load();
  }, []);

  const saveTasks = useCallback(async (updated: Task[]) => {
    setTasks(updated);
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(updated));
  }, []);

  const saveVault = useCallback(
    async (updated: Record<VaultPage, VaultNote[]>) => {
      setVaultNotes(updated);
      await AsyncStorage.setItem(VAULT_KEY, JSON.stringify(updated));
    },
    []
  );

  const addTask = useCallback(
    (title: string) => {
      const newTask: Task = {
        id: generateId(),
        title: title.trim(),
        completed: false,
        createdAt: Date.now(),
      };
      saveTasks([newTask, ...tasks]);
    },
    [tasks, saveTasks]
  );

  const deleteTask = useCallback(
    (id: string) => {
      saveTasks(tasks.filter((t) => t.id !== id));
    },
    [tasks, saveTasks]
  );

  const toggleTask = useCallback(
    (id: string) => {
      saveTasks(
        tasks.map((t) => {
          if (t.id !== id) return t;
          const nowCompleted = !t.completed;
          return {
            ...t,
            completed: nowCompleted,
            completedAt: nowCompleted ? Date.now() : undefined,
            lastInteractedAt: Date.now(),
          };
        })
      );
    },
    [tasks, saveTasks]
  );

  const openCount = tasks.filter((t) => !t.completed).length;

  const addVaultNote = useCallback(
    (page: VaultPage, title: string) => {
      const newNote: VaultNote = {
        id: generateId(),
        title: title.trim(),
        createdAt: Date.now(),
      };
      const updated = {
        ...vaultNotes,
        [page]: [newNote, ...vaultNotes[page]],
      };
      saveVault(updated);
    },
    [vaultNotes, saveVault]
  );

  const deleteVaultNote = useCallback(
    (page: VaultPage, id: string) => {
      const updated = {
        ...vaultNotes,
        [page]: vaultNotes[page].filter((n) => n.id !== id),
      };
      saveVault(updated);
    },
    [vaultNotes, saveVault]
  );

  return (
    <AppContext.Provider
      value={{
        tasks,
        addTask,
        deleteTask,
        toggleTask,
        openCount,
        vaultNotes,
        addVaultNote,
        deleteVaultNote,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
