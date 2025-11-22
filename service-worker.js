
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "sendToGemini",
    title: "Ask Gemini about '%s'", 
    contexts: ["selection"] 
  });
});

// Listener for Context Menu (Trigger 1)
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "sendToGemini") {
    const selectedText = info.selectionText;
    sendToGemini(selectedText, tab.id, selectedText); 
  }
});

// Listener for Message from Content Script Button (Trigger 2)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "callGeminiFromButton" && sender.tab) {
        // Use the text from the content script message
        const articleContent = request.articleContent;
        sendToGemini(request.text, sender.tab.id, request.text, articleContent);
    }
});
// ... (start of sendToGemini function)

async function sendToGemini(text, tabId, selectedTextForDisplay, articleContent) {
   /*****************************************************************
  ALWAYS ALWAYS ALWAYS REMOVE THIS API KEY BEFORE COMITTING, THIS IS JUST A PROTOTYPE
  ******************************************************************/
  const API_KEY = ""; // 
  
  const prompt = `Analyze the following text and provide a concise summary or verdict : "${text}"`;
  displayResponse("Analyzing selection...", tabId, selectedTextForDisplay, true);

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
        body: JSON.stringify({
        systemInstruction: {
          parts: [
            { text: "You are a fact checker web extension. Users will send you selected text for you to check or explain. The webpage's document will always be appended in the prompt as context. Use other sources to corroborate your conclusions. If the user selects something seemingly non-sensical, respond with a message to suggest the user to select something else." }
          ]
        },
        tools: [
          {
            googleSearch: {} 
          }
        ],
       contents: [{
          parts: [
            { text: `Here is the document to analyze:\n\n${articleContent}\n\n` }, 
            { text: prompt }
          ]
        }]
      })
    });
    
    // Error/Block Handling
    if (!response.ok) {
        const errorText = await response.text();
        displayResponse(`API Request Failed with status ${response.status}: ${errorText}`, tabId, selectedTextForDisplay);
        return;
    }

    const data = await response.json();
    
    if (data.candidates && data.candidates.length === 0) {
        let safetyReason = `Blocked by API: ${data.promptFeedback?.blockReason || "Unknown reason."}`;
        displayResponse(safetyReason, tabId, selectedTextForDisplay);
        return;
    }
    
    let llmResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!llmResponse) {
        console.error("Unexpected API JSON structure:", data);
        displayResponse("Error generating response. Check service worker console for API JSON details.", tabId, selectedTextForDisplay);
        return;
    }

    const groundingMetadata = data.candidates?.[0]?.groundingMetadata;

    let sources = [];
    if (groundingMetadata && groundingMetadata.groundingChunks) {
        // 1. Extract the sources
        sources = groundingMetadata.groundingChunks.map(chunk => ({
            url: chunk.web.uri,
            title: chunk.web.title || "No Title Available" 
        }));
    }

    // 2. Format the sources as a Markdown list string
    let sourcesText = '';
    if (sources.length > 0) {
        sourcesText += '\n\n**Sources:**\n'; // Use Markdown for bold heading
        sources.forEach((source, index) => {
            // Format as a Markdown link: [Title](URL)
            sourcesText += `${index + 1}. [${source.title}](${source.url})\n`;
        });
    }

    // 3. Append the sources text to the LLM response
    llmResponse = llmResponse + sourcesText;

    // Success - Note: The 'sources' array is no longer needed in displayResponse
    displayResponse(llmResponse, tabId, selectedTextForDisplay); 
    
  } catch (error) {
    console.error("Gemini API call failed:", error.message || error);
    displayResponse(`API Error: ${error.message || 'Check service worker console for details.'}`, tabId, selectedTextForDisplay);
  }
}

// Function updated to pass selected text and a loading flag
function displayResponse(llmResponse, tabId, selectedText, isLoading = false) { // Removed sources parameter
  chrome.tabs.sendMessage(tabId, {
    action: "displayLLMResponse",
    response: llmResponse,
    selectedText: selectedText,
    isLoading: isLoading
    // Sources are now part of the 'response' text
  }).catch(error => {
    console.warn("Could not send message to tab (content script not ready or tab closed):", error); 
  });
}