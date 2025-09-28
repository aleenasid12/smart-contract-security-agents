/**
 * MonitorAgent - Continuous contract monitoring system
 * Runs in a continuous loop with daily intervals to rescan deployed contracts
 */

import { Agent, loop } from "../utils/adk.js";
import { loadSampleContract } from "../utils/mockApis.js";
import { ethers } from "ethers";
import { logger } from "../utils/logger.js";

export default class MonitorAgent extends Agent {
  constructor() {
    super();
    this.name = 'MonitorAgent';
    this.isRunning = false;
    this.scanInterval = parseInt(process.env.MONITOR_INTERVAL) || 86400000; // 24 hours default
    this.deployedContracts = new Map();
    this.scanHistory = [];
    this.ethereumProvider = null;
    this.useLocalNode = process.env.USE_LOCAL_NODE === 'true';
  }

  async initialize() {
    logger.lifecycle(this.name, 'started');
    await this.initializeBlockchainConnection();
    await this.loadDeployedContracts();
    this.setupMessageHandlers();
  }

  /**
   * Initialize connection to Ethereum network
   */
  async initializeBlockchainConnection() {
    try {
      if (this.useLocalNode) {
        // Connect to local Hardhat/Ganache node
        this.ethereumProvider = new ethers.JsonRpcProvider('http://localhost:8545');
        logger.info(this.name, 'Connected to local Ethereum node (Hardhat/Ganache)');
      } else {
        // Use public RPC endpoint (free)
        this.ethereumProvider = new ethers.JsonRpcProvider('https://cloudflare-eth.com');
        logger.info(this.name, 'Connected to public Ethereum RPC endpoint');
      }

      // Test connection
      const blockNumber = await this.ethereumProvider.getBlockNumber();
      logger.success(this.name, `Blockchain connection established`, {
        network: this.useLocalNode ? 'local' : 'mainnet',
        latestBlock: blockNumber
      });

    } catch (error) {
      logger.warn(this.name, 'Blockchain connection failed, using offline mode', {
        error: error.message
      });
      this.ethereumProvider = null;
    }
  }

  setupMessageHandlers() {
    // Handle contract deployment notifications
    this.on('contract_deployed', async (data) => {
      await this.addContractToMonitoring(data);
    });

    // Handle manual scan requests
    this.on('manual_scan', async (data) => {
      await this.performManualScan(data);
    });

    // Handle scan results from AuditAgent
    this.on('audit_response', async (data) => {
      await this.processScanResults(data);
    });
  }

  /**
   * Main monitoring loop - runs continuously
   */
  async run() {
    try {
      this.isRunning = true;
      logger.info(this.name, `Starting continuous monitoring loop`, {
        interval: `${this.scanInterval / 1000 / 60} minutes`,
        contractsMonitored: this.deployedContracts.size
      });

      await loop(async () => {
        await this.performDailyScan();
      }, {
        interval: this.scanInterval,
        immediate: true // Run first scan immediately
      });

    } catch (error) {
      logger.error(this.name, `Monitoring loop failed: ${error.message}`, { error: error.stack });
      this.isRunning = false;
      throw error;
    }
  }

  /**
   * Perform daily scan of all monitored contracts
   */
  async performDailyScan() {
    const scanId = `scan_${Date.now()}`;
    const contractCount = this.deployedContracts.size;

    logger.lifecycle(this.name, 'loop_iteration', {
      scanId,
      contractsToScan: contractCount,
      timestamp: new Date().toISOString()
    });

    if (contractCount === 0) {
      logger.info(this.name, 'No contracts to monitor, loading sample contracts');
      await this.loadSampleContractsForDemo();
    }

    const scanResults = [];
    const scanPromises = [];

    // Scan each monitored contract
    for (const [address, contractInfo] of this.deployedContracts) {
      const scanPromise = this.scanContract(address, contractInfo, scanId);
      scanPromises.push(scanPromise);
    }

    // Wait for all scans to complete
    const results = await Promise.allSettled(scanPromises);

    // Process results
    results.forEach((result, index) => {
      const contractAddress = Array.from(this.deployedContracts.keys())[index];
      if (result.status === 'fulfilled') {
        scanResults.push(result.value);
        logger.success(this.name, `Contract scan completed`, {
          address: contractAddress,
          issuesFound: result.value?.issues?.length || 0
        });
      } else {
        logger.error(this.name, `Contract scan failed`, {
          address: contractAddress,
          error: result.reason
        });
      }
    });

    // Store scan history
    this.scanHistory.push({
      scanId,
      timestamp: new Date().toISOString(),
      contractsScanned: contractCount,
      resultsCount: scanResults.length,
      totalIssues: scanResults.reduce((sum, result) => sum + (result?.issues?.length || 0), 0)
    });

    // Keep only last 10 scan records
    if (this.scanHistory.length > 10) {
      this.scanHistory = this.scanHistory.slice(-10);
    }

    const totalIssues = scanResults.reduce((sum, result) => sum + (result?.issues?.length || 0), 0);

    logger.success(this.name, `Daily scan completed`, {
      scanId,
      contractsScanned: contractCount,
      totalIssuesFound: totalIssues,
      successfulScans: scanResults.length,
      duration: 'N/A'
    });

    // Send summary to other agents if issues found
    if (totalIssues > 0) {
      await this.reportCriticalFindings(scanResults, scanId);
    }

    return scanResults;
  }

  /**
   * Scan individual contract
   */
  async scanContract(address, contractInfo, scanId) {
    logger.info(this.name, `Scanning contract`, {
      address,
      name: contractInfo.name,
      lastScan: contractInfo.lastScan || 'never'
    });

    try {
      // Request audit from AuditAgent
      const auditRequest = {
        contractCode: contractInfo.sourceCode,
        contractAddress: address,
        requestId: `${scanId}_${address}`,
        requester: this.name
      };

      // Send audit request via A2A
      this.send('audit_request', auditRequest);

      logger.lifecycle(this.name, 'message_sent', {
        target: 'AuditAgent',
        messageType: 'audit_request',
        contractAddress: address
      });

      // Update last scan time
      contractInfo.lastScan = new Date().toISOString();
      this.deployedContracts.set(address, contractInfo);

      // Return placeholder - actual results will come via message handler
      return {
        address,
        status: 'scan_requested',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      logger.error(this.name, `Failed to scan contract ${address}`, { error: error.message });
      throw error;
    }
  }

  /**
   * Process scan results received from AuditAgent
   */
  async processScanResults(data) {
    const { requestId, results, timestamp } = data;

    logger.info(this.name, `Received audit results`, {
      requestId,
      issuesFound: results?.issues?.length || 0,
      severity: results?.severity
    });

    // Check for new vulnerabilities
    if (results?.issues?.length > 0) {
      await this.checkForNewVulnerabilities(results, requestId);
    }
  }

  /**
   * Check if vulnerabilities are new compared to previous scans
   */
  async checkForNewVulnerabilities(results, requestId) {
    const newVulnerabilities = results.issues.filter(issue =>
      issue.severity === 'critical' || issue.severity === 'high'
    );

    if (newVulnerabilities.length > 0) {
      logger.warn(this.name, `New critical vulnerabilities detected`, {
        requestId,
        count: newVulnerabilities.length,
        severities: newVulnerabilities.map(v => v.severity)
      });

      // Alert other agents about critical findings
      await this.reportCriticalFindings([results], requestId);
    }
  }

  /**
   * Report critical findings to other agents
   */
  async reportCriticalFindings(scanResults, scanId) {
    const criticalIssues = scanResults
      .flatMap(result => result?.issues || [])
      .filter(issue => issue.severity === 'critical' || issue.severity === 'high');

    if (criticalIssues.length === 0) return;

    logger.warn(this.name, `Reporting ${criticalIssues.length} critical issues`, { scanId });

    // Send alert to DevOps for immediate attention
    this.send('security_alert', {
      scanId,
      alertLevel: 'critical',
      issueCount: criticalIssues.length,
      issues: criticalIssues,
      source: this.name,
      timestamp: new Date().toISOString()
    });

    logger.lifecycle(this.name, 'message_sent', {
      target: 'DevOpsAgent',
      messageType: 'security_alert',
      criticalIssues: criticalIssues.length
    });
  }

  /**
   * Add new contract to monitoring list
   */
  async addContractToMonitoring(contractData) {
    const { address, name, sourceCode, deployer } = contractData;

    logger.info(this.name, `Adding contract to monitoring`, {
      address,
      name,
      deployer
    });

    this.deployedContracts.set(address, {
      name,
      sourceCode,
      deployer,
      addedAt: new Date().toISOString(),
      lastScan: null,
      scanCount: 0
    });

    // Perform immediate scan of new contract
    await this.scanContract(address, this.deployedContracts.get(address), `immediate_${Date.now()}`);
  }

  /**
   * Perform manual scan (triggered by external request)
   */
  async performManualScan(data) {
    const { contractAddress, requestId } = data;

    logger.info(this.name, `Manual scan requested`, { contractAddress, requestId });

    if (contractAddress && this.deployedContracts.has(contractAddress)) {
      const contractInfo = this.deployedContracts.get(contractAddress);
      await this.scanContract(contractAddress, contractInfo, requestId || `manual_${Date.now()}`);
    } else {
      logger.warn(this.name, `Manual scan failed - contract not found`, { contractAddress });
    }
  }

  /**
   * Load deployed contracts from storage/database (simulated)
   */
  async loadDeployedContracts() {
    // In a real implementation, this would load from a database
    logger.info(this.name, 'Loading deployed contracts from storage...');

    // For demo, we'll load sample contracts
    await this.loadSampleContractsForDemo();
  }

  /**
   * Load sample contracts for demonstration
   */
  async loadSampleContractsForDemo() {
    try {
      // Load safe contract
      const safeContract = loadSampleContract('SafeContract');
      this.deployedContracts.set(safeContract.deploymentInfo.address, {
        name: safeContract.name,
        sourceCode: safeContract.sourceCode,
        deployer: safeContract.deploymentInfo.deployer,
        addedAt: new Date().toISOString(),
        lastScan: null,
        scanCount: 0
      });

      // Load vulnerable contract
      const vulnContract = loadSampleContract('VulnerableContract');
      this.deployedContracts.set(vulnContract.deploymentInfo.address, {
        name: vulnContract.name,
        sourceCode: vulnContract.sourceCode,
        deployer: vulnContract.deploymentInfo.deployer,
        addedAt: new Date().toISOString(),
        lastScan: null,
        scanCount: 0
      });

      logger.success(this.name, `Loaded ${this.deployedContracts.size} contracts for monitoring`, {
        contracts: Array.from(this.deployedContracts.keys())
      });

    } catch (error) {
      logger.error(this.name, `Failed to load sample contracts: ${error.message}`);
    }
  }

  /**
   * Get monitoring status and statistics
   */
  getStatus() {
    const recentScans = this.scanHistory.slice(-3);

    return {
      agent: this.name,
      status: this.isRunning ? 'active' : 'inactive',
      contractsMonitored: this.deployedContracts.size,
      scanInterval: `${this.scanInterval / 1000 / 60} minutes`,
      recentScans: recentScans.length,
      lastScanTime: recentScans.length > 0 ? recentScans[recentScans.length - 1].timestamp : 'never',
      totalScanHistory: this.scanHistory.length,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Stop monitoring loop
   */
  async stop() {
    this.isRunning = false;
    logger.lifecycle(this.name, 'stopped');
  }
}