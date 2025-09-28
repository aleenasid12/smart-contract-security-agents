/**
 * Smart Contract Security Agent System - Main Entry Point
 * Multi-agent system using A2A protocol for cross-agent communication
 */

console.log("DEBUG: Starting main script...");

import { config } from 'dotenv';
import { A2A } from "./utils/a2a.js";
import { logger } from "./utils/logger.js";
import { loadSampleContract } from "./utils/mockApis.js";

console.log("DEBUG: Basic imports completed...");

// Import all agents
import MonitorAgent from "./agents/monitorAgent.js";
console.log("DEBUG: MonitorAgent imported...");
import AuditAgent from "./agents/auditAgent.js";
console.log("DEBUG: AuditAgent imported...");
import DevOpsAgent from "./agents/devopsAgent.js";
console.log("DEBUG: DevOpsAgent imported...");
import RemediationAgent from "./agents/remediationAgent.js";
console.log("DEBUG: RemediationAgent imported...");
import PredictiveAgent from "./agents/predictiveAgent.js";
console.log("DEBUG: PredictiveAgent imported...");

// Load environment variables
config();
console.log("DEBUG: Environment loaded...");

class SmartContractSecuritySystem {
  constructor() {
    this.bus = null;
    this.agents = new Map();
    this.isRunning = false;
    this.demoWorkflows = [];
  }

  /**
   * Initialize the multi-agent security system
   */
  async initialize() {
    try {
      logger.banner();
      logger.info('System', 'Initializing Smart Contract Security Agent System...');

      // Initialize A2A communication bus
      await this.initializeA2ABus();

      // Create and register all agents
      await this.createAgents();
      await this.registerAgents();

      // Setup inter-agent communication workflows
      await this.setupCommunicationWorkflows();

      // Initialize agents
      await this.initializeAgents();

      logger.success('System', 'Multi-agent system initialized successfully', {
        totalAgents: this.agents.size,
        communicationBus: 'A2A Protocol',
        status: 'Ready'
      });

      this.isRunning = true;
      return true;

    } catch (error) {
      logger.error('System', `Initialization failed: ${error.message}`, { error: error.stack });
      throw error;
    }
  }

  /**
   * Initialize A2A protocol communication bus
   */
  async initializeA2ABus() {
    logger.info('System', 'Setting up A2A protocol communication bus...');

    this.bus = new A2A({
      namespace: 'smart-contract-security',
      enableLogging: process.env.DEBUG_MODE === 'true',
      retryAttempts: 3,
      timeout: 30000
    });

    // Setup global message handlers
    this.bus.on('agent_error', (data) => {
      logger.error('System', 'Agent error detected', data);
    });

    this.bus.on('message_failed', (data) => {
      logger.warn('System', 'Message delivery failed', data);
    });

    logger.success('System', 'A2A communication bus initialized');
  }

  /**
   * Create all agent instances
   */
  async createAgents() {
    logger.info('System', 'Creating agent instances...');

    const agentClasses = [
      { name: 'monitor', class: MonitorAgent, description: 'Continuous contract monitoring' },
      { name: 'audit', class: AuditAgent, description: 'Security vulnerability detection' },
      { name: 'devops', class: DevOpsAgent, description: 'CI/CD integration and deployment' },
      { name: 'remediation', class: RemediationAgent, description: 'AI-powered vulnerability fixes' },
      { name: 'predictive', class: PredictiveAgent, description: 'Economic attack vector analysis' }
    ];

    for (const agentConfig of agentClasses) {
      try {
        const agent = new agentConfig.class();
        this.agents.set(agentConfig.name, {
          instance: agent,
          description: agentConfig.description,
          status: 'created'
        });

        logger.info('System', `Created ${agentConfig.name} agent`, {
          description: agentConfig.description
        });

      } catch (error) {
        logger.error('System', `Failed to create ${agentConfig.name} agent`, { error: error.message });
        throw error;
      }
    }

    logger.success('System', `Created ${this.agents.size} agents successfully`);
  }

  /**
   * Register all agents on the A2A bus
   */
  async registerAgents() {
    logger.info('System', 'Registering agents on A2A communication bus...');

    for (const [agentName, agentInfo] of this.agents) {
      try {
        this.bus.register(agentName, agentInfo.instance);
        agentInfo.status = 'registered';

        logger.info('System', `Registered ${agentName} agent on A2A bus`);

      } catch (error) {
        logger.error('System', `Failed to register ${agentName} agent`, { error: error.message });
        throw error;
      }
    }

    logger.success('System', 'All agents registered on communication bus');
  }

  /**
   * Setup inter-agent communication workflows
   */
  async setupCommunicationWorkflows() {
    logger.info('System', 'Setting up inter-agent communication workflows...');

    // DevOps → Audit workflow
    this.setupDevOpsToAuditWorkflow();

    // Audit → Remediation workflow
    this.setupAuditToRemediationWorkflow();

    // Monitor → Audit workflow
    this.setupMonitorToAuditWorkflow();

    // Parallel Audit + Predictive workflow
    this.setupParallelAnalysisWorkflow();

    // Cross-agent alert workflows
    this.setupAlertWorkflows();

    logger.success('System', 'Inter-agent communication workflows configured');
  }

  /**
   * Setup DevOps → Audit communication workflow
   */
  setupDevOpsToAuditWorkflow() {
    const devopsAgent = this.agents.get('devops').instance;
    const auditAgent = this.agents.get('audit').instance;

    // Override send method to route through A2A bus
    const originalSend = devopsAgent.send;
    devopsAgent.send = (event, data) => {
      logger.lifecycle('DevOpsAgent', 'message_sent', {
        target: 'AuditAgent',
        event,
        data: Object.keys(data)
      });
      this.bus.send('audit', event, data);
    };
  }

  /**
   * Setup Audit → Remediation communication workflow  
   */
  setupAuditToRemediationWorkflow() {
    const auditAgent = this.agents.get('audit').instance;

    auditAgent.send = (event, data) => {
      if (event === 'remediation_request') {
        logger.lifecycle('AuditAgent', 'message_sent', {
          target: 'RemediationAgent',
          event,
          issueCount: data.issues?.length || 0
        });
        this.bus.send('remediation', event, data);
      } else {
        this.bus.send('system', event, data);
      }
    };
  }

  /**
   * Setup Monitor → Audit communication workflow
   */
  setupMonitorToAuditWorkflow() {
    const monitorAgent = this.agents.get('monitor').instance;

    monitorAgent.send = (event, data) => {
      logger.lifecycle('MonitorAgent', 'message_sent', {
        target: event.includes('audit') ? 'AuditAgent' : 'System',
        event,
        data: Object.keys(data)
      });

      if (event === 'audit_request') {
        this.bus.send('audit', event, data);
      } else if (event === 'security_alert') {
        this.bus.send('devops', event, data);
      } else {
        this.bus.send('system', event, data);
      }
    };
  }

  /**
   * Setup parallel analysis workflow
   */
  setupParallelAnalysisWorkflow() {
    const auditAgent = this.agents.get('audit').instance;
    const predictiveAgent = this.agents.get('predictive').instance;

    // Enable parallel execution routing
    auditAgent.send = (originalSend => {
      return (event, data) => {
        if (event === 'predictive_analysis') {
          logger.lifecycle('AuditAgent', 'message_sent', {
            target: 'PredictiveAgent',
            event,
            parallel: true
          });
          this.bus.send('predictive', event, data);
        } else {
          this.routeMessage(event, data, 'audit');
        }
      };
    })(auditAgent.send);

    predictiveAgent.send = (event, data) => {
      this.routeMessage(event, data, 'predictive');
    };
  }

  /**
   * Setup alert workflows
   */
  setupAlertWorkflows() {
    // Setup remediation agent communication
    const remediationAgent = this.agents.get('remediation').instance;
    remediationAgent.send = (event, data) => {
      this.routeMessage(event, data, 'remediation');
    };
  }

  /**
   * Route messages through A2A bus
   */
  routeMessage(event, data, source) {
    // Determine target based on event type
    let target = 'system';

    if (event.includes('audit')) target = 'audit';
    else if (event.includes('remediation')) target = 'remediation';
    else if (event.includes('predictive')) target = 'predictive';
    else if (event.includes('devops')) target = 'devops';
    else if (event.includes('monitor')) target = 'monitor';

    logger.lifecycle(source, 'message_sent', {
      target,
      event,
      routedVia: 'A2A Bus'
    });

    this.bus.send(target, event, data);
  }

  /**
   * Initialize all agents
   */
  async initializeAgents() {
    logger.info('System', 'Initializing all agents...');

    for (const [agentName, agentInfo] of this.agents) {
      try {
        if (agentInfo.instance.initialize) {
          await agentInfo.instance.initialize();
        }
        agentInfo.status = 'initialized';

        logger.success('System', `${agentName} agent initialized`);

      } catch (error) {
        logger.error('System', `Failed to initialize ${agentName} agent`, { error: error.message });
        throw error;
      }
    }

    logger.success('System', 'All agents initialized successfully');
  }

  /**
   * Run comprehensive system demonstration
   */
  async runSystemDemo() {
    if (!this.isRunning) {
      throw new Error('System not initialized');
    }

    logger.info('System', '🚀 Starting comprehensive system demonstration...');

    try {
      // Demo 1: DevOps CI/CD Pipeline with Vulnerable Contract
      await this.demoDevOpsPipeline();

      // Wait between demos
      await this.delay(3000);

      // Demo 2: Parallel Security Analysis
      await this.demoParallelSecurityAnalysis();

      // Wait between demos
      await this.delay(3000);

      // Demo 3: Continuous Monitoring Simulation
      await this.demoContinuousMonitoring();

      // Wait between demos
      await this.delay(3000);

      // Demo 4: Complete Vulnerability Remediation Workflow
      await this.demoRemediationWorkflow();

      logger.success('System', '🎉 System demonstration completed successfully');

    } catch (error) {
      logger.error('System', `Demo failed: ${error.message}`, { error: error.stack });
      throw error;
    }
  }

  /**
   * Demo 1: DevOps CI/CD Pipeline
   */
  async demoDevOpsPipeline() {
    logger.info('System', '📋 Demo 1: DevOps CI/CD Pipeline with Security Integration');

    try {
      // Load vulnerable contract for testing
      const vulnContract = loadSampleContract('VulnerableContract');

      // Simulate contract push to repository
      const devopsAgent = this.agents.get('devops').instance;
      const result = await devopsAgent.run({
        contractCode: vulnContract.sourceCode,
        contractName: vulnContract.name,
        repository: 'smart-contracts-repo',
        branch: 'main'
      });

      logger.info('System', 'DevOps pipeline demo completed', {
        deploymentId: result.deploymentId,
        status: result.status
      });

      // Wait for audit and remediation to process
      await this.delay(5000);

    } catch (error) {
      logger.error('System', 'DevOps demo failed', { error: error.message });
    }
  }

  /**
   * Demo 2: Parallel Security Analysis
   */
  async demoParallelSecurityAnalysis() {
    logger.info('System', '⚡ Demo 2: Parallel Security Analysis (Audit + Predictive)');

    try {
      const vulnContract = loadSampleContract('VulnerableContract');
      const auditAgent = this.agents.get('audit').instance;
      const predictiveAgent = this.agents.get('predictive').instance;

      logger.parallel('Initiating parallel security analysis', {
        'AuditAgent': 'Starting vulnerability scan',
        'PredictiveAgent': 'Starting economic attack analysis'
      });

      // Run both analyses in parallel
      const [auditResults, predictiveResults] = await Promise.all([
        auditAgent.runParallelAnalysis(vulnContract.sourceCode),
        predictiveAgent.runParallelAnalysis(vulnContract.sourceCode, vulnContract.name)
      ]);

      logger.parallel('Parallel analysis completed', {
        'AuditAgent': `${auditResults.issues.length} vulnerabilities found`,
        'PredictiveAgent': `${predictiveResults.risks.length} economic risks identified`
      });

    } catch (error) {
      logger.error('System', 'Parallel analysis demo failed', { error: error.message });
    }
  }

  /**
   * Demo 3: Continuous Monitoring
   */
  async demoContinuousMonitoring() {
    logger.info('System', '📡 Demo 3: Continuous Monitoring System');

    try {
      const monitorAgent = this.agents.get('monitor').instance;

      // Trigger a manual scan cycle
      logger.info('System', 'Triggering monitoring scan cycle...');

      // The monitor agent will automatically scan loaded contracts
      await monitorAgent.performDailyScan();

      logger.success('System', 'Monitoring demo completed');

    } catch (error) {
      logger.error('System', 'Monitoring demo failed', { error: error.message });
    }
  }

  /**
   * Demo 4: Remediation Workflow
   */
  async demoRemediationWorkflow() {
    logger.info('System', '🔧 Demo 4: AI-Powered Vulnerability Remediation');

    try {
      const vulnContract = loadSampleContract('VulnerableContract');
      const remediationAgent = this.agents.get('remediation').instance;

      // Use known vulnerabilities from sample contract
      const mockIssues = vulnContract.knownVulnerabilities.slice(0, 3);

      const remediation = await remediationAgent.run({
        issues: mockIssues,
        severity: 'high',
        contractName: vulnContract.name,
        source: 'demo'
      });

      logger.success('System', 'Remediation demo completed', {
        fixesGenerated: remediation.fixes?.length || 0,
        estimatedFixTime: remediation.estimatedFixTime
      });

    } catch (error) {
      logger.error('System', 'Remediation demo failed', { error: error.message });
    }
  }

  /**
   * Start monitoring agent in background
   */
  async startMonitoring() {
    logger.info('System', 'Starting background monitoring...');

    try {
      const monitorAgent = this.agents.get('monitor').instance;

      // Start monitoring in background (don't await to avoid blocking)
      monitorAgent.run().catch(error => {
        logger.error('System', 'Background monitoring error', { error: error.message });
      });

      logger.success('System', 'Background monitoring started');

    } catch (error) {
      logger.error('System', 'Failed to start monitoring', { error: error.message });
    }
  }

  /**
   * Get system status and metrics
   */
  getSystemStatus() {
    const agentStatuses = {};

    for (const [name, agentInfo] of this.agents) {
      try {
        const status = agentInfo.instance.getStatus ? agentInfo.instance.getStatus() : { status: agentInfo.status };
        agentStatuses[name] = status;
      } catch (error) {
        agentStatuses[name] = { status: 'error', error: error.message };
      }
    }

    return {
      system: {
        status: this.isRunning ? 'running' : 'stopped',
        totalAgents: this.agents.size,
        communicationBus: 'A2A Protocol',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
      },
      agents: agentStatuses
    };
  }

  /**
   * Shutdown the system gracefully
   */
  async shutdown() {
    logger.info('System', 'Shutting down Smart Contract Security System...');

    try {
      // Stop monitoring agent
      const monitorAgent = this.agents.get('monitor').instance;
      if (monitorAgent.stop) {
        await monitorAgent.stop();
      }

      // Shutdown A2A bus
      if (this.bus && this.bus.close) {
        await this.bus.close();
      }

      this.isRunning = false;
      logger.success('System', 'System shutdown completed');

    } catch (error) {
      logger.error('System', 'Error during shutdown', { error: error.message });
    }
  }

  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Main execution function
 */
async function main() {
  console.log("DEBUG: Starting main() function...");
  const system = new SmartContractSecuritySystem();
  console.log("DEBUG: System instance created...");

  try {
    // Initialize the multi-agent system
    console.log("DEBUG: About to initialize system...");
    await system.initialize();
    console.log("DEBUG: System initialized successfully...");

    // Start background monitoring
    console.log("DEBUG: About to start monitoring...");
    await system.startMonitoring();
    console.log("DEBUG: Monitoring started successfully...");

    // Run comprehensive demonstration
    console.log("DEBUG: About to run system demo...");
    await system.runSystemDemo();
    console.log("DEBUG: System demo completed...");

    // Display system status
    const status = system.getSystemStatus();
    logger.info('System', 'System Status Report', status);

    // Keep system running for monitoring
    logger.info('System', '🔄 System running - monitoring active. Press Ctrl+C to exit.');

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('System', 'Received shutdown signal...');
      await system.shutdown();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('System', 'Received termination signal...');
      await system.shutdown();
      process.exit(0);
    });

    // Keep process alive for monitoring
    setInterval(() => {
      const status = system.getSystemStatus();
      logger.debug('System', 'System heartbeat', {
        uptime: Math.round(status.system.uptime / 60) + ' minutes',
        agents: Object.keys(status.agents).length
      });
    }, 60000); // Log status every minute

  } catch (error) {
    console.error('DEBUG: Error in main():', error);
    logger.error('System', 'Fatal error', { error: error.message });
    await system.shutdown();
    process.exit(1);
  }
}

// Export for testing or external use
export { SmartContractSecuritySystem };

console.log("DEBUG: About to call main()...");
// Run main function if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("DEBUG: Running main function...");
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
console.log("DEBUG: About to call main()...");
// Run main function directly (simplified)
console.log("DEBUG: Running main function...");
main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});