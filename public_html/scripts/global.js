/**
Global variable needed for thegame
*/
var handButtons = [];
var hands = [];
var slotButtons = [];
var slotLabels = [];
var slots = [];
var deck = 97;
var numOfHands=8;
var selectedHandIndex=-1;
var websocket;
var playing=false;
var myturn=false;
var creator=false;
var currentroomid;
var currentuserkey;
var currentusers=[];
var terminated=false;

var introInitialized = false;
var listInitialized = false;
var boardInitialized = false;
var slotonfire = -1;

function Log(message){
	console.log(message);
}