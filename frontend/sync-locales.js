const fs = require('fs');
const path = require('path');

const localesDir = path.join(__dirname, 'locales');
const enPath = path.join(localesDir, 'en.json');
const enData = JSON.parse(fs.readFileSync(enPath, 'utf8'));

// Helper to flatten objects
function flattenObj(obj, prefix = '') {
    let result = {};
    for (const key in obj) {
        const value = obj[key];
        const newKey = prefix ? `${prefix}.${key}` : key;
        if (typeof value === 'object' && value !== null) {
            Object.assign(result, flattenObj(value, newKey));
        } else {
            result[newKey] = value;
        }
    }
    return result;
}

const enFlat = flattenObj(enData);
const enKeys = Object.keys(enFlat);

// SYNC KEYS
const locales = ['ru', 'fa', 'pt'];
locales.forEach(loc => {
    const locPath = path.join(localesDir, `${loc}.json`);
    const locData = JSON.parse(fs.readFileSync(locPath, 'utf8'));
    
    let changed = false;

    function syncObj(source, target) {
        for (const key in source) {
            if (typeof source[key] === 'object' && source[key] !== null) {
                if (typeof target[key] !== 'object' || target[key] === null) {
                    target[key] = {};
                    changed = true;
                }
                syncObj(source[key], target[key]);
            } else {
                if (!(key in target)) {
                    target[key] = source[key];
                    changed = true;
                }
            }
        }
    }

    syncObj(enData, locData);
    if (changed) {
        fs.writeFileSync(locPath, JSON.stringify(locData, null, 2) + '\n', 'utf8');
        console.log(`Updated ${loc}.json with missing keys.`);
    }
});

// FIND UNUSED KEYS
function getAllFiles(dirPath, arrayOfFiles) {
  const files = fs.readdirSync(dirPath)

  arrayOfFiles = arrayOfFiles || []

  files.forEach(function(file) {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (!['node_modules', '.next', 'locales'].includes(file)) {
        arrayOfFiles = getAllFiles(fullPath, arrayOfFiles)
      }
    } else {
      if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.jsx')) {
        arrayOfFiles.push(fullPath)
      }
    }
  })

  return arrayOfFiles
}

const allFiles = getAllFiles(__dirname);
let allContent = '';
allFiles.forEach(file => {
    allContent += fs.readFileSync(file, 'utf8') + '\n';
});

const unusedKeys = [];
const usedPrefixes = new Set();

// Find uses like t(`prefix.${var}`)
const prefixRegex = /t\(\s*[`'"]([a-zA-Z0-9_.]+)\.\$\{/g;
let match;
while ((match = prefixRegex.exec(allContent)) !== null) {
    usedPrefixes.add(match[1]);
}

enKeys.forEach(key => {
    // exact match
    if (allContent.includes(`"${key}"`) || allContent.includes(`'${key}'`) || allContent.includes(`\`${key}\``)) {
        return;
    }
    
    // check if it falls under a dynamic prefix
    // e.g. "landing.features.1.title" -> check if "landing.features" is in usedPrefixes
    const parts = key.split('.');
    let isDynamic = false;
    for (let i = 1; i <= parts.length; i++) {
        const prefix = parts.slice(0, i).join('.');
        if (usedPrefixes.has(prefix) || allContent.includes(`\`${prefix}.`)) {
            isDynamic = true;
            break;
        }
    }
    
    // Also typical code might be like  benefits.map(b => t(`landing.benefits.${b.key}`))
    
    if (!isDynamic) {
        unusedKeys.push(key);
    }
});

console.log('Potentially unused keys:');
unusedKeys.forEach(k => console.log(k));
