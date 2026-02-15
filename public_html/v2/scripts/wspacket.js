function loginPacket(nickname){
	var login = new Object();
	login.type = "login";
	login.id = nickname;
	
	return JSON.stringify(login);
}

function getRoomListPacket(){
	var getlist = new Object();
	getlist.type="roomlist";
	
	return JSON.stringify(getlist);
}

function createRoomPacket(nickname, roomtitle, expansion) {
	var create = new Object();
	create.type = "create";
	create.id = nickname;
	create.title = roomtitle;
	create.expansion = expansion;
	
	return JSON.stringify(create);
	
}
function joinPacket(roomid, key){
	var join = new Object();
	join.type = "join";
	join.id = nickname;
	join.key = key;
	join.roomid = roomid;
	
	return JSON.stringify(join);
}

function submitPacket(roomid, key, cards){
	var submitP = new Object();
	submitP.type = "submit";
	submitP.key = key;
	submitP.roomid = roomid;
	submitP.cards = cards;
	
	return JSON.stringify(submitP);
}

function turnendPacket(roomid, key) {
	var turnend = new Object();
	turnend.type="turnend";
	turnend.id=nickname;
	turnend.key=key;
	turnend.roomid=roomid;
	
	return JSON.stringify(turnend);
}

function messagePacket(roomid, key, message){
	var messageP = new Object();
	messageP.type = "chat";
	messageP.id = nickname;
	messageP.key = key;
	messageP.roomid = roomid;
	messageP.message = message;
	
	return JSON.stringify(messageP);
}

function leavePacket(roomid, key) {
	var leave = new Object();
	leave.type="leave";
	leave.id=nickname;
	leave.key=key;
	leave.roomid=roomid;
	
	return JSON.stringify(leave);
}
