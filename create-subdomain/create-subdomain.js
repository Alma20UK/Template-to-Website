const puppeteer = require('puppeteer');
const XLSX = require('xlsx');
const path = require('path');

// Function to read the company name from Excel
function getCompanyNameFromExcel(filePath, sheetName, rowNumber) {
    const workbook = XLSX.readFile(filePath);
    const sheet = workbook.Sheets[sheetName];
    const cell = `C${rowNumber}`;
    const companyName = sheet[cell]?.v || '';
    return companyName.trim();
}

// Function to sanitize the company name for URL use
function sanitizeCompanyName(name) {
    return name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

// Utility function for delay
function delay(time) {
    return new Promise(resolve => setTimeout(resolve, time));
}

// Function to restart the program if password entry fails
async function restartProgram() {
    console.log('Restarting the program...');
    process.exit(1); // Exits the program with a failure code (1)
}

// Function to enter the password with retry logic and program restart on failure
async function enterPassword(page, password) {
    try {
        await page.waitForSelector('#password', { visible: true });
        await delay(2000);
        await page.type('#password', password);
        await page.click('#button--with-loader');
        await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 });
        console.log('Password entered successfully.');
    } catch (error) {
        console.error('Failed to enter the password:', error);
        await page.browser().close();
        await restartProgram();
    }
}

// Function to click the "Create Subdomain" button with retry logic
async function clickCreateSubdomainButton(page, retryCount = 3) {
    for (let attempt = 0; attempt < retryCount; attempt++) {
        try {
            await page.waitForSelector('#tableheader\\.addSubdomain', { visible: true });
            await page.click('#tableheader\\.addSubdomain');
            console.log('Clicked "Create Subdomain" button.');
            return;
        } catch (error) {
            console.error(`Failed to click "Create Subdomain" button on attempt ${attempt + 1}. Retrying...`);
            await delay(2000);
        }
    }
    throw new Error('Failed to click the "Create Subdomain" button after multiple attempts.');
}

// Function to directly type in the subdomain input and press Enter
async function waitAndTypeInSubdomainInput(page, subdomainName) {
    try {
        await delay(3000);
        await page.keyboard.type(subdomainName);
        console.log(`Typed subdomain name: ${subdomainName}`);
        await delay(1000);
        await page.keyboard.press('Enter');
        console.log('Pressed Enter to save the subdomain.');
    } catch (error) {
        console.error('Failed to complete the subdomain entry and press Enter:', error);
    }
}

// Function to click the "Connect to Webspace" link using retry logic and delay
async function clickConnectToWebspaceLink(page, sanitizedCompanyName, retryCount = 3) {
    const selector = `a.link-proceed.selection-target[href*="/select-webspacefolder?target=connect-to-webspace%2F${sanitizedCompanyName}.workperkweb.com"]`;
    for (let attempt = 0; attempt < retryCount; attempt++) {
        try {
            await page.waitForSelector(selector, { visible: true, timeout: 5000 });
            await delay(2000); // Adding a delay to let the element fully render
            await page.click(selector);
            console.log('Clicked "Connect to Webspace" link.');
            return;
        } catch (error) {
            console.error(`Failed to click "Connect to Webspace" on attempt ${attempt + 1}. Retrying...`);
            await delay(2000);
        }
    }
    throw new Error('Failed to click the "Connect to Webspace" link after multiple attempts.');
}

// Function to continuously search for the subdomain until it's found
async function searchForSubdomain(page, sanitizedCompanyName, maxAttempts = 10) {
    const searchSelector = '#subdomain-search';
    const useDomainSelector = `a.link.link--action[href*="/connect-domain/${sanitizedCompanyName}.workperkweb.com"]`;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            // Clear any previous input in the search field
            await page.evaluate((selector) => document.querySelector(selector).value = '', searchSelector);

            // Type the subdomain name again
            await page.type(searchSelector, sanitizedCompanyName);
            console.log(`Searching for subdomain: ${sanitizedCompanyName} (Attempt ${attempt + 1})`);

            // Press Enter to trigger the search
            await page.keyboard.press('Enter');
            await delay(10000); // Wait for 10 seconds to allow search results to update

            // Check if the "Use Your Domain" link is available
            const elementExists = await page.$(useDomainSelector);

            if (elementExists) {
                console.log('Subdomain found! Clicking "Use Your Domain" link.');
                await page.click(useDomainSelector);
                return true; // Exit the loop when the subdomain is found
            } else {
                console.log(`Subdomain not found on attempt ${attempt + 1}. Retrying...`);
            }
        } catch (error) {
            console.error(`Error during subdomain search attempt ${attempt + 1}:`, error);
        }
    }

    throw new Error(`Failed to find the subdomain after ${maxAttempts} attempts.`);
}

// Main Puppeteer automation function
async function createSubdomain(username, password, rowNumber) {
    // Launch browser and open a new page with smaller size
    browser = await puppeteer.launch({
        headless: false, // Keep browser open as it seems to work better
        args: ['--window-size=800,800', '--no-sandbox', '--disable-setuid-sandbox'] 
    });
    const page = await browser.newPage();

    try {
        const excelPath = path.resolve('C:/Users/alexs/OneDrive/Desktop/TheWorkPerk/Templates/Automate/local.xlsx');
        const companyName = getCompanyNameFromExcel(excelPath, 'Main Ref', rowNumber);
        const sanitizedCompanyName = sanitizeCompanyName(companyName);

        console.log(`Company Name: ${companyName}`);
        console.log(`Sanitized Subdomain Name: ${sanitizedCompanyName}`);

        const navigationOptions = { waitUntil: 'networkidle2', timeout: 90000 };

        console.log('Navigating to login page...');
        await page.goto('https://login.ionos.co.uk/?redirect_url=https%3A%2F%2Fmy.ionos.co.uk%2Fsubdomains%2Fworkperkweb.com%3FlinkId%3Dct.tab.domainlist.subdomains', navigationOptions);

        await page.type('#username', username);
        console.log('Username entered.');

        let nextButtonClicked = false;
        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                await page.click('#button--with-loader');
                nextButtonClicked = true;
                console.log('Next button clicked.');
                await page.waitForSelector('#password', { visible: true, timeout: 15000 });
                console.log('Password input field is visible.');
                break;
            } catch (error) {
                console.error(`Attempt ${attempt + 1}: Failed to click the Next button or find the password input. Retrying...`);
            }
        }

        if (!nextButtonClicked) throw new Error('Failed to click the Next button after multiple attempts.');

        await enterPassword(page, password);

        console.log('Successfully logged in and navigating to subdomains page...');
        await clickCreateSubdomainButton(page);

        await page.waitForSelector('.page-transition-blocker.active.show', { hidden: true, timeout: 5000 });
        console.log('Waited for any modal overlay to disappear.');

        await waitAndTypeInSubdomainInput(page, sanitizedCompanyName);

        console.log(`Subdomain created: ${sanitizedCompanyName}.workperkweb.com`);

        // Wait for the subdomain to establish
        await delay(20000);

        // Continuously search for the subdomain until it's found
        await searchForSubdomain(page, sanitizedCompanyName);

        // Wait for the "Connect to Webspace" link to appear instead of waiting for full page navigation
        console.log('Waiting for the "Connect to Webspace" option to become available...');
        await clickConnectToWebspaceLink(page, sanitizedCompanyName);

        // Navigate through the subsequent pages
        console.log('Waiting for the correct folder to become available...');


        await delay(5000);




// Function to continuously check for the folder until it's available
async function waitForFolderAndClick(page, companyName, maxAttempts = 20) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            console.log(`Attempt ${attempt + 1}: Searching for folder "${companyName}"...`);

            // Select all elements that match the structure of the folder
            const folderElements = await page.$$('span.node-name');

            for (const element of folderElements) {
                const textContent = await page.evaluate(el => el.textContent.trim(), element);

                if (textContent === companyName) {
                    await element.click();
                    console.log(`Clicked folder: ${companyName}`);
                    return; // Exit the loop once the folder is found and clicked
                }
            }

            console.log(`Folder "${companyName}" not found. Retrying...`);

            // Wait for 3 seconds before the next attempt
            await delay(3000);
        } catch (error) {
            console.error(`Error on attempt ${attempt + 1} while searching for the folder:`, error);
        }
    }

    throw new Error(`Failed to find and click the folder "${companyName}" after ${maxAttempts} attempts.`);
}


// Usage in your main function
console.log('Waiting for the correct folder to become available...');
await waitForFolderAndClick(page, companyName);



// Usage in your main function
console.log('Waiting for the correct folder to become available...');
await waitForFolderAndClick(page, companyName);

        // Wait for the "Save" button to be visible and then click it
        const saveButtonSelector = 'button.button--primary[type="submit"]';
        await page.waitForSelector(saveButtonSelector, { visible: true });
        await delay(2000); // Optional delay to ensure the button is fully rendered
        await page.click(saveButtonSelector);
        console.log('Clicked "Save" button.');

        // Allow the browser to close after everything loads
        await delay(7000);
        await browser.close();

        // Wait 30 seconds before opening the subdomain
        await delay(30000);

        // Open the subdomain in the default browser
        const subdomainUrl = `https://${sanitizedCompanyName}.workperkweb.com/`;
        console.log(`Opening subdomain: ${subdomainUrl}`);
        
        const { exec } = require('child_process');

// Open the subdomain URL in the default browser
exec(`start ${subdomainUrl}`); // For Windows

    } catch (error) {
        console.error('Error during subdomain creation:', error);
        await browser.close();
    }
}


// Example usage
const rowNumber = process.argv[2];
const username = process.env.IONOS_USERNAME;
const password = process.env.IONOS_PASSWORD;

if (!rowNumber) {
    console.error('Please provide the row number as an argument.');
    process.exit(1);
}

if (!username || !password) {
    console.error('IONOS_USERNAME and IONOS_PASSWORD environment variables are required.');
    process.exit(1);
}

createSubdomain(username, password, rowNumber);
