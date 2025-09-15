import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

// Types
interface FileNode {
  name: string;
  type: 'file' | 'directory';
  path: string;
  children?: FileNode[];
  size?: number;
  modified?: number;
}

interface FileStore {
  // State
  files: Record<string, string>;
  fileTree: FileNode[];
  activeFile: string | null;
  unsavedFiles: Set<string>;
  isLoading: boolean;

  // Actions
  loadFile: (path: string) => Promise<void>;
  saveFile: (path: string, content: string) => Promise<void>;
  createFile: (path: string, content?: string) => Promise<void>;
  deleteFile: (path: string) => Promise<void>;
  renameFile: (oldPath: string, newPath: string) => Promise<void>;
  refreshFileTree: () => Promise<void>;
  setActiveFile: (path: string) => void;
  markUnsaved: (path: string) => void;
  markSaved: (path: string) => void;
}

// API Helper
class FileAPI {
  private baseUrl = 'http://localhost:8000';

  async fetchFile(path: string): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/files/${path}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      return data.content || '';
    } catch (error) {
      console.error('Error fetching file:', error);
      throw error;
    }
  }

  async saveFile(path: string, content: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/files/${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content, path }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error saving file:', error);
      throw error;
    }
  }

  async fetchFileTree(): Promise<FileNode[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/files/`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      return data.files || [];
    } catch (error) {
      console.error('Error fetching file tree:', error);
      return [];
    }
  }

  async createFile(path: string, content: string = ''): Promise<void> {
    return this.saveFile(path, content);
  }

  async deleteFile(path: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/files/${path}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  }
}

const fileAPI = new FileAPI();

// Store Zustand
export const useFileStore = create<FileStore>()(
  subscribeWithSelector((set, get) => ({
    // Initial State
    files: {},
    fileTree: [],
    activeFile: null,
    unsavedFiles: new Set(),
    isLoading: false,

    // Actions
    loadFile: async (path: string) => {
      const { files } = get();

      // Si le fichier est déjà chargé, ne pas le recharger
      if (files[path] !== undefined) {
        return;
      }

      set({ isLoading: true });

      try {
        const content = await fileAPI.fetchFile(path);
        set((state) => ({
          files: { ...state.files, [path]: content },
          isLoading: false,
        }));
      } catch (error) {
        console.error(`Failed to load file ${path}:`, error);
        set({ isLoading: false });

        // Créer un fichier vide si il n'existe pas
        set((state) => ({
          files: { ...state.files, [path]: '' },
        }));
      }
    },

    saveFile: async (path: string, content: string) => {
      try {
        await fileAPI.saveFile(path, content);

        set((state) => {
          const newUnsavedFiles = new Set(state.unsavedFiles);
          newUnsavedFiles.delete(path);

          return {
            files: { ...state.files, [path]: content },
            unsavedFiles: newUnsavedFiles,
          };
        });

        // Rafraîchir l'arbre des fichiers
        get().refreshFileTree();
      } catch (error) {
        console.error(`Failed to save file ${path}:`, error);
        throw error;
      }
    },

    createFile: async (path: string, content: string = '') => {
      try {
        await fileAPI.createFile(path, content);

        set((state) => ({
          files: { ...state.files, [path]: content },
        }));

        get().refreshFileTree();
      } catch (error) {
        console.error(`Failed to create file ${path}:`, error);
        throw error;
      }
    },

    deleteFile: async (path: string) => {
      try {
        await fileAPI.deleteFile(path);

        set((state) => {
          const newFiles = { ...state.files };
          delete newFiles[path];

          const newUnsavedFiles = new Set(state.unsavedFiles);
          newUnsavedFiles.delete(path);

          return {
            files: newFiles,
            unsavedFiles: newUnsavedFiles,
            activeFile: state.activeFile === path ? null : state.activeFile,
          };
        });

        get().refreshFileTree();
      } catch (error) {
        console.error(`Failed to delete file ${path}:`, error);
        throw error;
      }
    },

    renameFile: async (oldPath: string, newPath: string) => {
      const { files } = get();
      const content = files[oldPath];

      if (content !== undefined) {
        try {
          // Créer le nouveau fichier
          await get().createFile(newPath, content);

          // Supprimer l'ancien
          await get().deleteFile(oldPath);

          // Mettre à jour activeFile si nécessaire
          set((state) => ({
            activeFile: state.activeFile === oldPath ? newPath : state.activeFile,
          }));
        } catch (error) {
          console.error(`Failed to rename file ${oldPath} to ${newPath}:`, error);
          throw error;
        }
      }
    },

    refreshFileTree: async () => {
      try {
        const fileTree = await fileAPI.fetchFileTree();
        set({ fileTree });
      } catch (error) {
        console.error('Failed to refresh file tree:', error);
      }
    },

    setActiveFile: (path: string) => {
      set({ activeFile: path });

      // Charger le fichier s'il n'est pas déjà chargé
      const { files } = get();
      if (files[path] === undefined) {
        get().loadFile(path);
      }
    },

    markUnsaved: (path: string) => {
      set((state) => {
        const newUnsavedFiles = new Set(state.unsavedFiles);
        newUnsavedFiles.add(path);
        return { unsavedFiles: newUnsavedFiles };
      });
    },

    markSaved: (path: string) => {
      set((state) => {
        const newUnsavedFiles = new Set(state.unsavedFiles);
        newUnsavedFiles.delete(path);
        return { unsavedFiles: newUnsavedFiles };
      });
    },
  }))
);

// Auto-save functionality
let autoSaveTimeout: NodeJS.Timeout;

// Subscribe to file changes for auto-save
useFileStore.subscribe(
  (state) => state.files,
  (files, previousFiles) => {
    // Détecter les changements et déclencher l'auto-save
    Object.keys(files).forEach((path) => {
      if (files[path] !== previousFiles[path]) {
        // Marquer comme non sauvé
        useFileStore.getState().markUnsaved(path);

        // Auto-save après 2 secondes
        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(() => {
          useFileStore.getState().saveFile(path, files[path]);
        }, 2000);
      }
    });
  },
  { equalityFn: (a, b) => JSON.stringify(a) === JSON.stringify(b) }
);

export default useFileStore;