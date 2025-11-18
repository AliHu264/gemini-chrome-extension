(function () {
  const button = document.createElement("button");
  button.className = "fakecheck-button";
  button.id = "fakecheckButton";
  button.innerHTML = '<div class="fakecheck-dot"></div><span>FakeCheck</span>';

  const loading = document.createElement("div");
  loading.className = "fakecheck-loading";
  loading.id = "fakecheckLoading";
  loading.innerHTML =
    '<div class="fakecheck-spinner"></div><div>Analysiere Auswahl...</div>';

  const chat = document.createElement("div");
  chat.className = "fakecheck-chat";
  chat.id = "fakecheckChat";
  chat.innerHTML =
    '<div class="fakecheck-chat-header">' +
    '<div>' +
    '<div class="fakecheck-chat-header-title">FakeCheck Assistant</div>' +
    '<div class="fakecheck-chat-header-subtitle">Prototyp-Result</div>' +
    '</div>' +
    '<button class="fakecheck-chat-close" id="fakecheckClose">&times;</button>' +
    '</div>' +
    '<div class="fakecheck-chat-body">' +
    '<div class="fakecheck-chat-bubble" id="fakecheckMessage">' +
    '<strong>Result: True (Demo)</strong>' +
    'The highlighted content is treated as true in this prototype.' +
    '</div>' +
    '<div class="fakecheck-chat-selected-label">You have checked:</div>' +
    '<div class="fakecheck-chat-selected" id="fakecheckSelectedText"></div>' +
    '</div>' +
    '<div class="fakecheck-chat-footer">This is just a UX demo</div>';

  document.body.appendChild(button);
  document.body.appendChild(loading);
  document.body.appendChild(chat);

  const chatClose = chat.querySelector("#fakecheckClose");
  const chatSelectedText = chat.querySelector("#fakecheckSelectedText");

  let currentSelectionText = "";

  function getSelectionInfo() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      return null;
    }
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const text = sel.toString().trim();
    if (!text) return null;
    return { rect: rect, text: text };
  }

  function showButtonNearSelection() {
    const info = getSelectionInfo();
    if (!info) {
      button.style.display = "none";
      return;
    }

    currentSelectionText = info.text;

    const scrollX = window.scrollX || window.pageXOffset;
    const scrollY = window.scrollY || window.pageYOffset;

    const buttonX = info.rect.left + scrollX;
    const buttonY = info.rect.top + scrollY - 30;

    button.style.left = buttonX + "px";
    button.style.top = buttonY + "px";
    button.style.display = "flex";
  }

  document.addEventListener("mouseup", function () {
    setTimeout(showButtonNearSelection, 10);
  });

  document.addEventListener("keyup", function () {
    setTimeout(showButtonNearSelection, 10);
  });

  document.addEventListener("scroll", function () {
    button.style.display = "none";
  });

  button.addEventListener("click", function () {
    button.style.display = "none";
    loading.style.display = "flex";
    chat.style.display = "none";

    setTimeout(function () {
      loading.style.display = "none";
      chatSelectedText.textContent =
        currentSelectionText.length > 260
          ? currentSelectionText.slice(0, 260) + "..."
          : currentSelectionText;
      chat.style.display = "block";
    }, 1000);
  });

  chatClose.addEventListener("click", function () {
    chat.style.display = "none";
  });
})();
