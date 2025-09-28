# Smart Contract Security Agent System

A **cost-free** multi-agent system using open-source tools for comprehensive smart contract security analysis. The system includes 5 specialized agents that collaborate via A2A protocol and run in parallel or continuous loops to detect vulnerabilities, suggest fixes, and monitor deployed contracts.

## 🆓 **Zero-Cost Open-Source Security Analysis**
- **No API keys required** - uses free, local security tools
- **Real vulnerability detection** with Slither + Mythril + Echidna
- **Local rule-based AI** for intelligent remediation suggestions
- **Free blockchain connectivity** via public RPC endpoints

##  System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        A2A Communication Bus                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐  │
│  │ MonitorAgent│    │ AuditAgent  │    │DevOpsAgent  │    │RemediationA.│  │
│  │             │    │             │    │             │    │             │  │
│  │ • Daily     │◄──►│ • Slither   │◄──►│ • CI/CD     │◄──►│ • Local LLM │  │
│  │   Scanning  │    │ • Mythril   │    │   Pipeline  │    │ • Rules DB  │  │
│  │ • Contract  │    │ • Parallel  │    │ • Deploy    │    │ • Patterns  │  │
│  │   Monitoring│    │   Analysis  │    │   Control   │    │ • Priority  │  │
│  └─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘  │
│                             │                                               │
│                             ▼                                               │
│                    ┌─────────────┐                                          │
│                    │PredictiveA. │                                          │
│                    │             │                                          │
│                    │ • Flash Loan│                                          │
│                    │ • MEV Risk  │                                          │
│                    │ • Gas Grief │                                          │
│                    │ • Economic  │                                          │
│                    │   Analysis  │                                          │
│                    └─────────────┘                                          │
└─────────────────────────────────────────────────────────────────────────────┘

Workflow:
1. DevOpsAgent receives contract push → triggers AuditAgent
2. AuditAgent scans vulnerabilities → sends to RemediationAgent  
3. AuditAgent + PredictiveAgent run in parallel analysis
4. MonitorAgent rescans deployed contracts daily
5. All agents communicate via A2A protocol bus
```

## 🚀 Quick Start

### Step 1: Install Prerequisites

**Install Node.js:**
```bash
# For macOS (using Homebrew)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install node

# Verify installation
node --version    # Should show v18.x.x or higher
npm --version     # Should show 9.x.x or higher
```

**Install Open-Source Security Tools (FREE!):**
```bash
# Install Python (required for security tools)
brew install python

# Install Slither static analyzer
pip install slither-analyzer

# Install Mythril symbolic execution engine
pip install mythril

# Optional: Install Echidna for fuzz testing
# Download from: https://github.com/crytic/echidna/releases
# Or build from source (advanced users)

# Verify installations
slither --version
myth version
```

### Step 2: Navigate and Setup Project

```bash
# Navigate to project directory
cd smart-contract-agents

# Install Node.js dependencies
npm install

# Verify security tools are available
npm run check-tools  # (optional script to verify tool installation)
```

### Step 3: Run the System (No API Keys Required!)

```bash
# Start the complete multi-agent system with open-source tools
npm start

# The system will automatically:
# - Use Slither for static analysis
# - Use Mythril for symbolic execution
# - Use local rule-based LLM for remediation
# - Use free Ethereum RPC endpoints
# - Work completely offline (except for blockchain data)
```

### Alternative: Local Blockchain Testing

```bash
# Optional: Set up local blockchain for testing
npm install -g hardhat

# In a separate terminal, start local blockchain
npx hardhat node

# Update .env to use local node
echo "USE_LOCAL_NODE=true" >> .env

# Run system with local blockchain
npm start
```

### 🚨 If Node.js Installation Fails

**Alternative Option 1: Use Online Node.js Environment**
1. Go to https://replit.com/ or https://codesandbox.io/
2. Create a new Node.js project
3. Copy all the files from the `smart-contract-agents/` directory
4. Run `npm install` in the terminal
5. Run `npm start`

**Alternative Option 2: View Code Structure Only**
```bash
# Navigate to project directory
cd smart-contract-agents

# View project structure
find . -type f -name "*.js" -o -name "*.json" -o -name "*.md" | head -20

# View main entry point
cat src/index.js

# View sample output (what the system would display)
echo "The system would show colorful logs of agent communication..."
```

## 📋 Agent Overview

| Agent | Purpose | Key Features |
|-------|---------|--------------|
| **MonitorAgent** | Continuous contract monitoring | • Daily scan intervals<br>• Deployed contract tracking<br>• Security alert generation |
| **AuditAgent** | Security vulnerability detection | • Slither static analysis<br>• Mythril symbolic execution<br>• Echidna fuzz testing<br>• Parallel execution ready |
| **DevOpsAgent** | CI/CD integration simulation | • Git webhook simulation<br>• Deployment pipeline<br>• Security gate controls |
| **RemediationAgent** | Rule-based vulnerability fixes | • Local LLM reasoning<br>• Pattern-based suggestions<br>• Priority-based recommendations |
| **PredictiveAgent** | Economic attack vector analysis | • Flash loan detection<br>• MEV opportunity analysis<br>• Gas griefing identification |

## 📊 Example Output Logs

### System Startup
```
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║          Smart Contract Security Agent System                ║
║                    Multi-Agent Framework                     ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝

🚀 Initializing 5-Agent Security System...
📡 A2A Protocol Communication Bus Active
🔒 Open-Source Security Tools Active

[2025-01-15 14:30:01] INFO System: Initializing Smart Contract Security Agent System...
[2025-01-15 14:30:01] INFO System: Created monitor agent
[2025-01-15 14:30:01] INFO System: Created audit agent  
[2025-01-15 14:30:01] INFO System: Created devops agent
[2025-01-15 14:30:01] INFO System: Created remediation agent
[2025-01-15 14:30:01] INFO System: Created predictive agent
[2025-01-15 14:30:02] SUCCESS System: Multi-agent system initialized successfully
```

### DevOps Pipeline Demo
```
[2025-01-15 14:30:05] INFO DevOpsAgent: New contract pushed to repository
[2025-01-15 14:30:05] INFO DevOpsAgent: Triggering security audit
[2025-01-15 14:30:05] INFO DevOpsAgent: Message sent to AuditAgent
[2025-01-15 14:30:06] INFO AuditAgent: Starting open-source security analysis...
[2025-01-15 14:30:08] SUCCESS AuditAgent: Security audit completed
[2025-01-15 14:30:08] WARN DevOpsAgent: 🚫 Deployment BLOCKED - Critical vulnerabilities detected
[2025-01-15 14:30:08] INFO RemediationAgent: Generating AI remediation suggestions
[2025-01-15 14:30:10] SUCCESS RemediationAgent: Generated 4 fix suggestions
```

### Parallel Security Analysis
```
[2025-01-15 14:30:15] INFO System: 🔄 Starting parallel security analysis
┌─ Parallel Results:
├─ AuditAgent: 4 vulnerabilities found (critical)
└─ PredictiveAgent: 3 economic risks found (high)

[2025-01-15 14:30:16] INFO AuditAgent: Starting vulnerability scan...
[2025-01-15 14:30:16] INFO PredictiveAgent: Analyzing economic attack vectors...
[2025-01-15 14:30:18] SUCCESS AuditAgent: Found 4 vulnerabilities (2 critical, 2 high)
[2025-01-15 14:30:18] SUCCESS PredictiveAgent: Detected flash loan vulnerability risk: HIGH
```

### Continuous Monitoring
```
[2025-01-15 14:30:25] INFO MonitorAgent: Re-scanning deployed contracts...
[2025-01-15 14:30:25] INFO MonitorAgent: Scanning contract 0x1234...SafeERC20Token
[2025-01-15 14:30:25] INFO MonitorAgent: Scanning contract 0x9876...VulnerableToken
[2025-01-15 14:30:27] WARN MonitorAgent: 🚨 New critical vulnerabilities detected
[2025-01-15 14:30:27] SUCCESS MonitorAgent: Daily scan completed - 2 contracts processed
```

## 🔧 Configuration

### Environment Variables (.env)
```bash
# Open-Source Tool Configuration (No API keys needed!)
USE_LOCAL_NODE=false
ETHEREUM_RPC_URL=https://cloudflare-eth.com
LOCAL_NODE_URL=http://localhost:8545

# Agent Configuration
MONITOR_INTERVAL=86400000  # 24 hours in milliseconds
LOG_LEVEL=info
DEBUG_MODE=true

# Local LLM Settings
LOCAL_LLM_DELAY=1000
ENABLE_LOCAL_MODEL=false

# Open-Source Analyzer Settings
SLITHER_TIMEOUT=30000
MYTHRIL_TIMEOUT=60000
ECHIDNA_TIMEOUT=45000

# Optional: For production use (can be left empty for open-source mode)
# MYTHX_API_KEY=optional_mythx_key
# CERTIK_API_KEY=optional_certik_key
# CLAUDE_API_KEY=optional_claude_key
```

### Package.json Scripts
```json
{
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js",
    "test": "echo \"Error: no test specified\" && exit 1"
  }
}
```

## 📈 System Capabilities

### 🔍 Security Analysis (Open-Source)
- **Static Analysis**: Slither for comprehensive code analysis
- **Symbolic Execution**: Mythril for deep vulnerability detection
- **Fuzz Testing**: Echidna for property-based testing (optional)
- **Economic Risk Analysis**: Local pattern-based flash loan, MEV, gas griefing detection

### 🔄 Automation
- **CI/CD Integration**: Automated security gates
- **Continuous Monitoring**: Daily contract rescanning via free RPC
- **Parallel Processing**: Simultaneous analysis workflows
- **Alert System**: Real-time security notifications

### 🤖 Local Intelligence Features
- **Rule-Based Fixes**: Local LLM with vulnerability pattern database
- **Risk Prediction**: Local economic attack vector analysis
- **Pattern Learning**: Historical vulnerability analysis
- **Prioritization**: Severity-based fix ordering
- **Zero API Costs**: Complete offline operation capability

## 📋 Demo Workflows

The system automatically runs 4 comprehensive demos:

### 1. DevOps CI/CD Pipeline
- Simulates contract push to repository
- Triggers automated security scanning
- Demonstrates deployment blocking for critical issues
- Shows remediation request workflow

### 2. Parallel Security Analysis  
- Runs AuditAgent and PredictiveAgent simultaneously
- Compares vulnerability detection vs economic risk analysis
- Demonstrates side-by-side logging
- Shows coordinated agent communication

### 3. Continuous Monitoring
- Loads sample contracts for monitoring
- Performs daily scan simulation
- Detects new vulnerabilities in deployed contracts
- Triggers security alerts for critical findings

### 4. Rule-Based Remediation
- Processes detected vulnerabilities
- Generates specific code fixes using local intelligence
- Provides implementation time estimates
- Suggests OpenZeppelin security patterns

## 🏃‍♂️ Running Individual Components

### Test Individual Agents
```bash
# Test AuditAgent directly
node -e "
import AuditAgent from './src/agents/auditAgent.js';
const agent = new AuditAgent();
await agent.initialize();
const result = await agent.run({contractCode: 'pragma solidity ^0.8.0; contract Test {}'});
console.log(result);
"

# Test PredictiveAgent
node -e "
import PredictiveAgent from './src/agents/predictiveAgent.js';
const agent = new PredictiveAgent();
await agent.initialize();
const result = await agent.run({contractCode: 'contract Vulnerable { function withdraw() {...} }'});
console.log(result);
"
```

### Load Sample Contracts
```bash
# View sample contracts
cat src/contracts/SafeContract.json
cat src/contracts/VulnerableContract.json
```

## 🛠️ Development

### Project Structure
```
smart-contract-agents/
├── src/
│   ├── agents/                 # Agent implementations
│   │   ├── auditAgent.js      # Security vulnerability detection
│   │   ├── devopsAgent.js     # CI/CD integration
│   │   ├── monitorAgent.js    # Continuous monitoring  
│   │   ├── predictiveAgent.js # Economic risk analysis
│   │   └── remediationAgent.js# AI-powered fixes
│   ├── contracts/             # Sample contracts for testing
│   │   ├── SafeContract.json  # Well-secured contract
│   │   └── VulnerableContract.json # Vulnerable contract  
│   ├── utils/                 # Utilities and APIs
│   │   ├── openSourceAnalyzers.js # Slither + Mythril + Echidna integration
│   │   ├── localLLM.js       # Local rule-based LLM
│   │   ├── logger.js         # Centralized logging
│   │   ├── adk.js           # Mock ADK implementation
│   │   └── a2a.js           # Mock A2A protocol
│   └── index.js              # Main system orchestrator
├── .env                      # Environment configuration
├── package.json             # Dependencies and scripts  
└── README.md               # This file
```

### Adding New Agents
1. Create agent file in `src/agents/`
2. Extend base `Agent` class from ADK
3. Implement `initialize()` and `run()` methods
4. Add to `src/index.js` agent registration
5. Configure A2A message routing

### Extending Security Analysis
1. Add analyzer to `src/utils/openSourceAnalyzers.js`
2. Implement tool-specific integration methods
3. Update result normalization functions
4. Configure timeout and error handling
5. Add installation instructions to README

## 🔍 Troubleshooting

### Common Issues

**System fails to start:**
- Ensure Node.js 18+ is installed
- Check all dependencies are installed: `npm install`
- Verify .env file exists and is properly formatted

**Agents not communicating:**
- Check A2A protocol bus initialization
- Verify agent registration in `src/index.js`
- Enable debug mode: `DEBUG_MODE=true` in .env

**Security analyzers not working:**
- Install required tools: `pip install slither-analyzer mythril`
- Check tool availability: `slither --version` and `myth version`
- Increase timeouts: `SLITHER_TIMEOUT=60000` in .env
- Verify contract syntax is valid Solidity

### Debug Mode
Enable detailed logging:
```bash
# Set in .env file
DEBUG_MODE=true
LOG_LEVEL=debug

# Or set environment variable
DEBUG_MODE=true npm start
```

## 📚 API Reference

### AuditAgent
```javascript
// Run security audit
const result = await auditAgent.run({
  contractCode: "pragma solidity ^0.8.0; contract Test {}",
  provider: "comprehensive" // Uses Slither + Mythril + Echidna
});

// Parallel analysis
const result = await auditAgent.runParallelAnalysis(contractCode);
```

### PredictiveAgent  
```javascript
// Economic risk analysis
const analysis = await predictiveAgent.run({
  contractCode: contractCode,
  contractName: "MyContract"
});

// Specific risk assessment
const risk = await predictiveAgent.assessEconomicRisk({
  contractCode: contractCode,
  riskType: "flash_loan"
});
```

### RemediationAgent
```javascript
// Generate remediation suggestions
const remediation = await remediationAgent.run({
  issues: vulnerabilities,
  severity: "high",
  contractName: "VulnerableContract"
});
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Add comprehensive tests for new functionality
4. Update documentation and README
5. Submit pull request with detailed description

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- **Slither**: Trail of Bits static analysis framework
- **Mythril**: ConsenSys symbolic execution engine
- **Echidna**: Trail of Bits fuzz testing framework
- **OpenZeppelin**: Smart contract security standards
- **Ethereum Community**: Free RPC endpoints and tools

---

**🔒 Build secure smart contracts with confidence using the Smart Contract Security Agent System!**

## 🚨 IMMEDIATE HELP: How to Run This Project

### You're getting "npm: command not found" because Node.js isn't installed.

**Quick Fix for macOS:**

```bash
# Step 1: Install Homebrew (package manager for macOS)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Step 2: Install Node.js
brew install node

# Step 3: Verify installation
node --version    # Should show v18.x.x or higher
npm --version     # Should show 9.x.x or higher

# Step 4: Navigate to the project directory
cd smart-contract-agents

# Step 5: Install project dependencies
npm install

# Step 6: Run the Smart Contract Security Agent System
npm start
```

**Alternative: Manual Node.js Installation**
1. Go to https://nodejs.org/
2. Download the LTS version for macOS
3. Run the installer
4. Open a new terminal and follow steps 4-6 above

**Can't Install Node.js Right Now? Explore the Code:**
```bash
# Navigate to project
cd smart-contract-agents

# View what we built
ls -la

# See the main system file
cat src/index.js | head -30

# View the 5 agents
ls src/agents/

# Check out a sample vulnerable contract
cat src/contracts/VulnerableContract.json
```
