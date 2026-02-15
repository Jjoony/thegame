/**block for accept connection management*/
var express = require("express");
var path = require("path");
var app = express();
app.use(express.static(path.join(__dirname, '..', 'public_html')));
var server = require("http").createServer(app);
var WebSocketServer = require("websocket").server,
	util = require("util");
	md5 = require('js-md5');

/**global variables*/
var connSeq = 0;
var roomSeq = 0;
var lastErrMessage = null;
var roomsforupdate = [];
var svr_port = process.env.PORT || 60083;

/**constants*/
var SUCCESS_CODE = "success";
var ERROR_CODE = "error";
var MAX_USER = 5;
var EXPANSION_CARDS = [22, 33, 44, 55, 66, 77];

var ws = new WebSocketServer({
	httpServer : server
});

server.listen(svr_port, function(){
	Log("server running on "+svr_port);
});

process.on('uncaughtException', function(err) {
    Log('Caught exception: ' + err);
    //process.exit();
});
process.on('exit', function(code) {
    Log('Kill signal received:'+code);
});

var clients = [];
var rooms = [];

ws.on('request', function(request){
	//accept connection
	var connection = request.accept('echo-protocol', request.origin);
	Log(connection.remoteAddress + " connection accpeted.");
	
	//create connection ID for future reference
	var seed = new Date().getTime().toString()+(connSeq++);
	var connID = md5(seed);
	Log("connID:"+connID);
	connection.connID = connID;
	
	//handler for message sent from client
	connection.on("message", function(message){
		Log(this.connID+":["+message.utf8Data.toString()+"]");

		var res = new Object();
		try{
			res = parseMessage(message.utf8Data.toString(), connection);
		} catch (err) {
			Log(this.connID+":["+err+"]");
			res = createErrorRes(err.toString());
		}
		
		if(res){
			Log(this.connID+": ["+res.toString()+"]");
			//connection.sendUTF(res);
			sendToClient(res, connection)
		}
		
		updateRooms();
	});
	connection.on("close", closeHandler);
	clients.push(connection);
});


function closeHandler(reason, descrption){
	Log(this.remoteAddress+" disconnected");
	if(this.lastroomid){
		room = findRoomByRoomID(this.lastroomid);
		if(room){
			for(var i=0;i<room.users.length;i++){
				if(this == room.users[i].connection){
					Log("user found. delete connection.");
					room.users[i].connection = null;
					break;
				}
			}
		}
	}
		
	clients.splice(clients.indexOf(this), 1);
}


/**block for gaming logic*/
function parseMessage(message, connection){
	
	var json = JSON.parse(message);
	switch(json.type){
		case "login":
			return handleLogin(json, connection);
		case "roomlist":
			return handleRoomList(json, connection);
		case "create":
			return handleCreate(json, connection);
		case "join":
			return handleJoin(json, connection);		
		case "submit":
			return handleSubmit(json, connection);		
		case "chat":
			return handleChat(json, connection);
		case "turnend":
			return handleTurnend(json, connection);
		case "leave":
			return handleLeave(json, connection);
		default:
			Log("something wrong");
			return createErrorRes("Unsupported action");
	}
}

function handleLogin(login, connection){
	Log("login");
	var loginRes = new Object();

	loginRes.type="login";
	if(!login.id){
		loginRes.result = ERROR_CODE;
		loginRes.detail = "ID를 입력하세요."
	} else {
		connection.nickname=login.id;
		loginRes.id=login.id;
		loginRes.result = SUCCESS_CODE;
	}
	
	return JSON.stringify(loginRes);
}

function handleRoomList(list, connection){
	Log("roomlist");
	var listRes = new Object();
	
	listRes.type = "roomlist";
	listRes.result = "success";
	
	var roomList = [];
	for(var i=0;i<rooms.length;i++){
		room = rooms[i];
		if(!room.terminated){
			roomInfo = new Object();
			roomInfo.creator = room.creator;
			roomInfo.title = room.title;
			roomInfo.roomid = room.roomid;
			roomInfo.playing = room.playing;
			roomInfo.usercount = room.users.length;
			roomInfo.terminated = room.terminated;
			roomInfo.expansion = room.expansion;
			
			roomList.push(roomInfo);
		}
	}
	listRes.rooms = roomList;
	
	return JSON.stringify(listRes);
}

function handleCreate(create, connection){
	Log("create");
	
	var newRoom = new Object();
	
	//users
	seed = new Date().getTime().toString()+(roomSeq++);
	roomid = md5(seed);
	
	var users = [];
	user = makeUserForRoom(roomid, connection);
	users.push(user);
	newRoom.users = users;
	
	newRoom.creator = connection.nickname;
	newRoom.roomid = roomid;
	newRoom.creatorid = user.userkey;
	newRoom.title = create.title;
	newRoom.playing = false;
	newRoom.slots=[0,0,100,100];
	newRoom.handcount=8;
	newRoom.messages = [];
	newRoom.terminated=false;
	newRoom.turn = 0;
	newRoom.expansion = create.expansion;
	if(create.expansion)
		newRoom.slotonfire = -1;
	
	
	//deck
	newRoom.deck = [];//shuffleDeck();
	
	rooms.push(newRoom);
	
	var createRes = new Object();
	
	createRes.type="create";
	createRes.roomid = newRoom.roomid;
	createRes.userkey = newRoom.creatorid;
	createRes.expansion = newRoom.expansion;
	createRes.result=SUCCESS_CODE;
	return JSON.stringify(createRes);
}
function handleJoin(join, connection){
	Log("join");
	var userkey = null;
	if(!join.key){
		Log("new user");
		userkey = joinNewUserToRoom(join.roomid, connection);
	} else {
		Log("rejoin");
		userkey = rejoinUserToRoom(join.roomid, join.key, connection);
	}
	
	
	var joinRes = new Object();
	
	joinRes.type="join";
	Log("userkeyfound:"+userkey);
	if(userkey){
		connection.lastroomid = join.roomid;
		joinRes.roomid = join.roomid;
		joinRes.userkey = userkey;
		joinRes.result=SUCCESS_CODE;
		//roomsforupdate.push(join.roomid);
		registerForRoomUpdate(join.roomid);
	} else{
		joinRes.result=ERROR_CODE;
		joinRes.detail = lastErrMessage;
	}
	
	return JSON.stringify(joinRes);
}

function handleSubmit(submitP, connection){
	Log("submit");
	
	var submitRes = new Object();
	room = findRoomByRoomID(submitP.roomid);
	submitRes.type="submit";
	submitRes.result=ERROR_CODE;
	if(room){
		if(room.playing){
			if(!room.terminated){
				user = findUserInRoomByRoom(room, submitP.key);
				if(user){
					selectedHandIndex = user.hand.indexOf(submitP.cards[1]);
					Log("selectedHandIndex:"+selectedHandIndex);
					room.slots[submitP.cards[0]] = user.hand[selectedHandIndex];
					user.hand.splice(selectedHandIndex, 1);
					if(room.expansion){
						Log("looking for expansion card:"+submitP.cards[1]);
						Log("index:"+EXPANSION_CARDS.indexOf(submitP.cards[1]));
						if(	EXPANSION_CARDS.indexOf(submitP.cards[1]) >= 0 ){
							Log("Fire card submit!");
							room.slotonfire = submitP.cards[0];
							addMessageForRoom(room, "불이야! "+submitP.cards[1]+"위로만 카드를 놓을 수 있습니다.");
						} else {
							room.slotonfire = -1;
						}
					}
					submitRes.result=SUCCESS_CODE;
					//roomsforupdate.push(submitP.roomid);
					addMessageForRoom(room, user.connection.nickname+"님이 카드를 제출했습니다.");
					
					if(determineGameOver(room)){
						if(room.deck.length > 0 && room.handcount - user.hand.length == 1){
							//Log("no more available slot");
							addMessageForRoom(room, "더 이상 낼 수 있는 카드가 없어 게임이 종료됩니다.");
							endGame(room);
						} 
					}
					registerForRoomUpdate(submitP.roomid);
				} else {
					submitRes.detail = "잘못된 리퀘스트.";
				}
			} else {
				addMessageForRoom(room, "게임이 종료되어서 더이상 플레이할수 없습니다.");
			}
		} else {
			submitRes.detail = "게임이 아직 시작되지 않았습니다.";
		}
	} else {
		submitRes.detail="방을 찾을수 없습니다.";		
	}
	
	return JSON.stringify(submitRes);
}

function handleChat(chat, connection){
	Log("chat");
	
	room = findRoomByRoomID(chat.roomid);
	if(room){
		//Log("room found");
		user = findUserInRoomByRoom(room, chat.key);
		if(user){
			//Log("user found");
			message = user.connection.nickname+":"+chat.message;
			//addMessageForRoom(room, message);
			sendChatToRoom(room, message);
			//registerForRoomUpdate(chat.roomid);
		}
	}
	
	
	return null;
}

function handleTurnend(turnend, connection) {
	Log("turnend");
	
	var turnendRes = new Object();
	room = findRoomByRoomID(turnend.roomid);
	
	turnendRes.type="turnend";
	turnendRes.result=ERROR_CODE;
	if(room){
		if(room.playing){
			//Log("Playing. next turn");
			//turn end
			endTurn(room, turnend.key);
			turnendRes.result=SUCCESS_CODE;
		}else{
			//Log("start play");
			//start play!
			if(room.creatorid == turnend.key){
				startGame(room, turnend.key);
				turnendRes.result=SUCCESS_CODE;
			} else {
				turnendRes.detail="방장이 아니어서 게임을 시작할 수 없습니다.";
			}
		}
		//roomsforupdate.push(turnend.roomid);
		registerForRoomUpdate(room.roomid);
	}else{
		turnendRes.detail="no such room";
	}
	
	return JSON.stringify(turnendRes);
}

function handleLeave(leave, connection) {
	Log("leave");
	
	room = findRoomByRoomID(leave.roomid);
	if(room){
		//Log("found room");
		user = findUserInRoomByRoom(room, leave.key);
		if(user){
			//Log("found user");
			userIndex = room.users.indexOf(user);
			room.users.splice(userIndex, 1);
			addMessageForRoom(room, user.connection.nickname+"님이 방을 나갔습니다.");
			if(room.playing){
				//room.terminated = true;
				addMessageForRoom(room, "더이상 게임을 진행할 수 없습니다.");
				endGame(room);
				registerForRoomUpdate(room.roomid);
			}
			user.connection.lastroomid = "";
		}
	}
	var leaveRes = new Object();
	
	leaveRes.type="leave";
	leaveRes.result = SUCCESS_CODE;
	
	//roomsforupdate.push(leave.roomid);
	registerForRoomUpdate(leave.roomid);
	return JSON.stringify(leaveRes);
}

function createErrorRes(detail){
	var res = new Object();
	res.type = "error";
	res.result = ERROR_CODE;
	res.detail = detail;
	
	return JSON.stringify(res);
}

function sendToClient(packet, clientConnection){
	Log("sendToClient:"+packet);
	try{
		if(clientConnection){
			clientConnection.sendUTF(packet);
		}
	} catch (err){
		Log("send to client fail:"+err);
	}
}
/**block for room management*/
function addToRoomList(room){
	rooms.push(room);
}
function findRoomByRoomID(roomid){
	//Log("findRoomByRoomID:"+roomid);
	for(var i=0;i<rooms.length;i++){
		if(rooms[i].roomid == roomid)
			return rooms[i];
	}
	
	return null;
}
function joinNewUserToRoom(roomid, connection){
	//Log("joinNewUserToRoom:"+roomid);
	room = findRoomByRoomID(roomid);
	
	//Log("room:"+room);
	if(room){
		if(room.playing){
			lastErrMessage = "이미 게임이 진행중인 방에는 입장할 수 없습니다.";
			return null;
		}
		user = makeUserForRoom(roomid, connection);
		if(room.users.length >= MAX_USER){
			lastErrMessage = "인원이 다 찼습니다.";
			return null;
		}
		room.users.push(user);
		switch(room.users.length){
			case 1:
				room.handcount = 8;
				break;
			case 2:
				room.handcount = 7;
				break;
			case 3:
			case 4:
			case 5:
				room.handcount = 6;
		}
		addMessageForRoom(room, user.connection.nickname+"님이 입장하였습니다.");
		return user.userkey;
	}
	
	lastErrMessage = "방을 찾을수 없습니다.";
	return null;
}
function rejoinUserToRoom(roomid, userkey, connection){
	//Log("rejoinUserToRoom:"+roomid+","+userkey);
	room = findRoomByRoomID(roomid);
	if(room){
		user = findUserInRoomByRoom(room, userkey);
		//Log("user:"+user);
		if(user){
			user.connection = connection;
			return user.userkey;
		} else {
			lastErrMessage = "재입장 실패: 사용자를 찾을수 없습니다.";
			return null;
		}
	}
	
	lastErrMessage = "재입장 실패: 방이 없습니다.";
	return null;
}
function findUserInRoomByRoomID(roomid, userkey){
	//Log("findUserInRoomByRoomID:"+roomid+","+userkey);
	room = findRoomByRoomID(roomid);
	//Log("room:"+room);
	if(room){
		return findUserInRoomByRoom(room, userkey);
	}
	
	return null;
}
function findUserInRoomByRoom(room, userkey){
	for(var i=0;i<room.users.length;i++){
		if(room.users[i].userkey == userkey)
			return room.users[i];
	}
	return null;
}
function makeUserForRoom(roomid, connection){
	user = new Object();
	user.connection = connection;
	user.hand = [];
	user.userkey = makeUserKey(roomid, connection.nickname);
	
	return user;
}
function makeUserKey(roomID, nickName){
	return md5(roomID+nickName);
}
function addMessageForRoom(room, message){
	//Log("addMessageForRoom:"+message);
	room.messages.push(message);
}
function clearMessageForRoom(room){
	room.messages = [];
}
/**block for game management*/
function startGame(room, userkey){
	//Log("startGame");
	if(room){
		//shuffle deck
		Log("shuffling deck");
		room.deck = shuffleDeck();
		Log("drawing cards:"+room.users.length);
		for(var i=0;i<room.users.length;i++){
			Log("drawing cards for "+room.users[i].connection.nickName);
			drawCards(room.deck, room.users[i].hand, room.handcount);
		}
		room.playing=true;
		room.turn=0;
		
		addMessageForRoom(room, "게임이 시작되었습니다.");
		//registerForRoomUpdate(room.roomid);
		
		return true;
	} else {
		Log("cannot find room");
	}
	return false;
}
function endTurn(room, userkey){
	user = findUserInRoomByRoom(room, userkey);
	if(user){
		drawCards(room.deck, user.hand, room.handcount);
		room.turn++;
		if(room.turn >= room.users.length)
			room.turn=0;
		//Log("turn is now:"+room.turn);
		addMessageForRoom(room, user.connection.nickname+"님이 턴을 종료하였습니다.");
		if(determineGameOver(room)){
			addMessageForRoom(room, "더이상 낼 수 있는 카드가 없어 게임이 종료됩니다.");
			endGame(room);
		}
		//registerForRoomUpdate(room.roomid);
		return true;
	}
	
	return false;
}
function endGame(room){
	//Log("endGame");
	if(room){
		if(room.terminated)
			return;
		room.terminated = true;
		var total=0;
		
		for(var i=0;i<room.users.length;i++){
			for(var j=0;j<room.users[i].hand.length;j++){
				total+=parseInt(room.users[i].hand[j]);
			}
		}
		addMessageForRoom(room, "핸드에 남은 카드 점수는 "+total+"입니다");
		addMessageForRoom(room, "덱에 남은 카드 수는 "+room.deck.length+"장입니다.");
		addMessageForRoom(room, "게임이 종료되었습니다.");
		//registerForRoomUpdate(roomid);
		return true;
	}else {
		Log("cannot find room");
	}
	return false;
}


function determineGameOver(room){
	Log("determineGameOver");
	if(!room.playing)
		return false;
	hand = room.users[room.turn].hand;	
	var foundavailableslot = false;
	
	if(room.slotonfire >= 0){
		Log("slot on fire!:"+ room.slots[room.slotonfire]);
		for(var i=0;i<hand.length;i++) {
			if(room.slotonfire ==0 || room.slotonfire == 1){
				if(hand[i] > room.slots[room.slotonfire] || hand[i] == (room.slots[room.slotonfire]-10)){
					foundavailableslot = true;
					break;
				}
			} else {
				if(hand[i] < room.slots[room.slotonfire] || hand[i] == (room.slots[room.slotonfire]+10)){
					foundavailableslot = true;
					break;
				}
			}
		}
	} else {
		for(var i=0;i<hand.length;i++){
			if(hand[i] > room.slots[0] || hand[i] == (room.slots[0]-10)){
				foundavailableslot = true;
				break;
			}
			if(hand[i] > room.slots[1] || hand[i] == (room.slots[1]-10)){
				foundavailableslot = true;
				break;
			}
			if(hand[i] < room.slots[2] || hand[i] == (room.slots[2]+10)){
				foundavailableslot = true;
				break;
			}
			if(hand[i] < room.slots[3] || hand[i] == (room.slots[3]+10)){
				foundavailableslot = true;
				break;
			}
		}
	
	}
	
	return !foundavailableslot;
}

function sendChatToRoom(room, message){
	for(var i=0;i<room.users.length;i++){
		//Log("connection state:"+room.users[i].connection.readyState);
		var chat = new Object();
		chat.type="chat";
		chat.message = message;
		//chatP = JSON.stringify(chat);
		//Log("chat:"+chatP);
		if(room.users[i].connection)
			//room.users[i].connection.sendUTF(chatP);
			sendToClient(JSON.stringify(chat), room.users[i].connection);
	}
}

function registerForRoomUpdate(roomid){
	roomsforupdate.push(roomid);
}
function updatePlayingStatus(roomid){
	//Log("updatePlayingStatus");
	room = findRoomByRoomID(roomid);
	if(room){
		if(room.users.length == 0){
			//Log("no more user, remove room");
			roomIndex = rooms.indexOf(room);
			rooms.splice(roomIndex, 1);
		}
		// if(determineGameOver(room)){
			// addMessageForRoom(room, "더이상 낼 수 있는 패가 없어 게임이 종료됩니다.");
			// endGame(room);
		// }
		
		//Log("creating message for each user");
		for(var i=0;i<room.users.length;i++){
			var update = new Object();
			update.type="update";
			update.roomid = roomid;
			update.deckremaining = room.deck.length;
			update.users=[];
			update.yourturn=false;
			update.creator=false;
			for(var j=0;j<room.users.length;j++){
				if(i!=j){
					if(room.users[j].connection)
						update.users.push(room.users[j].connection.nickname);
					else
						update.users.push("unknown user");
				} else {
					update.yourhand = room.users[j].hand;
					if(j == room.turn)
						update.yourturn=true;
					if(room.creatorid==room.users[j].userkey)
						update.creator=true;
				}
			}
			update.slots=room.slots;
			update.handcount = room.handcount;
			update.playing = room.playing;
			update.terminated = room.terminated;
			update.messages = room.messages;
			if(room.expansion)
				update.slotonfire = room.slotonfire;
			//room.users[i].connection.sendUTF(JSON.stringify(update));
			sendToClient(JSON.stringify(update), room.users[i].connection);
		}
		//Log("done!");
		clearMessageForRoom(room);
	}
}

function updateRooms(){
	try {
		while(roomsforupdate.length > 0){
			roomid = roomsforupdate.pop();
			updatePlayingStatus(roomid);
		}
	} catch (err) {
		Log(err);
	}
}
/**block for cards management*/
function drawCards(deck, hand, handcount){
	//Log("drawCards:"+hand.length);
	for(var i=hand.length;i<handcount;i++){
		if(deck.length > 0)
			hand[i]=deck.pop();
		else
			break;
	}
	sortHands(hand);
}
function sortHands(handsArray){
	//Log("sort hands");
	handsArray.sort(function(a,b){return a-b});
}

function shuffleDeck(){
	//Log("shuffle");
	//first, initialize deck by assigning all the cards from 2 to 98
	var deck = [];
	for(index=2;index<100;index++){
		deck.push(index);
	}
	
	//random shuffle
	for (var i = deck.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = deck[i];
        deck[i] = deck[j];
        deck[j] = temp;
    }
	
	return deck;
}

/**block for utility*/
function Log(log){
	console.log((new Date())+":"+log);
}