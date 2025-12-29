const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'scraped-data');

function generateSummary() {
  console.log('\n=== UAE CARS SCRAPER SUMMARY ===\n');

  if (!fs.existsSync(dataDir)) {
    console.log('No data directory found. Please run the scraper first.');
    return;
  }

  const files = fs.readdirSync(dataDir).filter(f => f.endsWith('.json'));

  if (files.length === 0) {
    console.log('No data files found. Please run the scraper first.');
    return;
  }

  console.log(`Total manufacturers scraped: ${files.length}\n`);

  let totalModels = 0;
  const summary = [];

  files.forEach(file => {
    const filePath = path.join(dataDir, file);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    totalModels += data.models.length;

    summary.push({
      make: data.make,
      modelsScraped: data.models.length,
      totalModelsAvailable: data.totalModels,
      averagePrice: calculateAveragePrice(data.models),
      file: file
    });
  });

  summary.sort((a, b) => b.modelsScraped - a.modelsScraped);

  console.log('Manufacturers (sorted by models scraped):\n');
  console.log('┌───────────────────────┬───────────┬───────────┬──────────────────┐');
  console.log('│ Make                  │  Scraped  │ Available │  Avg Price       │');
  console.log('├───────────────────────┼───────────┼───────────┼──────────────────┤');

  summary.forEach(item => {
    const make = item.make.padEnd(21);
    const scraped = String(item.modelsScraped).padStart(7);
    const available = String(item.totalModelsAvailable).padStart(7);
    const price = item.averagePrice.padEnd(16);
    console.log(`│ ${make} │ ${scraped} │ ${available} │ ${price} │`);
  });

  console.log('└───────────────────────┴───────────┴───────────┴──────────────────┘');

  console.log(`\nTotal models scraped: ${totalModels}`);
  console.log(`Data directory: ${dataDir}\n`);

  const specsCount = {};
  files.forEach(file => {
    const filePath = path.join(dataDir, file);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    data.models.forEach(model => {
      Object.keys(model.specifications).forEach(spec => {
        specsCount[spec] = (specsCount[spec] || 0) + 1;
      });
    });
  });

  const topSpecs = Object.entries(specsCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  console.log('\nMost common specifications captured:\n');
  topSpecs.forEach(([spec, count], index) => {
    console.log(`${String(index + 1).padStart(2)}. ${spec.padEnd(30)} (${count} times)`);
  });

  console.log('\n');
}

function calculateAveragePrice(models) {
  const prices = models
    .map(m => m.price)
    .filter(p => p)
    .map(p => {
      const match = p.match(/AED\s*([\d,]+)/);
      return match ? parseInt(match[1].replace(/,/g, '')) : null;
    })
    .filter(p => p);

  if (prices.length === 0) return 'N/A';

  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  return `AED ${Math.round(avg).toLocaleString()}`;
}

generateSummary();
