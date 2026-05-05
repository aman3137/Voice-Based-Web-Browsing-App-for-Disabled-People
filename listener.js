let recognition;



function setupRecognition() {
  if (!('webkitSpeechRecognition' in window)) {
    console.error("Speech recognition not supported.");
    return;
  }
  recognition = new webkitSpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = 'en-US';

  recognition.onresult = function(event) {
    const transcript = event.results[event.results.length - 1][0].transcript.trim();
    chrome.runtime.sendMessage({ type: 'VOICE_COMMAND', command: transcript });
  };

  recognition.onerror = function(event) {
    if (event.error === 'not-allowed') {
      chrome.runtime.sendMessage({ type: 'MIC_PERMISSION_DENIED' });
    }
  };

  recognition.onend = function() {
    if (recognition) {
        try { recognition.start(); } catch(e) {}
    }
  };
}

// Start Mic
navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
  // Setup Audio
  setupRecognition();
  recognition.start();
}).catch(err => {
  console.error("Media access denied:", err);
  chrome.runtime.sendMessage({ type: 'MIC_PERMISSION_DENIED' });
});


chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'STOP_RECOGNITION') {
    if (recognition) {
      recognition.onend = null;
      recognition.stop();
    }
    window.close();
  }
});
