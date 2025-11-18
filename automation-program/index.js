const fs = require('fs');
const path = require('path');
const fse = require('fs-extra'); // fs-extra for easier directory copy
const xlsx = require('xlsx');
const ejs = require('ejs');

// Constants for configuration
const BASE_DIRECTORY = 'C:/Users/alexs/OneDrive/Desktop/TheWorkPerk/Templates'; // Base directory where trade folders are located
const TEMPLATE_FOLDER_NAME = '1 Automation Node'; // Updated name of the template folder
const EXCEL_FILE_PATH = 'C:/Users/alexs/OneDrive/Desktop/TheWorkPerk/Templates/Automate/local.xlsx';
const EXCEL_SHEET_NAME = 'Main Ref'; // Specified sheet name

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
    const sheet = workbook.Sheets[EXCEL_SHEET_NAME];
    if (!sheet) {
        console.error(`Sheet ${EXCEL_SHEET_NAME} not found in the Excel file.`);
        return null;
    }
    
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    let headers = data[0];
    let rows = data.slice(1);
    let companyData = null;

    // Adjust headers if they are not properly read
    if (!headers.includes('Company') || !headers.includes('Sector')) {
        headers = rows[0];
        rows = rows.slice(1); // Remove the header row from the rows
    }

    if (!headers.includes('Company') || !headers.includes('Sector')) {
        console.error('Expected headers "Company" and "Sector" not found.');
        return null;
    }

    rows.forEach(row => {
        const rowData = {};
        headers.forEach((header, index) => {
            rowData[header] = row[index];
        });

        if (rowData['Company'] === companyName && rowData['Sector'] === tradeSector) {
            companyData = rowData;
            return;
        }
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
    const beforePostcode = addressParts[0].trim();
    const afterPostcode = addressParts[1] ? addressParts[1].replace('United Kingdom', '').trim() : '';

    // Assume the part before the postcode contains street address and possibly town
    const beforeParts = beforePostcode.split(',').map(part => part.trim()).filter(part => part);
    const afterParts = afterPostcode.split(',').map(part => part.trim()).filter(part => part);

    // If afterParts has only one part, it's likely the town
    let town = '';
    if (afterParts.length === 1) {
        town = afterParts[0];
    } else {
        town = beforeParts.length > 1 ? beforeParts.pop() : '';
    }

    const streetAddress = beforeParts.join(', ');

    return { streetAddress, town, postcode };
}

// Function to extract town from address
function extractTownFromAddress(address) {
    const formattedAddress = formatUKAddress(address);
    if (formattedAddress) {
        return formattedAddress.town;
    }
    return null;
}

// Function to inject data into existing HTML and JavaScript files
function injectDataIntoFiles(folderPath, companyName, companyData, areaOfWork) {
    const htmlFiles = ['index.html', 'contact.html'];
    const jsFilePath = path.join(folderPath, 'script.js');

    const formattedAddress = formatUKAddress(companyData.Address);
    const town = extractTownFromAddress(companyData.Address);

    htmlFiles.forEach(htmlFile => {
        const htmlFilePath = path.join(folderPath, htmlFile);
        if (fs.existsSync(htmlFilePath)) {
            let htmlContent = fs.readFileSync(htmlFilePath, 'utf8');
            htmlContent = ejs.render(htmlContent, { companyName, companyData, formattedAddress, town, areaOfWork });
            fs.writeFileSync(htmlFilePath, htmlContent, 'utf8');
            console.log(`${htmlFile} file updated.`);
        } else {
            console.error(`${htmlFile} file not found.`);
        }
    });

    if (fs.existsSync(jsFilePath)) {
        let jsContent = fs.readFileSync(jsFilePath, 'utf8');
        jsContent = ejs.render(jsContent, { companyName, companyData, formattedAddress, town, areaOfWork });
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

// Function to handle the case when the final command-line parameter is "no"
function handleNoParameter(newFolderPath) {
    console.log('The final command-line parameter is "no". Setting anyReviews to false.');
    const jsFilePath = path.join(newFolderPath, 'script.js');
    if (fs.existsSync(jsFilePath)) {
        let jsContent = fs.readFileSync(jsFilePath, 'utf8');
        jsContent = jsContent.replace(/var anyReviews = true;/, 'var anyReviews = false;');
        fs.writeFileSync(jsFilePath, jsContent, 'utf8');
        console.log('anyReviews variable set to false in script.js.');
    } else {
        console.error('JavaScript file not found.');
    }
}

// Get the company name, trade name, area of work, and the final parameter from command line arguments
const companyName = process.argv[2];
const tradeName = process.argv[3];
const areaOfWork = process.argv[4];
const finalParameter = process.argv[5];

// Ensure all required arguments are provided
if (!companyName || !tradeName || !areaOfWork) {
    console.error('Please provide company name, trade name, and area of work.');
    process.exit(1);
}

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

        // Inject the data into the HTML and JavaScript files
        injectDataIntoFiles(newFolderPath, companyName, companyData, areaOfWorkEJS);

        // Check if the final parameter is "no" and update script.js if it is
        if (finalParameter && finalParameter.toLowerCase() === 'no') {
            handleNoParameter(newFolderPath);
        }
    } else {
        console.log('Company data not found in the Excel file.');
    }
} else {
    console.log('Trade folder not found.');
}
