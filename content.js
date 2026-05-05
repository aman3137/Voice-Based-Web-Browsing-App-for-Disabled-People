console.log("Advanced Voice Navigator content script loaded.");

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'EXECUTE_COMMAND') {
    executeCommand(message.command);
  }
});

function executeCommand(command) {
  console.log("Executing advanced command on page:", command);
  let handled = false;

  // Scrolling
  if (command.includes('scroll down')) {
    window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' });
    handled = true;
  } 
  else if (command.includes('scroll up')) {
    window.scrollBy({ top: -window.innerHeight * 0.8, behavior: 'smooth' });
    handled = true;
  }
  else if (command.includes('scroll to top') || command === 'go to top') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    handled = true;
  }
  else if (command.includes('scroll to bottom') || command === 'go to bottom') {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    handled = true;
  }
  
  // Navigation
  else if (command === 'go back') {
    window.history.back();
    handled = true;
  }
  else if (command === 'go forward') {
    window.history.forward();
    handled = true;
  }
  else if (command === 'refresh page' || command === 'reload page' || command === 'refresh' || command === 'reload') {
    location.reload();
    handled = true;
  }

  // Typing
  else if (command.startsWith('type ')) {
    const textToType = command.replace('type ', '');
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA' || activeElement.isContentEditable)) {
      if (activeElement.isContentEditable) {
         activeElement.innerText += textToType;
      } else {
         activeElement.value += textToType;
      }
      activeElement.dispatchEvent(new Event('input', { bubbles: true }));
      handled = true;
    } else {
      const input = document.querySelector('input[type="text"], input[type="search"], textarea, [contenteditable="true"]');
      if (input) {
        input.focus();
        if (input.isContentEditable) {
           input.innerText += (input.innerText ? ' ' : '') + textToType;
        } else {
           input.value += (input.value ? ' ' : '') + textToType;
        }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        handled = true;
      }
    }
  }
  else if (command === 'clear text' || command === 'clear input') {
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA' || activeElement.isContentEditable)) {
      if (activeElement.isContentEditable) {
         activeElement.innerText = '';
      } else {
         activeElement.value = '';
      }
      activeElement.dispatchEvent(new Event('input', { bubbles: true }));
      handled = true;
    }
  }
  else if (command === 'press enter' || command === 'submit') {
    const activeElement = document.activeElement;
    if (activeElement) {
        const enterEvent = new KeyboardEvent('keydown', {
            bubbles: true, cancelable: true, keyCode: 13, key: 'Enter'
        });
        activeElement.dispatchEvent(enterEvent);
        
        if(activeElement.form) {
            activeElement.form.submit();
        }
    }
    handled = true;
  }

  // Zoom
  else if (command === 'zoom in') {
    document.body.style.zoom = (parseFloat(document.body.style.zoom || 1) + 0.2).toString();
    handled = true;
  }
  else if (command === 'zoom out') {
    document.body.style.zoom = (parseFloat(document.body.style.zoom || 1) - 0.2).toString();
    handled = true;
  }
  else if (command === 'reset zoom') {
    document.body.style.zoom = "1";
    handled = true;
  }

  // Media Controls
  else if (command === 'play video' || command === 'play') {
    document.querySelectorAll('video, audio').forEach(m => m.play());
    handled = true;
  }
  else if (command === 'pause video' || command === 'pause') {
    document.querySelectorAll('video, audio').forEach(m => m.pause());
    handled = true;
  }
  else if (command === 'mute video' || command === 'mute') {
    document.querySelectorAll('video, audio').forEach(m => m.muted = true);
    handled = true;
  }
  else if (command === 'unmute video' || command === 'unmute') {
    document.querySelectorAll('video, audio').forEach(m => m.muted = false);
    handled = true;
  }

  // Downloading Images
  else if (command.startsWith('download image') || command.startsWith('download photo')) {
    const desc = command.replace('download image', '').replace('download photo', '').trim().toLowerCase();
    const images = Array.from(document.querySelectorAll('img'));
    let bestImage = null;
    
    if (desc !== '') {
      // Match in alt
      for (let img of images) {
        if (img.alt && img.alt.toLowerCase().includes(desc)) {
          bestImage = img;
          break;
        }
      }
      
      // Match in src if not found by alt
      if (!bestImage) {
        for (let img of images) {
          if (img.src && img.src.toLowerCase().includes(desc)) {
            bestImage = img;
            break;
          }
        }
      }
    }
    
    // Fallback: download first reasonably sized image or just first image
    if (!bestImage && images.length > 0) {
        bestImage = images.find(img => img.width > 100 && img.height > 100) || images[0];
    }
    
    if (bestImage && bestImage.src) {
      chrome.runtime.sendMessage({ type: 'DOWNLOAD_IMAGE', url: bestImage.src });
      handled = true;
    } else {
      console.log("No matching image found to download.");
    }
  }

  // Copying & Finding
  else if (command === 'copy page link' || command === 'copy url') {
    navigator.clipboard.writeText(window.location.href);
    handled = true;
  }
  else if (command.startsWith('find ')) {
    const textToFind = command.replace('find ', '').trim();
    window.find(textToFind);
    handled = true;
  }
  else if (command === 'print page' || command === 'print') {
    window.print();
    handled = true;
  }

  // Reading / Accessibility
  else if (command === 'read page' || command === 'read this to me') {
    const text = document.body.innerText.replace(/\s+/g, ' ').substring(0, 800);
    const msg = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(msg);
    handled = true;
  }
  else if (command === 'stop reading') {
    window.speechSynthesis.cancel();
    handled = true;
  }

  // Clicking
  else if (command.startsWith('click ')) {
    const targetText = command.replace('click ', '').trim().toLowerCase();
    handled = advancedClickElement(targetText);
  }
  
  if (!handled) {
      console.log("Command not recognized or actionable:", command);
  }
}

function advancedClickElement(text) {
  const interactables = document.querySelectorAll('a, button, [role="button"], input[type="submit"], input[type="button"], select, textarea, input');
  
  // 1. Exact match
  for (let el of interactables) {
    const elText = (el.innerText || el.value || el.placeholder || el.getAttribute('aria-label') || '').toLowerCase().trim();
    if (elText === text) {
      simulateClick(el);
      return true;
    }
  }

  // 2. Partial match
  for (let el of interactables) {
    const elText = (el.innerText || el.value || el.placeholder || el.getAttribute('aria-label') || '').toLowerCase().trim();
    if (elText.includes(text)) {
      simulateClick(el);
      return true;
    }
  }
  
  return false;
}

function simulateClick(element) {
    element.focus();
    element.click();
    const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window });
    const mouseup = new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window });
    element.dispatchEvent(mousedown);
    element.dispatchEvent(mouseup);
}
