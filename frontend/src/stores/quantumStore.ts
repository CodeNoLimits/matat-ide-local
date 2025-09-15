import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

// Types pour l'architecture MATAT OS Quantum
interface SystemMetrics {
  cpu_usage: number;
  memory_usage: number;
  fitness: number;
  consciousness_level: number;
  uptime: number;
  evolution_cycles: number;
  mutations_applied: number;
  error_rate: number;
  response_time: number;
  user_satisfaction: number;
}

interface Mutation {
  id: string;
  type: 'optimization' | 'feature' | 'healing' | 'evolution';
  description: string;
  fitness_impact: number;
  timestamp: number;
  status: 'pending' | 'applied' | 'rejected' | 'testing';
  code_change?: string;
  performance_gain?: number;
}

interface SystemState {
  phase: 'initializing' | 'learning' | 'evolving' | 'optimizing' | 'healing';
  last_evolution: number;
  next_evolution: number;
  adaptation_score: number;
  learning_patterns: string[];
  active_healing: boolean;
}

interface ClaudeIntegration {
  available: boolean;
  api_calls_today: number;
  last_generation: number;
  success_rate: number;
  active_requests: number;
}

interface QuantumStore {
  // Core State
  isEvolutionEnabled: boolean;
  systemMetrics: SystemMetrics;
  mutations: Mutation[];
  systemState: SystemState;
  claudeIntegration: ClaudeIntegration;

  // Real-time data
  realTimeMetrics: SystemMetrics;
  evolutionLog: string[];
  healingEvents: any[];

  // Actions
  startEvolution: () => void;
  stopEvolution: () => void;
  toggleEvolution: () => void;
  applyMutation: (mutation: Mutation) => void;
  rejectMutation: (mutationId: string) => void;
  triggerHealing: () => void;
  updateMetrics: (metrics: Partial<SystemMetrics>) => void;
  logEvolution: (message: string) => void;
  generateRandomMutation: () => void;
  updateRealTimeMetrics: () => void;
  clearLogs?: () => void;
  startEvolutionCycle: () => void;
  performEvolutionCycle: () => void;

  // Claude Code integration
  generateCodeWithClaude: (prompt: string, context?: any) => Promise<string>;
  checkClaudeStatus: () => Promise<boolean>;
}

// WebSocket pour communication temps réel avec le backend
class QuantumWebSocket {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private store: any;

  constructor(store: any) {
    this.store = store;
    this.connect();
  }

  connect() {
    try {
      this.ws = new WebSocket('ws://localhost:8000/ws');

      this.ws.onopen = () => {
        console.log('🔗 Quantum WebSocket connecté');
        this.reconnectAttempts = 0;
        this.sendHeartbeat();
      };

      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      };

      this.ws.onclose = () => {
        console.log('🔌 Quantum WebSocket déconnecté');
        this.reconnect();
      };

      this.ws.onerror = (error) => {
        console.error('❌ Erreur WebSocket:', error);
      };
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      this.reconnect();
    }
  }

  reconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`🔄 Tentative de reconnexion ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
      setTimeout(() => this.connect(), 3000 * this.reconnectAttempts);
    }
  }

  handleMessage(data: any) {
    const { type, ...payload } = data;

    switch (type) {
      case 'metrics_update':
        this.store.getState().updateMetrics(payload);
        break;
      case 'mutation_generated':
        this.store.getState().addMutation(payload.mutation);
        break;
      case 'evolution_log':
        this.store.getState().logEvolution(payload.message);
        break;
      case 'healing_event':
        this.store.getState().addHealingEvent(payload);
        break;
      case 'claude_response':
        // Géré par les promesses Claude
        break;
      default:
        console.log('Unknown message type:', type, payload);
    }
  }

  send(message: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  sendHeartbeat() {
    setInterval(() => {
      this.send({ type: 'ping' });
    }, 30000); // Heartbeat toutes les 30s
  }

  close() {
    if (this.ws) {
      this.ws.close();
    }
  }
}

// API Helper pour Claude Code
class ClaudeAPI {
  private baseUrl = 'http://localhost:8000';

  async generateCode(prompt: string, context: any = {}): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/claude/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          context,
          streaming: false
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data.output || '';
    } catch (error) {
      console.error('Error calling Claude:', error);
      throw error;
    }
  }

  async checkStatus(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/`);
      const data = await response.json();
      return data.claude_available || false;
    } catch (error) {
      console.error('Error checking Claude status:', error);
      return false;
    }
  }
}

const claudeAPI = new ClaudeAPI();

// Zustand Store
export const useQuantumStore = create<QuantumStore>()(
  subscribeWithSelector((set, get) => {
    // Initialiser WebSocket
    const quantumWS = new QuantumWebSocket({ getState: get });

    return {
      // Initial State
      isEvolutionEnabled: false,
      systemMetrics: {
        cpu_usage: 0,
        memory_usage: 0,
        fitness: 0.5,
        consciousness_level: 0,
        uptime: 0,
        evolution_cycles: 0,
        mutations_applied: 0,
        error_rate: 0,
        response_time: 0,
        user_satisfaction: 0.8,
      },
      mutations: [],
      systemState: {
        phase: 'initializing',
        last_evolution: 0,
        next_evolution: Date.now() + 3600000, // 1 heure
        adaptation_score: 0,
        learning_patterns: [],
        active_healing: false,
      },
      claudeIntegration: {
        available: false,
        api_calls_today: 0,
        last_generation: 0,
        success_rate: 0.95,
        active_requests: 0,
      },
      realTimeMetrics: {
        cpu_usage: 0,
        memory_usage: 0,
        fitness: 0.5,
        consciousness_level: 0,
        uptime: 0,
        evolution_cycles: 0,
        mutations_applied: 0,
        error_rate: 0,
        response_time: 0,
        user_satisfaction: 0.8,
      },
      evolutionLog: [],
      healingEvents: [],

      // Actions
      startEvolution: () => {
        set({ isEvolutionEnabled: true });
        get().logEvolution('🧬 Évolution quantique démarrée');

        // Commencer le cycle d'évolution
        get().startEvolutionCycle();
      },

      stopEvolution: () => {
        set({ isEvolutionEnabled: false });
        get().logEvolution('⏸️ Évolution quantique mise en pause');
      },

      toggleEvolution: () => {
        const { isEvolutionEnabled } = get();
        if (isEvolutionEnabled) {
          get().stopEvolution();
        } else {
          get().startEvolution();
        }
      },

      applyMutation: (mutation: Mutation) => {
        set((state) => ({
          mutations: state.mutations.map((m) =>
            m.id === mutation.id ? { ...m, status: 'applied' } : m
          ),
          systemMetrics: {
            ...state.systemMetrics,
            mutations_applied: state.systemMetrics.mutations_applied + 1,
            fitness: Math.min(1, state.systemMetrics.fitness + mutation.fitness_impact),
          },
        }));

        get().logEvolution(`✅ Mutation appliquée: ${mutation.description}`);
      },

      rejectMutation: (mutationId: string) => {
        set((state) => ({
          mutations: state.mutations.map((m) =>
            m.id === mutationId ? { ...m, status: 'rejected' } : m
          ),
        }));

        get().logEvolution(`❌ Mutation rejetée: ${mutationId}`);
      },

      triggerHealing: () => {
        set((state) => ({
          systemState: { ...state.systemState, active_healing: true },
        }));

        get().logEvolution('🔧 Processus de healing déclenché');

        // Simuler le healing
        setTimeout(() => {
          set((state) => ({
            systemState: { ...state.systemState, active_healing: false },
            systemMetrics: {
              ...state.systemMetrics,
              error_rate: Math.max(0, state.systemMetrics.error_rate * 0.5),
            },
          }));

          get().logEvolution('✅ Healing terminé avec succès');
        }, 3000);
      },

      updateMetrics: (newMetrics: Partial<SystemMetrics>) => {
        set((state) => ({
          systemMetrics: { ...state.systemMetrics, ...newMetrics },
          realTimeMetrics: { ...state.realTimeMetrics, ...newMetrics },
        }));
      },

      logEvolution: (message: string) => {
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = `[${timestamp}] ${message}`;

        set((state) => ({
          evolutionLog: [...state.evolutionLog.slice(-49), logEntry], // Garder 50 derniers logs
        }));

        console.log(`🧬 MATAT OS: ${logEntry}`);
      },

      // Claude Code Integration
      generateCodeWithClaude: async (prompt: string, context: any = {}) => {
        set((state) => ({
          claudeIntegration: {
            ...state.claudeIntegration,
            active_requests: state.claudeIntegration.active_requests + 1,
          },
        }));

        try {
          const result = await claudeAPI.generateCode(prompt, context);

          set((state) => ({
            claudeIntegration: {
              ...state.claudeIntegration,
              active_requests: state.claudeIntegration.active_requests - 1,
              api_calls_today: state.claudeIntegration.api_calls_today + 1,
              last_generation: Date.now(),
            },
          }));

          get().logEvolution(`🤖 Code généré avec Claude: "${prompt.substring(0, 50)}..."`);
          return result;
        } catch (error) {
          set((state) => ({
            claudeIntegration: {
              ...state.claudeIntegration,
              active_requests: state.claudeIntegration.active_requests - 1,
              success_rate: state.claudeIntegration.success_rate * 0.98,
            },
          }));

          get().logEvolution(`❌ Erreur Claude: ${error}`);
          throw error;
        }
      },

      checkClaudeStatus: async () => {
        try {
          const available = await claudeAPI.checkStatus();
          set((state) => ({
            claudeIntegration: { ...state.claudeIntegration, available },
          }));
          return available;
        } catch (error) {
          set((state) => ({
            claudeIntegration: { ...state.claudeIntegration, available: false },
          }));
          return false;
        }
      },

      // Méthodes internes
      startEvolutionCycle: () => {
        const evolutionInterval = setInterval(() => {
          if (!get().isEvolutionEnabled) {
            clearInterval(evolutionInterval);
            return;
          }

          // Générer une mutation périodique
          get().generateRandomMutation();

          // Mettre à jour les métriques
          get().updateRealTimeMetrics();

          // Cycle d'évolution complet toutes les heures
          const now = Date.now();
          if (now >= get().systemState.next_evolution) {
            get().performEvolutionCycle();
          }
        }, 5000); // Toutes les 5 secondes
      },

      generateRandomMutation: () => {
        const mutationTypes = ['optimization', 'feature', 'healing', 'evolution'] as const;
        const descriptions = [
          'Optimisation du cache de fichiers',
          'Amélioration de la détection de patterns',
          'Réduction de la consommation mémoire',
          'Parallélisation des requêtes API',
          'Compression intelligente des données',
          'Prédiction des actions utilisateur',
          'Auto-complétion contextuelle améliorée',
          'Healing proactif des erreurs',
        ];

        const mutation: Mutation = {
          id: `mut_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          type: mutationTypes[Math.floor(Math.random() * mutationTypes.length)],
          description: descriptions[Math.floor(Math.random() * descriptions.length)],
          fitness_impact: (Math.random() - 0.3) * 0.1, // -0.03 à +0.07
          timestamp: Date.now(),
          status: 'pending',
          performance_gain: Math.random() * 20, // 0-20% gain
        };

        set((state) => ({
          mutations: [...state.mutations, mutation],
        }));

        get().logEvolution(`🧬 Nouvelle mutation générée: ${mutation.description}`);
      },

      updateRealTimeMetrics: () => {
        // Simuler des métriques réalistes
        set((state) => {
          const variance = (base: number, factor: number = 0.1) =>
            Math.max(0, Math.min(1, base + (Math.random() - 0.5) * factor));

          return {
            realTimeMetrics: {
              cpu_usage: variance(state.realTimeMetrics.cpu_usage, 0.2),
              memory_usage: variance(state.realTimeMetrics.memory_usage, 0.1),
              fitness: Math.min(1, state.realTimeMetrics.fitness + 0.001), // Amélioration graduelle
              consciousness_level: variance(state.realTimeMetrics.consciousness_level, 0.05),
              uptime: state.realTimeMetrics.uptime + 5, // +5 secondes
              evolution_cycles: state.realTimeMetrics.evolution_cycles,
              mutations_applied: state.realTimeMetrics.mutations_applied,
              error_rate: Math.max(0, state.realTimeMetrics.error_rate * 0.999), // Réduction graduelle
              response_time: variance(50, 10), // 40-60ms
              user_satisfaction: variance(state.realTimeMetrics.user_satisfaction, 0.02),
            },
          };
        });
      },

      performEvolutionCycle: () => {
        set((state) => ({
          systemState: {
            ...state.systemState,
            phase: 'evolving',
            last_evolution: Date.now(),
            next_evolution: Date.now() + 3600000, // Prochaine évolution dans 1h
            evolution_cycles: state.systemMetrics.evolution_cycles + 1,
          },
        }));

        get().logEvolution('🌀 Cycle d\'évolution majeur en cours...');

        // Simuler le processus d'évolution
        setTimeout(() => {
          set((state) => ({
            systemState: { ...state.systemState, phase: 'optimizing' },
          }));

          get().logEvolution('✨ Cycle d\'évolution terminé - Système optimisé');
        }, 2000);
      },

      addMutation: (mutation: Mutation) => {
        set((state) => ({
          mutations: [...state.mutations, mutation],
        }));
      },

      addHealingEvent: (event: any) => {
        set((state) => ({
          healingEvents: [...state.healingEvents.slice(-19), event], // Garder 20 derniers événements
        }));
      },
    };
  })
);

export default useQuantumStore;