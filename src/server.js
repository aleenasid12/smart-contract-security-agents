import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import open from 'open';

// Import existing agent system
import { A2A } from './utils/a2a.js';
import MonitorAgent from './agents/monitorAgent.js';
import AuditAgent from './agents/auditAgent.js';
import DevOpsAgent from './agents/devopsAgent.js';
import RemediationAgent from './agents/remediationAgent.js';
import PredictiveAgent from './agents/predictiveAgent.js';
import { log } from './utils/logger.js';

// Import API routes
import statusRouter from './routes/status.js';
import vulnerabilitiesRouter from './routes/vulnerabilities.js';
import { SecurityAnalyzer } from './utils/securityAnalyzer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Initialize security analyzer
const securityAnalyzer = new SecurityAnalyzer();

// In-memory storage for vulnerabilities (shared with routes)
export let vulnerabilities = [
  {
    id: 1,
    address: "0x123abc...",
    severity: "critical",
    type: "Reentrancy",
    date: "2025-09-28",
    description: "Potential reentrancy vulnerability in withdraw function",
    contract: "TokenContract.sol",
    line: 45
  },
  {
    id: 2,
    address: "0x456def...",
    severity: "high",
    type: "Integer Overflow",
    date: "2025-09-28",
    description: "Unchecked arithmetic operations detected",
    contract: "VaultContract.sol",
    line: 78
  },
  {
    id: 3,
    address: "0x789ghi...",
    severity: "medium",
    type: "Access Control",
    date: "2025-09-28",
    description: "Missing access control on admin functions",
    contract: "GovernanceContract.sol",
    line: 23
  }
];

// Agent system status
export let agentSystem = {
  status: 'starting',
  agents: {},
  bus: null
};

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

// API Routes
app.use('/api/status', statusRouter);
app.use('/api/vulnerabilities', vulnerabilitiesRouter);

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// DETERMINISTIC contract security analysis
app.post('/api/scan', async (req, res) => {
  const { contractCode, contractName } = req.body;

  log('API', `Received scan request for ${contractName || 'Unknown Contract'}`);

  try {
    // Simulate agent processing
    agentSystem.bus.send('audit', 'scan', {
      contractCode,
      contractName: contractName || 'UserContract.sol'
    });

    // DETERMINISTIC vulnerability analysis using SecurityAnalyzer
    const detectedVulnerabilities = securityAnalyzer.analyzeContract(
      contractCode,
      contractName || 'UserContract.sol'
    );

    // Add detected vulnerabilities to the database
    const addedVulnerabilities = [];
    detectedVulnerabilities.forEach(vuln => {
      const newVulnerability = {
        id: vulnerabilities.length + 1,
        ...vuln,
        date: new Date().toISOString().split('T')[0]
      };
      vulnerabilities.push(newVulnerability);
      addedVulnerabilities.push(newVulnerability);
    });

    // Calculate risk score
    const riskScore = securityAnalyzer.calculateRiskScore(detectedVulnerabilities);

    log('API', `Analysis complete: ${detectedVulnerabilities.length} vulnerabilities detected (Risk Score: ${riskScore}/100)`);
    detectedVulnerabilities.forEach(v => {
      log('API', `- ${v.type} (${v.severity}) at line ${v.line}: ${v.description}`);
    });

    res.json({
      success: true,
      vulnerabilitiesFound: detectedVulnerabilities.length,
      vulnerabilities: addedVulnerabilities,
      riskScore: riskScore,
      message: detectedVulnerabilities.length > 0
        ? `Security analysis complete. Detected ${detectedVulnerabilities.length} vulnerabilities (Risk: ${riskScore}/100)`
        : 'Security analysis complete. No vulnerabilities detected - contract appears secure!'
    });
  } catch (error) {
    log('API', `Scan error: ${error.message}`, 'error');
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Unified corrected contract endpoint
app.post('/api/vulnerabilities/unified-corrected-contract', async (req, res) => {
  const { vulnerabilities } = req.body;

  log('API', 'Generating unified corrected contract for all vulnerabilities');

  try {
    if (!vulnerabilities || vulnerabilities.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No vulnerabilities provided'
      });
    }

    // Get the most recent contract name
    const contractName = vulnerabilities[vulnerabilities.length - 1].contract;

    // Use the secure contract generator to create a complete secure contract
    const { SecureContractGenerator } = await import('./utils/secureContractGenerator.js');
    const generator = new SecureContractGenerator();

    // Determine contract type based on vulnerabilities
    let contractType = 'token'; // default
    const hasGovernance = vulnerabilities.some(v => v.contract.toLowerCase().includes('governance'));
    const hasVault = vulnerabilities.some(v => v.contract.toLowerCase().includes('vault'));

    if (hasGovernance) contractType = 'governance';
    else if (hasVault) contractType = 'vault';

    const secureContract = generator.generateCorrectedContract(contractName, vulnerabilities);

    // Map vulnerabilities to addressed types
    const vulnerabilitiesAddressed = vulnerabilities.map(v => ({
      type: v.type,
      severity: v.severity
    }));

    // Generate security features list
    const securityFeatures = [
      'OpenZeppelin ReentrancyGuard for all external calls',
      'Role-based access control (AccessControl)',
      'Emergency pause functionality (Pausable)',
      'Fixed Solidity version 0.8.19 with built-in overflow protection',
      'Input validation for all user inputs',
      'Checks-Effects-Interactions pattern implementation',
      'Gas limit protection with batch size restrictions',
      'Zero address validation',
      'Proper event emissions for transparency',
      'Safe external call patterns with return value checking'
    ];

    const response = {
      contractName: contractName,
      vulnerabilitiesFixed: vulnerabilities.length,
      contractCode: secureContract.code,
      securityFeatures: securityFeatures,
      vulnerabilitiesAddressed: vulnerabilitiesAddressed,
      description: `Security-hardened version of ${contractName} with all ${vulnerabilities.length} vulnerabilities resolved using industry best practices and OpenZeppelin security libraries.`
    };

    log('API', `Unified corrected contract generated for ${contractName} with ${vulnerabilities.length} vulnerabilities fixed`);

    res.json(response);
  } catch (error) {
    log('API', `Failed to generate unified corrected contract: ${error.message}`, 'error');
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Initialize agent system
async function initializeAgentSystem() {
  try {
    log('Server', 'Initializing Smart Contract Security Agent System...');

    // Create A2A bus
    const bus = new A2A();
    agentSystem.bus = bus;

    // Create and register agents
    const agents = {
      monitor: new MonitorAgent(),
      audit: new AuditAgent(),
      devops: new DevOpsAgent(),
      remediation: new RemediationAgent(),
      predictive: new PredictiveAgent()
    };

    // Register agents on bus
    for (const [name, agent] of Object.entries(agents)) {
      bus.register(name, agent);
      agentSystem.agents[name] = {
        name,
        status: 'active',
        lastActivity: new Date().toISOString()
      };
      log('Server', `Registered ${name} agent`);
    }

    // Start agent workflows (non-blocking)
    setTimeout(() => {
      log('Server', 'Starting agent demonstration workflows...');

      // Demo workflow 1: DevOps -> Audit chain
      bus.send('devops', 'process', {
        contractCode: 'pragma solidity ^0.8.0; contract Demo {}',
        repository: 'demo-repo'
      });

      // Demo workflow 2: Monitor scanning
      bus.send('monitor', 'scan', {});

    }, 2000);

    agentSystem.status = 'running';
    log('Server', 'Agent system initialized successfully');

  } catch (error) {
    log('Server', `Failed to initialize agent system: ${error.message}`, 'error');
    agentSystem.status = 'error';
  }
}

// Start server
async function startServer() {
  try {
    // Initialize agent system
    await initializeAgentSystem();

    // Start Express server
    app.listen(PORT, () => {
      log('Server', `🚀 Smart Contract Security Web Interface running on http://localhost:${PORT}`);
      log('Server', '📊 Dashboard: Real-time vulnerability monitoring');
      log('Server', '🔍 API: /api/status and /api/vulnerabilities');

      // Auto-open browser
      setTimeout(() => {
        open(`http://localhost:${PORT}`);
        log('Server', '🌐 Browser opened automatically');
      }, 1500);
    });

  } catch (error) {
    log('Server', `Failed to start server: ${error.message}`, 'error');
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  log('Server', 'Received shutdown signal...');

  if (agentSystem.bus) {
    agentSystem.bus.close();
    log('Server', 'Agent system stopped');
  }

  log('Server', 'Server shutdown completed');
  process.exit(0);
});

// Start the server
startServer();