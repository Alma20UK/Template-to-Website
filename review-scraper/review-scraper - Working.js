const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { JSDOM } = require('jsdom');
const opn = require('opn');
const cheerio = require('cheerio');



// Constants for configuration
const BASE_DIRECTORY = 'C:/Users/44787/Desktop/TheWorkPerk/Templates';
//const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY; // Replace with your Google API key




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



// Function to scrape HTML content from a given URL
async function scrapeHTML(url) {
    const response = await axios.get(url);
    return response.data;
}




// Function to identify the website from the URL or Place ID

function identifyWebsite(urlOrPlaceId) {
    if (urlOrPlaceId.includes('trustatrader.com')) {
        return 'TrustATrader';
    } else if (urlOrPlaceId.includes('mybuilder.com')) {
        return 'MyBuilder';
    } else if (urlOrPlaceId.includes('google.com')) {
        return 'GoogleReviews';
    } else if (urlOrPlaceId.includes('checkatrade')) {
        return 'Checkatrade';
    }   else if (urlOrPlaceId.includes('facebook')) {
        return 'Facebook';
    }   else if (urlOrPlaceId.includes('yell.com')) {
        return 'Yell';
    } else {
        return null;
    }
}





function extractReviewsFromTrustATrader(html) {
    const $ = cheerio.load(html);
    const reviews = [];

    $('.review__heading').each((i, elem) => {
        const reviewerName = $(elem).find('.review__reviewer span[itemprop="author"]').text().trim().split(' ')[0] + ', TrustATrader'; // Extracting the first name and appending "TrustATrader"
        
        // Combine all text nodes in the review body and remove newlines
        const reviewTextNodes = $(elem).parent().find('.review__comments span[itemprop="reviewBody"]').contents().map((i, el) => $(el).text()).get();
        const reviewText = reviewTextNodes.join(' ').replace(/\s+/g, ' ').trim();
        
        reviews.push({ reviewerName, reviewText });
    });

    return reviews;
}




/* 
    EXTRACT REVIEWS FROM YELL.COM
*/

function extractReviewsFromYell(htmlContent) {
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    const contentElement = document.getElementById('content');
    if (!contentElement) {
        console.error('No element with ID "content" found.');
        return [];
    }

    const lines = contentElement.textContent.trim().split('\n').map(line => line.trim()).filter(line => line !== '');

    let reviews = [];
    let currentReview = '';

    lines.forEach(line => {
        if (line.split(' ').length > 10) {
            currentReview += ' ' + line;
        } else if (currentReview) {
            reviews.push({ reviewText: currentReview.trim(), reviewerName: 'Yell.com' });
            currentReview = '';
        }
    });

    if (currentReview) {
        reviews.push({ reviewText: currentReview.trim(), reviewerName: 'Yell.com' });
    }

    return reviews;
}






/*
    MY BUILDER EXTRACTION FROM PASTED CONTENT

*/

 function extractReviewsFromMybuilder(htmlContent) {
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    const contentElement = document.getElementById('content');
    if (!contentElement) {
        console.error('No element with ID "content" found.');
        return [];
    }

    const lines = contentElement.textContent.trim().split('\n').map(line => line.trim()).filter(line => line !== '');

    let reviews = [];
    let currentReview = '';

    lines.forEach(line => {
        if (line.split(' ').length > 10) {
            currentReview += ' ' + line;
        } else if (currentReview) {
            reviews.push({ reviewText: currentReview.trim(), reviewerName: 'MyBuilder' });
            currentReview = '';
        }
    });

    if (currentReview) {
        reviews.push({ reviewText: currentReview.trim(), reviewerName: 'MyBuilder' });
    }

    return reviews;
}








/*

    CHECKATRADE EXTRACTION FROM PASTED CONTENT

*/


function extractReviewsFromCheckatrade(htmlContent) {
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    const contentElement = document.getElementById('content');
    if (!contentElement) {
        console.error('No element with ID "content" found.');
        return [];
    }

    const lines = contentElement.textContent.trim().split('\n').map(line => line.trim()).filter(line => line !== '');

    let reviews = [];
    let currentReview = '';

    lines.forEach(line => {
        if (line.split(' ').length > 10) {
            currentReview += ' ' + line;
        } else if (currentReview) {
            reviews.push({ reviewText: currentReview.trim(), reviewerName: 'Checkatrade' });
            currentReview = '';
        }
    });

    if (currentReview) {
        reviews.push({ reviewText: currentReview.trim(), reviewerName: 'Checkatrade' });
    }

    return reviews;
}










/*
    MY BUILDER EXTRACTION FROM PASTED CONTENT

*/

function extractReviewsFromFacebook(htmlContent) {
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    const contentElement = document.getElementById('content');
    if (!contentElement) {
        console.error('No element with ID "content" found.');
        return [];
    }

    const lines = contentElement.textContent.trim().split('\n').map(line => line.trim()).filter(line => line !== '');

    let reviews = [];
    let currentReview = '';

    lines.forEach(line => {
        if (line.split(' ').length > 10) {
            currentReview += ' ' + line;
        } else if (currentReview) {
            reviews.push({ reviewText: currentReview.trim(), reviewerName: 'Facebook' });
            currentReview = '';
        }
    });

    if (currentReview) {
        reviews.push({ reviewText: currentReview.trim(), reviewerName: 'Facebook' });
    }

    return reviews;
}







/*
    GOOGLE EXTRACTION FROM PASTED CONTENT

*/


function extractReviewsFromGoogle(htmlContent) {
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    const contentElement = document.getElementById('content');
    if (!contentElement) {
        console.error('No element with ID "content" found.');
        return [];
    }

    const lines = contentElement.textContent.trim().split('\n').map(line => line.trim()).filter(line => line !== '');

    let reviews = [];
    let currentReview = '';

    lines.forEach(line => {
        if (line.split(' ').length > 10) {
            currentReview += ' ' + line;
        } else if (currentReview) {
            reviews.push({ reviewText: currentReview.trim(), reviewerName: 'Google' });
            currentReview = '';
        }
    });

    if (currentReview) {
        reviews.push({ reviewText: currentReview.trim(), reviewerName: 'Google' });
    }

    return reviews;
}





// Function to inject reviews into script.js file
function injectReviewsIntoScriptJs(reviews, folderPath, reviewUrl, reviewName) {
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








// Main function to find the folder, scrape HTML, extract reviews, and inject into script.js

async function main() {
    const companyName = process.argv[2];
    const tradeName = process.argv[3];
    const reviewUrlOrPlaceId = process.argv[4];

    if (!companyName || !tradeName || !reviewUrlOrPlaceId) {
        console.error('Please provide company name, trade name, and review URL or Place ID.');
        process.exit(1);
    }

    // Find the trade folder
    const tradeFolder = findFolder(BASE_DIRECTORY, tradeName);

    if (!tradeFolder) {
        console.error('Trade folder not found.');
        process.exit(1);
    }

    // Find the newly created company folder
    const companyFolder = findFolder(tradeFolder, companyName);

    if (!companyFolder) {
        console.error('Company folder not found.');
        process.exit(1);
    }

    const reviewsFilePath = path.join(companyFolder, 'reviews.html');

    try {
        // Determine if input is a URL or Place ID
        const isGoogleUrl = reviewUrlOrPlaceId.includes('google.com') || reviewUrlOrPlaceId.includes('g.co');
        let placeId = reviewUrlOrPlaceId;

        if (isGoogleUrl) {
            placeId = await extractPlaceIdFromUrl(reviewUrlOrPlaceId);
            if (!placeId) {
                console.error('Failed to extract Place ID from the Google Reviews URL.');
                return;
            }
        }

        // Identify the website
        const website = isGoogleUrl ? 'GoogleReviews' : identifyWebsite(reviewUrlOrPlaceId);

        if (!website) {
            console.error('Unable to identify the website from the provided URL or Place ID.');
            return;
        }

        // Extract reviews based on the identified website
        let reviews = [];
        
        const htmlContent = await scrapeHTML(reviewUrlOrPlaceId);

        switch (website) {
            case 'TrustATrader':
                reviews = extractReviewsFromTrustATrader(htmlContent);
                break;
            case 'GoogleReviews':
                reviews = await extractReviewsFromGoogle(placeId);
                break;
            // Add cases for other websites here if needed
            default:
                console.error('Website not supported for review extraction.');
                return;
        }

        // Inject reviews into script.js file
        injectReviewsIntoScriptJs(reviews, companyFolder, reviewUrlOrPlaceId, website);

    } catch (error) {
        console.error('Error processing the reviews:', error);
    }
}

// Run the main function
main().catch(error => {
    console.error('An error occurred:', error);
});





/*
    FUNCTIONALITY FOR PASTING IN REVIEWS IF THEY CAN'T BE SCRAPED
*/

if (process.argv[4] === 'checkatrade') {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Paste Reviews</title>
    <script src="review-scraper.js" defer></script>
</head>
<body>
    <p id="content">









    
    </p>
</body>
</html>`;

    const htmlFilePath = path.join(__dirname, 'paste-checkatrade-reviews.html');

    // Create and write the HTML content to the file
    fs.writeFile(htmlFilePath, htmlContent, (err) => {
        if (err) {
            console.error('Error creating HTML file:', err);
            return;
        }

        // Open the HTML file in Visual Studio Code
        opn(htmlFilePath, { app: 'code' }).then(() => {
            console.log('Opening paste-reviews.html in Visual Studio Code...');

            // Wait for 15 seconds to allow pasting the review content
            setTimeout(() => {
                // Read the HTML file again after the delay
                fs.readFile(htmlFilePath, 'utf8', (err, htmlContent) => {
                    if (err) {
                        console.error('Error reading HTML file:', err);
                        return;
                    }

                    // Extract reviews from the pasted content
                    const extractedReviews = extractReviewsFromCheckatrade(htmlContent);
                    console.log('Extracted Reviews:', extractedReviews);

                    // Inject the extracted reviews into script.js file
                    const companyName = process.argv[2];
                    const tradeName = process.argv[3];
                    const tradeFolder = findFolder(BASE_DIRECTORY, tradeName);
                    const companyFolder = findFolder(tradeFolder, companyName);

                    if (companyFolder) {
                        injectReviewsIntoScriptJs(extractedReviews, companyFolder, 'https://www.checkatrade.com', 'Checkatrade');
                    } else {
                        console.error('Company folder not found.');
                    }
                });
            }, 15000); // 15-second delay
        });
    });







}else if (process.argv[4] === 'facebook') {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Paste Facebook Reviews</title>
    <script src="review-scraper.js" defer></script>
</head>
<body>
    <p id="content">









    </p>
</body>
</html>`;

    const htmlFilePath = path.join(__dirname, 'paste-facebook-reviews.html');

    // Create and write the HTML content to the file
    fs.writeFile(htmlFilePath, htmlContent, (err) => {
        if (err) {
            console.error('Error creating HTML file:', err);
            return;
        }

        // Open the HTML file in Visual Studio Code
        opn(htmlFilePath, { app: 'code' }).then(() => {
            console.log('Opening paste-facebook-reviews.html in Visual Studio Code...');

            // Wait for 15 seconds to allow pasting the review content
            setTimeout(() => {
                // Read the HTML file again after the delay
                fs.readFile(htmlFilePath, 'utf8', (err, htmlContent) => {
                    if (err) {
                        console.error('Error reading HTML file:', err);
                        return;
                    }

                    // Extract reviews from the pasted content
                    const extractedReviews = extractReviewsFromFacebook(htmlContent);
                    console.log('Extracted Reviews:', extractedReviews);

                    // Inject the extracted reviews into script.js file
                    const companyName = process.argv[2];
                    const tradeName = process.argv[3];
                    const tradeFolder = findFolder(BASE_DIRECTORY, tradeName);
                    const companyFolder = findFolder(tradeFolder, companyName);

                    if (companyFolder) {
                        injectReviewsIntoScriptJs(extractedReviews, companyFolder, 'https://www.facebook.com', 'Facebook');
                    } else {
                        console.error('Company folder not found.');
                    }
                });
            }, 15000); // 15-second delay
        });
    });
}







 else if (process.argv[4] === 'yell') {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Paste Facebook Reviews</title>
    <script src="review-scraper.js" defer></script>
</head>
<body>
    <p id="content">









    </p>
</body>
</html>`;

    const htmlFilePath = path.join(__dirname, 'paste-yell-reviews.html');

    // Create and write the HTML content to the file
    fs.writeFile(htmlFilePath, htmlContent, (err) => {
        if (err) {
            console.error('Error creating HTML file:', err);
            return;
        }

        // Open the HTML file in Visual Studio Code
        opn(htmlFilePath, { app: 'code' }).then(() => {
            console.log('Opening paste-yell-reviews.html in Visual Studio Code...');

            // Wait for 15 seconds to allow pasting the review content
            setTimeout(() => {
                // Read the HTML file again after the delay
                fs.readFile(htmlFilePath, 'utf8', (err, htmlContent) => {
                    if (err) {
                        console.error('Error reading HTML file:', err);
                        return;
                    }

                    // Extract reviews from the pasted content
                    const extractedReviews = extractReviewsFromYell(htmlContent);
                    console.log('Extracted Reviews:', extractedReviews);

                    // Inject the extracted reviews into script.js file
                    const companyName = process.argv[2];
                    const tradeName = process.argv[3];
                    const tradeFolder = findFolder(BASE_DIRECTORY, tradeName);
                    const companyFolder = findFolder(tradeFolder, companyName);

                    if (companyFolder) {
                        injectReviewsIntoScriptJs(extractedReviews, companyFolder, 'https://www.yell.com', 'Yell.com');
                    } else {
                        console.error('Company folder not found.');
                    }
                });
            }, 15000); // 15-second delay
        });
    });
} else if (process.argv[4] === 'mybuilder') {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Paste Facebook Reviews</title>
    <script src="review-scraper.js" defer></script>
</head>
<body>
    <p id="content">









    </p>
</body>
</html>`;

    const htmlFilePath = path.join(__dirname, 'paste-mybuilder-reviews.html');

    // Create and write the HTML content to the file
    fs.writeFile(htmlFilePath, htmlContent, (err) => {
        if (err) {
            console.error('Error creating HTML file:', err);
            return;
        }

        // Open the HTML file in Visual Studio Code
        opn(htmlFilePath, { app: 'code' }).then(() => {
            console.log('Opening paste-mybuilder-reviews.html in Visual Studio Code...');

            // Wait for 15 seconds to allow pasting the review content
            setTimeout(() => {
                // Read the HTML file again after the delay
                fs.readFile(htmlFilePath, 'utf8', (err, htmlContent) => {
                    if (err) {
                        console.error('Error reading HTML file:', err);
                        return;
                    }

                    // Extract reviews from the pasted content
                    const extractedReviews = extractReviewsFromMybuilder(htmlContent);
                    console.log('Extracted Reviews:', extractedReviews);

                    // Inject the extracted reviews into script.js file
                    const companyName = process.argv[2];
                    const tradeName = process.argv[3];
                    const tradeFolder = findFolder(BASE_DIRECTORY, tradeName);
                    const companyFolder = findFolder(tradeFolder, companyName);

                    if (companyFolder) {
                        injectReviewsIntoScriptJs(extractedReviews, companyFolder, 'https://www.mybuilder.com', 'My Builder');
                    } else {
                        console.error('Company folder not found.');
                    }
                });
            }, 15000); // 15-second delay
        });
    });
} else if (process.argv[4] === 'google') {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Paste Google Reviews</title>
    <script src="review-scraper.js" defer></script>
</head>
<body>
    <p id="content">









    </p>
</body>
</html>`;

    const htmlFilePath = path.join(__dirname, 'paste-google-reviews.html');

    // Create and write the HTML content to the file
    fs.writeFile(htmlFilePath, htmlContent, (err) => {
        if (err) {
            console.error('Error creating HTML file:', err);
            return;
        }

        // Open the HTML file in Visual Studio Code
        opn(htmlFilePath, { app: 'code' }).then(() => {
            console.log('Opening paste-google-reviews.html in Visual Studio Code...');

            // Wait for 15 seconds to allow pasting the review content
            setTimeout(() => {
                // Read the HTML file again after the delay
                fs.readFile(htmlFilePath, 'utf8', (err, htmlContent) => {
                    if (err) {
                        console.error('Error reading HTML file:', err);
                        return;
                    }

                    // Extract reviews from the pasted content
                    const extractedReviews = extractReviewsFromGoogle(htmlContent);
                    console.log('Extracted Reviews:', extractedReviews);

                    // Inject the extracted reviews into script.js file
                    const companyName = process.argv[2];
                    const tradeName = process.argv[3];
                    const tradeFolder = findFolder(BASE_DIRECTORY, tradeName);
                    const companyFolder = findFolder(tradeFolder, companyName);

                    if (companyFolder) {
                        injectReviewsIntoScriptJs(extractedReviews, companyFolder, 'https://www.google.com', 'Google');
                    } else {
                        console.error('Company folder not found.');
                    }
                });
            }, 15000); // 15-second delay
        });
    });
}

