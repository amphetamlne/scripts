const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
// These fragments share the userscript scope. Order preserves the original initialization.
const fragments = [
    'bootstrap.js',
    'recommendation-model.js',
    'recommendation-cockpit.js',
    'javdb-context.js',
    'javdb-card-media.js',
    'javdb-metadata.js',
    'javdb-discovery.js',
    'legacy.js',
];
const output = path.join(root, 'laosiji-new.js');
const compiled = Buffer.concat(fragments.flatMap((name, index) => {
    const fragment = fs.readFileSync(path.join(root, 'src', 'laosiji', name));
    return index === fragments.length - 1 ? [fragment] : [fragment, Buffer.from('\n')];
}));
const source = compiled.toString('utf8');
const versions = [...source.matchAll(/^\/\/ @version\s+(\d+\.\d+\.\d+)\s*$/gm)];
const internal = source.match(/\bconst vs="(\d+\.\d+\.\d+)",/);
if (versions.length !== 1 || versions[0][1] !== internal?.[1]) {
    throw new Error('Metadata version and internal version must match');
}
new vm.Script(source, { filename: 'laosiji-new.js' });

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== '--check')) {
    throw new Error('Usage: node scripts/build-laosiji.cjs [--check]');
}
if (args[0] === '--check') {
    if (!fs.existsSync(output) || !fs.readFileSync(output).equals(compiled)) {
        console.error('laosiji-new.js is out of date. Run node scripts/build-laosiji.cjs');
        process.exitCode = 1;
    } else console.log('laosiji-new.js matches the source fragments (' + versions[0][1] + ')');
} else {
    fs.writeFileSync(output, compiled);
    console.log('Built laosiji-new.js (' + versions[0][1] + ')');
}
