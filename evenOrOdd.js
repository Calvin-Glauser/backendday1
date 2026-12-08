function printNumbers(even, odd){

    if(even) {
        for(let i = 0; i <= 20; i++) {
        console.log(i);
    }
    }
    if (odd){
    for(let i = 1; i <= 19; i++) {
    
        console.log(i);
    }
    }

}

const choice = process.argv[2]?.toLowerCase();

printNumbers(choice === "even", choice === "odd");

