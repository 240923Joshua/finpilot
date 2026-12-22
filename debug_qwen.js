const axios = require('axios');

async function debugQwen() {
  console.log('Sending query to Qwen model...');
  try {
    const res = await axios.post('http://localhost:11434/api/generate', {
      model: 'qwen3.5:4b',
      prompt: 'Hello, give me a quick 1 sentence response.',
      stream: false
    });
    console.log('QWEN FULL JSON RESPONSE:');
    console.log(JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error('ERROR:', err.message);
  }
}

debugQwen();
