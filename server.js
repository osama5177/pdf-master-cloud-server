// ============================================
// PDF Master Quantum - Cloud AI Server
// السيرفر السحابي - يعمل على Render.com
// ============================================

const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = Number(process.env.PORT || 3001);
const NODE_ENV = process.env.NODE_ENV || 'production';

// ============================================
// البيانات (تُخزن في الذاكرة)
// ============================================
let libraries = [];
let knowledge = {
  learnedPatterns: [],
  extractedData: [],
  stats: { totalProcessed: 0, totalLearned: 0 }
};

// ============================================
// Middleware
// ============================================
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.disable('x-powered-by');

// ============================================
// API Endpoints
// ============================================

app.get('/', (req, res) => {
  res.json({
    name: 'PDF Master Quantum - Cloud AI Server',
    version: '2.0.0',
    status: 'running',
    environment: NODE_ENV,
    timestamp: new Date().toISOString(),
    endpoints: {
      health: 'GET /api/health',
      libraries: 'GET /api/libraries',
      search_npm: 'GET /api/search/npm?q=',
      search_github: 'GET /api/search/github?q=',
      learn: 'POST /api/learn',
      stats: 'GET /api/stats',
      sync: 'POST /api/sync',
      hybrid_status: 'GET /api/hybrid/status'
    }
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: '2.0.0',
    environment: NODE_ENV
  });
});

app.get('/api/libraries', (req, res) => {
  res.json({
    total: libraries.length,
    libraries,
    lastUpdated: new Date().toISOString()
  });
});

app.post('/api/libraries', (req, res) => {
  const { name, version, description, source } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const exists = libraries.find(l => l.name === name);
  if (!exists) {
    libraries.push({
      id: Date.now().toString(),
      name,
      version: version || '1.0.0',
      description: description || '',
      source: source || 'npm',
      addedAt: new Date().toISOString()
    });
    res.json({ success: true, message: `Library ${name} added` });
  } else {
    res.json({ success: false, message: 'Library already exists' });
  }
});

app.get('/api/search/npm', async (req, res) => {
  const query = req.query.q;
  if (!query || query.length < 2) return res.json([]);

  try {
    const response = await fetch(
      `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=15`
    );
    const data = await response.json();
    const results = data.objects.map(obj => ({
      name: obj.package.name,
      version: obj.package.version,
      description: obj.package.description || '',
      author: obj.package.author?.name,
      keywords: obj.package.keywords || [],
      links: obj.package.links
    }));
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: 'Search failed', message: error.message });
  }
});

app.get('/api/search/github', async (req, res) => {
  const query = req.query.q;
  if (!query || query.length < 2) return res.json([]);

  try {
    const response = await fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}+language:javascript&sort=stars&order=desc&per_page=10`
    );
    const data = await response.json();
    const results = (data.items || []).map(repo => ({
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      stars: repo.stargazers_count,
      url: repo.html_url
    }));
    res.json(results);
  } catch (error) {
    res.json([]);
  }
});

app.post('/api/learn', (req, res) => {
  const { data, type, source } = req.body;
  const newPattern = {
    id: knowledge.learnedPatterns.length + 1,
    type: type || 'general',
    data,
    source: source || 'cloud',
    timestamp: new Date().toISOString()
  };
  knowledge.learnedPatterns.push(newPattern);
  knowledge.stats.totalLearned++;
  knowledge.stats.totalProcessed++;
  res.json({ success: true, patternId: newPattern.id, totalPatterns: knowledge.learnedPatterns.length });
});

app.get('/api/stats', (req, res) => {
  res.json({
    totalProcessed: knowledge.stats.totalProcessed,
    totalLearned: knowledge.stats.totalLearned,
    learnedPatterns: knowledge.learnedPatterns.length,
    extractedData: knowledge.extractedData.length,
    librariesCount: libraries.length,
    uptime: process.uptime()
  });
});

app.post('/api/sync', (req, res) => {
  const { libraries: newLibs, knowledge: newKnowledge } = req.body;
  let syncedLibs = 0;
  let syncedPatterns = 0;

  if (Array.isArray(newLibs)) {
    for (const lib of newLibs) {
      if (!libraries.find(l => l.name === lib.name)) {
        libraries.push(lib);
        syncedLibs++;
      }
    }
  }

  if (newKnowledge?.learnedPatterns) {
    for (const p of newKnowledge.learnedPatterns) {
      knowledge.learnedPatterns.push(p);
      syncedPatterns++;
    }
    knowledge.stats.totalProcessed += newKnowledge.stats?.totalProcessed || 0;
  }

  res.json({
    success: true,
    syncedAt: new Date().toISOString(),
    syncedLibs,
    syncedPatterns,
    totalLibraries: libraries.length,
    totalPatterns: knowledge.learnedPatterns.length
  });
});

app.get('/api/hybrid/status', (req, res) => {
  res.json({
    mode: 'cloud',
    status: 'running',
    libraries: libraries.length,
    patterns: knowledge.learnedPatterns.length,
    uptime: process.uptime(),
    version: '2.0.0'
  });
});

app.get('/api/hybrid/knowledge', (req, res) => {
  res.json({
    cloud: {
      patterns: knowledge.learnedPatterns,
      extracted: knowledge.extractedData,
      stats: knowledge.stats
    }
  });
});

app.get('/api/hybrid/stats', (req, res) => {
  res.json({
    cloud: {
      libraries: libraries.length,
      learnedPatterns: knowledge.learnedPatterns.length,
      totalProcessed: knowledge.stats.totalProcessed
    }
  });
});

app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found', path: req.originalUrl });
});

const server = app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║     PDF Master Quantum - Cloud AI Server                    ║
╚══════════════════════════════════════════════════════════════╝

☁️  Server running on port ${PORT}
📚 Libraries: ${libraries.length}
🧠 Patterns: ${knowledge.learnedPatterns.length}
  `);
});

server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;
