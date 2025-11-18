const fs = require('fs');
const path = require('path');
const fse = require('fs-extra');
const Client = require('ssh2-sftp-client');

// Constants for configuration
const BASE_DIRECTORY = 'C:/Users/alexs/OneDrive/Desktop/TheWorkPerk/Templates';

// Function to search for a folder by name within a given directory
function findFolder(dir, folderName) {
    const items = fs.readdirSync(dir, { withFileTypes: true });

    for (let item of items) {
        if (item.isDirectory() && item.name.toLowerCase() === folderName.toLowerCase()) {
            return path.join(dir, item.name);
        }
    }
    return null;
}

// Function to recursively upload a folder's contents to the IONOS web server
async function uploadFolderToIonos(sftp, localFolderPath, remoteFolderPath) {
    const items = fs.readdirSync(localFolderPath, { withFileTypes: true });

    for (let item of items) {
        const localItemPath = path.join(localFolderPath, item.name);
        const remoteItemPath = path.posix.join(remoteFolderPath, item.name);

        if (item.isDirectory()) {
            try {
                await sftp.mkdir(remoteItemPath, true);
                console.log(`Created remote directory: ${remoteItemPath}`);
            } catch (err) {
                if (err.code !== 4) { // Ignore "failure" error if directory already exists
                    throw err;
                }
            }
            await uploadFolderToIonos(sftp, localItemPath, remoteItemPath);
        } else {
            await sftp.put(localItemPath, remoteItemPath);
            console.log(`Uploaded ${localItemPath} to ${remoteItemPath}`);
        }
    }
}

// Function to upload a folder to IONOS web server
async function uploadCompanyFolderToIonos(serverConfig, localFolderPath) {
    const sftp = new Client();

    try {
        await sftp.connect(serverConfig);
        console.log('Connected to the server');

        // Define the remote path for the company folder
        const remoteFolderPath = path.posix.join(serverConfig.remoteBasePath, path.basename(localFolderPath));

        // Ensure the remote base directory exists
        try {
            await sftp.mkdir(remoteFolderPath, true);
            console.log(`Ensured remote base directory exists: ${remoteFolderPath}`);
        } catch (err) {
            if (err.code !== 4) { // Ignore "failure" error if directory already exists
                throw err;
            }
        }

        // Upload the folder contents
        await uploadFolderToIonos(sftp, localFolderPath, remoteFolderPath);
        console.log(`Folder uploaded successfully to ${remoteFolderPath}`);
    } catch (err) {
        console.error('Error uploading folder:', err);
    } finally {
        await sftp.end();
        console.log('Connection closed');
    }
}

// Get the trade name and company name from command line arguments
const tradeName = process.argv[2];
const companyName = process.argv[3];
const serverHost = process.argv[4];
const serverPort = process.argv[5];
const serverUsername = process.argv[6];
const serverPassword = process.argv[7];

// Ensure all required arguments are provided
if (!tradeName || !companyName || !serverHost || !serverPort || !serverUsername || !serverPassword) {
    console.error('Please provide all required arguments.');
    console.error('Usage: node upload.js <tradeName> <companyName> <serverHost> <serverPort> <serverUsername> <serverPassword>');
    process.exit(1);
}

// Find the trade folder
const tradeFolder = findFolder(BASE_DIRECTORY, tradeName);

if (tradeFolder) {
    console.log(`Trade folder found: ${tradeFolder}`);

    // Find the company folder within the trade folder
    const companyFolder = findFolder(tradeFolder, companyName);

    if (companyFolder) {
        console.log(`Company folder found: ${companyFolder}`);

        // Set the server configuration
        const serverConfig = {
            host: serverHost,
            port: serverPort,
            username: serverUsername,
            password: serverPassword,
            remoteBasePath: '/' // Adjust this to your actual remote path
        };

        // Log the server configuration for debugging
        console.log('Server configuration:', serverConfig);

        // Upload the folder to the IONOS web server
        uploadCompanyFolderToIonos(serverConfig, companyFolder);
    } else {
        console.log('Company folder not found.');
    }
} else {
    console.log('Trade folder not found.');
}
