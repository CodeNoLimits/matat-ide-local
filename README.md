# MATAT IDE - Local Development Environment

🚀 **MATAT IDE** - A professional local IDE that replaces Replit with full Claude Code CLI integration and real terminal functionality.

## ✨ Features

- **Real PTY Terminal** - Fully functional terminal with node-pty + WebSocket
- **Claude Code CLI Integration** - Direct integration with Claude Code CLI (no API usage)
- **Professional Interface** - Dark theme with VS Code-like layout
- **File Management** - Complete file explorer and tab system
- **Dashboard Actions** - Analyze and Build buttons with real functionality
- **Menu System** - All menu buttons (File, Edit, View, Go, Run, Terminal, Help) are functional

## 🏗️ Architecture

### Agent-Centric Design
- **Claude Code CLI** as the unique AI agent (no external model routing)
- **Semantic caching** for optimization
- **Local heuristics** for instant responses
- **Context pruning** for cost efficiency

### Technical Stack
- **Frontend**: React + TypeScript + Xterm.js
- **Backend**: Node.js + Express + node-pty + WebSocket
- **Styling**: Professional dark theme CSS
- **Terminal**: Real PTY with full shell access

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Claude Code CLI installed
- npm or yarn

### Installation

1. **Clone and setup**:
```bash
git clone <this-repo>
cd matat-ide-deploy
```

2. **Backend setup**:
```bash
cd backend
npm install
node terminal-pty-server.js
```

3. **Frontend setup**:
```bash
cd frontend
npm install
npm start
```

4. **Access the IDE**:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8001

## 📂 Project Structure

```
matat-ide-deploy/
├── backend/
│   ├── terminal-pty-server.js    # PTY WebSocket server
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── XTerminal.tsx     # Terminal component
│   │   ├── styles/
│   │   │   └── matat-real.css    # Main styling
│   │   └── App.tsx               # Main application
│   ├── public/
│   └── package.json
└── README.md
```

## 🎯 Key Components

### XTerminal Component
- Real PTY connection via WebSocket
- Claude Code CLI detection and integration
- Professional terminal controls

### PTY Backend Server
- WebSocket server for terminal communication
- Real shell access with node-pty
- API endpoints for menu actions

### Main Application
- File tab management
- Claude Code panel integration
- Dashboard action buttons

## 🔧 Configuration

### Backend Configuration
- **Port**: 8001 (configurable)
- **CORS**: Configured for frontend origins
- **PTY**: Full shell access with Claude Code CLI

### Frontend Configuration
- **Port**: 3000 (configurable)
- **WebSocket**: Connects to backend:8001
- **Build**: Production build available

## 💡 Usage

### Menu Actions
- **File**: New/Open files with Claude Code CLI
- **Run**: Execute Claude Code commands
- **Terminal**: Direct Claude Code CLI access

### Dashboard Actions
- **Analyze**: `claude analyze .` - Analyze project with Claude
- **Build**: `npm run build` - Build project

### Terminal Features
- Full shell access
- Claude Code CLI integration
- Command history and autocomplete
- Real-time output

## 🎨 Interface

Professional dark theme matching modern IDEs:
- **Color Scheme**: Dark background with green accents
- **Typography**: JetBrains Mono for code, Inter for UI
- **Layout**: Three-panel layout (Explorer, Editor, Claude Panel)
- **Terminal**: Bottom panel with multiple tabs

## 🔄 Development

### Running in Development
```bash
# Terminal 1 - Backend
cd backend && node terminal-pty-server.js

# Terminal 2 - Frontend
cd frontend && npm start
```

### Building for Production
```bash
cd frontend && npm run build
```

## 🌐 Deployment

This project is optimized for:
- **Local Development**: Full Claude Code CLI integration
- **Netlify**: Frontend deployment (static build)
- **Self-hosting**: Complete backend + frontend setup

## 🤖 Claude Code Integration

MATAT IDE is designed specifically for Claude Code CLI:
- **Direct CLI Access**: No API wrapper needed
- **Real Terminal**: Execute Claude commands directly
- **Context Aware**: Claude has full access to project files
- **Agent-Centric**: Claude Code as the single AI agent

## 📝 License

MIT License - Built for the Claude Code community

## 🎯 Mission

Replace expensive cloud IDEs with a powerful local environment that gives Claude Code CLI complete system access while maintaining professional UX/UI standards.

---

*🧬 Generated with Claude Code CLI - The future of AI-powered development*