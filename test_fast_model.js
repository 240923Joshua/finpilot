const axios = require('axios');

async function testFastModel() {
  console.log('Sending question to Qwen 3.5 4B model...');
  const start = Date.now();
  try {
    const res = await axios.post('http://localhost:8001/chat', {
      userId: 'U-892401',
      message: 'Hello, how much EMI can I afford?',
      model: 'qwen3.5:4b'
    });
    const duration = ((Date.now() - start) / 1000).toFixed(2);
    console.log(`RESPONSE RECEIVED IN ${duration}s:`);
    console.log(res.data.assistantReply);
  } catch (err) {
    console.error('ERROR:', err.response ? err.response.data : err.message);
  }
}

testFastModel();
