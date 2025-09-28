# Production Deployment Guide

This guide outlines the changes needed to convert the current demo system into a fully functional production-ready Smart Contract Security Agent System.

## 🚨 Current Limitations (Demo Mode)

The current system uses **mock implementations** for demonstration purposes. For production use, the following components need to be replaced with real implementations:

## 📋 Required Changes for Full Functionality

### 1. **Real API Integrations**

#### Replace Mock Security APIs (`src/utils/mockApis.js`)

**Current**: Mock responses with hardcoded vulnerability data  
**Required**: Real API integrations

```javascript
// REPLACE: src/utils/mockApis.js
// WITH: src/utils/realApis.js

import axios from 'axios';

export class RealMythXAPI {
  constructor() {
    this.apiKey = process.env.MYTHX_API_KEY;
    this.baseURL = 'https://api.mythx.io/v1';
  }

  async analyzeContract(contractCode) {
    const response = await axios.post(`${this.baseURL}/analyses`, {
      data: {
        contractName: 'Contract',
        sourceCode: contractCode,
        sourceMap: '',
        deployedBytecode: '',
        sourceList: []
      }
    }, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    // Poll for results
    const analysisId = response.data.uuid;
    return await this.pollAnalysisResults(analysisId);
  }

  async pollAnalysisResults(analysisId) {
    // Implementation for polling MythX results
    // Returns real vulnerability data
  }
}

export class RealCertiKAPI {
  constructor() {
    this.apiKey = process.env.CERTIK_API_KEY;
    this.baseURL = 'https://api.certik.org/v1';
  }

  async scanContract(contractCode) {
    // Real CertiK API implementation
    const response = await axios.post(`${this.baseURL}/scan`, {
      sourceCode: contractCode
    }, {
      headers: { 'Authorization': `Bearer ${this.apiKey}` }
    });

    return response.data;
  }
}
```

#### Replace Mock Claude API (`src/utils/claude.js`)

**Current**: Mock AI responses  
**Required**: Real Anthropic Claude API integration

```javascript
// REPLACE: MockClaudeAPI class
// WITH: Real Claude API integration

export class RealClaudeAPI {
  constructor() {
    this.apiKey = process.env.CLAUDE_API_KEY;
    this.baseURL = 'https://api.anthropic.com/v1/messages';
  }

  async generateRemediationSuggestions(vulnerabilities) {
    const prompt = this.buildRemediationPrompt(vulnerabilities);
    
    const response = await axios.post(this.baseURL, {
      model: 'claude-3-sonnet-20240229',
      max_tokens: 2000,
      messages: [{ role: 'user', content: prompt }]
    }, {
      headers: {
        'x-api-key': this.apiKey,
        'content-type': 'application/json',
        'anthropic-version': '2023-06-01'
      }
    });

    return this.parseRemediationResponse(response.data);
  }
}
```

### 2. **Real Agent Framework**

#### Replace Mock ADK (`src/utils/adk.js`)

**Current**: Simple mock Agent class  
**Required**: Choose a real agent framework

**Option A: Use LangChain Agents**
```javascript
import { AgentExecutor, createToolCallingAgent } from "langchain/agents";
import { ChatOpenAI } from "@langchain/openai";

export class RealAgent {
  constructor(tools = []) {
    this.llm = new ChatOpenAI({ temperature: 0 });
    this.tools = tools;
    this.agent = createToolCallingAgent({ llm: this.llm, tools });
    this.executor = new AgentExecutor({ agent: this.agent, tools });
  }

  async run(input) {
    return await this.executor.invoke({ input });
  }
}
```

**Option B: Use Microsoft Bot Framework**
```javascript
import { TurnContext, ActivityHandler } from 'botbuilder';

export class RealAgent extends ActivityHandler {
  constructor() {
    super();
    this.onMessage(async (context, next) => {
      await this.processMessage(context);
      await next();
    });
  }

  async processMessage(context) {
    // Real agent message processing
  }
}
```

#### Replace Mock A2A Protocol (`src/utils/a2a.js`)

**Current**: Simple event emitter  
**Required**: Real message queue system

**Option A: Redis Pub/Sub**
```javascript
import Redis from 'ioredis';

export class RealA2A {
  constructor() {
    this.publisher = new Redis(process.env.REDIS_URL);
    this.subscriber = new Redis(process.env.REDIS_URL);
    this.agents = new Map();
  }

  register(agentName, agentInstance) {
    this.agents.set(agentName, agentInstance);
    
    // Subscribe to agent-specific channel
    this.subscriber.subscribe(`agent:${agentName}`);
    this.subscriber.on('message', (channel, message) => {
      this.routeMessage(JSON.parse(message));
    });
  }

  send(fromAgent, event, data) {
    const message = {
      from: fromAgent,
      event,
      data,
      timestamp: new Date().toISOString()
    };

    // Publish to appropriate channel
    this.publisher.publish(`agent:${this.getTargetAgent(event)}`, JSON.stringify(message));
  }
}
```

**Option B: RabbitMQ with AMQP**
```javascript
import amqp from 'amqplib';

export class RealA2A {
  constructor() {
    this.connection = null;
    this.channel = null;
  }

  async initialize() {
    this.connection = await amqp.connect(process.env.RABBITMQ_URL);
    this.channel = await this.connection.createChannel();
    
    // Declare exchanges and queues
    await this.channel.assertExchange('agents', 'topic');
  }

  async send(fromAgent, event, data) {
    const message = Buffer.from(JSON.stringify({ fromAgent, event, data }));
    await this.channel.publish('agents', `${event}.${fromAgent}`, message);
  }
}
```

### 3. **Database Integration**

#### Replace In-Memory Storage

**Current**: Maps and arrays in memory  
**Required**: Persistent database storage

```javascript
// Add to package.json dependencies:
// "mongodb": "^6.0.0"
// "mongoose": "^8.0.0"

// src/models/Contract.js
import mongoose from 'mongoose';

const contractSchema = new mongoose.Schema({
  address: { type: String, required: true, unique: true },
  name: String,
  sourceCode: String,
  deploymentInfo: Object,
  lastScan: Date,
  scanHistory: [Object],
  vulnerabilities: [Object],
  remediationSuggestions: [Object]
});

export const Contract = mongoose.model('Contract', contractSchema);

// src/models/AuditResult.js
const auditResultSchema = new mongoose.Schema({
  contractAddress: String,
  provider: String,
  severity: String,
  issues: [Object],
  scanTime: Number,
  timestamp: { type: Date, default: Date.now }
});

export const AuditResult = mongoose.model('AuditResult', auditResultSchema);
```

### 4. **Real CI/CD Integration**

#### Replace Simulated DevOps Integration

**Current**: Mock Git webhook simulation  
**Required**: Real Git webhook handling

```javascript
// src/webhooks/github.js
import express from 'express';
import crypto from 'crypto';

export class GitHubWebhookHandler {
  constructor(devopsAgent) {
    this.devopsAgent = devopsAgent;
    this.router = express.Router();
    this.setupRoutes();
  }

  setupRoutes() {
    this.router.post('/webhook/github', (req, res) => {
      if (!this.verifySignature(req)) {
        return res.status(401).send('Unauthorized');
      }

      const event = req.headers['x-github-event'];
      const payload = req.body;

      if (event === 'push') {
        this.handlePushEvent(payload);
      }

      res.status(200).send('OK');
    });
  }

  verifySignature(req) {
    const signature = req.headers['x-hub-signature-256'];
    const secret = process.env.GITHUB_WEBHOOK_SECRET;
    const hmac = crypto.createHmac('sha256', secret);
    const digest = 'sha256=' + hmac.update(req.body).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
  }

  async handlePushEvent(payload) {
    // Extract contract files from push
    const contractFiles = this.extractContractFiles(payload);
    
    for (const file of contractFiles) {
      await this.devopsAgent.handleContractPush({
        contractCode: file.content,
        contractName: file.name,
        author: payload.pusher.name,
        commitHash: payload.head_commit.id
      });
    }
  }
}
```

### 5. **Blockchain Integration**

#### Add Real Blockchain Node Connections

**Current**: Mock contract data  
**Required**: Real blockchain connections

```javascript
// Add to package.json:
// "ethers": "^6.0.0"
// "web3": "^4.0.0"

// src/blockchain/ethereum.js
import { ethers } from 'ethers';

export class EthereumProvider {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL);
  }

  async getContractCode(address) {
    return await this.provider.getCode(address);
  }

  async getContractABI(address) {
    // Fetch from Etherscan API
    const response = await fetch(
      `https://api.etherscan.io/api?module=contract&action=getabi&address=${address}&apikey=${process.env.ETHERSCAN_API_KEY}`
    );
    const data = await response.json();
    return JSON.parse(data.result);
  }

  async deployContract(bytecode, abi, constructorArgs) {
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
    const factory = new ethers.ContractFactory(abi, bytecode, wallet);
    const contract = await factory.deploy(...constructorArgs);
    await contract.waitForDeployment();
    return contract.target;
  }
}
```

### 6. **Environment Configuration**

#### Update .env for Production

```bash
# API Keys - REAL KEYS REQUIRED
MYTHX_API_KEY=your_real_mythx_api_key
CERTIK_API_KEY=your_real_certik_api_key
CLAUDE_API_KEY=your_real_anthropic_api_key
ETHERSCAN_API_KEY=your_etherscan_api_key

# Blockchain Networks
ETHEREUM_RPC_URL=https://mainnet.infura.io/v3/your_project_id
POLYGON_RPC_URL=https://polygon-mainnet.infura.io/v3/your_project_id
BSC_RPC_URL=https://bsc-dataseed1.binance.org

# Database
MONGODB_URL=mongodb://localhost:27017/smart_contract_agents
REDIS_URL=redis://localhost:6379

# Message Queue
RABBITMQ_URL=amqp://localhost

# Webhooks
GITHUB_WEBHOOK_SECRET=your_webhook_secret
GITLAB_WEBHOOK_SECRET=your_gitlab_secret

# Security
PRIVATE_KEY=your_ethereum_private_key
JWT_SECRET=your_jwt_secret

# Production Settings
NODE_ENV=production
LOG_LEVEL=info
ENABLE_MOCK_APIS=false
```

### 7. **Error Handling & Resilience**

#### Add Production-Grade Error Handling

```javascript
// src/utils/resilience.js
export class RetryWithBackoff {
  static async execute(operation, maxRetries = 3, baseDelay = 1000) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        if (attempt === maxRetries) throw error;
        
        const delay = baseDelay * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
}

// src/utils/circuitBreaker.js
export class CircuitBreaker {
  constructor(threshold = 5, timeout = 60000) {
    this.threshold = threshold;
    this.timeout = timeout;
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
  }

  async execute(operation) {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
}
```

### 8. **Security Enhancements**

#### Add Authentication & Authorization

```javascript
// src/auth/jwt.js
import jwt from 'jsonwebtoken';

export class AuthService {
  static generateToken(agentId) {
    return jwt.sign({ agentId }, process.env.JWT_SECRET, { expiresIn: '24h' });
  }

  static verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET);
  }

  static authenticateAgent(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    
    try {
      const decoded = AuthService.verifyToken(token);
      req.agentId = decoded.agentId;
      next();
    } catch (error) {
      res.status(401).json({ error: 'Unauthorized' });
    }
  }
}
```

## 📊 Implementation Priority

### Phase 1: Core APIs (Week 1-2)
1. Replace mock security APIs with real MythX/CertiK integration
2. Add real Claude API integration
3. Basic database storage (MongoDB/PostgreSQL)

### Phase 2: Infrastructure (Week 3-4)
1. Implement real message queue (Redis/RabbitMQ)
2. Add blockchain node connections
3. Basic error handling and retry logic

### Phase 3: CI/CD Integration (Week 5-6)
1. Real Git webhook handlers
2. Contract deployment automation
3. Production logging and monitoring

### Phase 4: Security & Scale (Week 7-8)
1. Authentication and authorization
2. Rate limiting and API quotas
3. Load balancing and clustering
4. Comprehensive monitoring and alerting

## 💰 Estimated Costs (Monthly)

- **API Costs**: $200-500/month (MythX, CertiK, Claude)
- **Infrastructure**: $100-300/month (servers, databases, message queues)
- **Blockchain RPC**: $50-200/month (Infura, Alchemy)
- **Monitoring**: $50-100/month (DataDog, New Relic)

**Total**: $400-1,100/month depending on usage

## 🎯 Next Steps

1. **Choose your stack** (databases, message queues, deployment platform)
2. **Set up development environment** with real API keys
3. **Implement Phase 1 changes** (APIs and database)
4. **Deploy to staging** environment for testing
5. **Gradual production rollout** with monitoring

The current demo system provides an excellent foundation - you'll mainly be replacing mock implementations with real ones while keeping the core agent logic intact.