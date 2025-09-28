/**
 * Mock API utilities for testing Smart Contract Security Agent System
 * Simulates responses from MythX, CertiK, and other security platforms
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Mock MythX API for vulnerability scanning
 */
export class MockMythXAPI {
  constructor() {
    this.apiKey = process.env.MYTHX_API_KEY || 'mock_mythx_key';
    this.baseDelay = parseInt(process.env.MOCK_API_DELAY) || 1000;
  }

  async analyzeContract(contractCode, options = {}) {
    // Simulate API delay
    await this.delay(this.baseDelay + Math.random() * 1000);

    // Load vulnerable contract for testing
    const isVulnerable = contractCode.includes('VulnerableToken') ||
      contractCode.includes('tx.origin') ||
      contractCode.includes('call{value:') ||
      contractCode.includes('pragma solidity ^0.6');

    if (isVulnerable) {
      return this.getVulnerableResults();
    } else {
      return this.getSafeResults();
    }
  }

  getVulnerableResults() {
    return {
      status: 'completed',
      severity: 'critical',
      issues: [
        {
          id: 'SWC-107',
          title: 'Reentrancy',
          severity: 'critical',
          confidence: 'high',
          description: 'External call before state change detected in withdraw function',
          line: 32,
          recommendation: 'Use ReentrancyGuard or implement checks-effects-interactions pattern'
        },
        {
          id: 'SWC-101',
          title: 'Integer Overflow/Underflow',
          severity: 'high',
          confidence: 'medium',
          description: 'Potential integer overflow in arithmetic operations',
          line: 27,
          recommendation: 'Upgrade to Solidity 0.8+ or use OpenZeppelin SafeMath'
        },
        {
          id: 'SWC-115',
          title: 'Tx.Origin Authentication',
          severity: 'high',
          confidence: 'high',
          description: 'Use of tx.origin for authorization',
          line: 48,
          recommendation: 'Use msg.sender instead of tx.origin for authentication'
        },
        {
          id: 'SWC-104',
          title: 'Unchecked Call Return Value',
          severity: 'medium',
          confidence: 'high',
          description: 'External call return value not checked',
          line: 39,
          recommendation: 'Always check return values of external calls'
        }
      ],
      scanTime: 2500,
      contractSize: 1847,
      gasUsed: 850000
    };
  }

  getSafeResults() {
    return {
      status: 'completed',
      severity: 'low',
      issues: [
        {
          id: 'SWC-103',
          title: 'Floating Pragma',
          severity: 'low',
          confidence: 'low',
          description: 'Pragma version not fixed',
          line: 2,
          recommendation: 'Lock pragma version to specific compiler version'
        }
      ],
      scanTime: 1200,
      contractSize: 2140,
      gasUsed: 1250000
    };
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Mock CertiK API for additional security analysis
 */
export class MockCertiKAPI {
  constructor() {
    this.apiKey = process.env.CERTIK_API_KEY || 'mock_certik_key';
    this.baseDelay = parseInt(process.env.MOCK_API_DELAY) || 800;
  }

  async scanContract(contractCode, options = {}) {
    await this.delay(this.baseDelay + Math.random() * 600);

    const isVulnerable = contractCode.includes('VulnerableToken') ||
      contractCode.includes('block.timestamp') ||
      contractCode.includes('setOwner');

    if (isVulnerable) {
      return this.getVulnerableResults();
    } else {
      return this.getSafeResults();
    }
  }

  getVulnerableResults() {
    return {
      status: 'success',
      overallScore: 42,
      riskLevel: 'high',
      findings: [
        {
          category: 'Access Control',
          severity: 'critical',
          title: 'Missing Access Control',
          description: 'setOwner function lacks proper access control',
          impact: 'Anyone can change contract ownership',
          recommendation: 'Add onlyOwner modifier to setOwner function'
        },
        {
          category: 'Business Logic',
          severity: 'medium',
          title: 'Timestamp Dependence',
          description: 'Contract logic depends on block.timestamp',
          impact: 'Miners can manipulate timestamp within bounds',
          recommendation: 'Avoid timestamp-dependent logic or use block numbers'
        },
        {
          category: 'Gas Optimization',
          severity: 'low',
          title: 'Unbounded Loop',
          description: 'Loop in massTransfer function is unbounded',
          impact: 'Potential gas limit DoS',
          recommendation: 'Limit array size or implement pagination'
        }
      ],
      executionTime: 1800,
      linesAnalyzed: 78
    };
  }

  getSafeResults() {
    return {
      status: 'success',
      overallScore: 95,
      riskLevel: 'low',
      findings: [
        {
          category: 'Code Quality',
          severity: 'info',
          title: 'Best Practices Followed',
          description: 'Contract follows OpenZeppelin standards',
          impact: 'Good security posture',
          recommendation: 'Continue following established patterns'
        }
      ],
      executionTime: 900,
      linesAnalyzed: 45
    };
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Mock blockchain node for contract information
 */
export class MockBlockchainAPI {
  constructor() {
    this.baseDelay = parseInt(process.env.MOCK_API_DELAY) || 500;
  }

  async getContractBytecode(address) {
    await this.delay(this.baseDelay);

    return {
      address,
      bytecode: '0x608060405234801561001057600080fd5b50...',
      verified: true,
      compiler: 'v0.8.19+commit.7dd6d404',
      optimization: true,
      runs: 200
    };
  }

  async getTransactionHistory(address, limit = 10) {
    await this.delay(this.baseDelay);

    const transactions = [];
    for (let i = 0; i < limit; i++) {
      transactions.push({
        hash: `0x${Math.random().toString(16).substr(2, 64)}`,
        from: `0x${Math.random().toString(16).substr(2, 40)}`,
        to: address,
        value: Math.floor(Math.random() * 1000000),
        gasUsed: Math.floor(Math.random() * 100000) + 21000,
        blockNumber: 18500000 - i,
        timestamp: Date.now() - (i * 3600000) // 1 hour intervals
      });
    }

    return transactions;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Factory function to get appropriate mock API
 */
export function getMockSecurityAPI(provider = 'mythx') {
  switch (provider.toLowerCase()) {
    case 'mythx':
      return new MockMythXAPI();
    case 'certik':
      return new MockCertiKAPI();
    case 'blockchain':
      return new MockBlockchainAPI();
    default:
      throw new Error(`Unknown security API provider: ${provider}`);
  }
}

/**
 * Load sample contracts for testing
 */
export function loadSampleContract(contractName) {
  try {
    const contractPath = join(__dirname, '../contracts', `${contractName}.json`);
    const contractData = readFileSync(contractPath, 'utf8');
    return JSON.parse(contractData);
  } catch (error) {
    throw new Error(`Failed to load contract ${contractName}: ${error.message}`);
  }
}

/**
 * Normalize security scan results from different providers
 */
export function normalizeSecurityResults(results, provider) {
  const normalized = {
    provider,
    timestamp: new Date().toISOString(),
    severity: 'unknown',
    issues: [],
    recommendations: [],
    metadata: {}
  };

  if (provider === 'mythx') {
    normalized.severity = results.severity;
    normalized.issues = results.issues.map(issue => ({
      id: issue.id,
      title: issue.title,
      severity: issue.severity,
      description: issue.description,
      line: issue.line,
      confidence: issue.confidence
    }));
    normalized.recommendations = results.issues.map(issue => issue.recommendation);
    normalized.metadata = {
      scanTime: results.scanTime,
      contractSize: results.contractSize,
      gasUsed: results.gasUsed
    };
  } else if (provider === 'certik') {
    normalized.severity = results.riskLevel;
    normalized.issues = results.findings.map(finding => ({
      id: `CERTIK-${finding.category.replace(/\s+/g, '-').toUpperCase()}`,
      title: finding.title,
      severity: finding.severity,
      description: finding.description,
      impact: finding.impact,
      category: finding.category
    }));
    normalized.recommendations = results.findings.map(finding => finding.recommendation);
    normalized.metadata = {
      overallScore: results.overallScore,
      executionTime: results.executionTime,
      linesAnalyzed: results.linesAnalyzed
    };
  }

  return normalized;
}

export default {
  MockMythXAPI,
  MockCertiKAPI,
  MockBlockchainAPI,
  getMockSecurityAPI,
  loadSampleContract,
  normalizeSecurityResults
};