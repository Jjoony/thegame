 /**
 functions for cards manipulation
 */
 function sortHands(handsArray){
	Log("sort hands");
	handsArray.sort(function(a,b){return a-b});
}

function shuffledeck(){
	Log("shuffle");
	//first, initialize deck by assigning all the cards from 2 to 98
	for(index=2;index<99;index++){
		deck.push(index);
	}
	
	//random shuffle
	for (var i = deck.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = deck[i];
        deck[i] = deck[j];
        deck[j] = temp;
    }
	
}