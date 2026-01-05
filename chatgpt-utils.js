// ChatGPT Interactions Library
// Handles all ChatGPT-specific DOM interactions and data extraction

const ChatGPTUtils = {
    
    // Get current chat URL
    getCurrentChatUrl() {
        return window.location.href;
    },
    
    // Extract project name from sidebar or URL
    getCurrentProjectName() {
        // Try to find active project in sidebar first
        const activeProject = document.querySelector('a[data-active][href*="/project"]');
        if (activeProject) {
            const projectNameEl = activeProject.querySelector('.truncate');
            if (projectNameEl) {
                return projectNameEl.textContent.trim();
            }
        }
        
        // Fallback: extract from URL if in project context
        const urlMatch = window.location.pathname.match(/\/g\/g-p-[^\/]+-([^\/]+)/);
        if (urlMatch) {
            return urlMatch[1].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        }
        
        return 'General'; // Default folder name
    },
    
    // Get chat title from page
    getChatTitle() {
        // Try to get from page title first
        const title = document.title;
        if (title && title !== 'ChatGPT') {
            return title.replace(' | ChatGPT', '');
        }
        
        // Fallback: generate from URL or timestamp
        const chatId = window.location.pathname.split('/').pop();
        return `Chat ${chatId.substring(0, 8)} - ${new Date().toLocaleDateString()}`;
    },
    
    // Get content from clipboard (user must copy first)
    async getClipboardContent() {
        try {
            return await navigator.clipboard.readText();
        } catch (err) {
            console.warn('Could not read clipboard:', err);
            return '';
        }
    },
    
    // Get full chat content (all messages)
    getFullChatContent() {
        const messages = [];
        const chatTurns = document.querySelectorAll('article[data-testid^="conversation-turn"]');
        
        chatTurns.forEach(turn => {
            const isUser = turn.getAttribute('data-turn') === 'user';
            const messageEl = turn.querySelector('[data-message-author-role]');
            
            if (messageEl) {
                const role = isUser ? 'User' : 'Assistant';
                const content = this.extractMessageContent(messageEl);
                
                if (content.trim()) {
                    messages.push({
                        role: role,
                        content: content,
                        timestamp: new Date().toISOString()
                    });
                }
            }
        });
        
        return messages;
    },
    
    // Extract content from a message element
    extractMessageContent(messageEl) {
        // For user messages, look for the bubble content
        const userBubble = messageEl.querySelector('.user-message-bubble-color .whitespace-pre-wrap');
        if (userBubble) {
            return userBubble.textContent.trim();
        }
        
        // For assistant messages, look for markdown content
        const assistantContent = messageEl.querySelector('.markdown');
        if (assistantContent) {
            return assistantContent.textContent.trim();
        }
        
        // Fallback: get all text content
        return messageEl.textContent.trim();
    },
    
    // Add custom UI buttons to the page
    addUIButtons() {
        // Check if buttons already exist
        if (document.getElementById('chatgpt-doc-buttons')) {
            return;
        }
        
        // Create button container
        const buttonContainer = document.createElement('div');
        buttonContainer.id = 'chatgpt-doc-buttons';
        buttonContainer.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            z-index: 1000;
            display: flex;
            flex-direction: column;
            gap: 8px;
            background: rgba(0, 0, 0, 0.8);
            padding: 12px;
            border-radius: 8px;
            backdrop-filter: blur(10px);
        `;
        
        // Create "Add to Doc" button
        const addToDocBtn = document.createElement('button');
        addToDocBtn.textContent = '📄 Add to Doc';
        addToDocBtn.style.cssText = `
            background: #10a37f;
            color: white;
            border: none;
            padding: 8px 12px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 12px;
            white-space: nowrap;
        `;
        addToDocBtn.onclick = () => this.handleAddToDoc();
        
        // Create "Export Full Chat" button
        const exportChatBtn = document.createElement('button');
        exportChatBtn.textContent = '📋 Export Chat';
        exportChatBtn.style.cssText = `
            background: #1976d2;
            color: white;
            border: none;
            padding: 8px 12px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 12px;
            white-space: nowrap;
        `;
        exportChatBtn.onclick = () => this.handleExportChat();
        
        // Add buttons to container
        buttonContainer.appendChild(addToDocBtn);
        buttonContainer.appendChild(exportChatBtn);
        
        // Add to page
        document.body.appendChild(buttonContainer);
    },
    
    // Handle "Add to Doc" button click
    async handleAddToDoc() {
        const clipboardContent = await this.getClipboardContent();
        if (!clipboardContent.trim()) {
            alert('Please copy some content first (Ctrl+C), then click this button.');
            return;
        }
        
        const chatUrl = this.getCurrentChatUrl();
        const projectName = this.getCurrentProjectName();
        const timestamp = new Date().toLocaleString();
        
        const formattedContent = this.formatContentForDoc(clipboardContent, chatUrl, timestamp);
        
        // Show dialog for doc choice
        this.showDocChoiceDialog(formattedContent, projectName);
    },
    
    // Handle "Export Full Chat" button click
    handleExportChat() {
        const messages = this.getFullChatContent();
        const chatUrl = this.getCurrentChatUrl();
        const chatTitle = this.getChatTitle();
        const projectName = this.getCurrentProjectName();
        const timestamp = new Date().toLocaleString();
        
        const fullChatContent = this.formatFullChatForDoc(messages, chatUrl, chatTitle, timestamp);
        
        // Create new doc with full chat
        window.GoogleDocsUtils.createNewDoc(projectName, `${chatTitle} - Full Export`, fullChatContent);
    },
    
    // Format content for document
    formatContentForDoc(content, chatUrl, timestamp) {
        return `## Chat Excerpt - ${timestamp}

**Source:** ${chatUrl}

---

${content}

---
*Exported from ChatGPT via Tampermonkey script*
`;
    },
    
    // Format full chat for document
    formatFullChatForDoc(messages, chatUrl, chatTitle, timestamp) {
        let content = `# ${chatTitle}

**Exported:** ${timestamp}  
**Source:** ${chatUrl}

---

`;
        
        messages.forEach((message, index) => {
            content += `## ${message.role} ${index + 1}

${message.content}

---

`;
        });
        
        content += `*Full chat exported from ChatGPT via Tampermonkey script*`;
        
        return content;
    },
    
    // Show dialog for choosing doc destination
    showDocChoiceDialog(content, projectName) {
        const dialog = document.createElement('div');
        dialog.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: white;
            color: black;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            z-index: 10000;
            max-width: 400px;
            width: 90%;
        `;
        
        dialog.innerHTML = `
            <h3 style="margin-top: 0;">Add to Document</h3>
            <p>Project: <strong>${projectName}</strong></p>
            <div style="margin: 15px 0;">
                <button id="create-new-doc" style="background: #10a37f; color: white; border: none; padding: 10px 15px; border-radius: 6px; cursor: pointer; margin-right: 10px;">
                    Create New Doc
                </button>
                <button id="append-existing" style="background: #1976d2; color: white; border: none; padding: 10px 15px; border-radius: 6px; cursor: pointer;">
                    Append to Existing
                </button>
            </div>
            <button id="cancel-dialog" style="background: #666; color: white; border: none; padding: 8px 12px; border-radius: 6px; cursor: pointer; float: right;">
                Cancel
            </button>
        `;
        
        // Add backdrop
        const backdrop = document.createElement('div');
        backdrop.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            z-index: 9999;
        `;
        
        document.body.appendChild(backdrop);
        document.body.appendChild(dialog);
        
        // Handle button clicks
        dialog.querySelector('#create-new-doc').onclick = () => {
            const docTitle = `Chat Notes - ${new Date().toLocaleDateString()}`;
            window.GoogleDocsUtils.createNewDoc(projectName, docTitle, content);
            document.body.removeChild(backdrop);
            document.body.removeChild(dialog);
        };
        
        dialog.querySelector('#append-existing').onclick = () => {
            // This would show a list of existing docs - simplified for now
            alert('Append to existing doc functionality would show a list of docs here. For now, creating a new doc.');
            const docTitle = `Chat Notes - ${new Date().toLocaleDateString()}`;
            window.GoogleDocsUtils.createNewDoc(projectName, docTitle, content);
            document.body.removeChild(backdrop);
            document.body.removeChild(dialog);
        };
        
        dialog.querySelector('#cancel-dialog').onclick = () => {
            document.body.removeChild(backdrop);
            document.body.removeChild(dialog);
        };
        
        backdrop.onclick = () => {
            document.body.removeChild(backdrop);
            document.body.removeChild(dialog);
        };
    }
};

// Make available globally
window.ChatGPTUtils = ChatGPTUtils;