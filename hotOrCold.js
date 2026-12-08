import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const answer = Math.floor(Math.random() * 100) + 1;
const rl = readline.createInterface({ input, output });

async function main() {
    let turns = 0;

    while (turns < 10) {
        const guess = Number(await rl.question(`Guess a number between 1 and 100 (Turn ${turns + 1}/5): `));
        if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
            console.log('Please enter a whole number between 1 and 100.');
            
            continue;

        }

        turns++;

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

        const distance = Math.abs(answer - guess);

        if (distance <= 5) console.log('Very Hot!');
        else if (distance <= 10) console.log('Hot!');
        else if (distance <= 20) console.log('Warm!');
        else if (distance <= 40) console.log('Cold!');
        else if (distance <= 60) console.log('FRIGID!');
        else console.log('\x1b[1;31m' +
        '██████╗  ██████╗  ██╗   ██╗ ██╗  ██╗\n' +
        '██╔══██╗ ██╔══██╗ ██║   ██║ ██║  ██║\n' +
        '████████║ ██████╔╝ ██║   ██║ ██████║\n' +
        '██╔══██╗ ██╔══██╗ ██║   ██║ ██║  ██║\n' +
        '╚═════╝  ╚═╝  ╚═╝  ╚═════╝  ╚═╝  ╚═╝\n' +
        '       you suck at this game\x1b[0m');

        if (turns === 5) {
            console.log(`Out of turns! The answer was ${answer}.`);
        }
    }

    rl.close();
}

main();