let recognition;

function setupRecognition() {
  if (!('webkitSpeechRecognition' in window)) {
    console.error("Speech recognition not supported in this browser.");
    return;
  }

  recognition = new webkitSpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = 'en-US';

  recognition.onstart = function() {
    console.log('Voice recognition started.');
  };

  recognition.onresult = function(event) {
    const transcript = event.results[event.results.length - 1][0].transcript.trim();
    console.log('Recognized:', transcript);
    chrome.runtime.sendMessage({ type: 'VOICE_COMMAND', command: transcript });
  };

  recognition.onerror = function(event) {
    console.error('Recognition error:', event.error);
    if (event.error === 'not-allowed') {
      chrome.runtime.sendMessage({ type: 'MIC_PERMISSION_DENIED' });
    }
  };

  recognition.onend = function() {
    console.log('Voice recognition ended. Restarting...');
    if (recognition) {
        try {
            recognition.start();
        } catch(e) {}
    }
  };
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'START_RECOGNITION') {
    startListening();
  } else if (message.type === 'STOP_RECOGNITION') {
    if (recognition) {
      recognition.onend = null;
      recognition.stop();
      recognition = null;
    }
  }
});

async function startListening() {
  try {
    // Explicitly grab the microphone stream to ensure Chrome grants access
    // This often fixes the 'not-allowed' error in offscreen documents
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    // We can stop it right away since SpeechRecognition handles its own stream
    stream.getTracks().forEach(track => track.stop());
    
    if (!recognition) setupRecognition();
    try {
      recognition.start();
    } catch(e) {}
  } catch (err) {
    console.error('Mic access failed in offscreen:', err);
    chrome.runtime.sendMessage({ type: 'MIC_PERMISSION_DENIED' });
  }
}
