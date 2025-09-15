import React, { useState, useRef, useEffect } from 'react';

interface ClaudePanelProps {
  onClose: () => void;
  activeFile?: string | null;
  openFiles: any[];
}

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  files?: string[];
}

const ClaudePanel: React.FC<ClaudePanelProps> = ({ onClose, activeFile, openFiles }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'assistant',
      content: 'Hello! I\'m Claude Code, your AI assistant for this project. How can I help you today?',
      timestamp: new Date(),
    }
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date(),
      files: activeFile ? [activeFile] : undefined
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    // Simulate Claude response
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: 'I can help with that! What specific aspect would you like me to focus on?',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const quickActions = [
    { icon: '🔍', label: 'Analyze Code', action: 'analyze' },
    { icon: '🐛', label: 'Find Bugs', action: 'debug' },
    { icon: '✨', label: 'Optimize', action: 'optimize' },
    { icon: '📝', label: 'Document', action: 'document' },
    { icon: '🧪', label: 'Write Tests', action: 'test' },
    { icon: '♻️', label: 'Refactor', action: 'refactor' }
  ];

  const handleQuickAction = (action: string) => {
    const actionMessages = {
      analyze: 'Please analyze the current code for potential improvements and best practices.',
      debug: 'Help me find and fix any bugs in the current code.',
      optimize: 'Suggest optimizations for better performance and efficiency.',
      document: 'Generate documentation for the current code.',
      test: 'Write comprehensive tests for the current functionality.',
      refactor: 'Suggest refactoring opportunities to improve code quality.'
    };

    setInputMessage(actionMessages[action as keyof typeof actionMessages] || '');
    inputRef.current?.focus();
  };

  return (
    <div className="claude-panel">
      <div className="claude-panel-header">
        <div className="claude-title">
          <div className="claude-avatar">
            <span className="avatar-icon">👤</span>
            <div className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`} />
          </div>
          <div className="claude-info">
            <h3>Claude Code</h3>
            <span className="claude-status">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>

        <div className="panel-controls">
          <button className="control-btn" title="Settings">
            <span>⚙️</span>
          </button>
          <button className="control-btn" title="Clear Chat">
            <span>🗑️</span>
          </button>
          <button className="control-btn close-btn" onClick={onClose} title="Close Panel">
            <span>✕</span>
          </button>
        </div>
      </div>

      <div className="claude-panel-content">
        {/* Context Info */}
        <div className="context-info">
          <div className="context-item">
            <span className="context-label">Active File:</span>
            <span className="context-value">
              {activeFile || 'None selected'}
            </span>
          </div>
          <div className="context-item">
            <span className="context-label">Open Files:</span>
            <span className="context-value">{openFiles.length}</span>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions-section">
          <div className="section-title">Quick Actions</div>
          <div className="quick-actions-grid">
            {quickActions.map((action, index) => (
              <button
                key={index}
                className="quick-action-btn"
                onClick={() => handleQuickAction(action.action)}
                title={action.label}
              >
                <span className="action-icon">{action.icon}</span>
                <span className="action-text">{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="messages-container">
          <div className="messages-list">
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.type}`}>
                <div className="message-avatar">
                  <span>
                    {message.type === 'user' ? '👤' : '🤖'}
                  </span>
                </div>
                <div className="message-content">
                  <div className="message-text">{message.content}</div>
                  <div className="message-meta">
                    <span className="message-time">
                      {formatTime(message.timestamp)}
                    </span>
                    {message.files && (
                      <span className="message-files">
                        📎 {message.files.length} file(s)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="message assistant">
                <div className="message-avatar">
                  <span>🤖</span>
                </div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <span className="dot"></span>
                    <span className="dot"></span>
                    <span className="dot"></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="claude-input-area">
          <div className="input-container">
            <textarea
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              className="message-input"
              rows={3}
              disabled={!isConnected || isLoading}
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || isLoading || !isConnected}
              className="send-button"
              title="Send message (Enter)"
            >
              <span>➤</span>
            </button>
          </div>

          <div className="input-hints">
            <span className="hint">Press Enter to send, Shift+Enter for new line</span>
            <span className="file-context">
              {activeFile && `Context: ${activeFile.split('/').pop()}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClaudePanel;