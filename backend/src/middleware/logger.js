// Request logging middleware
const logger = (req, res, next) => {
  const startTime = Date.now();
  
  // Log incoming request
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📨 ${req.method} ${req.originalUrl || req.url}`);
  console.log(`⏰ Time: ${new Date().toLocaleString()}`);
  
  if (req.method !== 'GET') {
    console.log(`📦 Body:`, JSON.stringify(req.body, null, 2));
  }
  
  if (req.query && Object.keys(req.query).length > 0) {
    console.log(`🔍 Query:`, req.query);
  }
  
  if (req.headers.authorization) {
    console.log(`🔐 Auth: Bearer token present`);
  }

  // Capture the original res.json to log response
  const originalJson = res.json.bind(res);
  
  res.json = function(data) {
    const duration = Date.now() - startTime;
    
    console.log(`✅ Response: ${res.statusCode}`);
    console.log(`⏱️  Duration: ${duration}ms`);
    
    // Only log response data for successful requests (avoid logging sensitive errors)
    if (res.statusCode >= 200 && res.statusCode < 300) {
      console.log(`📤 Data:`, JSON.stringify(data, null, 2));
    } else if (data.error) {
      console.log(`❌ Error:`, data.error);
    }
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    return originalJson(data);
  };

  next();
};

module.exports = logger;
