# ChatGPT to Google Docs Exporter

A Tampermonkey script that allows you to easily export ChatGPT conversations to Google Docs, organized by project.

## Features

- **Copy & Export**: Copy any ChatGPT response and save it to Google Docs
- **Full Chat Export**: Export entire conversations with proper formatting
- **Project Organization**: Automatically organizes docs by ChatGPT project (e.g., "HootiqOS Light", "Personal Growth")
- **Source Tracking**: Maintains links to original ChatGPT conversations
- **Markdown Support**: Preserves basic formatting (headers, separators)
- **Keyboard Shortcuts**: Quick access via Ctrl+Shift+D (add to doc) and Ctrl+Shift+E (export chat)

## Setup Instructions

### 1. Get Google API Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google Drive API** and **Google Docs API**
4. Go to "Credentials" → "Create Credentials"
5. Create an **API Key** and an **OAuth 2.0 Client ID**
6. For the OAuth client:
   - Application type: Web application
   - Authorized JavaScript origins: `https://chatgpt.com`, `https://chat.openai.com`

### 2. Configure the Script

1. Open `gdrive-utils.js`
2. Replace `YOUR_API_KEY_HERE` with your Google API key
3. Replace `YOUR_CLIENT_ID_HERE` with your OAuth 2.0 Client ID

### 3. Install in Tampermonkey

**Option A: Local Installation**
1. Install [Tampermonkey](https://www.tampermonkey.net/) browser extension
2. Copy the contents of `main-tampermonkey-script.js`
3. Create a new script in Tampermonkey and paste the code
4. Update the `@require` URLs to point to your hosted files (see Option B)

**Option B: Host the Files**
1. Upload `chatgpt-utils.js`, `gdrive-utils.js`, and `gdocs-utils.js` to a public repository or CDN
2. Update the `@require` URLs in the main script to point to your hosted files
3. Install the main script in Tampermonkey

## Usage

### Basic Usage

1. **Copy & Add to Doc**:
   - Copy any ChatGPT response (Ctrl+C or use ChatGPT's copy button)
   - Click the "📄 Add to Doc" button that appears on the right side
   - Choose to create a new document or append to existing

2. **Export Full Chat**:
   - Click the "📋 Export Chat" button
   - The entire conversation will be exported to a new Google Doc

### Keyboard Shortcuts

- `Ctrl+Shift+D`: Quick add clipboard content to doc
- `Ctrl+Shift+E`: Export full chat

### Project Organization

The script automatically detects your current ChatGPT project and creates folders in Google Drive:

```
Google Drive/
└── ChatGPTDocs/
    ├── HootiqOS Light/
    │   ├── Chat Notes - 2024-01-15.docx
    │   └── Screen Analysis Export.docx
    ├── Personal Growth/
    │   └── Reflection Notes.docx
    └── General/
        └── Misc Conversations.docx
```

## File Structure

- `main-tampermonkey-script.js` - Main Tampermonkey script
- `chatgpt-utils.js` - ChatGPT-specific DOM interactions
- `gdrive-utils.js` - Google Drive API operations
- `gdocs-utils.js` - Google Docs API operations

## Troubleshooting

### Authentication Issues
- Make sure your API credentials are correctly configured
- Check that your domain is added to authorized origins
- Try signing out and back in to Google

### Buttons Not Appearing
- Refresh the ChatGPT page
- Check browser console for errors
- Ensure Tampermonkey is enabled for the site

### Content Not Copying
- Make sure you copy content to clipboard first (Ctrl+C)
- The script reads from clipboard when you click "Add to Doc"

## Customization

### Changing Button Position
Edit the `BUTTON_POSITION` in the main script:

```javascript
BUTTON_POSITION: {
    top: '80px',    // Distance from top
    right: '20px'   // Distance from right
}
```

### Adding New Export Formats
Extend the `GoogleDocsUtils.convertContentToRequests()` method to support additional markdown features.

### Custom Folder Structure
Modify `GoogleDriveUtils.ensureFolderStructure()` to change how folders are organized.

## Security Notes

- API keys are stored in the script - keep them secure
- The script only requests necessary Google Drive/Docs permissions
- All data stays between ChatGPT and your Google Drive

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT License - feel free to modify and distribute.