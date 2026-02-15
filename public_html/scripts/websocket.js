/** functions for Websocket */

/** WS and handler */
function wsSetup() {
	//Log("setting up");
	var protocol = (location.protocol === 'https:') ? 'wss:' : 'ws:';
	websocket = new WebSocket(protocol + '//' + location.host, 'echo-protocol');
	
	websocket.onopen = wsOpenHandler;
	websocket.onerror = wsErrorHandler;
	websocket.onmessage = wsMessageHandler;
	websocket.onclose = wsCloseHandler;
	
}

function wsOpenHandler() {
	//Log("opened");
	
	login(getNickname());
}
function wsErrorHandler() {
	//Log("wsErrorHandler");
	
	handleError("서버 연결에 문제가 있습니다.");
}
function wsCloseHandler(reason) {
	//Log("closed:"+reason.reason);
	
	handleError("서버와 연결이 끊겼습니다."+reason.reason);
}


function handleError(error){
	showErrorPopup(error);
}
function wsMessageHandler(message) {
	//Log("message:"+message.data);
	try{
		var json = JSON.parse(message.data);
		
		switch(json.type){
			case "login":
				loginResHandler(json);
				break;
			case "roomlist":
				getRoomListRes(json);
				break;
			case "create":
				createRoomResHandler(json);
				break;
			case "join":
				joinRoomHandler(json);
				break;
			case "submit":
				submitCardsResHandler(json);
				break;
			case "turnend":
				endTurnResHandler(json);
				break;
			case "chat":
				handleChat(json);
				break;
			case "leave":
				leaveResHandler(json);
				break;
			case "update":
				updateGame(json);
				break;
			default:
				Log("not supported action.");
		}
	} catch(err) {
		handleError("서버와의 통신중 오류가 발생하였습니다."+err);
	}
}

/** send and receive handler */
function login(nickname){
	if(nickname)
		sendMessage(loginPacket(nickname));
}
function loginResHandler(res){
	//Log("loginResHandler");
	if(res.result == "success"){
		//Log("login success");
		//$(':mobile-pagecontainer').pagecontainer('change', '#gamemain');
		setNickname(res.id);
		moveToPage('#gamelist');
	} else {
		//Log("login error");
		handleError(res.detail);
	}
	//$(':mobile-pagecontainer').pagecontainer('change', '#gamemain');
}

function getRoomList(){
	sendMessage(getRoomListPacket());
}
function getRoomListRes(roomListRes){
	//Log("getRoomListRes");
	refreshGameList(roomListRes.rooms);
}
function createRoom(nickname, title, expansion) {
	sendMessage(createRoomPacket(nickname, title, expansion));
}
function createRoomResHandler(createRes){
	//Log("createRoomResHandler");
	//getRoomList();
	if(createRes.result=="success"){
		setRoomInfo(createRes.roomid, createRes.userkey);
		joinRoom(createRes.roomid, createRes.userkey);		
	} else {
		alert("방 생성에 실패하였습니다.\n"+joinRes.detail)
		getRoomList();
	}
}
function joinRoom(roomid, key){
	sendMessage(joinPacket (roomid, key));
}

function joinRoomHandler(joinRes){
	//Log("joinRoomHandler");
	if(joinRes.result=="success"){
		currentroomid = joinRes.roomid;
		currentuserkey = joinRes.userkey;
		setRoomInfo(currentroomid, currentuserkey);
		moveToPage("#gamemain");
	} else {
		alert("방 진입에 실패하였습니다.\n"+joinRes.detail)
		currentroomid = currentuserkey = null;
		removeRoomInfo();
		getRoomList();
	}
}

function submitCards(roomid, key, cards) {
	sendMessage(submitPacket(roomid, key, cards));
}
function submitCardsResHandler(submitRes){
	//Log("submitCardsResHandler");
}

function endTurn(roomid, key){
	sendMessage(turnendPacket(roomid, key));
}

function endTurnResHandler(endturnRes){
	//Log("endTurnResHandler");
}

function leave(roomid, key){
	sendMessage(leavePacket(roomid, key));
}

function leaveResHandler(leaveRes){
	//Log("leaveResHandler");
	removeRoomInfo();
	moveToPage("#gamelist");
}

function sendChat(roomid, key, message){
	sendMessage(messagePacket(roomid, key, message));
}

// function sendChatResHandler(chatRes){
	// Log("sendChatResHandler");
// }

function handleChat(chat){
	//Log("chat");
	addChatLog(chat.message);
}

function updateGame(update){
	//Log("update game");
	numOfHands = parseInt(update.handcount);
	hands = update.yourhand;
	slots = update.slots;
	deck = update.deckremaining;
	playing = update.playing;
	myturn=update.yourturn;
	creator=update.creator;
	currentusers=update.users;
	terminated=update.terminated;
	if(slotonfire >= 0)
		fireSlotChanging(slotonfire);
	slotonfire = update.slotonfire;
	
	for(var i=0;i<update.messages.length;i++){
		addChatLog(update.messages[i]);
	}
	if(!terminated){
		if(myturn && playing)
			addChatLog("당신의 턴입니다.");
	}	
	redrawBoard();

}

function sendMessage(message){
	if(typeof websocket == 'undefined' || websocket.readyState != WebSocket.OPEN){
		//Log("socket not exist");
		alert("서버 연결에 문제가 있습니다.");
		moveToPage("#gameintro");
		return;
	}
	
	websocket.send(message);
}