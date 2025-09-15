import React, { useState, useEffect } from 'react';
import { useAgentStore, Agent, AgentTask, AgentMessage } from '../stores/agentStore';
import { githubAgent } from '../agents/GitHubAgent';
import { buildAgent } from '../agents/BuildAgent';

interface AgentDashboardProps {
  isVisible: boolean;
  onClose: () => void;
}

const AgentDashboard: React.FC<AgentDashboardProps> = ({ isVisible, onClose }) => {
  const {
    agents,
    tasks,
    messages,
    activeAgent,
    assignTask,
    getSystemHealth,
    clearMessages,
    broadcastToAgents
  } = useAgentStore();

  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'idle' | 'error'>('all');
  const [showMessages, setShowMessages] = useState(true);
  const [commandInput, setCommandInput] = useState('');

  const systemHealth = getSystemHealth();
  const agentList = Object.values(agents);
  const filteredAgents = agentList.filter(agent => {
    if (filter === 'all') return true;
    return agent.status === filter;
  });

  const selectedAgentData = selectedAgent ? agents[selectedAgent] : null;
  const agentTasks = tasks.filter(task =>
    selectedAgent ? task.agentId === selectedAgent : true
  ).slice(-10);
  const agentMessages = messages.filter(msg =>
    selectedAgent ? msg.agentId === selectedAgent : true
  ).slice(-20);

  useEffect(() => {
    if (!selectedAgent && agentList.length > 0) {
      setSelectedAgent(agentList[0].id);
    }
  }, [agents, selectedAgent]);

  const executeCommand = async (command: string, agentId: string) => {
    if (!command.trim()) return;

    const agent = agents[agentId];
    if (!agent) return;

    // Parser les commandes selon le type d'agent
    try {
      if (agentId === 'git-agent') {
        await handleGitCommand(command);
      } else if (agentId === 'build-agent') {
        await handleBuildCommand(command);
      } else {
        // Commande générique
        await assignTask(agentId, {
          type: 'command',
          description: command,
          status: 'pending'
        });
      }
    } catch (error) {
      console.error('Erreur commande:', error);
    }

    setCommandInput('');
  };

  const handleGitCommand = async (command: string) => {
    const parts = command.split(' ');
    const action = parts[0].toLowerCase();

    switch (action) {
      case 'status':
        await githubAgent.getGitStatus();
        break;
      case 'commit':
        const message = parts.slice(1).join(' ') || 'Auto commit';
        await githubAgent.commit(message);
        break;
      case 'push':
        await githubAgent.push();
        break;
      case 'pull':
        await githubAgent.pull();
        break;
      case 'clone':
        if (parts[1]) {
          await githubAgent.cloneRepository(parts[1]);
        }
        break;
      default:
        await assignTask('git-agent', {
          type: 'git-command',
          description: command,
          status: 'pending'
        });
    }
  };

  const handleBuildCommand = async (command: string) => {
    const parts = command.split(' ');
    const action = parts[0].toLowerCase();

    switch (action) {
      case 'build':
        const env = parts[1] as 'development' | 'staging' | 'production' || 'development';
        await buildAgent.build(env);
        break;
      case 'test':
        await buildAgent.runTests();
        break;
      case 'deploy':
        const deployEnv = parts[1] as 'staging' | 'production' || 'staging';
        await buildAgent.deploy(deployEnv);
        break;
      case 'clean':
        await buildAgent.clean();
        break;
      case 'workflow':
        const workflowEnv = parts[1] as 'staging' | 'production' || 'staging';
        await buildAgent.fullWorkflow(workflowEnv);
        break;
      default:
        await assignTask('build-agent', {
          type: 'build-command',
          description: command,
          status: 'pending'
        });
    }
  };

  const getStatusColor = (status: Agent['status']) => {
    switch (status) {
      case 'active': return '#10B981';
      case 'busy': return '#F59E0B';
      case 'error': return '#EF4444';
      case 'offline': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const getStatusIcon = (status: Agent['status']) => {
    switch (status) {
      case 'active': return '🟢';
      case 'busy': return '🟡';
      case 'error': return '🔴';
      case 'offline': return '⚫';
      default: return '⚪';
    }
  };

  if (!isVisible) return null;

  return (
    <div className="agent-dashboard-overlay" onClick={onClose}>
      <div className="agent-dashboard" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="dashboard-header">
          <div className="header-left">
            <h2>🤖 Agent Dashboard</h2>
            <div className="system-health">
              <span className="health-item">
                <strong>{systemHealth.activeAgents}</strong>/{systemHealth.totalAgents} actifs
              </span>
              <span className="health-item">
                <strong>{systemHealth.tasksInProgress}</strong> tâches
              </span>
              <span className="health-item">
                Charge: <strong>{systemHealth.systemLoad}%</strong>
              </span>
            </div>
          </div>

          <div className="header-actions">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="filter-select"
            >
              <option value="all">Tous les agents</option>
              <option value="active">Actifs</option>
              <option value="idle">Inactifs</option>
              <option value="error">En erreur</option>
            </select>

            <button
              onClick={() => clearMessages()}
              className="clear-btn"
            >
              🗑️ Clear
            </button>

            <button
              onClick={onClose}
              className="close-btn"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="dashboard-content">

          {/* Liste des agents */}
          <div className="agents-panel">
            <h3>Agents ({filteredAgents.length})</h3>

            <div className="agents-list">
              {filteredAgents.map(agent => (
                <div
                  key={agent.id}
                  className={`agent-card ${selectedAgent === agent.id ? 'selected' : ''}`}
                  onClick={() => setSelectedAgent(agent.id)}
                  style={{ borderLeftColor: agent.color }}
                >
                  <div className="agent-header">
                    <span className="agent-icon">{agent.icon}</span>
                    <div className="agent-info">
                      <div className="agent-name">{agent.name}</div>
                      <div className="agent-description">{agent.description}</div>
                    </div>
                    <div className="agent-status">
                      <span className="status-icon">
                        {getStatusIcon(agent.status)}
                      </span>
                      <span className="status-text">{agent.status}</span>
                    </div>
                  </div>

                  {agent.metrics && (
                    <div className="agent-metrics">
                      <span className="metric">
                        📋 {agent.metrics.tasksCompleted} tâches
                      </span>
                      <span className="metric">
                        ✅ {agent.metrics.successRate}% succès
                      </span>
                    </div>
                  )}

                  <div className="agent-capabilities">
                    {agent.capabilities.slice(0, 2).map((cap, idx) => (
                      <span key={idx} className="capability-tag">
                        {cap}
                      </span>
                    ))}
                    {agent.capabilities.length > 2 && (
                      <span className="capability-more">
                        +{agent.capabilities.length - 2}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Détails de l'agent sélectionné */}
          <div className="agent-details">
            {selectedAgentData ? (
              <>
                <div className="details-header">
                  <h3>
                    {selectedAgentData.icon} {selectedAgentData.name}
                  </h3>
                  <div className="agent-actions">
                    <button
                      onClick={() => setShowMessages(!showMessages)}
                      className={`toggle-btn ${showMessages ? 'active' : ''}`}
                    >
                      💬 Messages
                    </button>
                  </div>
                </div>

                {/* Command Input */}
                <div className="command-input">
                  <input
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        executeCommand(commandInput, selectedAgentData.id);
                      }
                    }}
                    placeholder={`Commande pour ${selectedAgentData.name}...`}
                    className="command-field"
                  />
                  <button
                    onClick={() => executeCommand(commandInput, selectedAgentData.id)}
                    disabled={!commandInput.trim()}
                    className="execute-btn"
                  >
                    ▶️
                  </button>
                </div>

                {/* Quick Commands */}
                <div className="quick-commands">
                  {selectedAgentData.id === 'git-agent' && (
                    <>
                      <button onClick={() => setCommandInput('status')} className="quick-cmd">
                        📊 Status
                      </button>
                      <button onClick={() => setCommandInput('pull')} className="quick-cmd">
                        📥 Pull
                      </button>
                      <button onClick={() => setCommandInput('push')} className="quick-cmd">
                        📤 Push
                      </button>
                    </>
                  )}

                  {selectedAgentData.id === 'build-agent' && (
                    <>
                      <button onClick={() => setCommandInput('build')} className="quick-cmd">
                        🔨 Build
                      </button>
                      <button onClick={() => setCommandInput('test')} className="quick-cmd">
                        🧪 Test
                      </button>
                      <button onClick={() => setCommandInput('workflow staging')} className="quick-cmd">
                        🚀 Deploy
                      </button>
                    </>
                  )}
                </div>

                {/* Tasks */}
                <div className="tasks-section">
                  <h4>Tâches récentes ({agentTasks.length})</h4>
                  <div className="tasks-list">
                    {agentTasks.map(task => (
                      <div key={task.id} className={`task-item ${task.status}`}>
                        <div className="task-header">
                          <span className="task-type">{task.type}</span>
                          <span className="task-status">{task.status}</span>
                          <span className="task-time">
                            {task.createdAt.toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="task-description">
                          {task.description}
                        </div>
                        {task.error && (
                          <div className="task-error">
                            ❌ {task.error}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Messages */}
                {showMessages && (
                  <div className="messages-section">
                    <h4>Messages ({agentMessages.length})</h4>
                    <div className="messages-list">
                      {agentMessages.map(message => (
                        <div key={message.id} className={`message-item ${message.type}`}>
                          <div className="message-header">
                            <span className="message-time">
                              {message.timestamp.toLocaleTimeString()}
                            </span>
                            <span className="message-type">{message.type}</span>
                          </div>
                          <div className="message-content">
                            {message.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="no-agent-selected">
                <p>Sélectionnez un agent pour voir les détails</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentDashboard;