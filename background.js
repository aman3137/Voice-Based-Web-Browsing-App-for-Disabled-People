let isListening = false;
let listenerTabId = null;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TOGGLE_LISTENING') {
    isListening = message.state;
    if (isListening) {
      speak("Voice Control Activated.");
      chrome.tabs.create({ url: 'listener.html', pinned: true, active: false }, (tab) => {
        listenerTabId = tab.id;
      });
    } else {
      speak("Voice Control Deactivated.");
      if (listenerTabId) {
        chrome.tabs.remove(listenerTabId);
        listenerTabId = null;
      }
    }
  } else if (message.type === 'VOICE_COMMAND') {
    handleVoiceCommand(message.command.toLowerCase().replace(/[.,!?;:]/g, ''));
  } else if (message.type === 'DOWNLOAD_IMAGE') {
    chrome.downloads.download({ url: message.url });
    speak("Downloading image");
  }
});

function textToNumber(text) {
  const map = { 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10 };
  return map[text] || parseInt(text);
}

function speak(text) {
  if (chrome.tts) {
    chrome.tts.speak(text, { rate: 1.1 });
  }
}

function handleVoiceCommand(command) {
  console.log("Advanced Command received:", command);
  let handled = false;

  // 1. Navigation & Search
  if (command.startsWith('search for ') || command.startsWith('search ')) {
    const query = command.replace(/search( for)? /, '');
    speak(`Searching for ${query}`);
    chrome.tabs.create({ url: `https://www.google.com/search?q=${encodeURIComponent(query)}` });
    handled = true;
  }
  else if (command.startsWith('open ')) {
    let site = command.replace('open ', '').replace(/ /g, '');
    if (!site.includes('.') && site !== 'history' && site !== 'downloads' && site !== 'settings' && site !== 'extensions') site += '.com';
    
    if (site === 'history') chrome.tabs.create({ url: 'chrome://history/' });
    else if (site === 'downloads') chrome.tabs.create({ url: 'chrome://downloads/' });
    else if (site === 'settings') chrome.tabs.create({ url: 'chrome://settings/' });
    else if (site === 'extensions') chrome.tabs.create({ url: 'chrome://extensions/' });
    else chrome.tabs.create({ url: `https://${site}` });
    
    speak(`Opening ${site}`);
    handled = true;
  }
  
  // Window management
  else if (command === 'open new window' || command === 'new window') {
    chrome.windows.create();
    handled = true;
  }
  else if (command === 'open incognito window' || command === 'new incognito window') {
    chrome.windows.create({incognito: true});
    handled = true;
  }
  
  // Bookmarks
  else if (command === 'bookmark this page' || command === 'bookmark page') {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if(tabs[0]) {
        chrome.bookmarks.create({title: tabs[0].title, url: tabs[0].url}, () => {
          speak("Page bookmarked");
        });
      }
    });
    handled = true;
  }

  // 2. Tab Management
  else if (command === 'new tab' || command === 'open new tab') {
    speak("Opening new tab");
    chrome.tabs.create({});
    handled = true;
  }
  else if (command === 'close tab' || command === 'close this tab') {
    speak("Closing tab");
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if(tabs[0]) chrome.tabs.remove(tabs[0].id);
    });
    handled = true;
  }
  else if (command === 'next tab' || command === 'go to next tab') {
    chrome.tabs.query({currentWindow: true}, function(tabs) {
      const activeTab = tabs.find(t => t.active);
      if (activeTab) {
          const nextIndex = (activeTab.index + 1) % tabs.length;
          chrome.tabs.update(tabs[nextIndex].id, {active: true});
      }
    });
    handled = true;
  }
  else if (command === 'previous tab' || command === 'go to previous tab') {
    chrome.tabs.query({currentWindow: true}, function(tabs) {
      const activeTab = tabs.find(t => t.active);
      if (activeTab) {
          const prevIndex = (activeTab.index - 1 + tabs.length) % tabs.length;
          chrome.tabs.update(tabs[prevIndex].id, {active: true});
      }
    });
    handled = true;
  }
  else if (command === 'mute tab') {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if(tabs[0]) chrome.tabs.update(tabs[0].id, {muted: true});
    });
    handled = true;
  }
  else if (command === 'unmute tab') {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if(tabs[0]) chrome.tabs.update(tabs[0].id, {muted: false});
    });
    handled = true;
  }
  else if (command === 'pin tab') {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if(tabs[0]) chrome.tabs.update(tabs[0].id, {pinned: true});
    });
    handled = true;
  }
  else if (command === 'unpin tab') {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if(tabs[0]) chrome.tabs.update(tabs[0].id, {pinned: false});
    });
    handled = true;
  }
  else if (command === 'duplicate tab') {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if(tabs[0]) chrome.tabs.duplicate(tabs[0].id);
    });
    handled = true;
  }
  else if (command === 'close other tabs') {
    chrome.tabs.query({currentWindow: true}, function(tabs) {
      tabs.forEach(t => {
        if(!t.active) chrome.tabs.remove(t.id);
      });
    });
    handled = true;
  }
  else if (command.startsWith('switch to tab ')) {
    const numStr = command.replace('switch to tab ', '').trim();
    const tabNum = textToNumber(numStr);
    if (!isNaN(tabNum) && tabNum > 0) {
      chrome.tabs.query({currentWindow: true}, function(tabs) {
        if (tabNum <= tabs.length) {
          chrome.tabs.update(tabs[tabNum - 1].id, {active: true});
          speak("Switched to tab " + tabNum);
        }
      });
      handled = true;
    }
  }

  // 3. Delegate to Content Script for page-specific actions
  if (!handled) {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if(tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'EXECUTE_COMMAND', command: command }, (response) => {
           if (chrome.runtime.lastError) {
              console.log("Could not send command to page:", chrome.runtime.lastError);
              // Do not constantly speak errors for background noise
           }
        });
      }
    });
  }
}
