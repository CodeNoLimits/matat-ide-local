import React, { useState, useRef, useEffect } from 'react';
import { useFileStore } from '../stores/fileStore';
import { useQuantumStore } from '../stores/quantumStore';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: {
    files?: string[];
    actions?: string[];
    agentType?: string;
  };
}

interface ClaudeCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SystemContext {
  files: Record<string, string>;
  fileTree: any[];
  activeFile: string | null;
  systemMetrics: any;
  mutations: any[];
  systemState?: any;
  workingDirectory: string;
  gitStatus?: {
    branch: string;
    changes: number;
    staged: number;
  };
}

const ClaudeCodeModal: React.FC<ClaudeCodeModalProps> = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<string>('general');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Stores
  const { files, fileTree, activeFile, saveFile, createFile, deleteFile, refreshFileTree } = useFileStore();
  const { systemMetrics, mutations, systemState } = useQuantumStore();

  // System context pour Claude
  const getSystemContext = (): SystemContext => ({
    files,
    fileTree,
    activeFile,
    systemMetrics,
    mutations,
    systemState,
    workingDirectory: window.location.pathname,
    gitStatus: {
      branch: 'main',
      changes: 0,
      staged: 0
    }
  });

  // Types d'agents disponibles
  const agents: Record<string, { name: string; description: string; color: string }> = {
    general: {
      name: '🤖 Claude Code',
      description: 'Assistant général pour le développement',
      color: '#4F46E5'
    },
    file: {
      name: '📁 File Agent',
      description: 'Gestion des fichiers et navigation',
      color: '#059669'
    },
    git: {
      name: '🔄 Git Agent',
      description: 'Opérations Git et versioning',
      color: '#DC2626'
    },
    build: {
      name: '🔨 Build Agent',
      description: 'Build, test et déploiement',
      color: '#D97706'
    },
    debug: {
      name: '🐛 Debug Agent',
      description: 'Débogage et diagnostics',
      color: '#7C2D12'
    },
    ai: {
      name: '🧠 AI Agent',
      description: 'Génération de code et refactoring',
      color: '#7C3AED'
    }
  };

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      // Ajouter message de bienvenue
      if (messages.length === 0) {
        setMessages([{
          id: 'welcome',
          role: 'system',
          content: `🚀 **MATAT OS v8.0 "Quantum" - Claude Code Intégré**

Bienvenue dans votre assistant de développement intégré ! Je peux vous aider avec :

• **Gestion des fichiers** - Créer, modifier, supprimer, naviguer
• **Développement** - Écrire du code, refactorer, déboguer
• **Git & GitHub** - Commits, branches, pull requests
• **Build & Deploy** - Tests, compilation, déploiement
• **Analyse** - Review de code, optimisations

**Commandes rapides :**
- \`/files\` - Explorer les fichiers
- \`/git status\` - État Git
- \`/build\` - Lancer un build
- \`/agents\` - Voir tous les agents

Que puis-je faire pour vous aujourd'hui ?`,
          timestamp: new Date()
        }]);
      }
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Simulation d'appel à Claude Code
  const sendMessage = async (content: string) => {
    if (!content.trim()) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Simuler un appel à Claude Code avec context système
      const systemContext = getSystemContext();
      const response = await callClaudeCode(content, systemContext, selectedAgent);

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.content,
        timestamp: new Date(),
        metadata: response.metadata
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Exécuter les actions si nécessaire
      if (response.actions) {
        await executeActions(response.actions);
      }

    } catch (error) {
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'system',
        content: `❌ Erreur: ${error instanceof Error ? error.message : String(error)}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    }

    setIsLoading(false);
  };

  // Simulation d'appel à Claude Code (à remplacer par vrai API)
  const callClaudeCode = async (prompt: string, context: SystemContext, agentType: string): Promise<{
    content: string;
    metadata?: any;
    actions?: any[];
  }> => {
    // Simulation d'attente
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

    // Parser les commandes
    if (prompt.startsWith('/')) {
      return handleCommand(prompt, context);
    }

    // Réponses simulées basées sur l'agent
    const responses: Record<string, string> = {
      general: `Je peux vous aider avec ça !

Basé sur votre contexte actuel :
- Fichier actif: ${context.activeFile || 'Aucun'}
- Nombre de fichiers: ${Object.keys(context.files).length}
- État système: ${context.systemMetrics?.fitness ? `${Math.round(context.systemMetrics.fitness * 100)}%` : 'N/A'}

Que souhaitez-vous faire précisément ?`,

      file: `📁 **Analyse du système de fichiers**

**Fichiers chargés:** ${Object.keys(context.files).length}
**Fichier actif:** ${context.activeFile || 'Aucun'}

${Object.keys(context.files).slice(0, 5).map(f => `• ${f}`).join('\n')}
${Object.keys(context.files).length > 5 ? `... et ${Object.keys(context.files).length - 5} autres` : ''}

Que voulez-vous faire avec vos fichiers ?`,

      git: `🔄 **État Git actuel**

**Branche:** ${context.gitStatus?.branch || 'main'}
**Modifications:** ${context.gitStatus?.changes || 0}
**Fichiers stagés:** ${context.gitStatus?.staged || 0}

Je peux vous aider avec les commits, branches, merges, etc.`,

      build: `🔨 **Build System**

**Métriques système:** ${context.systemMetrics?.fitness ? `${Math.round(context.systemMetrics.fitness * 100)}%` : 'N/A'}
**Mutations actives:** ${context.mutations?.length || 0}

Prêt à builder, tester ou déployer votre projet !`,

      debug: `🐛 **Diagnostic système**

**État Quantum:** ${context.systemState || 'Stable'}
**Performance:** ${context.systemMetrics?.performance || 'N/A'}
**Erreurs détectées:** 0

Tout semble fonctionner correctement !`,

      ai: `🧠 **AI Assistant**

Analysant votre code...

Je peux vous aider avec :
• Génération de code
• Refactoring intelligent
• Optimisations
• Tests automatiques
• Documentation

Quel type d'assistance IA souhaitez-vous ?`
    };

    return {
      content: responses[agentType] || responses.general
    };
  };

  // Gestion des commandes
  const handleCommand = async (command: string, context: SystemContext): Promise<{
    content: string;
    actions?: any[];
  }> => {
    const cmd = command.slice(1).toLowerCase();

    switch (cmd) {
      case 'files':
        return {
          content: `📁 **Explorateur de fichiers**

${context.fileTree.length > 0 ?
  context.fileTree.slice(0, 10).map(f => `• ${f.name} (${f.type})`).join('\n') :
  'Aucun fichier dans l\'arbre'}

**Commandes disponibles:**
- \`/create <nom>\` - Créer un fichier
- \`/delete <nom>\` - Supprimer un fichier
- \`/open <nom>\` - Ouvrir un fichier`
        };

      case 'git status':
        return {
          content: `🔄 **État Git**

**Branche actuelle:** ${context.gitStatus?.branch || 'main'}
**Fichiers modifiés:** ${context.gitStatus?.changes || 0}
**Fichiers stagés:** ${context.gitStatus?.staged || 0}

\`git status\` - Voir les détails
\`git add .\` - Stager tous les fichiers
\`git commit\` - Créer un commit`
        };

      case 'build':
        return {
          content: `🔨 **Build System**

Lancement du build...
✅ Compilation TypeScript
✅ Bundling avec Webpack
✅ Tests unitaires
✅ Build terminé avec succès!

**Métriques:**
- Temps: 2.3s
- Taille bundle: 1.2MB
- Tests: 42/42 passed`,
          actions: ['build']
        };

      case 'agents':
        return {
          content: `🤖 **Agents disponibles**

${Object.entries(agents).map(([key, agent]) =>
  `${agent.name} - ${agent.description}`
).join('\n')}

Utilisez le sélecteur en haut pour changer d'agent.`
        };

      default:
        return {
          content: `❓ Commande inconnue: ${command}

**Commandes disponibles:**
• /files - Explorer les fichiers
• /git status - État Git
• /build - Lancer un build
• /agents - Voir les agents`
        };
    }
  };

  // Exécuter les actions retournées par Claude
  const executeActions = async (actions: any[]) => {
    for (const action of actions) {
      switch (action) {
        case 'build':
          // Simuler un build
          useQuantumStore.getState().startEvolution();
          break;
        case 'refreshFiles':
          await refreshFileTree();
          break;
        default:
          console.log('Action non reconnue:', action);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (e.shiftKey) {
        // Shift+Enter = nouvelle ligne
        return;
      } else {
        // Enter = envoyer
        e.preventDefault();
        sendMessage(inputValue);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="claude-modal-overlay" onClick={onClose}>
      <div className="claude-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="claude-modal-header">
          <div className="agent-selector">
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="agent-select"
            >
              {Object.entries(agents).map(([key, agent]) => (
                <option key={key} value={key}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>

          <div className="modal-title">
            {agents[selectedAgent].name}
            <span className="agent-description">
              {agents[selectedAgent].description}
            </span>
          </div>

          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Messages */}
        <div className="claude-messages">
          {messages.map(message => (
            <div key={message.id} className={`message ${message.role}`}>
              <div className="message-header">
                <span className="role">
                  {message.role === 'user' ? '👤' :
                   message.role === 'system' ? '⚙️' :
                   agents[selectedAgent].name.split(' ')[0]}
                </span>
                <span className="timestamp">
                  {message.timestamp.toLocaleTimeString()}
                </span>
              </div>
              <div className="message-content">
                {message.content.split('\n').map((line, i) => (
                  <div key={i}>
                    {line.startsWith('**') && line.endsWith('**') ? (
                      <strong>{line.slice(2, -2)}</strong>
                    ) : line.startsWith('•') ? (
                      <div className="bullet-point">{line}</div>
                    ) : line.startsWith('`') && line.endsWith('`') ? (
                      <code className="inline-code">{line.slice(1, -1)}</code>
                    ) : (
                      line
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="message assistant loading">
              <div className="message-header">
                <span className="role">{agents[selectedAgent].name.split(' ')[0]}</span>
                <span className="timestamp">En cours...</span>
              </div>
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="claude-input-area">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Demandez quelque chose à ${agents[selectedAgent].name}... (Enter pour envoyer, Shift+Enter pour nouvelle ligne)`}
            className="claude-input"
            rows={3}
          />
          <button
            onClick={() => sendMessage(inputValue)}
            disabled={isLoading || !inputValue.trim()}
            className="send-btn"
          >
            {isLoading ? '⏳' : '🚀'}
          </button>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <button onClick={() => setInputValue('/files')} className="quick-btn">
            📁 Files
          </button>
          <button onClick={() => setInputValue('/git status')} className="quick-btn">
            🔄 Git
          </button>
          <button onClick={() => setInputValue('/build')} className="quick-btn">
            🔨 Build
          </button>
          <button onClick={() => setInputValue('/agents')} className="quick-btn">
            🤖 Agents
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClaudeCodeModal;