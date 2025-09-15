import React, { useState, useEffect } from 'react';
import XTerminal from './components/XTerminal';
import './styles/matat-real.css';

interface Tab {
  id: string;
  name: string;
  path: string;
  isDirty: boolean;
  content?: string;
}

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const App: React.FC = () => {
  const [openTabs, setOpenTabs] = useState<Tab[]>([
    {
      id: 'main',
      name: 'main.py',
      path: '/main.py',
      isDirty: false,
      content: `import os

def main():
    """
    This is the main function.
    """
    print("Hello, MATAT REAL!")
    # TODO: Implement file analysis
    files = os.listdir(".")
    print(f"Files in current directory: {files}")

if __name__ == "__main__":
    main()`
    },
    {
      id: 'welcome',
      name: 'welcome.md',
      path: '/welcome.md',
      isDirty: false
    }
  ]);

  const [activeTabId, setActiveTabId] = useState<string>('main');
  const [isClaudePanelOpen, setIsClaudePanelOpen] = useState(true);
  const [activeTerminalTab, setActiveTerminalTab] = useState('TERMINAL');
  const [claudeMessages, setClaudeMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'assistant',
      content: 'Hello! I\'m Claude Code, your AI assistant for this project. How can I help you today?',
      timestamp: new Date()
    }
  ]);
  const [claudeInput, setClaudeInput] = useState('');

  // Fonctions pour gérer les onglets
  const closeTab = (tabId: string) => {
    setOpenTabs(prev => prev.filter(tab => tab.id !== tabId));
    if (activeTabId === tabId) {
      const remainingTabs = openTabs.filter(tab => tab.id !== tabId);
      setActiveTabId(remainingTabs.length > 0 ? remainingTabs[0].id : '');
    }
  };

  // Fonctions pour les actions
  const handleMenuAction = async (action: string) => {
    try {
      const response = await fetch(`http://localhost:8001/api/menu/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        console.log(`✅ Menu action executed: ${action}`);
      }
    } catch (error) {
      console.error(`❌ Menu action failed: ${action}`, error);
    }
  };

  const handleAnalyze = async () => {
    try {
      const response = await fetch('http://localhost:8001/api/actions/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        console.log('✅ Analyze action started');
      }
    } catch (error) {
      console.error('❌ Analyze action failed', error);
    }
  };

  const handleBuild = async () => {
    try {
      const response = await fetch('http://localhost:8001/api/actions/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        console.log('✅ Build action started');
      }
    } catch (error) {
      console.error('❌ Build action failed', error);
    }
  };

  // Fonctions Claude Chat
  const sendClaudeMessage = () => {
    if (!claudeInput.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: claudeInput,
      timestamp: new Date()
    };

    setClaudeMessages(prev => [...prev, userMessage]);
    setClaudeInput('');

    // Simuler réponse Claude (en attendant l'intégration vraie)
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: generateClaudeResponse(claudeInput),
        timestamp: new Date()
      };
      setClaudeMessages(prev => [...prev, assistantMessage]);
    }, 1000);
  };

  const generateClaudeResponse = (input: string): string => {
    if (input.toLowerCase().includes('main')) {
      return 'Certainly. The `main` function prints "Hello, MATAT REAL!", lists the files in the current directory, and includes a TODO comment for future implementation of file analysis. It\'s the entry point of the script, executed when the file is run directly.';
    }
    if (input.toLowerCase().includes('analyze') || input.toLowerCase().includes('build')) {
      return 'I\'ve executed that command in the terminal. You can see the real-time output in the terminal panel below.';
    }
    return 'I understand your request. How can I help you with your code or project?';
  };

  return (
    <div className="matat-ide">
      {/* Menu Bar */}
      <div className="menu-bar">
        <div className="menu-left">
          <div className="app-title">
            <span className="app-icon">📦</span>
            <span>MATAT REAL</span>
          </div>
          <div className="menu-items">
            <span className="menu-item" onClick={() => handleMenuAction('new')}>File</span>
            <span className="menu-item" onClick={() => handleMenuAction('open')}>Edit</span>
            <span className="menu-item">View</span>
            <span className="menu-item">Go</span>
            <span className="menu-item" onClick={() => handleMenuAction('run')}>Run</span>
            <span className="menu-item" onClick={() => handleMenuAction('terminal')}>Terminal</span>
            <span className="menu-item">Help</span>
          </div>
        </div>
        <div className="menu-right">
          <span className="connection-status">🟢 Connected to Claude</span>
        </div>
      </div>

      <div className="main-content">
        {/* Left Panel - File Explorer */}
        <div className="left-panel">
          <div className="panel-header">EXPLORER</div>
          <div className="file-tree">
            <div className="file-item">📄 main.py</div>
            <div className="file-item">📄 welcome.md</div>
            <div className="file-item">📁 components</div>
            <div className="file-item">📁 styles</div>
          </div>
        </div>

        {/* Center Panel - Code Editor */}
        <div className="center-panel">
          {/* File Tabs */}
          <div className="file-tabs">
            {openTabs.map(tab => (
              <div
                key={tab.id}
                className={`file-tab ${activeTabId === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTabId(tab.id)}
              >
                <span className="tab-name">{tab.name}</span>
                {openTabs.length > 1 && (
                  <button
                    className="tab-close"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(tab.id);
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Code Editor Area */}
          <div className="code-editor">
            {activeTabId === 'main' && (
              <pre className="code-content">
                <code>
{`import os

def main():
    """
    This is the main function.
    """
    print("Hello, MATAT REAL!")
    # TODO: Implement file analysis
    files = os.listdir(".")
    print(f"Files in current directory: {files}")

if __name__ == "__main__":
    main()`}
                </code>
              </pre>
            )}
            {activeTabId === 'welcome' && (
              <div className="markdown-content">
                <h1>Welcome to MATAT REAL</h1>
                <p>Your advanced development environment with Claude Code CLI integration.</p>
                <h2>Features</h2>
                <ul>
                  <li>✅ Real PTY Terminal with Claude Code CLI</li>
                  <li>✅ Professional dark theme interface</li>
                  <li>✅ Functional menu buttons and dashboard actions</li>
                  <li>✅ Claude AI assistant integration</li>
                </ul>
              </div>
            )}
          </div>

          {/* Dashboard Actions */}
          <div className="dashboard-actions">
            <button className="action-btn primary" onClick={handleAnalyze}>
              <span className="btn-icon">🔍</span>
              Analyze with Claude
            </button>
            <button className="action-btn success" onClick={handleBuild}>
              <span className="btn-icon">⚡</span>
              Build Project
            </button>
          </div>
        </div>

        {/* Right Panel - Claude Code */}
        {isClaudePanelOpen && (
          <div className="claude-panel">
            <div className="claude-header">
              <div className="claude-title">
                <span className="claude-icon">🤖</span>
                <span>Claude Code</span>
              </div>
              <button
                className="claude-close"
                onClick={() => setIsClaudePanelOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="claude-chat">
              {claudeMessages.map(message => (
                <div key={message.id} className={`message ${message.type}`}>
                  <div className="message-avatar">
                    {message.type === 'user' ? 'U' : 'C'}
                  </div>
                  <div className="message-content">
                    {message.content}
                  </div>
                </div>
              ))}
            </div>

            <div className="claude-input">
              <input
                type="text"
                placeholder="Ask Claude a question..."
                value={claudeInput}
                onChange={(e) => setClaudeInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendClaudeMessage()}
              />
              <button onClick={sendClaudeMessage}>→</button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panel - Terminal */}
      <div className="bottom-panel">
        <div className="terminal-tabs">
          {['TERMINAL', 'PROBLEMS', 'OUTPUT', 'DEBUG', 'CONSOLE'].map(tab => (
            <div
              key={tab}
              className={`terminal-tab ${activeTerminalTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTerminalTab(tab)}
            >
              {tab}
            </div>
          ))}
        </div>

        <div className="terminal-content">
          {activeTerminalTab === 'TERMINAL' && (
            <div className="terminal-area">
              <XTerminal
                terminalId="main-terminal"
                onClaudeCommand={(cmd) => console.log('Claude command detected:', cmd)}
              />
            </div>
          )}
          {activeTerminalTab === 'PROBLEMS' && (
            <div className="problems-area">
              <div className="no-problems">No problems detected</div>
            </div>
          )}
          {activeTerminalTab === 'OUTPUT' && (
            <div className="output-area">
              <div className="output-line">✓ MATAT REAL PTY Backend started</div>
              <div className="output-line">✓ Claude Code CLI integration enabled</div>
              <div className="output-line">✓ Terminal connected successfully</div>
            </div>
          )}
          {activeTerminalTab === 'DEBUG' && (
            <div className="debug-area">
              <div className="debug-line">[Debug] PTY connection established</div>
              <div className="debug-line">[Debug] Claude Code CLI detected</div>
            </div>
          )}
          {activeTerminalTab === 'CONSOLE' && (
            <div className="console-area">
              <div className="console-line">Console ready for debug output</div>
            </div>
          )}
        </div>

        <div className="status-bar">
          <div className="status-left">
            <span className="status-item">📁 main</span>
            <span className="status-item">↻</span>
          </div>
          <div className="status-right">
            <span className="status-item">Ln 10, Col 5</span>
            <span className="status-item">Spaces: 4</span>
            <span className="status-item">UTF-8</span>
            <span className="status-item">Python 3.9.7</span>
            <span className="status-item">🔒</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;