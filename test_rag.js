const axios = require('axios');

async function testOllama() {
  try {
    const res = await axios.post('http://localhost:8001/chat', {
      userId: 'U-892401',
      message: 'Hello, how much EMI can I afford?',
      model: 'mistral'
    });
    console.log('OLLAMA TEST RESPONSE SUCCESS:', res.data.assistantReply);
  } catch (err) {
    console.error('OLLAMA TEST ERROR:', err.response ? err.response.data : err.message);
  }
}

testOllama();
