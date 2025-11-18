const { exec } = require('child_process');
const path = require('path');
const xlsx = require('xlsx');

const BASE_DIRECTORY = 'C:/Users/alexs/OneDrive/Desktop/TheWorkPerk/Templates/Automate';
const EXCEL_FILE_PATH = path.join(BASE_DIRECTORY, 'local.xlsx');
const EXCEL_SHEET_NAME = 'Main Ref';
const SFTP_HOST = process.env.IONOS_SFTP_HOST || 'access993955914.webspace-data.io';
const SFTP_PORT = process.env.IONOS_SFTP_PORT || '22';
const SFTP_USERNAME = process.env.IONOS_SFTP_USERNAME;
const SFTP_PASSWORD = process.env.IONOS_SFTP_PASSWORD;

// Function to get data from a specific row in the Excel sheet
function getExcelRowData(rowNumber) {
    const workbook = xlsx.readFile(EXCEL_FILE_PATH);
    const sheet = workbook.Sheets[EXCEL_SHEET_NAME];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });

    if (rowNumber < 2 || rowNumber > data.length) {
        throw new Error(`Row number out of range: ${rowNumber}. Max available row: ${data.length}`);
    }

    const headers = data[0];
    const row = data[rowNumber - 1]; // Adjust for 0-based index

    if (!row) {
        throw new Error(`No data found at row ${rowNumber}. Please check the Excel file.`);
    }

    const rowData = {};
    headers.forEach((header, index) => {
        rowData[header] = row[index] || ''; // Handle undefined values
    });

    console.log(`Extracted data for row ${rowNumber}:`, rowData); // Debugging output

    return rowData;
}

// Function to extract the area of work from the address
function extractAreaOfWork(address) {
    const parts = address.split(',').map(part => part.trim());
    return parts.length > 1 ? parts[1] : ''; // Return the second component
}

// Function to run a command asynchronously
function runCommandAsync(command) {
    return new Promise((resolve, reject) => {
        const process = exec(command, { stdio: 'inherit' });

        process.on('close', (code) => {
            if (code === 0) {
                resolve();
            } else {
                reject(new Error(`Command failed: ${command} with code ${code}`));
            }
        });
    });
}

// Main function to run the automation
async function runAutomation() {
    try {
        if (!SFTP_USERNAME || !SFTP_PASSWORD) {
            throw new Error('IONOS_SFTP_USERNAME and IONOS_SFTP_PASSWORD environment variables are required.');
        }

        const rowNumber = parseInt(process.argv[2], 10);
        const requiresReviews = process.argv[3].toLowerCase() === 'yes';
        const reviewName = process.argv[4]; // e.g., "Facebook"

        // Extract data from Excel
        const companyData = getExcelRowData(rowNumber);
        const companyName = companyData['Company'];
        const tradeName = companyData['Sector'];
        const areaOfWork = extractAreaOfWork(companyData['Address']);
        
        // Paths to your scripts
        const subdomainScriptPath = path.join(BASE_DIRECTORY, 'create-subdomain', 'create-subdomain.js');
        const websiteScriptPath = path.join(BASE_DIRECTORY, 'automation-program', 'index.js');
        const reviewScriptPath = path.join(BASE_DIRECTORY, 'review-scraper', 'review-scraper.js');
        const uploadScriptPath = path.join(BASE_DIRECTORY, 'IONOS-upload', 'IONOS-upload.js');

        // 1. Run the subdomain creation script in the background
        console.log('Running subdomain creation in the background...');
        exec(`node "${subdomainScriptPath}" ${rowNumber}`, { stdio: 'ignore' });

        // 2. Run the website creation script (wait for it to finish before proceeding)
        console.log('Running website creation...');
        await runCommandAsync(
            `node "${websiteScriptPath}" "${companyName}" "${tradeName}" "${areaOfWork}" "${requiresReviews ? 'yes' : 'no'}"`
        );

        // 3. If reviews are needed, run the review scraper script (wait for it to finish before proceeding)
        if (requiresReviews) {
            console.log('Running review scraper...');
            await runCommandAsync(`node "${reviewScriptPath}" "${companyName}" "${tradeName}" "${reviewName}"`);
        }

        // 4. Run the IONOS upload script (wait for it to finish before completing)
        console.log('Running IONOS upload...');
        await runCommandAsync(
            `node "${uploadScriptPath}" "${tradeName}" "${companyName}" "${SFTP_HOST}" "${SFTP_PORT}" "${SFTP_USERNAME}" "${SFTP_PASSWORD}"`
        );

        console.log('Automation completed successfully!');
    } catch (error) {
        console.error('An error occurred during the automation process:', error);
    }
}

// Run the automation process
runAutomation();
