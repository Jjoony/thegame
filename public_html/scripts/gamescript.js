/**
functions for gaming
*/

/**block for game logic */
function onHandClicked(hand){
	//Log(hand.text());
	disable = false;
	selectedCardIndex = hands.indexOf(parseInt(hand.text(), 10));
	if(selectedHandIndex < 0 || selectedHandIndex > numOfHands){
		selectedHandIndex = selectedCardIndex;
		//Log("index:"+selectedHandIndex);
		disable=true;
	} else {
		//Log("cancel");
		selectedHandIndex = -1;
	}

	for(i=0;i<handButtons.length;i++){
		if(i != selectedHandIndex)
			handButtons[i].prop('disabled', disable);
	}
	
	findSlotAvailable(selectedHandIndex);
}

function onSlotClicked(slot){
	//Log(slot.text());
	selectedSlotIndex = slotButtons.indexOf(slot);
	//Log("slot index:"+selectedSlotIndex);
	
	submitCards(currentroomid, currentuserkey, [selectedSlotIndex, hands[selectedHandIndex]]);
	slots[selectedSlotIndex] = hands[selectedHandIndex];
	setButtonText(slot, slots[selectedSlotIndex]);
	hands.splice(selectedHandIndex, 1);
	selectedHandIndex = -1;
	
	redrawBoard();
}

function findSlotAvailable(handIndex){

	if(handIndex >= 0){
		if(slotonfire >= 0){
			Log("slot on fire!!");
			if(slotonfire == 0 || slotonfire == 1){
				if(hands[handIndex] > slots[slotonfire] || hands[handIndex] == slots[slotonfire]-10){
					slotButtons[slotonfire].prop('disabled', false);
				}
			} else {
				if(hands[handIndex] < slots[slotonfire] || hands[handIndex] == slots[slotonfire]+10){
				slotButtons[slotonfire].prop('disabled', false);
			}
			}
		} else {
			if(hands[handIndex] > slots[0] || hands[handIndex] == slots[0]-10){
				slotButtons[0].prop('disabled', false);
			}
			if(hands[handIndex] > slots[1] || hands[handIndex] == slots[1]-10){
				slotButtons[1].prop('disabled', false);
			}
			if(hands[handIndex] < slots[2] || hands[handIndex] == slots[2]+10){
				slotButtons[2].prop('disabled', false);
			}
			if(hands[handIndex] < slots[3] || hands[handIndex] == slots[3]+10){
				slotButtons[3].prop('disabled', false);
			}
		}
	} else {
		slotButtons.forEach(function(slot){
			slot.prop('disabled', true);
		});
	}
}
function onTurnEnd(){
	//drawHands();
	//Log("turn end");
	if(currentroomid && currentuserkey)
		endTurn(currentroomid, currentuserkey);
}
function leaveCurrentRoom(){
	leave(currentroomid, currentuserkey);
}

/** block for login functions */
function getNickname(){
	var nick = Cookies.get('nickname');
	
	return nick;
}
function setNickname(nickname){
	//Log("nick:"+nickname);
	Cookies.set('nickname', nickname, {expires: 7})
}
function removeNickname(){
	Cookies.remove('nickname');
}
function getRoomInfo(){
	var key = Cookies.get('userkey');
	var roomid = Cookies.get('roomid');
	
	var roomInfo = new Object();
	roomInfo.roomid = roomid;
	roomInfo.userkey = key;
	return roomInfo;
}
function setRoomInfo(roomid, userkey){
	//Log("key:"+userkey);
	//Log("roomid:"+roomid);
	Cookies.set('userkey', userkey, {expires: 7});
	Cookies.set('roomid', roomid, {expires:7});
}
function removeRoomInfo(){
	Cookies.remove('userkey');
	Cookies.remove('roomid');
}

/**block for UIs*/
// function drawHands(){
	
	// for(i=hands.length;i<numOfHands;i++){
		// if(deck.length > 0)
			// hands[i]=deck.pop();
		// else
			// break;
	// }
	// sortHands(hands);
	// redrawBoard();
// }
function addChatLog(chat){
	/*$("#chatwindow").val(function(i, text){
		return text + "\n" + chat;
	});*/
	//Log("addchatlog:"+chat);
	if($("#chatwindow").val().length != 0)
		$("#chatwindow").append("\n");
	$("#chatwindow").append(chat);
	$('#chatwindow').scrollTop($('#chatwindow')[0].scrollHeight);
}
function showErrorPopup(message){
	//Log("error:"+message);
	$('#popupmsg').text(message);
	//$(':mobile-pagecontainer').pagecontainer('change', '#errpopup');
	moveToPage('#errpopup');
}
function moveToPage(pageID){
	$(':mobile-pagecontainer').pagecontainer('change', pageID);
}
function refreshGameList(gamelist){
	//$("#gamelistview").empty().append('<li><a href='+ "#" + ' id="a"  ">);
	$("#gamelistview").empty();
	var listText = '<li>진행중인 게임이 없습니다.</li>';
	for(i=0;i<gamelist.length;i++){
		room = gamelist[i];
		if(room.playing){
			listText = '<li>'+room.title+' ['+room.creator+', '+room.usercount+'/5명, 진행중]';
			if(room.expansion){
				listText = listText + '[확장룰]';
			}
			listText = listText+'</li>';
		} else {
			listText = '<li><a href="javascript:joinRoom(\''+room.roomid+'\', \'\')";>'+room.title+' ['+room.creator+','+room.usercount+'/5명, 참여대기중]';
			if(room.expansion){
				listText = listText + '[확장룰]';
			}
			listText = listText+'</a></li>';
		}
	}
	$("#gamelistview").append(listText);
	$("#gamelistview").listview("refresh");
}
function setButtonText(btn, texttochange) {
	
	if(texttochange < 10) {
		texttochange = '0'+texttochange;
	}
	btn.text(texttochange);
}
function redrawBoard(){
	slotButtons.forEach(function(slot, index){
		setButtonText(slot, slots[index]);
		slot.prop('disabled', true);
		slot.removeClass('buttononfire');
	});
	handButtons.forEach(function (hand, index){
		if(index < hands.length){
			setButtonText(hand, hands[index]);
			if(playing && myturn)
				hand.prop('disabled', false);
			else
				hand.prop('disabled', true);
				
		}
		else {
			setButtonText(hand, "--");
			hand.prop('disabled', true);
		}
		
		if(index >= numOfHands){
			hand.hide();
		}
		else{
			hand.show();
		}
	});
	
	setButtonText($("#carddeck"), deck);
	$("#endTurn").prop('disabled', true);
	if(playing){
		$("#endTurn").text("턴 끝내기");	
		diff = 2;
		if(deck == 0)
			diff = 1;
		if((hands.length <= numOfHands-diff) && myturn && !terminated){
			$("#endTurn").prop('disabled', false);
		}	
	} else if(creator){
		$("#endTurn").text("게임시작");
		$("#endTurn").prop('disabled', false);
	}
	var usersString="";
	for(var i=0;i<currentusers.length;i++){
		if(i > 0)
			usersString+=", "
		usersString+=currentusers[i];
	}
	//Log("usersString:"+usersString);
	$("#participant").html("참여자: "+usersString);
	if(slotonfire >= 0){
		slotLabels[slotonfire].addClass("fire");
	} 
}

/**block for initializing functions*/
function initializeGameIntro(){
	
	if(introInitialized)
		return;
	
	$("#sendnick").on("tap", function(){
		//Log("sendnick");
		var nick = $("#nickname").val();
		if(!nick){
			alert("닉네임을 입력하세요.");
			return;
		}
		//Log("nick:" + $("#nickname").val());
		setNickname(nick);
		wsSetup();
	});	
		
	introInitialized = true;
}
function initializeGameList(){
	if(listInitialized)
		return;
	
	$("#creategamebtn").on("tap", function(){
		var gametitle = $("#gametitle").val();
		var expansion = ($("input[name=expansion]:checked").val()=="true")?true:false;
		//Log("expansion:"+expansion);
		if(gametitle)
			createRoom(getNickname(), gametitle, expansion);
		$("#gametitle").val("");
		history.back(1);
	});
	
	$("#changenickbtn").on("tap", function(){
		//Log("nickchange:"+$("#nicknamtochange").val());
		var newnick = $("#nicknamtochange").val();
		if(newnick)
			login(newnick);
		$("#nicknamtochange").val("");
		history.back(1);
	});
		
	$("#nicknamtochange").val(getNickname());
	listInitialized = true;
}
function initializeGameBoard(){
	//initialize game board
	if(boardInitialized)
		return;
	
	//Log("initialize");
		
	//assign slotButtons and hands to global variables
	slotLabels = [$("#lslot1"), $("#lslot2"),$("#lslot3"),$("#lslot4")];
	slotButtons = [$("#slot1"), $("#slot2"), $("#slot3"), $("#slot4")];
	handButtons = [$("#hand1"), $("#hand2"), $("#hand3"), $("#hand4"), $("#hand5"), $("#hand6"), $("#hand7"), $("#hand8")];
	
	//shuffle deck
	//shuffledeck();
	
	
	//assign onclick handlers
	slotButtons.forEach(function(slot){
		slot.on("tap", function(){
			onSlotClicked(slot);
		});
	});
	/* slots[0] = 1;
	slots[1] = 1;
	slots[2] = 99;
	slots[3] = 99; */
	handButtons.forEach(function(handSlot, index){
		handSlot.on("tap", function(){
			onHandClicked(handSlot);
		});
	});
	
	
	$("#endTurn").on("tap", function(){
		onTurnEnd();
	});
	$("#sendchat").on("tap", function(){
		//Log("sendchat");
		//addChatLog($("#chatinput").val());
		var chatmsg = $("#chatinput").val();
		if(chatmsg)
			sendChat(currentroomid, currentuserkey, chatmsg);
		$("#chatinput").val("");
	});
	
	//sort hands
	//drawHands();
	
	$("#chatwindow").prop('readonly', true);
	boardInitialized = true;
}

function initialize(){
	// websocket = null;
	// playing=false;
	// myturn=false;
	// creator=false;
	// currentroomid;
	// currentuserkey;
	// currentusers=[];
	// terminated=false;
}

function loadedIntro(){
	//Log("loadedIntro");
	nickname = getNickname();
	//Log("nickname:"+nickname);
	$("#nickname").val(nickname);
	if(nickname){
		wsSetup();
	}
}

function loadedList(){
	//Log("loadedList");
	getRoomList();
	
	roomInfo = getRoomInfo();
	//Log("room info:"+roomInfo.roomid+","+roomInfo.userkey);
	if(roomInfo.roomid && roomInfo.userkey){
		joinRoom(roomInfo.roomid, roomInfo.userkey);
	}
	
}

function loadedBoard(){
	//Log("loadedBoard");
	
	if(!websocket || websocket.readyState != 1){
		showErrorPopup("서버 연결에 문제가 있습니다.");
		return;
	}
	
	//$("#chatwindow").val('');
	redrawBoard();
}

function fireSlotChanging(before){
	if(before >= 0)
		slotLabels[before].removeClass("fire");
}
// function changeButtonTheme(buttonSelector,toTheme){
    // var currentTheme  = $(buttonSelector).attr('data-theme');
//    var parent  = $(buttonSelector).parent();
    // $(buttonSelector).attr("data-theme", toTheme).removeClass("ui-btn-up-"+currentTheme).addClass("ui-btn-up-"+toTheme).attr('data-theme', "ui-btn-up-"+toTheme);
//    parent.attr("data-theme", toTheme).removeClass("ui-btn-up-"+currentTheme).addClass("ui-btn-up-"+toTheme);
//    parent.removeClass("ui-btn-hover-"+currentTheme).addClass("ui-btn-hover-"+toTheme);
// }