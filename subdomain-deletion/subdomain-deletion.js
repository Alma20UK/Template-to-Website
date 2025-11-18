const puppeteer = require('puppeteer');
const xlsx = require('xlsx');
const path = require('path');

// Custom delay function
function delay(time) {
    return new Promise(function(resolve) {
        setTimeout(resolve, time);
    });
}

(async () => {
    const browser = await puppeteer.launch({
         headless: true
         });
    const page = await browser.newPage();

    const username = process.env.IONOS_USERNAME;
    const password = process.env.IONOS_PASSWORD;
    if (!username || !password) {
        throw new Error('IONOS_USERNAME and IONOS_PASSWORD environment variables are required.');
    }
    let currentPage = parseInt(process.argv[2], 10) || 1; // Start at page 1 by default if no argument is provided
    const excelFilePath = path.join('C:', 'Users', '44787', 'Desktop', 'TheWorkPerk', 'Templates', 'Automate', 'subdomain-deletion', 'need-deleting.xlsx');

    // Read subdomains from Excel file and return them as an array
    function readSubdomainsFromExcel() {
        const workbook = xlsx.readFile(excelFilePath);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
        const subdomains = data.slice(1).map(row => row[11]).filter(Boolean); // Ensure we only take non-empty entries
        return subdomains;
    }

    // Clean and normalize subdomains (remove protocol and trailing slashes)
    function cleanSubdomain(url) {
        return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    }

    let subdomainsToDelete = readSubdomainsFromExcel().map(cleanSubdomain);
    console.log(`Cleaned subdomains to delete: ${subdomainsToDelete}`);

    // Function to log in
    async function loginToIonos() {
        try {
            await page.goto('https://my.ionos.co.uk/subdomains/workperkweb.com?linkId=ct.tab.domainlist.subdomains&page.size=50&page.page=' + currentPage, { waitUntil: 'domcontentloaded' });
            await page.type('#username', username);
            await page.click('#button--with-loader');

            await page.waitForSelector('#password', { visible: true });
            await page.type('#password', password);
            await page.click('#button--with-loader');

            // Wait for the subdomain page to load
            console.log('Waiting for the subdomain page to load...');
            await page.waitForSelector('tr.table__row', { timeout: 60000 });
            console.log('Successfully logged in and subdomain page loaded.');
        } catch (error) {
            console.error('Login failed:', error);
            await browser.close();
            process.exit(1);
        }
    }

    // Function to delete a subdomain by interacting with the context menu
    async function deleteSubdomain(subdomain) {
        console.log(`Attempting to delete subdomain: ${subdomain}`);

        const subdomainRowSelector = `a.link-standard[href*="${subdomain}"]`;

        try {
            // Get the parent row containing the subdomain link
            const subdomainRowHandle = await page.$(subdomainRowSelector);
            const parentRowHandle = await subdomainRowHandle.evaluateHandle(node => node.closest('tr'));

            // Search for the context menu trigger within the row
            const contextMenuTriggerSelector = '.context-menu__trigger';
            const contextMenuTrigger = await parentRowHandle.$(contextMenuTriggerSelector);

            if (contextMenuTrigger) {
                await delay(500);
                await contextMenuTrigger.click();
                console.log(`Clicked on the context menu trigger for ${subdomain}.`);

                // Wait for the dropdown to appear and locate the delete option within the same row
                const deleteButtonSelector = '.link--delete';
                await delay(500);

                // Click the delete button
                const deleteButton = await parentRowHandle.$(deleteButtonSelector);
                await delay(500);
                await deleteButton.click();
                console.log(`Clicked the "Delete" button for subdomain: ${subdomain}`);

                // Now handle the final form to confirm the deletion
                await clickDeleteButtonUntilSuccess();

                // Remove successfully deleted subdomain from the list
                subdomainsToDelete = subdomainsToDelete.filter(item => item !== subdomain);
                console.log(`Subdomain successfully deleted and removed from list: ${subdomain}`);

                // Wait for navigation after deletion, which should take us back to the subdomain homepage
                await delay(1500);

            } else {
                console.error(`Context menu trigger not found for subdomain: ${subdomain}`);
            }
        } catch (err) {
            console.error(`Failed to delete subdomain: ${subdomain}`, err);
        }
    }

    // Function to handle form submission for deleting a subdomain
    async function submitDeleteForm() {
        try {
            await delay(2000); // Adding delay before searching for the button
            const deleteButtonSelector = 'button.PfxInputSubmit';
            const deleteButton = await page.$(deleteButtonSelector);

            if (deleteButton) {
                console.log("Delete button found via CSS selector");
                await deleteButton.click();
            } else {
                console.error("Delete button not found via CSS selector");
            }

            await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 });
            console.log('Form submitted and page navigated.');
        } catch (error) {
            console.error('Failed to submit delete form:', error);
        }
    }

    // Function to simulate clicking the delete confirmation button with a retry loop
    async function clickDeleteButtonUntilSuccess() {
        console.log('Trying to click the delete confirmation button...');
        let clickedSuccessfully = false;

        while (!clickedSuccessfully) {
            try {
                await submitDeleteForm();  
                console.log('Delete form submitted.');
                clickedSuccessfully = true;
            } catch (error) {
                console.log('Form submission failed. Retrying...');
                await delay(2000); 
            }
        }
    }

    // Function to process all pages and delete subdomains
    async function processAllPages() {
        let isInvalidUrl = false;

        while (!isInvalidUrl) {
            if (currentPage === 0) {
                console.log('No more pages to process.');
                isInvalidUrl = true;
                break;
            }

            const url = `https://my.ionos.co.uk/subdomains/workperkweb.com?linkId=ct.tab.domainlist.subdomains&page.size=50&page.page=${currentPage}`;
            console.log(`Processing page ${currentPage}: ${url}`);
            try {
                await page.goto(url, { waitUntil: 'domcontentloaded' });

                // Check for subdomains to delete
                const subdomainInfo = await page.evaluate(() => {
                    const checkboxes = Array.from(document.querySelectorAll('input[name="bulk.domain"]'));
                    return checkboxes.map(checkbox => checkbox.getAttribute('value'));
                });

                const matchingSubdomains = subdomainInfo.filter(subdomain => subdomainsToDelete.includes(subdomain));
                console.log('Matching subdomains to delete:', matchingSubdomains);

                if (matchingSubdomains.length > 0) {
                    // Keep deleting subdomains on the current page
                    for (const subdomain of matchingSubdomains) {
                        await deleteSubdomain(subdomain);
                    }
                } else {
                    // If no subdomains to delete on this page, decrease the page number
                    currentPage--;

                    // Stop the script if page number goes below 1
                    if (currentPage < 1) {
                        console.log('No more pages to process.');
                        isInvalidUrl = true;
                    }
                }

            } catch (error) {
                console.error(`Failed to load page ${currentPage}:`, error);
                isInvalidUrl = true;
            }
        }
    }

    await loginToIonos();
    await processAllPages();
    await browser.close();
})();
