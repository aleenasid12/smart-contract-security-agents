/**
 * AuditAgent - Security vulnerability detection hub
 * Connects to blockchain security APIs and returns normalized audit results
 */

import { Agent } from "../utils/adk.js";
import { getOpenSourceAnalyzer } from "../utils/openSourceAnalyzers.js";
import { logger } from "../utils/logger.js";

export default class AuditAgent extends Agent {
  constructor() {
    super();
    this.name = 'AuditAgent';
    this.providers = ['slither', 'mythril', 'echidna'];
    this.parallel = true; // Enable parallel execution with PredictiveAgent
  }

  async initialize() {
    logger.lifecycle(this.name, 'started');
    this.setupMessageHandlers();
  }

  setupMessageHandlers() {
    // Handle audit requests from other agents
    this.on('audit_request', async (data) => {
      await this.handleAuditRequest(data);
    });

    // Handle contract scanning requests
    this.on('scan_contract', async (data) => {
      await this.scanContract(data);
    });
  }

  /**
   * Main audit function - can be called directly or via A2A messages
   */
  async run({ contractCode, contractAddress, provider = 'comprehensive', source = 'direct' }) {
    try {
      logger.lifecycle(this.name, 'audit_started', {
        source,
        provider,
        hasCode: !!contractCode,
        address: contractAddress
      });

      // Perform security audit
      const auditResults = await this.performSecurityAudit(contractCode, provider);

      // Log audit completion
      logger.success(this.name, `Security audit completed`, {
        provider,
        severity: auditResults.severity,
        issuesFound: auditResults.issues.length,
        scanTime: auditResults.metadata?.scanTime || 'N/A'
      });

      // Send results to RemediationAgent if issues found
      if (auditResults.issues.length > 0) {
        await this.sendToRemediation(auditResults);
      }

      return auditResults;

    } catch (error) {
      logger.error(this.name, `Audit failed: ${error.message}`, { error: error.stack });
      throw error;
    }
  }

  /**
   * Handle audit requests from other agents via A2A
   */
  async handleAuditRequest(data) {
    const { contractCode, requestId, requester } = data;

    logger.info(this.name, `Processing audit request from ${requester}`, { requestId });

    try {
      const results = await this.run({
        contractCode,
        source: requester,
        provider: 'comprehensive' // Use comprehensive open-source analysis
      });

      // Send results back to requester
      this.send(`${requester}_audit_response`, {
        requestId,
        results,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      this.send(`${requester}_audit_error`, {
        requestId,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Scan contract using open-source security tools
   */
  async scanContract({ contractCode, providers = this.providers }) {
    logger.info(this.name, `Open-source security scan initiated`, {
      tools: ['Slither', 'Mythril', 'Echidna (optional)']
    });

    try {
      // Run comprehensive analysis with all available open-source tools
      const result = await this.performSecurityAudit(contractCode, 'comprehensive');

      logger.success(this.name, `Open-source scan completed`, {
        analyzers: result.metadata.analyzers,
        totalIssues: result.issues.length,
        severity: result.severity,
        scanTime: `${result.metadata.scanTime}ms`
      });

      return result;

    } catch (error) {
      logger.error(this.name, `Open-source scan failed`, { error: error.message });

      // Return fallback result
      return {
        provider: 'open-source-tools',
        timestamp: new Date().toISOString(),
        severity: 'unknown',
        issues: [{
          id: 'SCAN-ERROR',
          title: 'Analysis Error',
          severity: 'medium',
          description: 'Open-source analysis encountered an error. Manual review recommended.',
          recommendation: 'Check tool installation and contract syntax'
        }],
        recommendations: ['Manual code review recommended'],
        metadata: { error: error.message }
      };
    }
  }

  /**
   * Perform security audit using open-source analyzers
   */
  async performSecurityAudit(contractCode, provider = 'comprehensive') {
    logger.info(this.name, `Starting open-source security analysis...`);

    try {
      const analyzer = getOpenSourceAnalyzer();

      // Run comprehensive analysis with all available tools
      const rawResults = await analyzer.analyzeContract(contractCode, 'SecurityAudit');

      // Convert to normalized format for compatibility
      const normalizedResults = {
        provider: 'open-source-tools',
        timestamp: new Date().toISOString(),
        severity: rawResults.severity,
        issues: rawResults.issues,
        recommendations: rawResults.issues.map(issue => issue.recommendation),
        metadata: {
          analyzers: rawResults.analyzers,
          scanTime: rawResults.scanTime,
          contractSize: rawResults.contractSize
        }
      };

      logger.debug(this.name, `Open-source analysis raw results`, {
        analyzers: rawResults.analyzers,
        issueCount: rawResults.issues.length,
        severity: rawResults.severity
      });

      return normalizedResults;

    } catch (error) {
      logger.error(this.name, `Open-source analysis error`, { error: error.message });
      throw new Error(`Security scan failed: ${error.message}`);
    }
  }

  /**
   * Combine results from multiple audit providers
   */
  combineAuditResults(results) {
    if (results.length === 0) {
      return {
        provider: 'combined',
        timestamp: new Date().toISOString(),
        severity: 'unknown',
        issues: [],
        recommendations: [],
        metadata: {}
      };
    }

    // Determine overall severity (take highest)
    const severityLevels = { 'low': 1, 'medium': 2, 'high': 3, 'critical': 4 };
    const highestSeverity = results.reduce((max, result) => {
      const currentLevel = severityLevels[result.severity] || 0;
      const maxLevel = severityLevels[max] || 0;
      return currentLevel > maxLevel ? result.severity : max;
    }, 'low');

    // Combine all issues and remove duplicates
    const allIssues = results.flatMap(result => result.issues);
    const uniqueIssues = this.deduplicateIssues(allIssues);

    // Combine all recommendations
    const allRecommendations = results.flatMap(result => result.recommendations);
    const uniqueRecommendations = [...new Set(allRecommendations)];

    return {
      provider: 'combined',
      timestamp: new Date().toISOString(),
      severity: highestSeverity,
      issues: uniqueIssues,
      recommendations: uniqueRecommendations,
      metadata: {
        providersUsed: results.map(r => r.provider),
        totalScans: results.length,
        scansSummary: results.map(r => ({
          provider: r.provider,
          issueCount: r.issues.length,
          severity: r.severity
        }))
      }
    };
  }

  /**
   * Remove duplicate issues based on title and severity
   */
  deduplicateIssues(issues) {
    const seen = new Set();
    return issues.filter(issue => {
      const key = `${issue.title}-${issue.severity}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Send audit results to RemediationAgent for fix suggestions
   */
  async sendToRemediation(auditResults) {
    if (auditResults.issues.length === 0) {
      return;
    }

    logger.info(this.name, 'Forwarding issues to RemediationAgent', {
      issueCount: auditResults.issues.length,
      severity: auditResults.severity
    });

    // Send via A2A protocol
    this.send('remediation_request', {
      issues: auditResults.issues,
      severity: auditResults.severity,
      source: this.name,
      timestamp: new Date().toISOString()
    });

    logger.lifecycle(this.name, 'message_sent', {
      target: 'RemediationAgent',
      messageType: 'remediation_request'
    });
  }

  /**
   * Handle parallel execution with PredictiveAgent
   */
  async runParallelAnalysis(contractCode) {
    logger.parallel('Starting parallel security analysis', {
      [this.name]: 'Vulnerability Detection',
      'PredictiveAgent': 'Economic Attack Analysis'
    });

    const auditPromise = this.run({ contractCode, source: 'parallel' });

    // Trigger PredictiveAgent in parallel
    this.send('predictive_analysis', {
      contractCode,
      source: this.name,
      parallel: true
    });

    const auditResults = await auditPromise;

    logger.parallel('Audit analysis completed', {
      [this.name]: `${auditResults.issues.length} issues found (${auditResults.severity})`
    });

    return auditResults;
  }

  /**
   * Get agent status and statistics
   */
  getStatus() {
    return {
      agent: this.name,
      status: 'active',
      providers: this.providers,
      parallelEnabled: this.parallel,
      timestamp: new Date().toISOString()
    };
  }
}