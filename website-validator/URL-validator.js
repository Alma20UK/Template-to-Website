const xlsx = require('xlsx');
const puppeteer = require('puppeteer');
const path = require('path');

// Path to the Excel file
const filePath = path.join('C:', 'Users', '44787', 'Desktop', 'TheWorkPerk', 'Templates', 'Automate', 'yell-puppeteer', 'removals-unfiltered.xlsx');

// Read the Excel file
const workbook = xlsx.readFile(filePath);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Keywords/Phrases to identify non-functional sites
const invalidKeywords = [
  'coming soon', 'under construction', 'page not found', '404', '403', 'error', 'not available',
  'This site can\'t be reached', 'Looks like this domain', 'Related searches', 'This page isn\'t working'
];

// Function to check if a URL contains specific keywords like 'yell', 'facebook', etc.
const containsYell = (url) => {
  try {
    const parsedUrl = new URL(url);
    const keywords = ['facebook', 'instagram', 'checkatrade', 'mybuilder', 'trustatrader'];
    return keywords.some(keyword => parsedUrl.href.includes(keyword));
  } catch (error) {
    return false;
  }
};

// Function to check if a URL is a legitimate website (which we want to delete)
const isLegitimateWebsite = async (url, page) => {
  if (containsYell(url)) {
    return false; // If it contains keywords like 'facebook', consider it invalid and do not delete it.
  }

  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });
    const html = await page.content();

    // Extract the page text
    const text = await page.evaluate(() => document.body.innerText.toLowerCase());

    // Check for invalid keywords in the text
    if (invalidKeywords.some(keyword => text.includes(keyword))) {
      return false; // If invalid keywords are found, consider it invalid and do not delete it.
    }

    // Check if the number of HTML elements exceeds 30
    const totalElements = await page.evaluate(() => document.querySelectorAll('*').length > 30);

    // Check for essential tags (e.g., <meta>, <title>, <nav>, <header>, <footer>)
    const hasEssentialTags = await page.evaluate(() => {
      return document.querySelector('meta') || document.querySelector('title') || document.querySelector('nav') || document.querySelector('header') || document.querySelector('footer');
    });

    // Check for structured data (e.g., JSON-LD, OpenGraph tags)
    const hasStructuredData = await page.evaluate(() => {
      return document.querySelector('script[type="application/ld+json"]') || document.querySelector('meta[property^="og:"]');
    });

    // If any of these conditions are met, it is a legitimate website and should be deleted
    return totalElements || hasEssentialTags || hasStructuredData;

  } catch (error) {
    console.log(`Error loading URL ${url}: ${error.message}`);
    return false; // If an error occurs (e.g., site is down), consider it invalid and do not delete it.
  }
};

// Function to save progress
const saveProgress = (workbook, worksheet, remainingData, filePath, range) => {
  const newWorksheet = {};
  for (let rowNum = 0; rowNum < remainingData.length; rowNum++) {
    const row = remainingData[rowNum];
    for (let colNum = range.s.c; colNum <= range.e.c; colNum++) {
      const cell = row[colNum];
      if (cell) {
        const cellAddress = xlsx.utils.encode_cell({ r: rowNum, c: colNum });
        newWorksheet[cellAddress] = cell;
      }
    }
  }

  newWorksheet['!ref'] = xlsx.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: remainingData.length - 1, c: range.e.c } });
  workbook.Sheets[sheetName] = newWorksheet;
  xlsx.writeFile(workbook, filePath);
  console.log('Progress saved successfully.');
};

// Main function to validate URLs and update the Excel file
const validateURLs = async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  const range = xlsx.utils.decode_range(worksheet['!ref']);
  const remainingData = [];
  let deleteCount = 0;

  for (let rowNum = range.s.r; rowNum <= range.e.r; rowNum++) {
    const address = `L${rowNum + 1}`;
    const cell = worksheet[address];
    if (rowNum === 0 || (cell && !(await isLegitimateWebsite(cell.v, page)))) {
      const row = [];
      for (let colNum = range.s.c; colNum <= range.e.c; colNum++) {
        const cellAddress = xlsx.utils.encode_cell({ r: rowNum, c: colNum });
        row.push(worksheet[cellAddress]);
      }
      remainingData.push(row);
    } else {
      console.log(`Deleting row with legitimate URL: ${cell ? cell.v : 'N/A'}`);
      deleteCount++;

      // Save progress every 50 deletions
      if (deleteCount % 10 === 0) {
        saveProgress(workbook, worksheet, remainingData, filePath, range);
      }
    }
  }

  await browser.close();

  // Final save at the end of processing
  saveProgress(workbook, worksheet, remainingData, filePath, range);
  console.log('Excel file updated successfully.');
};

// Run the validation
validateURLs().catch(console.error);



