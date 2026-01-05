// Google Drive Interactions Library
// Handles Google Drive API authentication and folder operations

const GoogleDriveUtils = {
    
    // Google Drive API configuration
    API_KEY: 'YOUR_API_KEY_HERE', // User needs to replace this
    CLIENT_ID: 'YOUR_CLIENT_ID_HERE', // User needs to replace this
    DISCOVERY_DOC: 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest',
    SCOPES: 'https://www.googleapis.com/auth/drive.file',
    
    isAuthenticated: false,
    gapi: null,
    
    // Initialize Google Drive API
    async init() {
        if (this.gapi) return true;
        
        try {
            // Load Google API
            await this.loadGoogleAPI();
            
            // Initialize gapi
            await new Promise((resolve) => {
                gapi.load('client:auth2', resolve);
            });
            
            // Initialize the API client
            await gapi.client.init({
                apiKey: this.API_KEY,
                clientId: this.CLIENT_ID,
                discoveryDocs: [this.DISCOVERY_DOC],
                scope: this.SCOPES
            });
            
            this.gapi = gapi;
            
            // Check if already signed in
            const authInstance = gapi.auth2.getAuthInstance();
            this.isAuthenticated = authInstance.isSignedIn.get();
            
            return true;
        } catch (error) {
            console.error('Failed to initialize Google Drive API:', error);
            return false;
        }
    },
    
    // Load Google API script
    loadGoogleAPI() {
        return new Promise((resolve, reject) => {
            if (window.gapi) {
                resolve();
                return;
            }
            
            const script = document.createElement('script');
            script.src = 'https://apis.google.com/js/api.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    },
    
    // Authenticate with Google Drive
    async authenticate() {
        if (!this.gapi) {
            const initialized = await this.init();
            if (!initialized) {
                throw new Error('Failed to initialize Google Drive API');
            }
        }
        
        if (this.isAuthenticated) {
            return true;
        }
        
        try {
            const authInstance = this.gapi.auth2.getAuthInstance();
            await authInstance.signIn();
            this.isAuthenticated = true;
            return true;
        } catch (error) {
            console.error('Authentication failed:', error);
            throw new Error('Google Drive authentication failed');
        }
    },
    
    // Create a folder in Google Drive
    async createFolder(parentId, folderName) {
        await this.authenticate();
        
        const fileMetadata = {
            name: folderName,
            mimeType: 'application/vnd.google-apps.folder',
            parents: parentId ? [parentId] : undefined
        };
        
        try {
            const response = await this.gapi.client.drive.files.create({
                resource: fileMetadata,
                fields: 'id,name'
            });
            
            return response.result.id;
        } catch (error) {
            console.error('Failed to create folder:', error);
            throw new Error(`Failed to create folder: ${folderName}`);
        }
    },
    
    // Find folder by name and parent
    async findFolder(folderName, parentId = null) {
        await this.authenticate();
        
        let query = `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
        if (parentId) {
            query += ` and '${parentId}' in parents`;
        }
        
        try {
            const response = await this.gapi.client.drive.files.list({
                q: query,
                fields: 'files(id,name)'
            });
            
            const folders = response.result.files;
            return folders.length > 0 ? folders[0].id : null;
        } catch (error) {
            console.error('Failed to find folder:', error);
            return null;
        }
    },
    
    // Get folder ID, creating the folder structure if it doesn't exist
    async getFolderId(path) {
        const pathParts = path.split('/').filter(part => part.trim());
        let currentParentId = null;
        
        for (const folderName of pathParts) {
            let folderId = await this.findFolder(folderName, currentParentId);
            
            if (!folderId) {
                folderId = await this.createFolder(currentParentId, folderName);
            }
            
            currentParentId = folderId;
        }
        
        return currentParentId;
    },
    
    // Ensure folder structure exists for a project
    async ensureFolderStructure(projectName) {
        const basePath = 'ChatGPTDocs';
        const projectPath = `${basePath}/${projectName}`;
        
        try {
            const folderId = await this.getFolderId(projectPath);
            return folderId;
        } catch (error) {
            console.error('Failed to ensure folder structure:', error);
            throw new Error(`Failed to create folder structure for project: ${projectName}`);
        }
    },
    
    // List files in a folder
    async listFilesInFolder(folderId) {
        await this.authenticate();
        
        try {
            const response = await this.gapi.client.drive.files.list({
                q: `'${folderId}' in parents and trashed=false`,
                fields: 'files(id,name,mimeType,modifiedTime)',
                orderBy: 'modifiedTime desc'
            });
            
            return response.result.files;
        } catch (error) {
            console.error('Failed to list files:', error);
            return [];
        }
    },
    
    // Check authentication status
    isSignedIn() {
        if (!this.gapi) return false;
        const authInstance = this.gapi.auth2.getAuthInstance();
        return authInstance && authInstance.isSignedIn.get();
    },
    
    // Sign out
    async signOut() {
        if (this.gapi && this.isAuthenticated) {
            const authInstance = this.gapi.auth2.getAuthInstance();
            await authInstance.signOut();
            this.isAuthenticated = false;
        }
    },
    
    // Show setup instructions
    showSetupInstructions() {
        const instructions = `
To use Google Drive integration, you need to:

1. Go to Google Cloud Console (console.cloud.google.com)
2. Create a new project or select existing one
3. Enable the Google Drive API
4. Create credentials (API Key and OAuth 2.0 Client ID)
5. Add your domain to authorized origins
6. Replace API_KEY and CLIENT_ID in the script

For detailed instructions, visit:
https://developers.google.com/drive/api/quickstart/js
        `;
        
        alert(instructions);
    }
};

// Make available globally
window.GoogleDriveUtils = GoogleDriveUtils;