const axios = require('axios');

async function testGenerate() {
  console.log('Sending direct prompt to Ollama model mistral...');
  const start = Date.now();
  try {
    const res = await axios.post('http://localhost:11434/api/generate', {
      model: 'mistral',
      prompt: 'Hello! Briefly give me a 1-sentence financial tip for saving money.',
      stream: false
    }, { timeout: 120000 });
    
    const duration = ((Date.now() - start) / 1000).toFixed(2);
    console.log(`\nSUCCESS IN ${duration}s! REAL OLLAMA LLM OUTPUT:\n`);
    console.log(res.data.response);
  } catch (err) {
    console.error('OLLAMA GENERATE ERROR:', err.message);
  }
}

testGenerate();
