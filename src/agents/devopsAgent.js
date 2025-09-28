/**
 * DevOpsAgent - CI/CD integration simulation for contract deployment pipeline
 * Triggers security audits when new contracts are pushed and manages deployment workflow
 */

import { Agent } from "../utils/adk.js";
import { logger } from "../utils/logger.js";

export default class DevOpsAgent extends Agent {
  constructor() {
    super();
    this.name = 'DevOpsAgent';
    this.deploymentQueue = [];
    this.auditResults = new Map();
    this.deploymentHistory = [];
  }

  async initialize() {
    logger.lifecycle(this.name, 'started');
    this.setupMessageHandlers();
    this.setupCIPipeline();
  }

  setupMessageHandlers() {
    // Handle contract push notifications
    this.on('contract_push', async (data) => {
      await this.handleContractPush(data);
    });

    // Handle audit results from AuditAgent
    this.on('devops_audit_response', async (data) => {
      await this.processAuditResults(data);
    });

    // Handle security alerts from MonitorAgent
    this.on('security_alert', async (data) => {
      await this.handleSecurityAlert(data);
    });

    // Handle deployment requests
    this.on('deploy_request', async (data) => {
      await this.handleDeploymentRequest(data);
    });
  }

  setupCIPipeline() {
    logger.info(this.name, 'CI/CD pipeline configured', {
      features: [
        'Automated security scanning',
        'Pre-deployment audits',
        'Deployment approvals',
        'Post-deployment monitoring'
      ]
    });
  }

  /**
   * Main function - simulates contract push to repository
   */
  async run({ contractCode, contractName = 'UnknownContract', repository = 'main', branch = 'main' }) {
    try {
      logger.info(this.name, `New contract pushed to repository`, {
        contractName,
        repository,
        branch,
        codeSize: contractCode.length
      });

      const deploymentId = `deploy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Add to deployment queue
      const deployment = {
        id: deploymentId,
        contractName,
        contractCode,
        repository,
        branch,
        status: 'pending_audit',
        submittedAt: new Date().toISOString(),
        submitter: 'developer@company.com'
      };

      this.deploymentQueue.push(deployment);

      logger.lifecycle(this.name, 'message_sent', {
        target: 'AuditAgent',
        messageType: 'security_audit_request',
        deploymentId
      });

      // Trigger security audit
      await this.triggerSecurityAudit(deployment);

      return {
        deploymentId,
        status: 'audit_initiated',
        message: 'Contract submitted for security review'
      };

    } catch (error) {
      logger.error(this.name, `Deployment pipeline failed: ${error.message}`, { error: error.stack });
      throw error;
    }
  }

  /**
   * Handle contract push from Git webhook simulation
   */
  async handleContractPush(data) {
    const { contractCode, contractName, author, commitHash } = data;

    logger.info(this.name, `Git webhook triggered`, {
      contractName,
      author,
      commitHash: commitHash?.substring(0, 8),
      timestamp: new Date().toISOString()
    });

    // Run CI/CD pipeline
    await this.run({ contractCode, contractName });
  }

  /**
   * Trigger security audit through AuditAgent
   */
  async triggerSecurityAudit(deployment) {
    logger.info(this.name, `Triggering security audit`, {
      deploymentId: deployment.id,
      contractName: deployment.contractName
    });

    // Send audit request to AuditAgent
    this.send('audit_request', {
      contractCode: deployment.contractCode,
      contractName: deployment.contractName,
      deploymentId: deployment.id,
      requestId: `audit_${deployment.id}`,
      requester: this.name,
      priority: 'high',
      context: 'pre_deployment'
    });

    // Update deployment status
    deployment.status = 'auditing';
    deployment.auditStarted = new Date().toISOString();
  }

  /**
   * Process audit results from AuditAgent
   */
  async processAuditResults(data) {
    const { requestId, results, deploymentId } = data;

    logger.info(this.name, `Received audit results`, {
      deploymentId,
      requestId,
      issuesFound: results?.issues?.length || 0,
      severity: results?.severity
    });

    // Find deployment in queue
    const deployment = this.deploymentQueue.find(d => d.id === deploymentId);
    if (!deployment) {
      logger.error(this.name, `Deployment not found`, { deploymentId });
      return;
    }

    // Store audit results
    this.auditResults.set(deploymentId, results);
    deployment.auditCompleted = new Date().toISOString();
    deployment.auditResults = results;

    // Make deployment decision based on audit results
    await this.makeDeploymentDecision(deployment, results);
  }

  /**
   * Make deployment decision based on audit results
   */
  async makeDeploymentDecision(deployment, auditResults) {
    const { severity, issues } = auditResults;
    const criticalIssues = issues.filter(issue => issue.severity === 'critical');
    const highIssues = issues.filter(issue => issue.severity === 'high');

    logger.info(this.name, `Making deployment decision`, {
      deploymentId: deployment.id,
      totalIssues: issues.length,
      criticalIssues: criticalIssues.length,
      highIssues: highIssues.length,
      overallSeverity: severity
    });

    if (criticalIssues.length > 0) {
      // Block deployment for critical issues
      await this.blockDeployment(deployment, 'critical_vulnerabilities', criticalIssues);
    } else if (highIssues.length > 2) {
      // Require manual approval for multiple high-severity issues
      await this.requireManualApproval(deployment, 'multiple_high_severity', highIssues);
    } else if (severity === 'high' || highIssues.length > 0) {
      // Auto-approve with warnings
      await this.approveWithWarnings(deployment, highIssues);
    } else {
      // Auto-approve
      await this.approveDeployment(deployment);
    }
  }

  /**
   * Block deployment due to critical issues
   */
  async blockDeployment(deployment, reason, issues) {
    deployment.status = 'blocked';
    deployment.blockReason = reason;
    deployment.blockedAt = new Date().toISOString();

    logger.error(this.name, `🚫 Deployment BLOCKED`, {
      deploymentId: deployment.id,
      reason,
      criticalIssues: issues.length,
      contractName: deployment.contractName
    });

    // Send issues to RemediationAgent for fixes
    await this.requestRemediation(deployment, issues);

    // Notify development team
    await this.notifyDevelopmentTeam(deployment, 'blocked', {
      reason: 'Critical security vulnerabilities detected',
      issues: issues.length,
      action: 'Fix required before deployment'
    });
  }

  /**
   * Require manual approval for deployment
   */
  async requireManualApproval(deployment, reason, issues) {
    deployment.status = 'pending_approval';
    deployment.approvalReason = reason;
    deployment.pendingAt = new Date().toISOString();

    logger.warn(this.name, `⚠️  Manual approval required`, {
      deploymentId: deployment.id,
      reason,
      highIssues: issues.length,
      contractName: deployment.contractName
    });

    // Send to remediation for suggestions
    await this.requestRemediation(deployment, issues);

    // Simulate manual approval process (auto-approve after warning for demo)
    setTimeout(() => {
      this.simulateManualApproval(deployment);
    }, 5000);
  }

  /**
   * Approve deployment with warnings
   */
  async approveWithWarnings(deployment, issues) {
    deployment.status = 'approved_with_warnings';
    deployment.approvedAt = new Date().toISOString();

    logger.warn(this.name, `✅ Deployment approved with warnings`, {
      deploymentId: deployment.id,
      warnings: issues.length,
      contractName: deployment.contractName
    });

    // Schedule deployment
    await this.scheduleDeployment(deployment);

    // Send recommendations to team
    if (issues.length > 0) {
      await this.requestRemediation(deployment, issues);
    }
  }

  /**
   * Approve deployment (no issues found)
   */
  async approveDeployment(deployment) {
    deployment.status = 'approved';
    deployment.approvedAt = new Date().toISOString();

    logger.success(this.name, `✅ Deployment approved`, {
      deploymentId: deployment.id,
      contractName: deployment.contractName,
      message: 'No security issues detected'
    });

    // Schedule deployment
    await this.scheduleDeployment(deployment);
  }

  /**
   * Schedule deployment to blockchain
   */
  async scheduleDeployment(deployment) {
    logger.info(this.name, `Scheduling deployment`, {
      deploymentId: deployment.id,
      contractName: deployment.contractName,
      estimatedTime: '2-5 minutes'
    });

    // Simulate deployment process
    setTimeout(async () => {
      await this.simulateDeployment(deployment);
    }, 3000);
  }

  /**
   * Simulate actual deployment to blockchain
   */
  async simulateDeployment(deployment) {
    try {
      deployment.status = 'deploying';
      deployment.deploymentStarted = new Date().toISOString();

      logger.info(this.name, `🚀 Deploying contract to blockchain`, {
        deploymentId: deployment.id,
        contractName: deployment.contractName
      });

      // Simulate deployment delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Generate mock deployment address
      const deploymentAddress = `0x${Math.random().toString(16).substr(2, 40)}`;

      deployment.status = 'deployed';
      deployment.deployedAt = new Date().toISOString();
      deployment.contractAddress = deploymentAddress;

      logger.success(this.name, `🎉 Contract deployed successfully`, {
        deploymentId: deployment.id,
        contractName: deployment.contractName,
        address: deploymentAddress,
        gasUsed: Math.floor(Math.random() * 500000) + 200000
      });

      // Move to deployment history
      this.deploymentHistory.push(deployment);
      this.deploymentQueue = this.deploymentQueue.filter(d => d.id !== deployment.id);

      // Notify MonitorAgent to start monitoring
      await this.notifyMonitoringStart(deployment);

    } catch (error) {
      deployment.status = 'deployment_failed';
      deployment.errorMessage = error.message;
      logger.error(this.name, `Deployment failed`, {
        deploymentId: deployment.id,
        error: error.message
      });
    }
  }

  /**
   * Request remediation suggestions from RemediationAgent
   */
  async requestRemediation(deployment, issues) {
    if (issues.length === 0) return;

    logger.info(this.name, `Requesting remediation suggestions`, {
      deploymentId: deployment.id,
      issueCount: issues.length
    });

    this.send('remediation_request', {
      deploymentId: deployment.id,
      contractName: deployment.contractName,
      issues,
      source: this.name,
      context: 'pre_deployment',
      timestamp: new Date().toISOString()
    });

    logger.lifecycle(this.name, 'message_sent', {
      target: 'RemediationAgent',
      messageType: 'remediation_request',
      deploymentId: deployment.id
    });
  }

  /**
   * Notify development team about deployment status
   */
  async notifyDevelopmentTeam(deployment, status, details) {
    logger.info(this.name, `📧 Notifying development team`, {
      deploymentId: deployment.id,
      status,
      recipient: deployment.submitter,
      details
    });

    // In a real implementation, this would send emails/Slack notifications
  }

  /**
   * Simulate manual approval process
   */
  async simulateManualApproval(deployment) {
    if (deployment.status !== 'pending_approval') return;

    logger.info(this.name, `Manual approval granted`, {
      deploymentId: deployment.id,
      approver: 'security-team@company.com'
    });

    deployment.status = 'approved';
    deployment.approvedAt = new Date().toISOString();
    deployment.approver = 'security-team@company.com';

    await this.scheduleDeployment(deployment);
  }

  /**
   * Notify MonitorAgent to start monitoring deployed contract
   */
  async notifyMonitoringStart(deployment) {
    this.send('contract_deployed', {
      address: deployment.contractAddress,
      name: deployment.contractName,
      sourceCode: deployment.contractCode,
      deployer: deployment.submitter,
      deploymentId: deployment.id,
      timestamp: deployment.deployedAt
    });

    logger.lifecycle(this.name, 'message_sent', {
      target: 'MonitorAgent',
      messageType: 'contract_deployed',
      address: deployment.contractAddress
    });
  }

  /**
   * Handle security alerts from MonitorAgent
   */
  async handleSecurityAlert(data) {
    const { scanId, alertLevel, issueCount, issues } = data;

    logger.warn(this.name, `🚨 Security alert received`, {
      scanId,
      alertLevel,
      issueCount,
      source: 'MonitorAgent'
    });

    // For critical alerts, consider emergency actions
    if (alertLevel === 'critical') {
      await this.handleCriticalSecurityAlert(data);
    }
  }

  /**
   * Handle critical security alerts
   */
  async handleCriticalSecurityAlert(alertData) {
    logger.error(this.name, `🔴 CRITICAL SECURITY ALERT`, {
      alertData,
      action: 'Initiating emergency response protocol'
    });

    // In a real implementation, this might:
    // - Pause contract interactions
    // - Notify emergency response team
    // - Trigger incident response workflow
  }

  /**
   * Handle deployment requests from external systems
   */
  async handleDeploymentRequest(data) {
    const { contractCode, contractName, requestor } = data;

    logger.info(this.name, `External deployment request`, {
      contractName,
      requestor,
      source: 'API'
    });

    await this.run({ contractCode, contractName });
  }

  /**
   * Get DevOps agent status and metrics
   */
  getStatus() {
    const recentDeployments = this.deploymentHistory.slice(-5);
    const queuedDeployments = this.deploymentQueue.length;

    return {
      agent: this.name,
      status: 'active',
      deploymentsInQueue: queuedDeployments,
      totalDeployments: this.deploymentHistory.length,
      recentDeployments: recentDeployments.map(d => ({
        id: d.id,
        name: d.contractName,
        status: d.status,
        deployedAt: d.deployedAt,
        address: d.contractAddress
      })),
      pipelineFeatures: [
        'Automated security scanning',
        'Pre-deployment audits',
        'Manual approval workflow',
        'Post-deployment monitoring'
      ],
      timestamp: new Date().toISOString()
    };
  }
}