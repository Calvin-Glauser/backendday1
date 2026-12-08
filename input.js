import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

async function question() {
    const userInput = readline.createInterface({ input, output });

    try {
        const name = await userInput.question('what is your name? ');

        if (name === 'exit') {
            return;
        }

        console.log(`hello, ${name}!`);
    } finally {
        userInput.close();
    }
}

question();