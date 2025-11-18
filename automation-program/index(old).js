const fs = require('fs');
const path = require('path');
const fse = require('fs-extra'); // fs-extra for easier directory copy
const xlsx = require('xlsx');
const ejs = require('ejs');

// Constants for configuration
const BASE_DIRECTORY = 'C:/Users/44787/Desktop/TheWorkPerk/Templates'; // Base directory where trade folders are located
const TEMPLATE_FOLDER_NAME = '1 Automation Node'; // Updated name of the template folder
const EXCEL_FILE_PATH = 'C:/Users/44787/Desktop/TheWorkPerk/Templates/Automate/automation-program/TWP website matrix.xlsx';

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

// Function to copy a folder and rename it
function copyAndRenameFolder(source, destination) {
    fse.copySync(source, destination, { overwrite: true });
    console.log(`Folder copied and renamed to: ${destination}`);
}

// Function to find company data in Excel file
function findCompanyInExcel(filePath, companyName, tradeSector) {
    const workbook = xlsx.readFile(filePath);
    let companyData = null;

    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });

        const headers = data[0];
        const rows = data.slice(1);

        rows.forEach(row => {
            const rowData = {};
            headers.forEach((header, index) => {
                rowData[header] = row[index];
            });

            if (rowData.Company === companyName && rowData.Sector === tradeSector) {
                companyData = rowData;
                return;
            }
        });
    });

    return companyData;
}

// Function to extract phone number from company data
function extractPhoneNumber(companyData) {
    return companyData['Phone number'] ? companyData['Phone number'].trim() : '';
}

// Function to format and extract UK address components
function formatUKAddress(address) {
    const postcodeRegex = /([A-Z]{1,2}\d{1,2}[A-Z]?) ?(\d[A-Z]{2})/i;
    const postcodeMatch = address.match(postcodeRegex);

    if (!postcodeMatch) {
        return null; // Invalid UK postcode
    }

    const postcode = postcodeMatch[0];
    const addressParts = address.split(postcode);

    let streetAddress = addressParts[0].trim();
    let town = addressParts[1] ? addressParts[1].replace('United Kingdom', '').trim() : '';

    return { streetAddress, town, postcode };
}

// Function to extract town from address
function extractTownFromAddress(address) {
    const postcodeRegex = /([A-Z]{1,2}\d{1,2}[A-Z]?) ?(\d[A-Z]{2})/i;
    const postcodeMatch = address.match(postcodeRegex);

    if (!postcodeMatch) {
        return null; // Invalid UK postcode
    }

    const postcode = postcodeMatch[0];
    const addressParts = address.split(postcode);

    let town = addressParts[1] ? addressParts[1].replace('United Kingdom', '').trim() : '';
    return town;
}

// Function to inject data into existing HTML and JavaScript files
function injectDataIntoFiles(folderPath, companyName, companyData, formattedAddress, areaOfWork) {
    const htmlFiles = ['index.html', 'contact.html'];
    const jsFilePath = path.join(folderPath, 'script.js');

    htmlFiles.forEach(htmlFile => {
        const htmlFilePath = path.join(folderPath, htmlFile);
        if (fs.existsSync(htmlFilePath)) {
            let htmlContent = fs.readFileSync(htmlFilePath, 'utf8');
            htmlContent = ejs.render(htmlContent, { companyName, companyData, formattedAddress, town: formattedAddress.town, areaOfWork });
            fs.writeFileSync(htmlFilePath, htmlContent, 'utf8');
            console.log(`${htmlFile} file updated.`);
        } else {
            console.error(`${htmlFile} file not found.`);
        }
    });

    if (fs.existsSync(jsFilePath)) {
        let jsContent = fs.readFileSync(jsFilePath, 'utf8');
        jsContent = ejs.render(jsContent, { companyName, companyData, formattedAddress, town: formattedAddress.town, areaOfWork });
        fs.writeFileSync(jsFilePath, jsContent, 'utf8');
        console.log('JavaScript file updated.');
    } else {
        console.error('JavaScript file not found.');
    }
}

// Function to generate EJS template for the area of work
function generateAreaOfWorkEJS(areaOfWork) {
    return areaOfWork;
}

// Function to update the anyReviews variable in the JavaScript file
function updateAnyReviews(folderPath, reviewFlag) {
    const jsFilePath = path.join(folderPath, 'script.js');
    
    if (fs.existsSync(jsFilePath)) {
        let jsContent = fs.readFileSync(jsFilePath, 'utf8');
        let anyReviews = reviewFlag ? 'true' : 'false';
        jsContent = jsContent.replace(/var anyReviews = .*;/, `var anyReviews = ${anyReviews};`);
        fs.writeFileSync(jsFilePath, jsContent, 'utf8');
        console.log('JavaScript file updated with anyReviews:', anyReviews);
    } else {
        console.error('JavaScript file not found.');
    }
}

// Get the company name, trade name, area of work, and review flag from command line arguments
const companyName = process.argv[2];
const tradeName = process.argv[3];
const areaOfWork = process.argv[4];
const reviewFlagInput = process.argv[5];

// Ensure all required arguments are provided
if (!companyName || !tradeName || !areaOfWork || !reviewFlagInput) {
    console.error('Please provide company name, trade name, area of work, and review flag (yes/no).');
    process.exit(1);
}

const reviewFlag = reviewFlagInput.toLowerCase() === 'yes';

// Find the trade folder
const tradeFolder = findFolder(BASE_DIRECTORY, tradeName);

if (tradeFolder) {
    console.log(`Trade folder found: ${tradeFolder}`);

    // Copy the template folder and rename it
    const templateFolder = path.join(tradeFolder, TEMPLATE_FOLDER_NAME);
    const newFolderPath = path.join(tradeFolder, companyName);

    copyAndRenameFolder(templateFolder, newFolderPath);

    // Find company data in the Excel file
    const companyData = findCompanyInExcel(EXCEL_FILE_PATH, companyName, tradeName);

    if (companyData) {
        console.log('Company data found:', companyData);

        // Extract the phone number
        const phoneNumber = extractPhoneNumber(companyData);
        companyData.phoneNumber = phoneNumber; // Add extracted phone number to companyData

        // Generate EJS template for area of work
        const areaOfWorkEJS = generateAreaOfWorkEJS(areaOfWork);

        // Format the address
        const formattedAddress = formatUKAddress(companyData.Address);

        // Inject the data into the HTML and JavaScript files
        injectDataIntoFiles(newFolderPath, companyName, companyData, formattedAddress, areaOfWorkEJS);

        // Update anyReviews in the JavaScript file
        updateAnyReviews(newFolderPath, reviewFlag);
    } else {
        console.log('Company data not found in the Excel file.');
    }
} else {
    console.log('Trade folder not found.');
}