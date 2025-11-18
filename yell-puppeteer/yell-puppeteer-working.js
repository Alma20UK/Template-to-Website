const puppeteer = require('puppeteer');
const ExcelJS = require('exceljs');
const path = require('path');

// Get command line arguments
const [,, status, sector, maxPageNumber] = process.argv;
const maxPages = parseInt(maxPageNumber, 10) || 10;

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
    while (true) { // Keep the script running indefinitely until manually stopped
        let browser, page, stopClickLoop;

        try {
            // Launch browser and open a new page
            browser = await puppeteer.launch({ headless: false });
            page = await browser.newPage();

            const randomPageNumber = Math.floor(Math.random() * maxPages) + 1;
            const url1 = `https://www.yell.com/ucs/UcsSearchAction.do?keywords=Commercial+Cleaners&location=Aberdeen&scrambleSeed=1645953508&pageNum=${randomPageNumber}`;
            const url2 = `https://www.yell.com/ucs/UcsSearchAction.do?keywords=commercial+cleaning&location=bangor&scrambleSeed=1987409896&pageNum=${randomPageNumber}`;
            await page.goto(url1, { waitUntil: 'networkidle2' });

            // Start simulating mouse clicks
            stopClickLoop = startSimulatedClickLoop(page, 55, 290);

            // Wait for the page content to load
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

        } catch (error) {
            console.error('An error occurred during the scraping process:', error);
        } finally {
            // Stop the click loop and close the browser
            if (stopClickLoop) stopClickLoop();
            if (browser) await browser.close();
        }

        // Random delay between runs (e.g., 3 to 5 seconds)
        const delayBetweenRuns = Math.floor(Math.random() * 2000) + 3000;
        console.log(`Waiting for ${delayBetweenRuns / 1000} seconds before the next run...`);
        await new Promise(resolve => setTimeout(resolve, delayBetweenRuns));
    }
})();
