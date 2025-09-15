import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

// Types pour les agents
export interface Agent {
  id: string;
  name: string;
  type: AgentType;
  status: AgentStatus;
  description: string;
  icon: string;
  color: string;
  capabilities: string[];
  terminal?: {
    id: string;
    active: boolean;
    lastOutput?: string;
  };
  metrics?: {
    tasksCompleted: number;
    successRate: number;
    averageResponseTime: number;
  };
}

export type AgentType =
  | 'general'
  | 'file'
  | 'git'
  | 'build'
  | 'test'
  | 'deploy'
  | 'debug'
  | 'ai'
  | 'database'
  | 'api';

export type AgentStatus = 'idle' | 'active' | 'busy' | 'error' | 'offline';

export interface AgentTask {
  id: string;
  agentId: string;
  type: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
  result?: any;
  error?: string;
}

export interface AgentMessage {
  id: string;
  agentId: string;
  content: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
  metadata?: any;
}

interface AgentStore {
  // État des agents
  agents: Record<string, Agent>;
  tasks: AgentTask[];
  messages: AgentMessage[];
  activeAgent: string | null;
  isSystemEnabled: boolean;

  // Actions principales
  initializeAgents: () => void;
  getAgent: (id: string) => Agent | null;
  updateAgentStatus: (id: string, status: AgentStatus) => void;
  assignTask: (agentId: string, task: Omit<AgentTask, 'id' | 'agentId' | 'createdAt'>) => Promise<string>;
  completeTask: (taskId: string, result?: any) => void;
  failTask: (taskId: string, error: string) => void;

  // Gestion des messages
  addMessage: (message: Omit<AgentMessage, 'id' | 'timestamp'>) => void;
  clearMessages: (agentId?: string) => void;

  // Communication inter-agents
  broadcastToAgents: (message: string, excludeAgent?: string) => void;
  delegateTask: (fromAgent: string, toAgent: string, task: any) => Promise<void>;

  // Métriques et monitoring
  getAgentMetrics: (id: string) => Agent['metrics'];
  getSystemHealth: () => {
    totalAgents: number;
    activeAgents: number;
    tasksInProgress: number;
    systemLoad: number;
  };
}

// Configuration des agents par défaut
const DEFAULT_AGENTS: Omit<Agent, 'metrics'>[] = [
  {
    id: 'general',
    name: '🤖 Claude Code',
    type: 'general',
    status: 'idle',
    description: 'Assistant général pour le développement',
    icon: '🤖',
    color: '#4F46E5',
    capabilities: [
      'Développement général',
      'Questions/Réponses',
      'Coordination d\'équipe',
      'Planification'
    ]
  },
  {
    id: 'file-agent',
    name: '📁 File Manager',
    type: 'file',
    status: 'idle',
    description: 'Gestion des fichiers et navigation',
    icon: '📁',
    color: '#059669',
    capabilities: [
      'Navigation fichiers',
      'Création/Suppression',
      'Recherche de contenu',
      'Synchronisation'
    ]
  },
  {
    id: 'git-agent',
    name: '🔄 Git Assistant',
    type: 'git',
    status: 'idle',
    description: 'Opérations Git et versioning',
    icon: '🔄',
    color: '#DC2626',
    capabilities: [
      'Commits automatiques',
      'Branch management',
      'Pull requests',
      'Merge conflicts'
    ]
  },
  {
    id: 'build-agent',
    name: '🔨 Build Master',
    type: 'build',
    status: 'idle',
    description: 'Build, compilation et packaging',
    icon: '🔨',
    color: '#D97706',
    capabilities: [
      'Compilation TypeScript',
      'Bundling assets',
      'Optimisation',
      'Production builds'
    ]
  },
  {
    id: 'test-agent',
    name: '🧪 Test Runner',
    type: 'test',
    status: 'idle',
    description: 'Tests automatisés et qualité',
    icon: '🧪',
    color: '#7C3AED',
    capabilities: [
      'Tests unitaires',
      'Tests d\'intégration',
      'Coverage reports',
      'Performance tests'
    ]
  },
  {
    id: 'deploy-agent',
    name: '🚀 Deploy Bot',
    type: 'deploy',
    status: 'idle',
    description: 'Déploiement et CI/CD',
    icon: '🚀',
    color: '#0EA5E9',
    capabilities: [
      'Déploiement automatique',
      'Rollbacks',
      'Health checks',
      'Load balancing'
    ]
  },
  {
    id: 'debug-agent',
    name: '🐛 Debug Master',
    type: 'debug',
    status: 'idle',
    description: 'Débogage et diagnostics',
    icon: '🐛',
    color: '#7C2D12',
    capabilities: [
      'Error tracking',
      'Performance profiling',
      'Log analysis',
      'System diagnostics'
    ]
  },
  {
    id: 'ai-agent',
    name: '🧠 AI Coder',
    type: 'ai',
    status: 'idle',
    description: 'Génération et optimisation IA',
    icon: '🧠',
    color: '#8B5CF6',
    capabilities: [
      'Code generation',
      'Refactoring intelligent',
      'Documentation auto',
      'Code review'
    ]
  },
  {
    id: 'database-agent',
    name: '🗄️ DB Manager',
    type: 'database',
    status: 'idle',
    description: 'Gestion base de données',
    icon: '🗄️',
    color: '#EF4444',
    capabilities: [
      'Migrations',
      'Backup/Restore',
      'Query optimization',
      'Schema management'
    ]
  },
  {
    id: 'api-agent',
    name: '🌐 API Guardian',
    type: 'api',
    status: 'idle',
    description: 'APIs et services externes',
    icon: '🌐',
    color: '#10B981',
    capabilities: [
      'API testing',
      'Rate limiting',
      'Authentication',
      'Service monitoring'
    ]
  }
];

// Création du store
export const useAgentStore = create<AgentStore>()(
  subscribeWithSelector((set, get) => ({
    // État initial
    agents: {},
    tasks: [],
    messages: [],
    activeAgent: null,
    isSystemEnabled: true,

    // Initialiser tous les agents
    initializeAgents: () => {
      const agents: Record<string, Agent> = {};

      DEFAULT_AGENTS.forEach(agentConfig => {
        agents[agentConfig.id] = {
          ...agentConfig,
          metrics: {
            tasksCompleted: 0,
            successRate: 100,
            averageResponseTime: 0
          },
          terminal: {
            id: `terminal-${agentConfig.id}`,
            active: false
          }
        };
      });

      set({ agents });

      // Message de bienvenue du système
      get().addMessage({
        agentId: 'system',
        content: `🚀 MATAT OS Agent System initialisé avec ${Object.keys(agents).length} agents`,
        type: 'success'
      });
    },

    // Obtenir un agent
    getAgent: (id: string) => {
      return get().agents[id] || null;
    },

    // Mettre à jour le statut d'un agent
    updateAgentStatus: (id: string, status: AgentStatus) => {
      set((state) => ({
        agents: {
          ...state.agents,
          [id]: state.agents[id] ? {
            ...state.agents[id],
            status
          } : state.agents[id]
        }
      }));
    },

    // Assigner une tâche à un agent
    assignTask: async (agentId: string, task: Omit<AgentTask, 'id' | 'agentId' | 'createdAt'>) => {
      const taskId = `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const newTask: AgentTask = {
        ...task,
        id: taskId,
        agentId,
        createdAt: new Date(),
        status: 'pending'
      };

      set((state) => ({
        tasks: [...state.tasks, newTask]
      }));

      // Marquer l'agent comme occupé
      get().updateAgentStatus(agentId, 'busy');

      // Message de notification
      get().addMessage({
        agentId,
        content: `📋 Nouvelle tâche assignée: ${task.description}`,
        type: 'info'
      });

      // Simuler l'exécution de la tâche
      setTimeout(() => {
        // Marquer comme en cours
        set((state) => ({
          tasks: state.tasks.map(t =>
            t.id === taskId ? { ...t, status: 'running' } : t
          )
        }));

        get().updateAgentStatus(agentId, 'active');

        // Simuler completion après délai
        const executionTime = 2000 + Math.random() * 3000;
        setTimeout(() => {
          get().completeTask(taskId, { success: true, executionTime });
        }, executionTime);

      }, 500);

      return taskId;
    },

    // Compléter une tâche
    completeTask: (taskId: string, result?: any) => {
      set((state) => {
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return state;

        return {
          tasks: state.tasks.map(t =>
            t.id === taskId ? {
              ...t,
              status: 'completed',
              completedAt: new Date(),
              result
            } : t
          )
        };
      });

      // Mettre à jour les métriques de l'agent
      const task = get().tasks.find(t => t.id === taskId);
      if (task) {
        const agent = get().agents[task.agentId];
        if (agent?.metrics) {
          set((state) => ({
            agents: {
              ...state.agents,
              [task.agentId]: {
                ...agent,
                status: 'idle',
                metrics: {
                  tasksCompleted: agent.metrics!.tasksCompleted + 1,
                  successRate: Math.round(
                    ((agent.metrics!.successRate * agent.metrics!.tasksCompleted) + 100) /
                    (agent.metrics!.tasksCompleted + 1)
                  ),
                  averageResponseTime: result?.executionTime || agent.metrics!.averageResponseTime
                }
              }
            }
          }));
        }

        get().addMessage({
          agentId: task.agentId,
          content: `✅ Tâche terminée: ${task.description}`,
          type: 'success'
        });
      }
    },

    // Échouer une tâche
    failTask: (taskId: string, error: string) => {
      set((state) => {
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return state;

        return {
          tasks: state.tasks.map(t =>
            t.id === taskId ? {
              ...t,
              status: 'failed',
              completedAt: new Date(),
              error
            } : t
          )
        };
      });

      // Mettre à jour le statut de l'agent et les métriques
      const task = get().tasks.find(t => t.id === taskId);
      if (task) {
        get().updateAgentStatus(task.agentId, 'error');

        get().addMessage({
          agentId: task.agentId,
          content: `❌ Échec de tâche: ${task.description} - ${error}`,
          type: 'error'
        });
      }
    },

    // Ajouter un message
    addMessage: (message: Omit<AgentMessage, 'id' | 'timestamp'>) => {
      const newMessage: AgentMessage = {
        ...message,
        id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date()
      };

      set((state) => ({
        messages: [...state.messages.slice(-99), newMessage] // Garder les 100 derniers messages
      }));
    },

    // Effacer les messages
    clearMessages: (agentId?: string) => {
      if (agentId) {
        set((state) => ({
          messages: state.messages.filter(m => m.agentId !== agentId)
        }));
      } else {
        set({ messages: [] });
      }
    },

    // Diffuser un message à tous les agents
    broadcastToAgents: (message: string, excludeAgent?: string) => {
      const { agents } = get();

      Object.keys(agents).forEach(agentId => {
        if (agentId !== excludeAgent) {
          get().addMessage({
            agentId,
            content: `📢 Broadcast: ${message}`,
            type: 'info'
          });
        }
      });
    },

    // Déléguer une tâche d'un agent à un autre
    delegateTask: async (fromAgent: string, toAgent: string, task: any) => {
      get().addMessage({
        agentId: fromAgent,
        content: `🔄 Délégation de tâche vers ${get().agents[toAgent]?.name}`,
        type: 'info'
      });

      await get().assignTask(toAgent, {
        type: 'delegated',
        description: `Tâche déléguée par ${get().agents[fromAgent]?.name}: ${task.description}`,
        status: 'pending'
      });
    },

    // Obtenir les métriques d'un agent
    getAgentMetrics: (id: string) => {
      return get().agents[id]?.metrics;
    },

    // Obtenir la santé du système
    getSystemHealth: () => {
      const { agents, tasks } = get();
      const agentList = Object.values(agents);

      return {
        totalAgents: agentList.length,
        activeAgents: agentList.filter(a => a.status === 'active' || a.status === 'busy').length,
        tasksInProgress: tasks.filter(t => t.status === 'running' || t.status === 'pending').length,
        systemLoad: Math.round(
          (tasks.filter(t => t.status === 'running').length / agentList.length) * 100
        )
      };
    }
  }))
);

// Auto-initialisation des agents
setTimeout(() => {
  useAgentStore.getState().initializeAgents();
}, 100);

export default useAgentStore;