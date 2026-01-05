// Google Docs Interactions Library
// Handles Google Docs API operations for creating and updating documents

const GoogleDocsUtils = {
    
    DOCS_DISCOVERY_DOC: 'https://www.googleapis.com/discovery/v1/apis/docs/v1/rest',
    
    // Initialize Google Docs API (extends Drive utils)
    async init() {
        // First initialize Drive API
        const driveInitialized = await window.GoogleDriveUtils.init();
        if (!driveInitialized) {
            return false;
        }
        
        try {
            // Load Docs API
            await gapi.client.load('docs', 'v1');
            return true;
        } catch (error) {
            console.error('Failed to initialize Google Docs API:', error);
            return false;
        }
    },
    
    // Create a new Google Doc
    async createNewDoc(projectName, title, content) {
        try {
            // Ensure APIs are initialized
            await this.init();
            await window.GoogleDriveUtils.authenticate();
            
            // Get or create project folder
            const folderId = await window.GoogleDriveUtils.ensureFolderStructure(projectName);
            
            // Create the document
            const docResponse = await gapi.client.docs.documents.create({
                resource: {
                    title: title
                }
            });
            
            const documentId = docResponse.result.documentId;
            
            // Move document to the correct folder
            await gapi.client.drive.files.update({
                fileId: documentId,
                addParents: folderId,
                removeParents: 'root'
            });
            
            // Add content to the document
            if (content && content.trim()) {
                await this.insertContentToDoc(documentId, content);
            }
            
            // Open the document
            const docUrl = `https://docs.google.com/document/d/${documentId}/edit`;
            window.open(docUrl, '_blank');
            
            this.showSuccessMessage(`Document "${title}" created successfully!`);
            
            return documentId;
            
        } catch (error) {
            console.error('Failed to create document:', error);
            this.showErrorMessage(`Failed to create document: ${error.message}`);
            throw error;
        }
    },
    
    // Insert content into a document
    async insertContentToDoc(documentId, content) {
        try {
            // Convert markdown-style content to Google Docs format
            const requests = this.convertContentToRequests(content);
            
            if (requests.length > 0) {
                await gapi.client.docs.documents.batchUpdate({
                    documentId: documentId,
                    resource: {
                        requests: requests
                    }
                });
            }
            
        } catch (error) {
            console.error('Failed to insert content:', error);
            throw error;
        }
    },
    
    // Convert markdown-style content to Google Docs API requests
    convertContentToRequests(content) {
        const requests = [];
        let currentIndex = 1; // Start after the default paragraph
        
        // Split content into lines and process
        const lines = content.split('\n');
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            
            if (line.trim() === '') {
                // Empty line - add paragraph break
                requests.push({
                    insertText: {
                        location: { index: currentIndex },
                        text: '\n'
                    }
                });
                currentIndex += 1;
                continue;
            }
            
            // Handle headers
            if (line.startsWith('# ')) {
                const headerText = line.substring(2) + '\n';
                requests.push({
                    insertText: {
                        location: { index: currentIndex },
                        text: headerText
                    }
                });
                
                // Style as heading 1
                requests.push({
                    updateParagraphStyle: {
                        range: {
                            startIndex: currentIndex,
                            endIndex: currentIndex + headerText.length - 1
                        },
                        paragraphStyle: {
                            namedStyleType: 'HEADING_1'
                        },
                        fields: 'namedStyleType'
                    }
                });
                
                currentIndex += headerText.length;
            } else if (line.startsWith('## ')) {
                const headerText = line.substring(3) + '\n';
                requests.push({
                    insertText: {
                        location: { index: currentIndex },
                        text: headerText
                    }
                });
                
                // Style as heading 2
                requests.push({
                    updateParagraphStyle: {
                        range: {
                            startIndex: currentIndex,
                            endIndex: currentIndex + headerText.length - 1
                        },
                        paragraphStyle: {
                            namedStyleType: 'HEADING_2'
                        },
                        fields: 'namedStyleType'
                    }
                });
                
                currentIndex += headerText.length;
            } else if (line.startsWith('---')) {
                // Horizontal rule - just add some spacing
                requests.push({
                    insertText: {
                        location: { index: currentIndex },
                        text: '\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n'
                    }
                });
                currentIndex += 52; // Length of the line + newlines
            } else {
                // Regular text
                const text = line + '\n';
                requests.push({
                    insertText: {
                        location: { index: currentIndex },
                        text: text
                    }
                });
                currentIndex += text.length;
            }
        }
        
        return requests;
    },
    
    // Append content to an existing document
    async appendToDoc(documentId, content) {
        try {
            await this.init();
            await window.GoogleDriveUtils.authenticate();
            
            // Get document to find the end
            const doc = await gapi.client.docs.documents.get({
                documentId: documentId
            });
            
            const endIndex = doc.result.body.content[doc.result.body.content.length - 1].endIndex - 1;
            
            // Add separator and new content
            const separator = '\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
            const fullContent = separator + content;
            
            const requests = [{
                insertText: {
                    location: { index: endIndex },
                    text: fullContent
                }
            }];
            
            await gapi.client.docs.documents.batchUpdate({
                documentId: documentId,
                resource: {
                    requests: requests
                }
            });
            
            this.showSuccessMessage('Content appended successfully!');
            
        } catch (error) {
            console.error('Failed to append to document:', error);
            this.showErrorMessage(`Failed to append content: ${error.message}`);
            throw error;
        }
    },
    
    // List Google Docs in a folder
    async listDocsInFolder(folderId) {
        try {
            const files = await window.GoogleDriveUtils.listFilesInFolder(folderId);
            
            // Filter for Google Docs
            return files.filter(file => 
                file.mimeType === 'application/vnd.google-apps.document'
            );
            
        } catch (error) {
            console.error('Failed to list documents:', error);
            return [];
        }
    },
    
    // Format chat content with metadata
    formatChatContent(content, chatUrl, timestamp) {
        const header = `# Chat Export - ${timestamp}

**Source URL:** ${chatUrl}  
**Exported:** ${new Date().toLocaleString()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

`;
        
        const footer = `

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

*Exported from ChatGPT using Tampermonkey script*`;
        
        return header + content + footer;
    },
    
    // Show success message
    showSuccessMessage(message) {
        this.showNotification(message, 'success');
    },
    
    // Show error message
    showErrorMessage(message) {
        this.showNotification(message, 'error');
    },
    
    // Show notification
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10001;
            padding: 12px 20px;
            border-radius: 6px;
            color: white;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
            max-width: 300px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            background: ${type === 'success' ? '#10a37f' : type === 'error' ? '#ef4444' : '#1976d2'};
        `;
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
        
        // Click to dismiss
        notification.onclick = () => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        };
    }
};

// Make available globally
window.GoogleDocsUtils = GoogleDocsUtils;