# UAE Cars Data Scraper

A Node.js scraper for extracting car information from DubiCars website, including prices, specifications, and images for all makes and models.

## Features

- Scrapes all car makes available on DubiCars
- Extracts detailed specifications for each model
- Captures pricing information
- Saves images for each car model
- Organizes data by manufacturer in separate JSON files
- Test mode for quick validation
- Full mode for complete data extraction

## Installation

```bash
npm install
```

## Usage

### Test Mode (3 makes, 2 models each)
```bash
npm run test
```

### Full Scrape (All makes and models)
```bash
npm start
```

### View Summary of Scraped Data
```bash
npm run summary
```

This generates a summary report showing:
- Total manufacturers scraped
- Number of models scraped per manufacturer
- Available models vs scraped models
- Average price per manufacturer
- Most common specifications captured
- Data directory location

## Output

Data is saved in the `scraped-data/` directory, with one JSON file per manufacturer.

### File Structure

Each JSON file contains:
```json
{
  "make": "Toyota",
  "makeValue": "toyota",
  "totalModels": 112,
  "scrapedModels": 2,
  "models": [
    {
      "make": "Toyota",
      "makeValue": "toyota",
      "model": "Toyota Land Cruiser",
      "modelValue": "land-cruiser",
      "url": "https://www.dubicars.com/new-cars/toyota/land-cruiser",
      "specifications": {
        "Body Type": "SUV/Crossover",
        "Transmission": "Automatic",
        "Fuel Type": "Petrol & Hybrid",
        "Horsepower": "271 BHP - 457 BHP",
        "Torque": "385 Nm - 790 Nm",
        "Engine capacity": "3.5 L - 4 L",
        "Seating capacity": "7 seater",
        ...
      },
      "price": "AED 239,900",
      "priceRange": "AED 239,900 - AED 330,750",
      "description": "Toyota Land Cruiser price in UAE starts from AED 239,900...",
      "images": [
        "https://www.dubicars.com/images/..."
      ]
    }
  ]
}
```

## Data Fields

### Make Level
- `make`: Manufacturer name
- `makeValue`: URL-friendly manufacturer identifier
- `totalModels`: Total number of models found
- `scrapedModels`: Number of models scraped

### Model Level
- `make` / `makeValue`: Manufacturer information
- `model` / `modelValue`: Model information
- `url`: Direct link to model page
- `specifications`: Object containing technical specs
- `price`: Starting price
- `priceRange`: Full price range if available
- `description`: Model description
- `images`: Array of image URLs

## Specifications Captured

The scraper attempts to capture:
- Body Type
- Transmission
- Fuel Type
- Horsepower
- Torque
- Engine capacity
- Mileage
- Fuel Tank Capacity
- Cylinders
- Dimensions (Length, Width, Height)
- Seating capacity
- Boot Space
- Acceleration (0-100 KM/H)
- Top Speed
- Drive Type

## Notes

- The scraper uses headless Chrome via Puppeteer
- Includes delays between requests to be respectful to the server
- Test mode scrapes first 3 makes with 2 models each for quick validation
- Full scrape can take a while depending on the number of makes/models
- Invalid navigation links are filtered out automatically

## Requirements

- Node.js 14+
- Puppeteer 24+

## Example Output Files

After running the scraper, you'll find files like:
```
scraped-data/
  ├── toyota.json
  ├── nissan.json
  ├── kia.json
  ├── bmw.json
  └── ...
```

## Summary Report Example

Running `npm run summary` will display:

```
=== UAE CARS SCRAPER SUMMARY ===

Total manufacturers scraped: 3

Manufacturers (sorted by models scraped):

┌───────────────────────┬───────────┬───────────┬──────────────────┐
│ Make                  │  Scraped  │ Available │  Avg Price       │
├───────────────────────┼───────────┼───────────┼──────────────────┤
│ Toyota                │       2 │     112 │ AED 219,900      │
│ Nissan                │       2 │      60 │ AED 159,900      │
│ Kia                   │       2 │      45 │ AED 112,823      │
└───────────────────────┴───────────┴───────────┴──────────────────┘

Total models scraped: 6

Most common specifications captured:

 1. Transmission                   (6 times)
 2. Body Type                      (6 times)
 3. Fuel Type                      (6 times)
 4. Horsepower                     (6 times)
 5. Engine capacity                (6 times)
```

## Troubleshooting

If the scraper fails:
1. Check your internet connection
2. Verify the website structure hasn't changed
3. Try test mode first to validate
4. Check console output for specific errors
