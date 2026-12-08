import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const answer = Math.floor(Math.random() * 100) + 1;
const rl = readline.createInterface({ input, output });
const meterLength = 24;
const plotWidth = 50;
const colorStops = [
    { at: 0, rgb: [59, 130, 246] },
    { at: 60, rgb: [34, 211, 238] },
    { at: 80, rgb: [250, 204, 21] },
    { at: 100, rgb: [239, 68, 68] },
];

function getHeatColor(warmth) {
    const nextStopIndex = colorStops.findIndex((stop) => stop.at >= warmth);
    const nextStop = colorStops[nextStopIndex] ?? colorStops[colorStops.length - 1];
    const previousStop = colorStops[Math.max(0, nextStopIndex - 1)];
    const progress = (warmth - previousStop.at) / (nextStop.at - previousStop.at || 1);
    const rgb = previousStop.rgb.map((channel, index) =>
        Math.round(channel + (nextStop.rgb[index] - channel) * progress),
    );

    return `\x1b[38;2;${rgb.join(';')}m`;
}

function showHeatMeter(distance) {
    const warmth = Math.round(((99 - distance) / 99) * 100);
    const filledLength = Math.round((warmth / 100) * meterLength);
    const color = getHeatColor(warmth);
    const reset = '\x1b[0m';
    const dim = '\x1b[2;37m';
    const bar = `${color}${'█'.repeat(filledLength)}${dim}${'░'.repeat(meterLength - filledLength)}${reset}`;

    console.log(`\n  ❄ ${bar} 🔥`);
    console.log(`    ${warmth}% closer to the answer\n`);
}

function showGuessPlot(guessHistory) {
    const markers = new Map();

    for (const { guess, distance } of guessHistory) {
        const position = Math.round(((guess - 1) / 99) * (plotWidth - 1));
        const warmth = Math.round(((99 - distance) / 99) * 100);
        markers.set(position, warmth);
    }

    const reset = '\x1b[0m';
    const dim = '\x1b[2;37m';
    const plot = Array.from({ length: plotWidth }, (_, position) => {
        const warmth = markers.get(position);
        return warmth === undefined
            ? `${dim}·${reset}`
            : `${getHeatColor(warmth)}■${reset}`;
    }).join('');
    const ticks = Array.from({ length: 10 }, (_, index) =>
        Math.round((((index + 1) * 10 - 1) / 99) * (plotWidth - 1)),
    );
    const tickLine = Array.from({ length: plotWidth }, (_, position) =>
        ticks.includes(position) ? '│' : ' ',
    ).join('');
    const labels = Array(plotWidth).fill(' ');

    ticks.forEach((position, index) => {
        const label = String((index + 1) * 10);
        const start = Math.min(plotWidth - label.length, Math.max(0, position - Math.floor(label.length / 2)));
        for (let offset = 0; offset < label.length; offset++) {
            labels[start + offset] = label[offset];
        }
    });

    console.log(`  Guess plot (1-100):\n  ${plot}\n  ${tickLine}\n  ${labels.join('')}\n`);
}

async function main() {
    const guessHistory = [];

    for (let turns = 1; turns <= 10; turns++) {
        const guess = Number(await rl.question(`Guess a number between 1 and 100 (Turn ${turns}/10): `));

        if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
            console.log('Please enter a whole number between 1 and 100.');
            turns--;
            continue;
        }

        const distance = Math.abs(answer - guess);
        guessHistory.push({ guess, distance });
        showHeatMeter(distance);
        showGuessPlot(guessHistory);

        if (guess === answer) {
            console.log(
                '\x1b[32m' +
                ' ██████╗ ██████╗ ██████╗ ██████╗ ███████╗ ██████╗████████╗\n' +
                '██╔════╝██╔═══██╗██╔══██╗██╔══██╗██╔════╝██╔════╝╚══██╔══╝\n' +
                '██║     ██║   ██║██████╔╝██████╔╝█████╗  ██║        ██║   \n' +
                '██║     ██║   ██║██╔══██╗██╔══██╗██╔════╝  ██║        ██║   \n' +
                '╚██████╗╚██████╔╝██║  ██║██║  ██║███████╗╚██████╗   ██║   \n' +
                ' ╚═════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝ ╚═════╝   ╚═╝   \n' +
                '\x1b[0m'
            );
            rl.close();
            return;
        }

        if (distance <= 5) console.log('Very Hot!');
        else if (distance <= 10) console.log('Hot!');
        else if (distance <= 20) console.log('Warm!');
        else if (distance <= 40) console.log('Cold!');
        else if (distance <= 60) console.log('FRIGID!');
        else {
            console.log(
                '\x1b[1;31m' +
                '██████╗  ██████╗  ██╗   ██╗ ██╗  ██╗\n' +
                '██╔══██╗ ██╔══██╗ ██║   ██║ ██║  ██║\n' +
                '████████║ ██████╔╝ ██║   ██║ ██████║\n' +
                '██╔══██╗ ██╔══██╗ ██║   ██║ ██║  ██║\n' +
                '╚═════╝  ╚═╝  ╚═╝  ╚═════╝  ╚═╝  ╚═╝\n' +
                '       you suck at this game\x1b[0m'
            );
        }

        if (turns === 10) {
            console.log(`Out of turns! The answer was ${answer}.`);
        }
    }

    rl.close();
}

main();