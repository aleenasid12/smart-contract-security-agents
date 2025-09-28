import express from 'express';
import { agentSystem } from '../server.js';
import { log } from '../utils/logger.js';

const router = express.Router();

// GET /api/status - Return system and agent status
router.get('/', (req, res) => {
  try {
    const systemStatus = {
      system: "Smart Contract Security Agent System",
      version: "2.0.0",
      status: agentSystem.status,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      agents: Object.keys(agentSystem.agents).map(agentName => ({
        name: agentName,
        status: agentSystem.agents[agentName]?.status || 'unknown',
        lastActivity: agentSystem.agents[agentName]?.lastActivity || null
      })),
      features: [
        "Real-time vulnerability scanning",
        "Multi-agent collaboration",
        "Open-source security tools integration",
        "Web dashboard interface",
        "Export capabilities"
      ],
      endpoints: [
        "/api/status",
        "/api/vulnerabilities",
        "/api/scan"
      ]
    };

    log('API', `Status requested - System: ${agentSystem.status}, Agents: ${Object.keys(agentSystem.agents).length}`);

    res.json(systemStatus);
  } catch (error) {
    log('API', `Status error: ${error.message}`, 'error');
    res.status(500).json({
      error: 'Failed to fetch system status',
      message: error.message
    });
  }
});

// GET /api/status/agents - Detailed agent information
router.get('/agents', (req, res) => {
  try {
    const agentDetails = {};

    for (const [name, info] of Object.entries(agentSystem.agents)) {
      agentDetails[name] = {
        ...info,
        capabilities: getAgentCapabilities(name),
        metrics: getAgentMetrics(name)
      };
    }

    res.json({
      total: Object.keys(agentDetails).length,
      agents: agentDetails
    });
  } catch (error) {
    log('API', `Agent status error: ${error.message}`, 'error');
    res.status(500).json({
      error: 'Failed to fetch agent status',
      message: error.message
    });
  }
});

// Helper function to get agent capabilities
function getAgentCapabilities(agentName) {
  const capabilities = {
    monitor: [
      "Continuous contract monitoring",
      "Daily vulnerability rescans",
      "Ethereum blockchain integration"
    ],
    audit: [
      "Static code analysis",
      "Vulnerability detection",
      "Security pattern matching"
    ],
    devops: [
      "CI/CD integration",
      "Automated security checks",
      "Repository monitoring"
    ],
    remediation: [
      "Vulnerability fix suggestions",
      "Code improvement recommendations",
      "Security best practices"
    ],
    predictive: [
      "Economic attack detection",
      "MEV vulnerability analysis",
      "Flash loan risk assessment"
    ]
  };

  return capabilities[agentName] || [];
}

// Helper function to get agent metrics
function getAgentMetrics(agentName) {
  // Simulated metrics - in production, these would be real
  return {
    tasksProcessed: Math.floor(Math.random() * 100) + 10,
    successRate: (Math.random() * 20 + 80).toFixed(1) + '%',
    averageResponseTime: Math.floor(Math.random() * 500 + 100) + 'ms',
    lastExecution: new Date(Date.now() - Math.random() * 3600000).toISOString()
  };
}

export default router;