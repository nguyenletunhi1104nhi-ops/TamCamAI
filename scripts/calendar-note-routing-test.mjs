import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {isCalendarNoteRequest} from '../src/utils/intentRouting.js';
import {productivityIntent} from '../src/utils/productivityContext.js';
import {normalizeChatResponse} from '../src/utils/normalizeChatResponse.js';
import {proposalsForMessage} from '../src/services/aiActionSchema.js';
const positive=['Mai 9h sáng tôi có lịch thi bạn note lại cho tôi','chiều nay 5h tôi có lịch kiểm tra','Ngày mai 09:00 mình có lịch họp trong 60 phút','Ngày 08/12/2026 lúc 15:30 tui có lịch phỏng vấn'];
const negative=['Ngày mai tôi có lịch gì?','Mai 9h sáng tôi có lịch thi không?','Đừng ghi mai 9h sáng tôi có lịch thi','Theo tài liệu mai 9h sáng tôi có lịch thi','Giải thích câu "Mai 9h sáng tôi có lịch thi"','Mai 9h sáng tôi chưa có lịch thi','Nếu mai 9h sáng tôi có lịch thi','Overfitting là gì?'];
for(const message of positive){assert.equal(isCalendarNoteRequest(message),true,message);assert.equal(productivityIntent(message),'',message);}
for(const message of negative)assert.equal(isCalendarNoteRequest(message),false,message);
const cases=[...positive,...negative];
const python=spawnSync('python',['-X','utf8','-c',"import sys,json;sys.path.insert(0,'ai-service');from ai.routing_policy import is_calendar_note;print(json.dumps([is_calendar_note(m) for m in json.load(sys.stdin)]))"],{input:JSON.stringify(cases),encoding:'utf8'});
assert.equal(python.status,0,python.stderr);assert.deepEqual(JSON.parse(python.stdout),cases.map(isCalendarNoteRequest));
const event={title:'Thi',startDate:'2026-12-08',endDate:'2026-12-08',startTime:'09:00',endTime:'10:00',timezone:'Asia/Ho_Chi_Minh',allDay:false};
const response=normalizeChatResponse({answer:'Lịch nháp cần xác nhận',calendarDrafts:[event],suggestedTasks:[],requiresConfirmation:true});
const proposals=proposalsForMessage({id:'note-fixture',...response});
assert.equal(proposals.length,1);assert.equal(proposals[0].actionType,'createCalendarEvent');assert.deepEqual(proposals[0].validationErrors,[]);assert.equal(proposals[0].payload.title,'Thi');assert.equal(proposals[0].requiresConfirmation,true);
console.log('PASS calendar-note browser/server routing parity, no business-query interception, one valid confirmation-only calendar proposal');
