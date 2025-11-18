const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { JSDOM } = require('jsdom');

// Constants for configuration
const BASE_DIRECTORY = 'C:/Users/alexs/OneDrive/Desktop/TheWorkPerk/Templates';
const EXCEL_FILE_PATH = 'C:/Users/alexs/OneDrive/Desktop/TheWorkPerk/Templates/Automate/local.xlsx';
const EXCEL_SHEET_NAME = 'Main Ref'; // Specified sheet name
const REVIEWS_HTML_PATH = 'C:/Users/alexs/OneDrive/Desktop/TheWorkPerk/Templates/Automate/review-scraper/reviews.html';

// Function to read the review URL from Excel based on company name and trade sector
function getReviewLinkFromExcel(companyName, tradeSector) {
    const workbook = xlsx.readFile(EXCEL_FILE_PATH);
    const sheet = workbook.Sheets[EXCEL_SHEET_NAME];
    
    // Convert the sheet data to JSON
    const sheetData = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    const headers = sheetData[0];
    const rows = sheetData.slice(1); // All data rows excluding headers

    let companyRow;

    // Loop through each row to find the matching company name and sector
    rows.forEach(row => {
        const companyIndex = headers.indexOf('Company');
        const sectorIndex = headers.indexOf('Sector');

        if (row[companyIndex] === companyName && row[sectorIndex] === tradeSector) {
            companyRow = row;
        }
    });

    if (companyRow) {
        const reviewUrlIndex = headers.indexOf('reviews'); // Make sure the column header is correct
        if (reviewUrlIndex !== -1) {
            return companyRow[reviewUrlIndex] || null;
        }
    }

    return null;
}






function extractLegitimateReviews(htmlContent, reviewerName) {
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    const contentElement = document.querySelector('p');
    if (!contentElement) {
        console.error('No <p> element found in reviews.html.');
        return [];
    }

    const lines = contentElement.textContent.trim().split('\n').map(line => line.trim());
    let reviews = [];
    let currentReview = '';

    lines.forEach(line => {
        if (line.length === 0) {
            // A blank line indicates the end of the current review
            if (currentReview.trim().length > 0) {
                reviews.push({
                    reviewText: currentReview.trim(),
                    reviewerName: reviewerName
                });
                currentReview = ''; // Reset the current review for the next one
            }
        } else if (line.split(' ').length > 10) {
            // Concatenate lines that have more than 10 words
            currentReview += (currentReview ? ' ' : '') + line;
        }
    });

    // Check for any remaining content that should be treated as a review
    if (currentReview.trim().length > 0) {
        reviews.push({
            reviewText: currentReview.trim(),
            reviewerName: reviewerName
        });
    }

    // Now handle any text inside a <span> element within the <p> tag
    const spanElements = contentElement.querySelectorAll('span');
    spanElements.forEach(span => {
        const spanText = span.textContent.trim();
        if (spanText.length > 0) {
            reviews.push({
                reviewText: spanText,
                reviewerName: reviewerName
            });
        }
    });

    return reviews;
}








// Function to inject reviews into script.js file
function injectReviewsIntoScriptJs(reviews, folderPath, reviewUrl = 'No review link available') {
    const scriptFilePath = path.join(folderPath, 'script.js');
    const reviewLinks = Array(reviews.length).fill(reviewUrl);

    // Sort reviews based on the length of the review text
    reviews.sort((a, b) => b.reviewText.split(/\s+/).length - a.reviewText.split(/\s+/).length);

    // Initialize variables to store reviews
    let reviewVariables = [];

    // Define the maximum number of reviews to consider
    const maxReviews = Math.min(reviews.length, 4);

    // Iterate over the sorted reviews and assign them to variables
    for (let i = 0; i < maxReviews; i++) {
        const reviewNumber = i + 1;
        const reviewVariable = `review${reviewNumber}`;
        const reviewNameVariable = `reviewName${reviewNumber}`;
        const reviewLinkVariable = `reviewLink${reviewNumber}`;
        const review = reviews[i];

        reviewVariables.push({
            [reviewVariable]: `"${review.reviewText}"`,
            [reviewNameVariable]: `"${review.reviewerName}"`,
            [reviewLinkVariable]: `"${reviewLinks[i]}"`
        });
    }

    // Merge all review variables into a single object
    const mergedReviewVariables = Object.assign({}, ...reviewVariables);

    // Generate the injected code
    const injectedCode = Object.entries(mergedReviewVariables).map(([key, value]) => `var ${key} = ${value};`).join('\n');

    // Append the injected code to the script.js file
    fs.appendFileSync(scriptFilePath, injectedCode, 'utf8');
    console.log('Reviews injected into script.js file.');
}

// Main function to find the folder, read the HTML, extract reviews, and inject them
async function main() {
    const companyName = process.argv[2];
    const tradeSector = process.argv[3];
    const reviewerName = process.argv[4];

    if (!companyName || !tradeSector || !reviewerName) {
        console.error('Please provide company name, trade sector, and reviewer name as arguments.');
        process.exit(1);
    }

    // Find the trade folder
    const tradeFolder = path.join(BASE_DIRECTORY, tradeSector);
    if (!fs.existsSync(tradeFolder)) {
        console.error('Trade sector folder not found.');
        process.exit(1);
    }

    // Find the company folder
    const companyFolder = path.join(tradeFolder, companyName);
    if (!fs.existsSync(companyFolder)) {
        console.error('Company folder not found.');
        process.exit(1);
    }

    // Read the review link from the Excel file
    const reviewUrl = getReviewLinkFromExcel(companyName, tradeSector);
    if (!reviewUrl) {
        console.warn('Review link not found in the Excel file. Continuing without a review link.');
    }

    // Read the contents of reviews.html from the provided path
    if (!fs.existsSync(REVIEWS_HTML_PATH)) {
        console.error('reviews.html file not found at the specified path.');
        process.exit(1);
    }

    const htmlContent = fs.readFileSync(REVIEWS_HTML_PATH, 'utf8');
    const reviews = extractLegitimateReviews(htmlContent, reviewerName);

    // Inject reviews into script.js file
    injectReviewsIntoScriptJs(reviews, companyFolder, reviewUrl);
}

// Run the main function
main().catch(error => {
    console.error('An error occurred:', error);
});
