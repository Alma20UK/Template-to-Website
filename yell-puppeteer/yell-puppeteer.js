const puppeteer = require('puppeteer');
const ExcelJS = require('exceljs');
const path = require('path');

var cities = [
    'Aberdeen', 'Bangor', 'Bath', 'Belfast', 'Birmingham', 'Bradford', 'Brighton and Hove',
    'Bristol', 'Cambridge', 'Canterbury', 'Cardiff', 'Carlisle', 'Chelmsford', 'Chester',
    'Coventry', 'Derby', 'Derry/Londonderry', 'Dundee', 'Durham', 'Edinburgh', 'Exeter',
    'Glasgow', 'Gloucester', 'Hereford', 'Inverness', 'Kingston upon Hull', 'Lancaster',
    'Leeds', 'Leicester', 'Lincoln', 'Lisburn', 'Liverpool', 'London', 'Manchester',
    'Newcastle upon Tyne', 'Newport', 'Norwich', 'Nottingham', 'Oxford', 'Perth', 'Peterborough',
    'Plymouth', 'Portsmouth', 'Preston', 'Salford', 'Salisbury', 'Sheffield', 'Southampton',
    'St Albans', 'Stoke-on-Trent', 'Sunderland', 'Swansea', 'Wakefield', 'Wolverhampton', 'Worcester', 'York'
];

// Get command line arguments
const [,, status, sector] = process.argv;

let pageNumber = 1; // Start at page 1
let cityIndex = 0; // Start with the first city in the array
let maxPages = 1; // Number of pages to process

// Function to append data to Excel
async function appendDataToExcel(data) {
    const workbook = new ExcelJS.Workbook();
    const filePath = path.join(__dirname, 'yell-data.xlsx');
    await workbook.xlsx.readFile(filePath);
    const worksheet = workbook.getWorksheet(1);

    const existingCompanyNames = new Set();
    worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
            const companyNameCell = row.getCell('C').value;
            if (companyNameCell) {
                existingCompanyNames.add(companyNameCell.toString().trim());
            }
        }
    });

    const newData = data.filter(business => !existingCompanyNames.has(business.name.trim()));

    function findFirstEmptyRow() {
        let rowNumber = 2;
        let row;
        do {
            row = worksheet.getRow(rowNumber);
            const isEmpty = ['C', 'G', 'E', 'L'].every(column => !row.getCell(column).value);
            if (isEmpty) break;
            rowNumber++;
        } while (row.values.length);
        return rowNumber;
    }

    const firstEmptyRow = findFirstEmptyRow();
    newData.forEach((business, index) => {
        const row = worksheet.getRow(firstEmptyRow + index);
        row.getCell('A').value = status || '';
        row.getCell('B').value = sector || '';
        row.getCell('C').value = business.name || '';
        row.getCell('G').value = business.address || '';
        row.getCell('E').value = business.phone || '';
        row.getCell('L').value = business.website || '';
    });

    await workbook.xlsx.writeFile(filePath);
    console.log('Data successfully written to Excel.');
}

// Function to simulate mouse clicks
function startSimulatedClickLoop(page, x, y) {
    let clickLoopActive = true;

    const clickLoop = async () => {
        while (clickLoopActive) {
            try {
                await page.mouse.click(x, y);
                console.log(`Simulated mouse click at (${x}, ${y})`);

                // Wait for 4 to 6 seconds before the next click
                const delay = Math.floor(Math.random() * 2000) + 4000;
                await new Promise(resolve => setTimeout(resolve, delay));
            } catch (error) {
                if (error.message.includes("Target closed")) {
                    console.log("Browser or page closed, stopping simulated clicks.");
                } else {
                    console.error("Error during simulated mouse click:", error);
                }
                break;
            }
        }
    };

    clickLoop(); // Start the loop

    // Return a function to stop the loop when needed
    return () => { clickLoopActive = false; };
}

(async () => {
    while (cityIndex < cities.length) { // Loop through cities
        let browser, page, stopClickLoop;

        try {
            // Launch browser and open a new page with smaller size
            browser = await puppeteer.launch({
                headless: false,
                args: ['--window-size=100,100'] // Set the browser window size to 800x600
            });
            page = await browser.newPage();

            const city = cities[cityIndex];
            const url = `https://www.yell.com/ucs/UcsSearchAction.do?keywords=Removals&location=${city}&scrambleSeed=95933271&pageNum=${pageNumber}`;
            console.log(`Visiting URL: ${url}`);
            await page.goto(url, { waitUntil: 'networkidle2' });

            // Start simulating mouse clicks to bypass captcha
            stopClickLoop = startSimulatedClickLoop(page, 55, 290);

            // Wait for either pagination or businessCapsule
            try {
                // Wait for either pagination or businessCapsule to show up
                await Promise.race([
                    page.waitForSelector('.pagination', { timeout: 45000 }), // Wait up to 45 seconds for pagination
                    page.waitForSelector('.businessCapsule', { timeout: 45000 }) // Or wait for business capsules
                ]);
                
                const hasPagination = await page.$('.pagination');
                const hasBusinessCapsule = await page.$('.businessCapsule');
                
                if (!hasBusinessCapsule) {
                    console.log(`No business data found for ${city}. Skipping to the next city.`);
                    cityIndex++; // Move to the next city
                    pageNumber = 1; // Reset page number
                    continue; // Skip to the next iteration
                }

                // Stop the click loop once businessCapsule is detected (even if pagination is missing)
                if (stopClickLoop) stopClickLoop();

                if (hasPagination && pageNumber === 1) {
                    maxPages = await page.evaluate(() => {
                        const pagination = document.querySelector('.pagination');
                        if (pagination) {
                            const lastPageButton = pagination.querySelector('a[aria-label^="Page"]:last-of-type');
                            if (lastPageButton) {
                                return parseInt(lastPageButton.getAttribute('aria-label').match(/\d+/)[0], 10);
                            }
                        }
                        return 1;
                    });
                    console.log(`Detected ${maxPages} pages for ${city}`);
                }

            } catch (error) {
                console.log(`Pagination or businessCapsule not found for ${city}. Skipping data extraction.`);
                cityIndex++; // Move to the next city
                pageNumber = 1; // Reset page number
                continue; // Skip to the next iteration
            }

            // Wait for the page content to load if business capsules exist
            await page.waitForSelector('.businessCapsule');

            // Extract data from the page
            const data = await page.evaluate(() => {
                const businesses = Array.from(document.querySelectorAll('.businessCapsule'));
                return businesses.map(business => {
                    const name = business.querySelector('.businessCapsule--title')?.innerText || '';
                    const address = business.querySelector('.businessCapsule--address')?.innerText || '';
                    const phone = business.querySelector('.business--telephoneNumber')?.innerText || '';

                    const websiteAnchor = business.querySelector('.businessCapsule--ctas a[href*="http"]');
                    const website = websiteAnchor ? websiteAnchor.href : '';

                    return { name, address, phone, website };
                });
            });

            console.log('Extracted data:', data);

            // Save data to Excel
            if (data.length > 0) {
                await appendDataToExcel(data);
            } else {
                console.log('No new data extracted.');
            }

            // Increment page number or move to the next city
            pageNumber++;
            if (pageNumber > maxPages) {
                console.log(`Finished all pages for ${city}. Moving to the next city.`);
                cityIndex++;
                pageNumber = 1; // Reset page number for the next city
            }

        } catch (error) {
            console.error('An error occurred during the scraping process:', error);
        } finally {
            // Stop the click loop and close the browser
            if (stopClickLoop) stopClickLoop();
            if (browser) await browser.close();
        }

        // Random delay between runs (e.g., 3 to 5 seconds)
        const delayBetweenRuns = Math.floor(Math.random() * 1000) + 1000;
        console.log(`Waiting for ${delayBetweenRuns / 1000} seconds before the next run...`);
        await new Promise(resolve => setTimeout(resolve, delayBetweenRuns));
    }

    console.log('Finished scraping all cities.');
})();



/*
var cities = [
    'Aberdeen', 'Bangor', 'Bath', 'Belfast', 'Birmingham', 'Bradford', 'Brighton and Hove',
    'Bristol', 'Cambridge', 'Canterbury', 'Cardiff', 'Carlisle', 'Chelmsford', 'Chester',
    'Coventry', 'Derby', 'Derry/Londonderry', 'Dundee', 'Durham', 'Edinburgh', 'Exeter',
    'Glasgow', 'Gloucester', 'Hereford', 'Inverness', 'Kingston upon Hull', 'Lancaster',
    'Leeds', 'Leicester', 'Lincoln', 'Lisburn', 'Liverpool', 'London', 'Manchester',
    'Newcastle upon Tyne', 'Newport', 'Norwich', 'Nottingham', 'Oxford', 'Perth', 'Peterborough',
    'Plymouth', 'Portsmouth', 'Preston', 'Salford', 'Salisbury', 'Sheffield', 'Southampton',
    'St Albans', 'Stoke-on-Trent', 'Sunderland', 'Swansea', 'Wakefield', 'Wolverhampton', 'Worcester', 'York'
];
*/

