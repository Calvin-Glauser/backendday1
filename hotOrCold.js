import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const BG = '\x1b[48;2;6;20;17m';
const PANEL_BG = '\x1b[48;2;13;36;29m';
const BORDER = '\x1b[38;2;62;96;77m';
const WHITE = '\x1b[38;2;236;242;230m';
const MUTED = '\x1b[38;2;139;164;148m';
const RED = '\x1b[38;2;248;113;113m';
const GREEN = '\x1b[38;2;74;222;128m';
const GOLD = '\x1b[38;2;250;204;21m';
const HOLIDAY_LIGHTS = [RED, GREEN, GOLD];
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

function getWarmth(distance) {
    return Math.round(((99 - distance) / 99) * 100);
}

function stripAnsi(text) {
    return text.replace(/\x1b\[[0-9;]*m/g, '');
}

function center(text, width) {
    const padding = Math.max(0, width - stripAnsi(text).length);
    const left = Math.floor(padding / 2);

    return `${' '.repeat(left)}${text}${PANEL_BG}${' '.repeat(padding - left)}`;
}

function wrapText(text, width) {
    const words = text.split(' ');
    const lines = [];
    let line = '';

    for (const word of words) {
        if (line && line.length + word.length + 1 > width) {
            lines.push(line);
            line = word;
        } else {
            line = line ? `${line} ${word}` : word;
        }
    }

    if (line) lines.push(line);
    return lines;
}

function getFeedback(distance) {
    if (distance === 0) {
        return { label: 'PRESENT FOUND!', message: "You found Santa's missing gift.", color: GREEN };
    }
    if (distance <= 5) {
        return { label: 'MISTLETOE HOT', message: "Santa's sleigh is almost at your door.", color: RED };
    }
    if (distance <= 10) {
        return { label: 'HOT COCOA HOT', message: 'Very close. Keep your focus.', color: RED };
    }
    if (distance <= 20) {
        return { label: 'WARM', message: 'You are closing in.', color: getHeatColor(78) };
    }
    if (distance <= 40) {
        return { label: 'CHILLY', message: 'Cold trail. Check the nearby presents.', color: GREEN };
    }
    if (distance <= 60) {
        return { label: 'FRIGID', message: 'Deep freeze. Search wider.', color: getHeatColor(40) };
    }

    return { label: 'NORTH POLE COLD', message: 'Nothing but snow. Search wider.', color: getHeatColor(15) };
}

function createPanelRenderer() {
    const screenWidth = Math.max(40, output.columns || 80);
    const panelWidth = Math.min(96, screenWidth - 2);
    const innerWidth = panelWidth - 4;
    const left = Math.floor((screenWidth - panelWidth) / 2);
    const right = screenWidth - panelWidth - left;

    function panelLine(content = '') {
        const contentWidth = stripAnsi(content).length;
        const padding = Math.max(0, innerWidth - contentWidth);

        return `${PANEL_BG}${BORDER}│${PANEL_BG} ${content}${PANEL_BG}${' '.repeat(padding)} ${BORDER}│${PANEL_BG}${RESET}`;
    }

    function border(leftEdge, rightEdge, holidayFrame) {
        const lights = Array.from({ length: panelWidth - 2 }, (_, index) =>
            `${HOLIDAY_LIGHTS[(index + holidayFrame) % HOLIDAY_LIGHTS.length]}─`,
        ).join('');

        return `${PANEL_BG}${GREEN}${leftEdge}${lights}${GREEN}${rightEdge}${RESET}`;
    }

    function render({
        guessHistory,
        inputBuffer,
        notice,
        feedback,
        round,
        caretVisible,
        animatedWarmth,
        celebrationFrame,
        holidayFrame,
    }) {
        const latestGuess = guessHistory[guessHistory.length - 1];
        const currentWarmth = latestGuess ? getWarmth(latestGuess.distance) : 0;
        const warmth = animatedWarmth ?? currentWarmth;
        const meterWidth = Math.min(30, Math.max(12, innerWidth - 22));
        const filledLength = Math.round((warmth / 100) * meterWidth);
        const meter =
            `${getHeatColor(warmth)}${'█'.repeat(filledLength)}${RESET}` +
            `${MUTED}${'░'.repeat(meterWidth - filledLength)}${RESET}`;

        const plotWidth = Math.min(48, innerWidth - 4);
        const markers = new Map();
        for (const { guess, distance } of guessHistory) {
            const position = Math.round(((guess - 1) / 99) * (plotWidth - 1));
            markers.set(position, getWarmth(distance));
        }

        const plot = Array.from({ length: plotWidth }, (_, position) => {
            const markerWarmth = markers.get(position);
            return markerWarmth === undefined
                ? `${MUTED}·${RESET}`
                : `${getHeatColor(markerWarmth)}■${RESET}`;
        }).join('');
        const tickPositions = Array.from({ length: 10 }, (_, index) =>
            Math.round((((index + 1) * 10 - 1) / 99) * (plotWidth - 1)),
        );
        const tickLine = Array.from({ length: plotWidth }, (_, position) =>
            tickPositions.includes(position) ? `${BORDER}│${RESET}` : ' ',
        ).join('');
        const labels = Array(plotWidth).fill(' ');

        tickPositions.forEach((position, index) => {
            const label = String((index + 1) * 10);
            const start = Math.min(
                plotWidth - label.length,
                Math.max(0, position - Math.floor(label.length / 2)),
            );
            for (let offset = 0; offset < label.length; offset++) {
                labels[start + offset] = label[offset];
            }
        });

        const thermalLabel = center(`${BOLD}${feedback.color}${feedback.label}${RESET}`, innerWidth);
        const description = wrapText(feedback.message, innerWidth);
        const titleColor = celebrationFrame === null
            ? GREEN
            : celebrationFrame % 2 === 0
                ? GOLD
                : RED;
        const inputValue = inputBuffer.padEnd(3, ' ');
        const promptLine = notice
            ? `${BOLD}${RED}${notice}${RESET}`
            : `${MUTED}${celebrationFrame === null ? 'ENTER = GUESS' : 'ENTER = NEW ROUND'}   ·   Q = QUIT${RESET}`;
        const content = [
            border('╭', '╮', holidayFrame),
            panelLine(center(`${RED}✦${RESET}  ${BOLD}${GREEN}NORTH POLE${RESET}  ${MUTED}·  ROUND ${String(round).padStart(2, '0')}  ·${RESET}  ${GOLD}✦${RESET}`, innerWidth)),
            border('├', '┤', holidayFrame + 1),
            panelLine(center(`${BOLD}${titleColor}SANTA'S SECRET${RESET}`, innerWidth)),
            panelLine(center(`${MUTED}FIND THE MISSING PRESENT BEFORE DAWN.${RESET}`, innerWidth)),
            panelLine(''),
            panelLine(`${BOLD}${WHITE}  PRESENT RADAR${RESET}`),
            panelLine(center(`${getHeatColor(0)}❄ ICE${RESET}  ${meter}  ${RED}FIRE${RESET}`, innerWidth)),
            panelLine(center(`${BOLD}${getHeatColor(warmth)}${warmth}%${RESET}  ${MUTED}CLOSER TO THE SIGNAL${RESET}`, innerWidth)),
            panelLine(`${BOLD}${WHITE}  GIFT TRAIL${RESET}  ${MUTED}·  EACH BOX IS A GUESS${RESET}`),
            panelLine(center(plot, innerWidth)),
            panelLine(center(tickLine, innerWidth)),
            panelLine(center(`${MUTED}${labels.join('')}${RESET}`, innerWidth)),
            panelLine(thermalLabel),
            ...description.map((line) => panelLine(center(`${MUTED}${line}${RESET}`, innerWidth))),
            panelLine(center(`${MUTED}TRY ${guessHistory.length}   ·   LAST ${BOLD}${WHITE}${latestGuess ? latestGuess.guess : '--'}${RESET}`, innerWidth)),
            panelLine(center(`${MUTED}ENTER YOUR GUESS${RESET}`, innerWidth)),
            panelLine(center(`${BORDER}╭──────────────╮${RESET}`, innerWidth)),
            panelLine(center(`${BORDER}│${RESET}  ${BOLD}${WHITE}${inputValue}${RESET}${caretVisible && celebrationFrame === null ? `${WHITE}▌${RESET}` : ' '}  ${BORDER}│${RESET}`, innerWidth)),
            panelLine(center(`${BORDER}╰──────────────╯${RESET}`, innerWidth)),
            panelLine(center(promptLine, innerWidth)),
            border('╰', '╯', holidayFrame + 2),
        ];

        const height = output.rows || 24;
        const top = Math.max(0, Math.floor((height - content.length) / 2));
        const snowColor = '\x1b[38;2;193;221;205m';
        const rows = Array.from({ length: height }, (_, row) => {
            const snow = Array(Math.max(0, screenWidth - 1)).fill(' ');
            for (let flake = 0; flake < 5; flake++) {
                const position = (flake * 31 + row * 11 + holidayFrame * 3) % snow.length;
                snow[position] = '❄';
            }
            return `${BG}${snowColor}${snow.join('')}${RESET}`;
        });

        content.forEach((line, index) => {
            const row = top + index;
            if (row < height) {
                rows[row] = `${BG}${' '.repeat(left)}${line}${BG}${' '.repeat(Math.max(0, right - 1))}${RESET}`;
            }
        });

        output.write(`\x1b[H${rows.join('\n')}\x1b[J`);
    }

    return render;
}

async function playGame() {
    let render = createPanelRenderer();

    await new Promise((resolve) => {
        let answer = Math.floor(Math.random() * 100) + 1;
        let guessHistory = [];
        let round = 1;
        let inputBuffer = '';
        let notice = '';
        let feedback = {
            label: 'CHRISTMAS EVE',
            message: 'A missing present is somewhere from 1 to 100.',
            color: getHeatColor(0),
        };
        let animatedWarmth = null;
        let celebrationFrame = null;
        let holidayFrame = 0;
        let caretVisible = true;
        let busy = false;
        let active = true;

        function draw() {
            render({
                guessHistory,
                inputBuffer,
                notice,
                feedback,
                round,
                caretVisible,
                animatedWarmth,
                celebrationFrame,
                holidayFrame,
            });
        }

        function finish() {
            if (!active) return;
            active = false;
            clearInterval(caretTimer);
            input.off('data', onInput);
            output.off('resize', onResize);
            process.off('SIGINT', onSignal);
            process.off('SIGTERM', onSignal);
            resolve();
        }

        async function submitGuess() {
            if (busy) return;
            if (!inputBuffer) {
                notice = 'Type a number before locking in.';
                draw();
                return;
            }

            const guess = Number(inputBuffer);
            if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
                notice = 'Choose a whole number from 1 to 100.';
                draw();
                return;
            }

            const previousGuess = guessHistory[guessHistory.length - 1];
            const previousWarmth = previousGuess ? getWarmth(previousGuess.distance) : 0;
            const distance = Math.abs(answer - guess);
            const targetWarmth = getWarmth(distance);
            guessHistory.push({ guess, distance });
            inputBuffer = '';
            notice = '';
            feedback = getFeedback(distance);
            busy = true;

            const steps = 12;
            for (let step = 0; step <= steps; step++) {
                if (!active) return;
                animatedWarmth = previousWarmth + ((targetWarmth - previousWarmth) * step) / steps;
                draw();
                await new Promise((done) => setTimeout(done, 28));
            }

            animatedWarmth = null;
            if (distance === 0) {
                celebrationFrame = 0;
                for (let frame = 0; frame < 8; frame++) {
                    if (!active) return;
                    celebrationFrame = frame;
                    draw();
                    await new Promise((done) => setTimeout(done, 110));
                }
            }

            busy = false;
            draw();
        }

        function onSignal() {
            finish();
        }

        function onResize() {
            render = createPanelRenderer();
            draw();
        }

        function onInput(data) {
            for (const key of data.toString('utf8')) {
                if (key === '\x03') {
                    finish();
                    return;
                }
                if (!active) return;

                if (key.toLowerCase() === 'q' && inputBuffer.length === 0) {
                    finish();
                    return;
                }
                if (busy) continue;

                if (key === '\r' || key === '\n') {
                    if (celebrationFrame !== null) {
                        answer = Math.floor(Math.random() * 100) + 1;
                        guessHistory = [];
                        round++;
                        inputBuffer = '';
                        notice = '';
                        feedback = {
                            label: 'CHRISTMAS EVE',
                            message: 'A missing present is somewhere from 1 to 100.',
                            color: getHeatColor(0),
                        };
                        celebrationFrame = null;
                        draw();
                    } else {
                        void submitGuess();
                    }
                } else if (key === '\x7f' || key === '\b') {
                    inputBuffer = inputBuffer.slice(0, -1);
                    notice = '';
                    draw();
                } else if (/^\d$/.test(key) && inputBuffer.length < 3) {
                    inputBuffer += key;
                    notice = '';
                    draw();
                }
            }
        }

        const caretTimer = setInterval(() => {
            if (!active) return;
            holidayFrame++;
            if (!busy) caretVisible = !caretVisible;
            draw();
        }, 420);

        input.on('data', onInput);
        output.on('resize', onResize);
        process.on('SIGINT', onSignal);
        process.on('SIGTERM', onSignal);
        draw();
    });
}

async function chooseMode() {
    const rl = readline.createInterface({ input, output });

    try {
        console.log('\n🎄 NORTH POLE NUMBER HUNT 🎄\n');
        console.log('  1. Christmas Arcade  - animated full-screen game');
        console.log('  2. Classic Terminal  - simple text prompts\n');

        while (true) {
            const choice = (await rl.question('Choose 1 or 2: ')).trim();
            if (choice === '1') return 'arcade';
            if (choice === '2') return 'classic';
            console.log('Please choose 1 for Arcade or 2 for Classic.');
        }
    } finally {
        rl.close();
    }
}

async function playClassic() {
    const rl = readline.createInterface({ input, output });
    const answer = Math.floor(Math.random() * 100) + 1;
    const guesses = [];

    try {
        console.log('\n🎄 Classic Christmas Hot or Cold');
        console.log('Guess Santa’s missing present number from 1 to 100. Enter q to quit.\n');

        while (true) {
            const entry = (await rl.question('Your guess: ')).trim();
            if (entry.toLowerCase() === 'q') {
                console.log('Thanks for playing. Merry Christmas!');
                break;
            }

            const guess = Number(entry);
            if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
                console.log('Enter a whole number from 1 to 100.');
                continue;
            }

            const distance = Math.abs(answer - guess);
            guesses.push(guess);
            const feedback = getFeedback(distance);
            console.log(`${feedback.label} — ${feedback.message} (${getWarmth(distance)}% closer)`);
            console.log(`Guesses: ${guesses.join(' -> ')}`);

            if (distance === 0) {
                console.log(`You found the present in ${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'}!`);
                break;
            }
        }
    } finally {
        rl.close();
    }
}

async function main() {
    const requestedMode = process.argv.includes('--classic')
        ? 'classic'
        : process.argv.includes('--game')
            ? 'arcade'
            : null;
    const hasInteractiveTerminal = input.isTTY && output.isTTY && typeof input.setRawMode === 'function';

    if (!hasInteractiveTerminal) {
        if (requestedMode === 'classic') {
            await playClassic();
        } else {
            console.error('Open an interactive terminal to choose a mode, or run with --classic.');
            process.exitCode = 1;
        }
        return;
    }

    const mode = requestedMode ?? await chooseMode();
    if (mode === 'classic') {
        await playClassic();
        return;
    }

    const originalRawMode = input.isRaw;
    let enteredAlternateScreen = false;

    try {
        input.setRawMode(true);
        input.resume();
        output.write('\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H');
        enteredAlternateScreen = true;
        await playGame();
    } finally {
        if (enteredAlternateScreen) {
            output.write(`${RESET}\x1b[?25h\x1b[?1049l`);
        }
        if (input.isRaw !== originalRawMode) {
            input.setRawMode(originalRawMode);
        }
        input.pause();
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
