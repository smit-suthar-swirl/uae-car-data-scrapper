const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

class DubaiCarsScraper {
  constructor(testMode = false) {
    this.baseUrl = 'https://www.dubicars.com/new-cars';
    this.browser = null;
    this.page = null;
    this.testMode = testMode;
    this.dataDir = path.join(__dirname, 'scraped-data');

    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir);
    }
  }

  async init() {
    console.log('Initializing browser...');
    this.browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1920, height: 1080 });

    await this.page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  }

  async getMakes() {
    console.log('Fetching all makes...');
    await this.page.goto(this.baseUrl, { waitUntil: 'domcontentloaded' });
    await new Promise(resolve => setTimeout(resolve, 5000));

    const pageTitle = await this.page.title();
    console.log(`Page loaded: ${pageTitle}`);

    try {
      const makes = await this.page.evaluate(() => {
        const makeSelectors = [
          'select[name*="make" i]',
          'select[id*="make" i]',
          '[data-testid*="make"]',
          '[class*="make"]'
        ];

        for (const selector of makeSelectors) {
          const select = document.querySelector(selector);
          if (select && select.tagName === 'SELECT') {
            const options = Array.from(select.options);
            return options
              .filter(opt => opt.value && opt.value !== '' && opt.text && opt.text !== 'Select make')
              .map(opt => ({
                name: opt.text.trim(),
                value: opt.value.trim()
              }));
          }
        }

        const buttons = Array.from(document.querySelectorAll('button, div[role="button"]'));
        const makeButton = buttons.find(btn => btn.textContent.includes('Make') || btn.textContent.includes('Select make'));

        if (makeButton) {
          makeButton.click();

          setTimeout(() => {
            const dropdownItems = Array.from(document.querySelectorAll('[role="option"], li, .dropdown-item'));
            return dropdownItems
              .filter(item => item.textContent && item.textContent.trim().length > 0)
              .map(item => ({
                name: item.textContent.trim(),
                value: item.getAttribute('data-value') || item.textContent.trim().toLowerCase().replace(/\s+/g, '-')
              }));
          }, 500);
        }

        return [];
      });

      if (makes.length > 0) {
        console.log(`Found ${makes.length} makes`);
        return makes;
      }
    } catch (error) {
      console.log('Standard method failed, trying alternative approach...');
    }

    const makesFromLinks = await this.page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a[href*="/new-cars/"]'));
      const makesSet = new Set();
      const makesArray = [];

      const invalidMakes = [
        'compare', 'reviews', 'comparison', 'news', 'video',
        'search', 'filter', 'sort', 'view', 'all', 'popular',
        'featured', 'trending', 'latest', 'new', 'used', 'certified'
      ];

      links.forEach(link => {
        const href = link.getAttribute('href');
        const match = href.match(/\/new-cars\/([^\/\?#]+)$/);
        if (match && match[1]) {
          const makeValue = match[1];
          if (!makesSet.has(makeValue) && !invalidMakes.includes(makeValue)) {
            makesSet.add(makeValue);
            const text = link.textContent.trim() || makeValue;
            if (text.length > 1 && text.length < 30) {
              makesArray.push({
                name: text,
                value: makeValue
              });
            }
          }
        }
      });

      return makesArray;
    });

    console.log(`Found ${makesFromLinks.length} makes from links`);
    return makesFromLinks;
  }

  async getModelsForMake(make) {
    console.log(`Fetching models for ${make.name}...`);
    const makeUrl = `${this.baseUrl}/${make.value}`;

    try {
      await this.page.goto(makeUrl, { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise(resolve => setTimeout(resolve, 2000));

      const models = await this.page.evaluate((makeValue) => {
        const links = Array.from(document.querySelectorAll('a[href]'));
        const modelsSet = new Set();
        const modelsArray = [];

        const invalidModels = [
          'compare', 'reviews', 'comparison', 'news', 'video',
          'search', 'all', 'view'
        ];

        links.forEach(link => {
          const href = link.getAttribute('href');
          const regex = new RegExp(`\\/new-cars\\/${makeValue}\\/([^\\/\\?#]+)$`);
          const match = href.match(regex);
          if (match && match[1]) {
            const modelValue = match[1];
            if (!modelsSet.has(modelValue) && !invalidModels.includes(modelValue)) {
              modelsSet.add(modelValue);
              const text = link.textContent.trim();
              const modelName = text || modelValue.replace(/-/g, ' ');
              if (modelName.length > 0 && modelName.length < 50) {
                modelsArray.push({
                  name: modelName,
                  value: modelValue
                });
              }
            }
          }
        });

        return modelsArray;
      }, make.value);

      console.log(`  Found ${models.length} models for ${make.name}`);
      return models;
    } catch (error) {
      console.error(`  Error fetching models for ${make.name}:`, error.message);
      return [];
    }
  }

  async scrapeModelDetails(make, model) {
    console.log(`  Scraping details for ${make.name} ${model.name}...`);
    const modelUrl = `${this.baseUrl}/${make.value}/${model.value}`;

    try {
      await this.page.goto(modelUrl, { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise(resolve => setTimeout(resolve, 2000));

      const details = await this.page.evaluate(() => {
        const data = {
          specifications: {},
          price: null,
          priceRange: null,
          description: null,
          images: []
        };

        const cleanText = (text) => {
          return text.replace(/\s+/g, ' ').replace(/:/g, '').trim();
        };

        const isValidSpec = (key, value) => {
          if (!key || !value) return false;
          if (key.length > 100 || value.length > 200) return false;
          if (key.toLowerCase().includes('view all') || key.toLowerCase().includes('read more')) return false;
          if (value.toLowerCase().includes('view all') || value.toLowerCase().includes('read more')) return false;
          return true;
        };

        const specSections = document.querySelectorAll('[class*="specification" i], [class*="spec" i], [id*="specification" i]');
        specSections.forEach(section => {
          const items = section.querySelectorAll('div[class*="item"], li, tr');
          items.forEach(item => {
            const children = Array.from(item.children);
            if (children.length === 2) {
              const key = cleanText(children[0].textContent);
              const value = cleanText(children[1].textContent);
              if (isValidSpec(key, value)) {
                data.specifications[key] = value;
              }
            }
          });
        });

        const specItems = document.querySelectorAll('[data-testid*="spec"], .spec-item, .specification-item');
        specItems.forEach(item => {
          const label = item.querySelector('[class*="label"], [class*="key"], strong, dt');
          const value = item.querySelector('[class*="value"], dd, span:last-child');
          if (label && value) {
            const key = cleanText(label.textContent);
            const val = cleanText(value.textContent);
            if (isValidSpec(key, val)) {
              data.specifications[key] = val;
            }
          }
        });

        const allText = document.body.innerText;
        const priceMatches = allText.match(/AED\s*([\d,]+)\s*-?\s*([\d,]+)?/gi);
        if (priceMatches && priceMatches.length > 0) {
          data.price = priceMatches[0].trim();
          if (priceMatches.length > 1) {
            data.priceRange = `${priceMatches[0].trim()} - ${priceMatches[priceMatches.length - 1].trim()}`;
          }
        }

        const priceElements = document.querySelectorAll('[class*="price" i], [id*="price" i]');
        priceElements.forEach(el => {
          const text = el.textContent.trim();
          if (text.includes('AED') && !data.price) {
            data.price = text;
          }
        });

        const descElements = document.querySelectorAll('p, [class*="description"]');
        for (const el of descElements) {
          const text = el.textContent.trim();
          if (text.length > 100 && text.length < 500) {
            data.description = text;
            break;
          }
        }

        const commonSpecs = [
          'Battery size', 'Horsepower', 'Transmission', 'Fuel type', 'Fuel Type',
          'Battery Range', 'Seating capacity', 'Engine', 'Torque',
          'Top speed', 'Acceleration', 'Drive type', 'Fuel economy',
          'Engine capacity', 'Body Type', 'Cylinders', 'Length', 'Width',
          'Height', 'Boot Space', 'Drive Type'
        ];

        commonSpecs.forEach(specName => {
          if (!data.specifications[specName]) {
            const regex = new RegExp(specName + '\\s*:?\\s*([^\\n]{3,100})', 'i');
            const match = allText.match(regex);
            if (match && match[1]) {
              const value = cleanText(match[1]);
              if (value.length > 0 && value.length < 100) {
                data.specifications[specName] = value;
              }
            }
          }
        });

        Object.keys(data.specifications).forEach(key => {
          const value = data.specifications[key];
          if (!value || value.length < 2 || value.length > 200) {
            delete data.specifications[key];
          }
        });

        const images = Array.from(document.querySelectorAll('img[src*="car"], img[alt*="car"]'))
          .slice(0, 3)
          .map(img => img.src)
          .filter(src => src && !src.includes('logo'));
        data.images = images;

        return data;
      });

      return {
        make: make.name,
        makeValue: make.value,
        model: model.name,
        modelValue: model.value,
        url: modelUrl,
        ...details
      };
    } catch (error) {
      console.error(`    Error scraping ${make.name} ${model.name}:`, error.message);
      return {
        make: make.name,
        makeValue: make.value,
        model: model.name,
        modelValue: model.value,
        url: modelUrl,
        error: error.message
      };
    }
  }

  async scrapeAll() {
    try {
      await this.init();

      const makes = await this.getMakes();

      if (makes.length === 0) {
        console.error('No makes found! Please check the website structure.');
        return;
      }

      const makesToScrape = this.testMode ? makes.slice(0, 3) : makes;
      console.log(`\nScraping ${makesToScrape.length} makes${this.testMode ? ' (TEST MODE)' : ''}...\n`);

      for (let i = 0; i < makesToScrape.length; i++) {
        const make = makesToScrape[i];
        console.log(`\n[${i + 1}/${makesToScrape.length}] Processing ${make.name}...`);

        const models = await this.getModelsForMake(make);

        if (models.length === 0) {
          console.log(`  No models found for ${make.name}, skipping...`);
          continue;
        }

        const modelsToScrape = this.testMode ? models.slice(0, 2) : models;
        const makeData = {
          make: make.name,
          makeValue: make.value,
          totalModels: models.length,
          scrapedModels: modelsToScrape.length,
          models: []
        };

        for (let j = 0; j < modelsToScrape.length; j++) {
          const model = modelsToScrape[j];
          console.log(`    [${j + 1}/${modelsToScrape.length}] ${model.name}...`);

          const modelData = await this.scrapeModelDetails(make, model);
          makeData.models.push(modelData);

          await new Promise(resolve => setTimeout(resolve, 1000));
        }

        const filename = `${make.value}.json`;
        const filepath = path.join(this.dataDir, filename);
        fs.writeFileSync(filepath, JSON.stringify(makeData, null, 2));
        console.log(`  ✓ Saved ${make.name} data to ${filename}`);
      }

      console.log('\n✓ Scraping completed!');
      console.log(`Data saved in: ${this.dataDir}`);

    } catch (error) {
      console.error('Error during scraping:', error);
    } finally {
      if (this.browser) {
        await this.browser.close();
      }
    }
  }
}

const testMode = process.argv.includes('--test');
const scraper = new DubaiCarsScraper(testMode);
scraper.scrapeAll();
