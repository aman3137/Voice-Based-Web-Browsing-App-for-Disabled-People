document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('toggle-btn');
  const micStatus = document.getElementById('mic-status');
  const statusText = document.getElementById('status-text');
  const setupBtn = document.getElementById('setup-btn');

  // Check state from storage
  chrome.storage.local.get(['isListening'], (result) => {
    if (result.isListening) {
      setListeningState(true);
    }
  });

  toggleBtn.addEventListener('click', () => {
    chrome.storage.local.get(['isListening'], (result) => {
      const newState = !result.isListening;
      setListeningState(newState);
      chrome.storage.local.set({ isListening: newState });
      chrome.runtime.sendMessage({ type: 'TOGGLE_LISTENING', state: newState });
    });
  });

  setupBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  function setListeningState(isListening) {
    if (isListening) {
      toggleBtn.textContent = 'Stop Listening';
      toggleBtn.classList.add('active');
      micStatus.classList.remove('mic-off');
      micStatus.classList.add('mic-on');
      statusText.textContent = 'Listening...';
    } else {
      toggleBtn.textContent = 'Start Listening';
      toggleBtn.classList.remove('active');
      micStatus.classList.remove('mic-on');
      micStatus.classList.add('mic-off');
      statusText.textContent = 'Ready to Listen';
    }
  }

  // Handle messages from background/offscreen
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'MIC_PERMISSION_DENIED') {
      setListeningState(false);
      chrome.storage.local.set({ isListening: false });
      statusText.textContent = 'Microphone Denied';
      statusText.style.color = '#ef4444';
    }
  });
});
