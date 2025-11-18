const axios = require('axios');

const IONOS_API_KEY = process.env.IONOS_API_KEY;
if (!IONOS_API_KEY) {
    throw new Error('Missing IONOS_API_KEY environment variable.');
}
const BASE_URL = 'https://api.hosting.ionos.com/dns/v1';

const DOMAIN_NAME = 'workperkweb.com';

//const ZONE_ID = '61b540b4-bb8f-11ee-8d36-0a58644409b4';


// Function to create a subdomain
async function createSubdomain(subdomain) {

    const subdomainRecord = 
    [
        {
          "name": subdomain,
          "type": "A",
          "content": "217.160.0.115",
          "ttl": 3600,
          "prio": 0,
          "disabled": false
        }
      ]

    try {
        const recordUrl = `${BASE_URL}/zones/${DOMAIN_NAME}/records`;
        console.log('Sending request to create subdomain:', subdomainRecord);

        const addRecordResponse = await axios.post(recordUrl, subdomainRecord, {
            headers: {
                'X-API-Key': IONOS_API_KEY,
                'Content-Type': 'application/json'
            }
        });

        console.log('Subdomain created:', addRecordResponse.data);
    } catch (error) {
        if (error.response) {
            console.error('Error response data:', error.response.data);
            console.error('Error response status:', error.response.status);
            console.error('Error response headers:', error.response.headers);
        } else if (error.request) {
            console.error('Error request:', error.request);
        } else {
            console.error('Error message:', error.message);
        }
    }
}

// Get command line arguments
const subdomain = process.argv[2];

if (!subdomain) {
    console.error('Please provide the subdomain as command line arguments.');
    console.error('Usage: node create-subdomain.js example.com subdomain');
    process.exit(1);
}


// Create the subdomain
createSubdomain(subdomain);   
