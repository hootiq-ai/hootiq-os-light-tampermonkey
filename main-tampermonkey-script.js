// ==UserScript==
// @name         ChatGPT to Google Docs Exporter
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Export ChatGPT conversations to Google Docs with project organization
// @author       You
// @match        https://chatgpt.com/*
// @match        https://chat.openai.com/*
// @grant        none
// @require      https://raw.githubusercontent.com/hootiq-ai/hootiq-os-light-tampermonkey/main/chatgpt-utils// ==UserScript==
// @name         ChatGPT to Google Docs Exporter
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Export ChatGPT conversations to Google Docs with project organization
// @author       You
// @match        https://chatgpt.com/*
// @match        https://chat.openai.com/*
// @grant        none
// @require      https://raw.githubusercontent.com/hootiq-ai/hootiq-os-light-tampermonkey/main/chatgpt-utils.js
// @require      https://raw.githubusercontent.com/hootiq-ai/hootiq-os-light-tampermonkey/main/gdrive-utils.js
// @require      https://raw.githubusercontent.com/hootiq-ai/hootiq-os-light-tampermonkey/main/gdocs-utils.js
// ==/UserScript==

/*
 * ChatGPT to Google Docs Exporter
 * 
 * This script allows you to:
 * - Copy ChatGPT responses and save them to Google Docs
 * - Export entire conversations to Google Docs
 * - Organize documents by ChatGPT project
 * - Maintain source URLs and timestamps
 * 
 * Setup Instructions:
 * 1. Get Google API credentials (see gdrive-utils.js for details)
 * 2. Replace API_KEY and CLIENT_ID in gdrive-utils.js
 * 3. Install this script in Tampermonkey
 * 
 * Usage:
 * 1. Copy any ChatGPT response (Ctrl+C)
 * 2. Click "Add to Doc" button
 * 3. Choose to create new doc or append to existing
 * 4. Or click "Export Chat" to export the entire conversation
 */

(function() {
    'use strict';
    
    // Configuration
    const CONFIG = {
        // Delay before adding buttons (to ensure page is loaded)
        INIT_DELAY: 2000,
        
        // Check for new content interval
        CHECK_INTERVAL: 5000,
        
        // Button position
        BUTTON_POSITION: {
            top: '80px',
            right: '20px'
        }
    };
    
    // State management
    let isInitialized = false;
    let buttonsAdded = false;
    
    // Initialize the script
    function init() {
        if (isInitialized) return;
        
        console.log('ChatGPT to Google Docs Exporter: Initializing...');
        
        // Check if we're on a ChatGPT page
        if (!isChatGPTPage()) {
            console.log('Not on ChatGPT page, skipping initialization');
            return;
        }
        
        // Load the utility libraries (they should be loaded via @require)
        if (!window.ChatGPTUtils || !window.GoogleDriveUtils || !window.GoogleDocsUtils) {
            console.error('Required utility libraries not loaded');
            setTimeout(init, 1000); // Retry in 1 second
            return;
        }
        
        // Add UI buttons
        addButtons();
        
        // Set up observers for dynamic content
        setupObservers();
        
        isInitialized = true;
        console.log('ChatGPT to Google Docs Exporter: Initialized successfully');
    }
    
    // Check if we're on a ChatGPT page
    function isChatGPTPage() {
        return window.location.hostname.includes('chatgpt.com') || 
               window.location.hostname.includes('chat.openai.com');
    }
    
    // Add the export buttons to the page
    function addButtons() {
        if (buttonsAdded) return;
        
        // Wait for page to be ready
        if (!document.body || !document.querySelector('main')) {
            setTimeout(addButtons, 500);
            return;
        }
        
        try {
            window.ChatGPTUtils.addUIButtons();
            buttonsAdded = true;
            console.log('Export buttons added successfully');
        } catch (error) {
            console.error('Failed to add buttons:', error);
        }
    }
    
    // Set up observers for dynamic content changes
    function setupObservers() {
        // Observer for URL changes (SPA navigation)
        let currentUrl = window.location.href;
        
        const urlObserver = new MutationObserver(() => {
            if (window.location.href !== currentUrl) {
                currentUrl = window.location.href;
                console.log('URL changed, reinitializing...');
                
                // Reset state
                buttonsAdded = false;
                
                // Re-add buttons after a short delay
                setTimeout(addButtons, 1000);
            }
        });
        
        urlObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
        
        // Observer for new messages (to update button state)
        const messageObserver = new MutationObserver((mutations) => {
            let hasNewMessages = false;
            
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // Check if new conversation turn was added
                        if (node.matches && node.matches('article[data-testid*="conversation-turn"]')) {
                            hasNewMessages = true;
                        }
                        // Or if it contains conversation turns
                        if (node.querySelector && node.querySelector('article[data-testid*="conversation-turn"]')) {
                            hasNewMessages = true;
                        }
                    }
                });
            });
            
            if (hasNewMessages) {
                console.log('New messages detected');
                // Could update button states or refresh data here
            }
        });
        
        // Start observing the main content area
        const mainContent = document.querySelector('main') || document.body;
        messageObserver.observe(mainContent, {
            childList: true,
            subtree: true
        });
    }
    
    // Handle page visibility changes
    function handleVisibilityChange() {
        if (document.visibilityState === 'visible' && !buttonsAdded) {
            // Page became visible and buttons aren't added - try to add them
            setTimeout(addButtons, 500);
        }
    }
    
    // Set up keyboard shortcuts
    function setupKeyboardShortcuts() {
        document.addEventListener('keydown', (event) => {
            // Ctrl+Shift+D: Quick add to doc
            if (event.ctrlKey && event.shiftKey && event.key === 'D') {
                event.preventDefault();
                if (window.ChatGPTUtils) {
                    window.ChatGPTUtils.handleAddToDoc();
                }
            }
            
            // Ctrl+Shift+E: Export full chat
            if (event.ctrlKey && event.shiftKey && event.key === 'E') {
                event.preventDefault();
                if (window.ChatGPTUtils) {
                    window.ChatGPTUtils.handleExportChat();
                }
            }
        });
    }
    
    // Add CSS styles for better integration
    function addStyles() {
        const styles = `
            /* ChatGPT Docs Exporter Styles */
            #chatgpt-doc-buttons {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            }
            
            #chatgpt-doc-buttons button:hover {
                opacity: 0.9;
                transform: translateY(-1px);
                transition: all 0.2s ease;
            }
            
            #chatgpt-doc-buttons button:active {
                transform: translateY(0);
            }
            
            /* Responsive adjustments */
            @media (max-width: 768px) {
                #chatgpt-doc-buttons {
                    top: 60px !important;
                    right: 10px !important;
                    padding: 8px !important;
                }
                
                #chatgpt-doc-buttons button {
                    padding: 6px 10px !important;
                    font-size: 11px !important;
                }
            }
        `;
        
        const styleSheet = document.createElement('style');
        styleSheet.textContent = styles;
        document.head.appendChild(styleSheet);
    }
    
    // Error handling wrapper
    function safeExecute(fn, context = 'Unknown') {
        try {
            return fn();
        } catch (error) {
            console.error(`ChatGPT Docs Exporter error in ${context}:`, error);
        }
    }
    
    // Main initialization
    function main() {
        // Add styles
        safeExecute(addStyles, 'addStyles');
        
        // Set up keyboard shortcuts
        safeExecute(setupKeyboardShortcuts, 'setupKeyboardShortcuts');
        
        // Set up visibility change handler
        document.addEventListener('visibilitychange', handleVisibilityChange);
        
        // Initial setup with delay
        setTimeout(() => {
            safeExecute(init, 'init');
        }, CONFIG.INIT_DELAY);
        
        // Periodic check to ensure buttons are present
        setInterval(() => {
            if (isChatGPTPage() && !buttonsAdded) {
                safeExecute(addButtons, 'periodicButtonCheck');
            }
        }, CONFIG.CHECK_INTERVAL);
    }
    
    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', main);
    } else {
        main();
    }
    
    // Expose utilities globally for debugging
    window.ChatGPTDocsExporter = {
        init,
        addButtons,
        CONFIG,
        version: '1.0'
    };
    
    console.log('ChatGPT to Google Docs Exporter script loaded');
})();