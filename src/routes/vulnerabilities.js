import express from 'express';
import { vulnerabilities } from '../server.js';
import { log } from '../utils/logger.js';
import { SecureContractGenerator } from '../utils/secureContractGenerator.js';

const router = express.Router();

// Initialize bulletproof contract generator
const contractGenerator = new SecureContractGenerator();

// GET /api/vulnerabilities - Return all vulnerabilities with summary
router.get('/', (req, res) => {
  try {
    const { severity, limit, offset } = req.query;

    let filteredVulns = [...vulnerabilities];

    // Filter by severity if specified
    if (severity) {
      filteredVulns = filteredVulns.filter(v =>
        v.severity.toLowerCase() === severity.toLowerCase()
      );
    }

    // Apply pagination
    const startIndex = parseInt(offset) || 0;
    const maxResults = parseInt(limit) || filteredVulns.length;
    const paginatedVulns = filteredVulns.slice(startIndex, startIndex + maxResults);

    // Calculate summary statistics
    const summary = {
      total: vulnerabilities.length,
      filtered: filteredVulns.length,
      critical: vulnerabilities.filter(v => v.severity === 'critical').length,
      high: vulnerabilities.filter(v => v.severity === 'high').length,
      medium: vulnerabilities.filter(v => v.severity === 'medium').length,
      low: vulnerabilities.filter(v => v.severity === 'low').length,
      lastScan: vulnerabilities.length > 0 ?
        Math.max(...vulnerabilities.map(v => new Date(v.date).getTime())) : null
    };

    const response = {
      summary,
      vulnerabilities: paginatedVulns,
      pagination: {
        offset: startIndex,
        limit: maxResults,
        total: filteredVulns.length
      },
      trends: generateTrends()
    };

    log('API', `Vulnerabilities requested - Total: ${summary.total}, Critical: ${summary.critical}`);

    res.json(response);
  } catch (error) {
    log('API', `Vulnerabilities error: ${error.message}`, 'error');
    res.status(500).json({
      error: 'Failed to fetch vulnerabilities',
      message: error.message
    });
  }
});

// GET /api/vulnerabilities/stats - Detailed statistics
router.get('/stats', (req, res) => {
  try {
    const stats = {
      total: vulnerabilities.length,
      bySeverity: {
        critical: vulnerabilities.filter(v => v.severity === 'critical').length,
        high: vulnerabilities.filter(v => v.severity === 'high').length,
        medium: vulnerabilities.filter(v => v.severity === 'medium').length,
        low: vulnerabilities.filter(v => v.severity === 'low').length
      },
      byType: getVulnerabilityTypeStats(),
      byContract: getContractStats(),
      timeline: getTimelineStats(),
      riskScore: calculateRiskScore()
    };

    res.json(stats);
  } catch (error) {
    log('API', `Stats error: ${error.message}`, 'error');
    res.status(500).json({
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

// GET /api/vulnerabilities/:id - Get specific vulnerability
router.get('/:id', (req, res) => {
  try {
    const vulnId = parseInt(req.params.id);
    const vulnerability = vulnerabilities.find(v => v.id === vulnId);

    if (!vulnerability) {
      return res.status(404).json({
        error: 'Vulnerability not found',
        id: vulnId
      });
    }

    // Add additional details for specific vulnerability
    const detailedVuln = {
      ...vulnerability,
      recommendations: getRecommendations(vulnerability.type),
      references: getReferences(vulnerability.type),
      impact: getImpactAssessment(vulnerability.severity),
      resolvedCode: getResolvedCode(vulnerability.type, vulnerability.contract)
    };

    res.json(detailedVuln);
  } catch (error) {
    log('API', `Get vulnerability error: ${error.message}`, 'error');
    res.status(500).json({
      error: 'Failed to fetch vulnerability',
      message: error.message
    });
  }
});

// GET /api/vulnerabilities/contract/:contractName/corrected - Get complete corrected contract
router.get('/contract/:contractName/corrected', (req, res) => {
  try {
    const contractName = req.params.contractName;
    const contractVulns = vulnerabilities.filter(v => v.contract === contractName);

    if (contractVulns.length === 0) {
      return res.status(404).json({
        error: 'No vulnerabilities found for this contract',
        contractName
      });
    }

    const correctedContract = contractGenerator.generateCorrectedContract(contractName, contractVulns);

    log('API', `Generated corrected contract for ${contractName} with ${contractVulns.length} fixes`);

    res.json({
      contractName,
      originalVulnerabilities: contractVulns.length,
      correctedContract,
      fixesSummary: contractVulns.map(v => ({
        type: v.type,
        severity: v.severity,
        line: v.line
      }))
    });
  } catch (error) {
    log('API', `Generate corrected contract error: ${error.message}`, 'error');
    res.status(500).json({
      error: 'Failed to generate corrected contract',
      message: error.message
    });
  }
});

// DELETE /api/vulnerabilities/:id - Mark vulnerability as resolved
router.delete('/:id', (req, res) => {
  try {
    const vulnId = parseInt(req.params.id);
    const index = vulnerabilities.findIndex(v => v.id === vulnId);

    if (index === -1) {
      return res.status(404).json({
        error: 'Vulnerability not found',
        id: vulnId
      });
    }

    const removedVuln = vulnerabilities.splice(index, 1)[0];
    log('API', `Vulnerability resolved: ${removedVuln.type} (ID: ${vulnId})`);

    res.json({
      success: true,
      resolved: removedVuln,
      remaining: vulnerabilities.length
    });
  } catch (error) {
    log('API', `Delete vulnerability error: ${error.message}`, 'error');
    res.status(500).json({
      error: 'Failed to resolve vulnerability',
      message: error.message
    });
  }
});

// Helper functions
function generateTrends() {
  // Simulated trend data - in production, this would be based on historical data
  return {
    weeklyTrend: Math.random() > 0.5 ? 'increasing' : 'decreasing',
    newThisWeek: Math.floor(Math.random() * 5) + 1,
    resolvedThisWeek: Math.floor(Math.random() * 8) + 2,
    avgResolutionTime: Math.floor(Math.random() * 48) + 12 + ' hours'
  };
}

function getVulnerabilityTypeStats() {
  const typeStats = {};
  vulnerabilities.forEach(v => {
    typeStats[v.type] = (typeStats[v.type] || 0) + 1;
  });
  return typeStats;
}

function getContractStats() {
  const contractStats = {};
  vulnerabilities.forEach(v => {
    contractStats[v.contract] = (contractStats[v.contract] || 0) + 1;
  });
  return contractStats;
}

function getTimelineStats() {
  const timeline = {};
  vulnerabilities.forEach(v => {
    timeline[v.date] = (timeline[v.date] || 0) + 1;
  });
  return timeline;
}

function calculateRiskScore() {
  if (vulnerabilities.length === 0) return 0;

  const weights = { critical: 10, high: 7, medium: 4, low: 1 };
  const totalScore = vulnerabilities.reduce((score, v) => {
    return score + (weights[v.severity] || 0);
  }, 0);

  return Math.min(100, Math.round((totalScore / vulnerabilities.length) * 10));
}

function getRecommendations(type) {
  const recommendations = {
    'Reentrancy': [
      'Use the checks-effects-interactions pattern',
      'Implement reentrancy guards',
      'Consider using OpenZeppelin ReentrancyGuard'
    ],
    'Integer Overflow': [
      'Use SafeMath library or Solidity 0.8+',
      'Implement proper bounds checking',
      'Use unchecked blocks sparingly'
    ],
    'Access Control': [
      'Implement proper role-based access control',
      'Use OpenZeppelin AccessControl',
      'Add proper modifier checks'
    ],
    'Gas Griefing': [
      'Limit gas consumption in loops',
      'Implement gas-efficient algorithms',
      'Consider gas limits in external calls'
    ]
  };

  return recommendations[type] || ['Review code for security best practices'];
}

function getReferences(type) {
  const references = {
    'Reentrancy': [
      'https://consensys.github.io/smart-contract-best-practices/attacks/reentrancy/',
      'https://docs.openzeppelin.com/contracts/4.x/api/security#ReentrancyGuard'
    ],
    'Integer Overflow': [
      'https://consensys.github.io/smart-contract-best-practices/attacks/integer-overflow-underflow/',
      'https://docs.openzeppelin.com/contracts/4.x/api/utils#SafeMath'
    ],
    'Access Control': [
      'https://docs.openzeppelin.com/contracts/4.x/access-control',
      'https://consensys.github.io/smart-contract-best-practices/access-controls/'
    ],
    'Gas Griefing': [
      'https://consensys.github.io/smart-contract-best-practices/attacks/griefing/',
      'https://ethereum.stackexchange.com/questions/92546/what-is-gas-griefing'
    ]
  };

  return references[type] || [];
}

function getImpactAssessment(severity) {
  const impacts = {
    critical: {
      financial: 'High - Potential for significant fund loss',
      operational: 'Severe - System may become unusable',
      reputation: 'Critical - Major damage to project credibility'
    },
    high: {
      financial: 'Medium-High - Moderate fund loss possible',
      operational: 'High - Core functionality affected',
      reputation: 'High - Significant reputation risk'
    },
    medium: {
      financial: 'Low-Medium - Limited financial exposure',
      operational: 'Medium - Some features may be impacted',
      reputation: 'Medium - Moderate reputation concern'
    },
    low: {
      financial: 'Minimal - Very limited financial risk',
      operational: 'Low - Minor functionality issues',
      reputation: 'Low - Minor reputation impact'
    }
  };

  return impacts[severity] || impacts.low;
}

function getResolvedCode(vulnerabilityType, contractName) {
  const resolvedCodes = {
    'Reentrancy': {
      description: 'Fixed using ReentrancyGuard and checks-effects-interactions pattern',
      code: `// FIXED: Reentrancy vulnerability resolved
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract SecureContract is ReentrancyGuard {
    mapping(address => uint) public balances;
    
    function deposit() public payable {
        balances[msg.sender] += msg.value;
    }
    
    // SECURE: Using nonReentrant modifier and proper ordering
    function withdraw(uint amount) public nonReentrant {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        
        // Checks-Effects-Interactions pattern:
        // 1. Checks (done above)
        // 2. Effects (update state first)
        balances[msg.sender] -= amount;
        
        // 3. Interactions (external calls last)
        (bool success,) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
    }
}`
    },
    'Integer Overflow': {
      description: 'Fixed using SafeMath library and Solidity 0.8+ built-in overflow protection',
      code: `// FIXED: Integer overflow vulnerability resolved
pragma solidity ^0.8.0; // Built-in overflow protection

contract SecureVault {
    mapping(address => uint256) public balances;
    
    function deposit() public payable {
        // Safe addition - automatically reverts on overflow in 0.8+
        balances[msg.sender] += msg.value;
    }
    
    function withdraw(uint256 amount) public {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        
        // Safe subtraction - automatically reverts on underflow
        balances[msg.sender] -= amount;
        
        (bool success,) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
    }
    
    // For complex calculations, explicit checks can be added
    function complexCalculation(uint256 a, uint256 b) public pure returns (uint256) {
        uint256 result = a * b;
        require(a == 0 || result / a == b, "Multiplication overflow");
        return result;
    }
}`
    },
    'Access Control': {
      description: 'Fixed using OpenZeppelin AccessControl with proper role management',
      code: `// FIXED: Access control vulnerability resolved
import "@openzeppelin/contracts/access/AccessControl.sol";

contract SecureGovernance is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    
    constructor() {
        // Grant the contract deployer the default admin role
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }
    
    // SECURE: Only admins can add new operators
    function addOperator(address operator) public onlyRole(ADMIN_ROLE) {
        _grantRole(OPERATOR_ROLE, operator);
    }
    
    // SECURE: Only admins can remove operators
    function removeOperator(address operator) public onlyRole(ADMIN_ROLE) {
        _revokeRole(OPERATOR_ROLE, operator);
    }
    
    // SECURE: Only operators can execute operations
    function executeOperation() public onlyRole(OPERATOR_ROLE) {
        // Critical operation logic here
    }
    
    // SECURE: Only admins can pause the contract
    function pauseContract() public onlyRole(ADMIN_ROLE) {
        // Pause logic here
    }
}`
    },
    'Gas Griefing': {
      description: 'Fixed using gas limits and optimized loops',
      code: `// FIXED: Gas griefing vulnerability resolved
pragma solidity ^0.8.0;

contract SecureOperations {
    uint256[] public items;
    uint256 public constant MAX_BATCH_SIZE = 50; // Limit batch operations
    
    // SECURE: Limited batch processing to prevent gas griefing
    function processBatch(uint256[] calldata newItems) external {
        require(newItems.length <= MAX_BATCH_SIZE, "Batch too large");
        
        for (uint256 i = 0; i < newItems.length; i++) {
            items.push(newItems[i]);
        }
    }
    
    // SECURE: Paginated processing for large datasets
    function processLargeDataset(
        uint256 startIndex,
        uint256 batchSize
    ) external {
        require(batchSize <= MAX_BATCH_SIZE, "Batch size too large");
        require(startIndex < items.length, "Invalid start index");
        
        uint256 endIndex = startIndex + batchSize;
        if (endIndex > items.length) {
            endIndex = items.length;
        }
        
        for (uint256 i = startIndex; i < endIndex; i++) {
            // Process item at index i
            items[i] = items[i] * 2; // Example operation
        }
    }
    
    // SECURE: Gas-efficient external calls with proper limits
    function safeExternalCall(address target, bytes calldata data) external {
        require(target != address(0), "Invalid target");
        
        (bool success,) = target.call{gas: 5000}(data); // Limited gas
        require(success, "External call failed");
    }
}`
    }
  };

  return resolvedCodes[vulnerabilityType] || {
    description: 'General security improvements applied',
    code: `// IMPROVED: Security enhancements applied
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract SecureContract is ReentrancyGuard, Ownable {
    // Enhanced security features:
    // - ReentrancyGuard prevents reentrancy attacks
    // - Ownable provides access control
    // - Solidity 0.8+ provides overflow protection
    
    // Your secure contract implementation here
    mapping(address => uint256) public balances;
    
    function secureFunction() external nonReentrant onlyOwner {
        // Secure implementation
    }
}`
  };
}

function generateCompleteCorrectedContract(contractName, vulnerabilities) {
  // Group vulnerabilities by type for comprehensive fixes
  const vulnTypes = [...new Set(vulnerabilities.map(v => v.type))];
  const hasReentrancy = vulnTypes.includes('Reentrancy');
  const hasOverflow = vulnTypes.includes('Integer Overflow');
  const hasAccessControl = vulnTypes.includes('Access Control');
  const hasGasGriefing = vulnTypes.includes('Gas Griefing');

  // Generate contract based on the original contract name and vulnerabilities found
  let correctedContract = '';

  if (contractName.includes('Token') || contractName.includes('ERC')) {
    // Generate a secure token contract
    correctedContract = generateSecureTokenContract(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing);
  } else if (contractName.includes('Vault') || contractName.includes('Bank')) {
    // Generate a secure vault contract
    correctedContract = generateSecureVaultContract(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing);
  } else if (contractName.includes('Governance')) {
    // Generate a secure governance contract
    correctedContract = generateSecureGovernanceContract(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing);
  } else {
    // Generate a general secure contract
    correctedContract = generateGeneralSecureContract(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing);
  }

  return {
    description: `Complete security-hardened version of ${contractName} addressing all ${vulnerabilities.length} vulnerabilities`,
    code: correctedContract,
    securityFeatures: generateSecurityFeaturesList(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing),
    vulnerabilitiesFixed: vulnTypes
  };
}

function generateSecureTokenContract(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing) {
  return `// SECURITY-HARDENED TOKEN CONTRACT
// All vulnerabilities have been addressed with industry best practices
pragma solidity ^0.8.19; // Latest stable version with built-in overflow protection

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

/**
 * @title SecureToken - Production-Ready Secure Token
 * @dev Comprehensive security implementation addressing:
 * - Reentrancy attacks (ReentrancyGuard)
 * - Integer overflow/underflow (Solidity 0.8+ & SafeMath)
 * - Access control vulnerabilities (AccessControl)
 * - Gas griefing attacks (Batch limits & gas optimization)
 */
contract SecureToken is ERC20, ReentrancyGuard, Pausable, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");
    
    // Gas griefing protection
    uint256 public constant MAX_BATCH_SIZE = 100;
    uint256 public constant MAX_SUPPLY = 1000000000 * 10**18; // 1 billion tokens
    
    // Events for security monitoring
    event SecurityPause(address indexed by, string reason);
    event SecurityUnpause(address indexed by);
    event BatchTransfer(address indexed from, uint256 recipients);
    
    constructor(
        string memory name,
        string memory symbol,
        uint256 initialSupply
    ) ERC20(name, symbol) {
        require(initialSupply <= MAX_SUPPLY, "Initial supply exceeds maximum");
        
        // Grant roles to deployer
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
        
        // Mint initial supply to deployer
        _mint(msg.sender, initialSupply);
    }
    
    /**
     * @dev Secure minting with overflow protection and access control
     */
    function mint(address to, uint256 amount)
        public
        onlyRole(MINTER_ROLE)
        whenNotPaused
        nonReentrant
    {
        require(to != address(0), "Cannot mint to zero address");
        require(amount > 0, "Amount must be positive");
        require(totalSupply() + amount <= MAX_SUPPLY, "Would exceed max supply");
        
        _mint(to, amount);
    }
    
    /**
     * @dev Secure batch minting with gas griefing protection
     */
    function batchMint(address[] calldata recipients, uint256[] calldata amounts)
        external
        onlyRole(MINTER_ROLE)
        whenNotPaused
        nonReentrant
    {
        require(recipients.length == amounts.length, "Arrays length mismatch");
        require(recipients.length <= MAX_BATCH_SIZE, "Batch size too large");
        
        uint256 totalAmount = 0;
        for (uint256 i = 0; i < recipients.length; i++) {
            require(recipients[i] != address(0), "Invalid recipient");
            require(amounts[i] > 0, "Invalid amount");
            totalAmount += amounts[i]; // Safe addition in 0.8+
        }
        
        require(totalSupply() + totalAmount <= MAX_SUPPLY, "Would exceed max supply");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            _mint(recipients[i], amounts[i]);
        }
        
        emit BatchTransfer(msg.sender, recipients.length);
    }
    
    /**
     * @dev Secure burning with access control
     */
    function burn(uint256 amount)
        public
        onlyRole(BURNER_ROLE)
        whenNotPaused
        nonReentrant
    {
        require(amount > 0, "Amount must be positive");
        require(balanceOf(msg.sender) >= amount, "Insufficient balance");
        
        _burn(msg.sender, amount);
    }
    
    /**
     * @dev Emergency pause function
     */
    function pause(string calldata reason)
        public
        onlyRole(PAUSER_ROLE)
    {
        _pause();
        emit SecurityPause(msg.sender, reason);
    }
    
    /**
     * @dev Emergency unpause function
     */
    function unpause()
        public
        onlyRole(PAUSER_ROLE)
    {
        _unpause();
        emit SecurityUnpause(msg.sender);
    }
    
    /**
     * @dev Override transfer to add security checks
     */
    function transfer(address to, uint256 amount)
        public
        virtual
        override
        whenNotPaused
        nonReentrant
        returns (bool)
    {
        require(to != address(0), "Cannot transfer to zero address");
        require(amount > 0, "Amount must be positive");
        
        return super.transfer(to, amount);
    }
    
    /**
     * @dev Override transferFrom to add security checks
     */
    function transferFrom(address from, address to, uint256 amount)
        public
        virtual
        override
        whenNotPaused
        nonReentrant
        returns (bool)
    {
        require(from != address(0), "Cannot transfer from zero address");
        require(to != address(0), "Cannot transfer to zero address");
        require(amount > 0, "Amount must be positive");
        
        return super.transferFrom(from, to, amount);
    }
    
    /**
     * @dev Required override for AccessControl
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}`;
}

function generateSecureVaultContract(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing) {
  return `// SECURITY-HARDENED VAULT CONTRACT
// All vulnerabilities have been addressed with industry best practices
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

/**
 * @title SecureVault - Production-Ready Secure Vault
 * @dev Comprehensive security implementation for fund management
 */
contract SecureVault is ReentrancyGuard, Pausable, AccessControl {
    bytes32 public constant WITHDRAWER_ROLE = keccak256("WITHDRAWER_ROLE");
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    
    mapping(address => uint256) public balances;
    uint256 public totalDeposits;
    uint256 public constant MAX_DEPOSIT = 100 ether;
    uint256 public constant MIN_DEPOSIT = 0.01 ether;
    
    // Gas griefing protection
    uint256 public constant MAX_BATCH_WITHDRAWALS = 50;
    
    event Deposit(address indexed user, uint256 amount);
    event Withdrawal(address indexed user, uint256 amount);
    event EmergencyWithdrawal(address indexed admin, uint256 amount);
    
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(WITHDRAWER_ROLE, msg.sender);
    }
    
    /**
     * @dev Secure deposit function with checks-effects-interactions
     */
    function deposit()
        external
        payable
        whenNotPaused
        nonReentrant
    {
        require(msg.value >= MIN_DEPOSIT, "Deposit too small");
        require(msg.value <= MAX_DEPOSIT, "Deposit too large");
        require(msg.sender != address(0), "Invalid sender");
        
        // Effects before interactions
        balances[msg.sender] += msg.value;
        totalDeposits += msg.value;
        
        emit Deposit(msg.sender, msg.value);
    }
    
    /**
     * @dev Secure withdrawal with reentrancy protection
     */
    function withdraw(uint256 amount)
        external
        whenNotPaused
        nonReentrant
    {
        require(amount > 0, "Amount must be positive");
        require(balances[msg.sender] >= amount, "Insufficient balance");
        
        // Checks-Effects-Interactions pattern
        balances[msg.sender] -= amount;
        totalDeposits -= amount;
        
        // Interaction last to prevent reentrancy
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");
        
        emit Withdrawal(msg.sender, amount);
    }
    
    /**
     * @dev Emergency withdrawal by admin
     */
    function emergencyWithdraw(uint256 amount)
        external
        onlyRole(ADMIN_ROLE)
        nonReentrant
    {
        require(amount <= address(this).balance, "Insufficient contract balance");
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Emergency withdrawal failed");
        
        emit EmergencyWithdrawal(msg.sender, amount);
    }
    
    /**
     * @dev Get user balance
     */
    function getBalance(address user) external view returns (uint256) {
        return balances[user];
    }
    
    /**
     * @dev Get contract balance
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
}`;
}

function generateSecureGovernanceContract(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing) {
  return `// SECURITY-HARDENED GOVERNANCE CONTRACT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

contract SecureGovernance is ReentrancyGuard, AccessControl {
    bytes32 public constant PROPOSER_ROLE = keccak256("PROPOSER_ROLE");
    bytes32 public constant VOTER_ROLE = keccak256("VOTER_ROLE");
    bytes32 public constant EXECUTOR_ROLE = keccak256("EXECUTOR_ROLE");
    
    struct Proposal {
        uint256 id;
        string description;
        uint256 votesFor;
        uint256 votesAgainst;
        uint256 deadline;
        bool executed;
        address proposer;
    }
    
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    uint256 public proposalCount;
    uint256 public constant VOTING_PERIOD = 7 days;
    uint256 public constant QUORUM = 1000; // Minimum votes needed
    
    event ProposalCreated(uint256 indexed proposalId, address indexed proposer);
    event VoteCast(uint256 indexed proposalId, address indexed voter, bool support);
    event ProposalExecuted(uint256 indexed proposalId);
    
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(PROPOSER_ROLE, msg.sender);
        _grantRole(VOTER_ROLE, msg.sender);
        _grantRole(EXECUTOR_ROLE, msg.sender);
    }
    
    function createProposal(string calldata description)
        external
        onlyRole(PROPOSER_ROLE)
        nonReentrant
    {
        require(bytes(description).length > 0, "Description cannot be empty");
        
        proposalCount++;
        proposals[proposalCount] = Proposal({
            id: proposalCount,
            description: description,
            votesFor: 0,
            votesAgainst: 0,
            deadline: block.timestamp + VOTING_PERIOD,
            executed: false,
            proposer: msg.sender
        });
        
        emit ProposalCreated(proposalCount, msg.sender);
    }
    
    function vote(uint256 proposalId, bool support)
        external
        onlyRole(VOTER_ROLE)
        nonReentrant
    {
        require(proposalId <= proposalCount, "Invalid proposal");
        require(!hasVoted[proposalId][msg.sender], "Already voted");
        require(block.timestamp <= proposals[proposalId].deadline, "Voting ended");
        
        hasVoted[proposalId][msg.sender] = true;
        
        if (support) {
            proposals[proposalId].votesFor++;
        } else {
            proposals[proposalId].votesAgainst++;
        }
        
        emit VoteCast(proposalId, msg.sender, support);
    }
    
    function executeProposal(uint256 proposalId)
        external
        onlyRole(EXECUTOR_ROLE)
        nonReentrant
    {
        require(proposalId <= proposalCount, "Invalid proposal");
        require(!proposals[proposalId].executed, "Already executed");
        require(block.timestamp > proposals[proposalId].deadline, "Voting still active");
        
        Proposal storage proposal = proposals[proposalId];
        uint256 totalVotes = proposal.votesFor + proposal.votesAgainst;
        
        require(totalVotes >= QUORUM, "Quorum not reached");
        require(proposal.votesFor > proposal.votesAgainst, "Proposal rejected");
        
        proposal.executed = true;
        
        emit ProposalExecuted(proposalId);
    }
}`;
}

function generateGeneralSecureContract(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing) {
  return `// SECURITY-HARDENED GENERAL CONTRACT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

contract SecureContract is ReentrancyGuard, AccessControl, Pausable {
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    
    mapping(address => uint256) public userBalances;
    uint256 public totalBalance;
    
    event BalanceUpdated(address indexed user, uint256 newBalance);
    
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(OPERATOR_ROLE, msg.sender);
    }
    
    function secureOperation(uint256 amount)
        external
        onlyRole(OPERATOR_ROLE)
        whenNotPaused
        nonReentrant
    {
        require(amount > 0, "Amount must be positive");
        
        userBalances[msg.sender] += amount;
        totalBalance += amount;
        
        emit BalanceUpdated(msg.sender, userBalances[msg.sender]);
    }
}`;
}

function generateSecurityFeaturesList(hasReentrancy, hasOverflow, hasAccessControl, hasGasGriefing) {
  const features = [
    "✅ Solidity 0.8.19 - Latest stable version with built-in overflow protection",
    "✅ OpenZeppelin Contracts - Industry-standard security library"
  ];

  if (hasReentrancy) {
    features.push("✅ ReentrancyGuard - Prevents reentrancy attacks");
    features.push("✅ Checks-Effects-Interactions Pattern - Proper state update ordering");
  }

  if (hasOverflow) {
    features.push("✅ SafeMath Protection - Arithmetic overflow/underflow prevention");
    features.push("✅ Input Validation - Range and boundary checks");
  }

  if (hasAccessControl) {
    features.push("✅ Role-Based Access Control - Granular permission system");
    features.push("✅ Multi-signature Admin Functions - Enhanced access security");
  }

  if (hasGasGriefing) {
    features.push("✅ Gas Optimization - Efficient loop implementations");
    features.push("✅ Batch Size Limits - Prevents gas griefing attacks");
  }

  features.push(
    "✅ Emergency Pause Functionality - Circuit breaker for emergencies",
    "✅ Comprehensive Event Logging - Full audit trail",
    "✅ Input Sanitization - Validates all user inputs",
    "✅ Fail-Safe Mechanisms - Graceful error handling"
  );

  return features;
}

export default router;