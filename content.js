
(function () {
  if (document.getElementById("gemini-extension-root")) return;

  const root = document.createElement("div");
  root.id = "gemini-extension-root";

  root.innerHTML = `
  
    <div id="gemini-trigger-btn">
      <div class="gemini-sparkle"></div>
      <span>Ask Gemini</span>
    </div>

    <button id="gemini-debug-btn">Debug UI</button>

    <div id="gemini-chat-window">
      <div class="gemini-header">
        <div class="gemini-header-title">Gemini Assistant</div>
        <button class="gemini-close-btn">&times;</button>
      </div>
      
      <div class="gemini-body" id="gemini-body-content">
        </div>
    </div>
  `;

  document.body.appendChild(root);

  const triggerBtn = root.querySelector("#gemini-trigger-btn");
  const debugBtn = root.querySelector("#gemini-debug-btn"); // New Debug Button
  const chatWindow = root.querySelector("#gemini-chat-window");
  const chatBody = root.querySelector("#gemini-body-content");
  const closeBtn = root.querySelector(".gemini-close-btn");

  let currentSelection = "";
  let isChatOpen = false;

  //ui functions
  const getLoadingHTML = () => `
    <div class="gemini-loader-container">
      <div class="gemini-spinner"></div>
      <div>Thinking...</div>
    </div>
  `;

// content.js - Update getResultHTML function
  const getResultHTML = (text, context) => { 

    const converter = new showdown.Converter();
    const htmlText = converter.makeHtml(text);
    
    return `
      <div class="gemini-response-text">${htmlText}</div>
      <div class="gemini-context-label">Analyzed Text:</div>
      <div class="gemini-context-text">"${context}"</div>
    `;
  }
    
  function showButton(rect) {
    if (isChatOpen) return;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    triggerBtn.style.display = "flex";
    triggerBtn.style.top = `${rect.top + scrollY - 40}px`;
    triggerBtn.style.left = `${rect.left + scrollX}px`;
  }

  function hideButton() {
    triggerBtn.style.display = "none";
  }

  function openChat(htmlContent) {
    isChatOpen = true;
    hideButton();
    chatBody.innerHTML = htmlContent;
    chatWindow.style.display = "flex";
  }

  function closeChat() {
    isChatOpen = false;
    chatWindow.style.display = "none";
  }

  // Event listeners

  // Selection Logic
  document.addEventListener("mouseup", () => {
    setTimeout(() => {
      const selection = window.getSelection();
      const text = selection.toString().trim();
      if (text.length > 0) {
        currentSelection = text;
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        showButton(rect);
      } else {
        hideButton();
      }
    }, 10);
  });

  document.addEventListener("scroll", hideButton);

  // Trigger Button Click
  triggerBtn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Show UI immediately with placeholder
    openChat(getLoadingHTML());
    const articleContent = document.body.innerText;

    // Call API
    chrome.runtime.sendMessage({
      action: "callGeminiFromButton",
      text: currentSelection,
      articleContent: articleContent
    });
  });

  // debug chatbox
  debugBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Debug button clicked");
    
    // open chat with placeholder text
    openChat(getResultHTML(
        "This is a placeholder response. If you see this, the UI is working!", 
        "Debug Button Clicked"
    ));
  });

  // Close Button
  closeBtn.addEventListener("click", closeChat);

  // response handler
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    
    if (request.response) {
        console.log("LLM Response Received in Content Script:", request.response);
    }

    if (request.action === "displayLLMResponse") {
      const { response, selectedText, isLoading } = request; 
      
      if (isLoading) {
        openChat(getLoadingHTML());
        return;
      }
      
      // Pass the sources to the rendering function
      openChat(getResultHTML(response, selectedText));
    }
  });

})();