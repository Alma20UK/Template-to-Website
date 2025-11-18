const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');
const Client = require('ssh2-sftp-client');

// Constants for configuration
const BASE_DIRECTORY = 'C:/Users/44787/Desktop/TheWorkPerk/Templates';
const REMOTE_BASE_PATH = '/'; // Adjust the remote base path accordingly

// Lists to keep track of deleted and failed directories
const deletedDirectories = [];
const failedDirectories = [];

// Function to simplify and normalize company names
const simplifyName = (name) => {
    return name.replace(/&/g, 'and')
               .replace(/[^\w\s]/gi, '')
               .replace(/\s+/g, ' ')
               .trim()
               .toLowerCase();
};

// Function to get the first two words of the name
const getFirstTwoWords = (name) => {
    const words = name.split(' ');
    return words.slice(0, 2).join(' ');
};

// Function to find the matching folder by name within a given directory
async function findMatchingFolder(sftp, dir, folderName) {
    console.log(`Listing contents of directory: ${dir}`);
    try {
        const items = await sftp.list(dir);
        const folderNames = items.filter(item => item.type === 'd').map(item => item.name);

        console.log(`Found folders: ${folderNames.join(', ')}`);

        // Simplify and get the first two words of the target folder name
        const simplifiedFolderName = getFirstTwoWords(simplifyName(folderName));

        for (const name of folderNames) {
            const simplifiedName = getFirstTwoWords(simplifyName(name));
            if (simplifiedName === simplifiedFolderName || simplifyName(name) === simplifyName(folderName)) {
                return path.posix.join(dir, name);
            }
        }
        return null;
    } catch (err) {
        console.error(`Failed to list directory contents: ${dir}`, err);
        throw err;
    }
}

// Function to delete a folder on IONOS
async function deleteFolderOnIonos(sftp, remoteFolderPath) {
    try {
        console.log(`Attempting to delete folder: ${remoteFolderPath}`);
        const folderExists = await sftp.exists(remoteFolderPath);
        if (folderExists) {
            await sftp.rmdir(remoteFolderPath, true);
            console.log(`Deleted remote directory: ${remoteFolderPath}`);
            deletedDirectories.push(remoteFolderPath); // Add to the list of deleted directories
        } else {
            console.log(`Folder does not exist: ${remoteFolderPath}`);
            failedDirectories.push(remoteFolderPath); // Add to the list of failed directories
        }
    } catch (err) {
        console.error(`Failed to delete remote directory: ${remoteFolderPath}`, err);
        failedDirectories.push(remoteFolderPath); // Add to the list of failed directories
    }
}

// Function to process the deletion of a company's folder
async function processDeletion(sftp, companyName, websiteAddress) {
    try {
        const remoteFolderPath = await findMatchingFolder(sftp, REMOTE_BASE_PATH, companyName);

        if (remoteFolderPath) {
            console.log(`Processing company: ${companyName}`);
            console.log(`Website address: ${websiteAddress}`);
            console.log(`Matched folder: ${remoteFolderPath}`);

            await deleteFolderOnIonos(sftp, remoteFolderPath);
        } else {
            console.log(`No matching folder found for company: ${companyName}`);
            failedDirectories.push(companyName); // Add to the list of failed directories
        }
    } catch (err) {
        console.error(`Error processing deletion for company: ${companyName}`, err);
        failedDirectories.push(companyName); // Add to the list of failed directories
    }
}

// Function to process rows from a sheet
const processRowsFromSheet = async (rows, sftp) => {
    let foundToDelete = false;

    for (let row of rows) {
        console.log(`Row: ${JSON.stringify(row)}`);
        
        const shouldDelete = row['Status'] && row['Status'].toLowerCase() === 'to be deleted';
        const salesStatus = row['Sales Status'] ? row['Sales Status'].toLowerCase() : '';
        const isSalesStatusDelete = salesStatus === 'flat no' || salesStatus === 'blown out' || salesStatus === 'to be deleted' || salesStatus === 'closed down';

        if (shouldDelete || isSalesStatusDelete) {
            foundToDelete = true;
            const companyName = row['Company'];
            const websiteAddress = row['Website address'];

            await processDeletion(sftp, companyName, websiteAddress);
        }
    }

    if (!foundToDelete) {
        console.log('No entries marked as "to be deleted" or with Sales Status "Flat no" or "Blown out" found in this sheet.');
    } else {
        console.log('Sheet processed.');
    }
};

// Main function to process specific sheets from the Excel file
const processSpecificSheets = async (workbook, sftp) => {
    const sheetNames = ['Delete'];

    for (const sheetName of sheetNames) {
        if (workbook.SheetNames.includes(sheetName)) {
            console.log(`Processing sheet: ${sheetName}`);
            const worksheet = workbook.Sheets[sheetName];
            const rows = xlsx.utils.sheet_to_json(worksheet, { defval: "" });

            await processRowsFromSheet(rows, sftp);
        } else {
            console.log(`Sheet ${sheetName} not found.`);
        }
    }
    console.log('Specified sheets processed.');
};

const startProcess = async () => {
    // Configuration for IONOS server
    const serverConfig = {
        host: process.env.IONOS_SFTP_HOST || 'access993955914.webspace-data.io',
        port: process.env.IONOS_SFTP_PORT || '22',
        username: process.env.IONOS_SFTP_USERNAME,
        password: process.env.IONOS_SFTP_PASSWORD,
    };

    if (!serverConfig.username || !serverConfig.password) {
        throw new Error('IONOS_SFTP_USERNAME and IONOS_SFTP_PASSWORD environment variables are required.');
    }

    const sftp = new Client();

    try {
        await sftp.connect(serverConfig);
        console.log('Connected to the server');

        // Check if the base directory exists
        const baseDirExists = await sftp.exists(REMOTE_BASE_PATH);
        if (!baseDirExists) {
            throw new Error(`Base directory does not exist: ${REMOTE_BASE_PATH}`);
        }

        // Path to the Excel file
        const excelFilePath = 'C:/Users/44787/Desktop/TheWorkPerk/Templates/Automate/subdomain-deletion/need-deleting.xlsx';

        // Read and parse the Excel file
        const workbook = xlsx.readFile(excelFilePath);

        await processSpecificSheets(workbook, sftp);

        // Log all deleted directories
        console.log('Deleted directories:', deletedDirectories);

        // Log all failed directories
        console.log('Failed to delete directories:', failedDirectories);
    } catch (err) {
        console.error('Error during processing:', err);
    } finally {
        await sftp.end();
        console.log('Connection closed');
    }
};

// Start the process
startProcess();
