import test from 'node:test';
import assert from 'node:assert/strict';
import {taskAcknowledgement as ack} from './acknowledgement.mjs';
test('acknowledgement reflects action and preserves simulation and failure boundaries',()=>{
 const t={name:'上海三日游攻略',status:'queued'};
 assert.match(ack('create_text_task',t),/目的地.*安排行程/);
 assert.match(ack('create_research_task',t),/查.*资料/);
 assert.match(ack('create_phone_task',t),/目的地.*安排行程/);
 assert.doesNotMatch(ack('create_phone_task',t),/演示一下|操作流程/);
 assert.match(ack('control_task',t,'update'),/要求已更新.*已排队/);
 assert.doesNotMatch(ack('create_text_task',t),/已经开始|正在处理/);
 assert.match(ack('create_text_task',{...t,status:'running'}),/已经开始处理/);
 assert.match(ack('control_task',{...t,status:'cancelled'}),/已经停下/);
 assert.doesNotMatch(ack('create_text_task',{...t,status:'failed'}),/交给我|做好了/);
});

test('success replies vary across recent tasks without claiming completion',()=>{
 const recent=[];
 for(let i=0;i<5;i++)recent.push(ack('create_text_task',{name:`文案${i}`,status:'queued'},undefined,recent));
 assert.equal(new Set(recent.map(s=>s.replace(/文案\d/g,'任务').split('，')[0])).size,5);
 assert.ok(recent.every(s=>! /已完成|已经做好|已发送/.test(s)));
 assert.match(ack('create_phone_task',{name:'旅行视频',status:'queued'}),/脚本和分镜/);
 assert.match(ack('create_phone_task',{name:'挑选相册照片',status:'queued'}),/筛选.*照片/);
});

 test('shopping acknowledgement is conversational and grounded in the requested app and item',()=>{
 const reply=ack('create_phone_task',{name:'淘宝购买牛奶',input:'去淘宝买牛奶',status:'queued'});
 assert.match(reply,/已排队.*轮到后我会帮你去淘宝找款合适的牛奶/);
 assert.doesNotMatch(reply,/往下处理|我来做|已购买|已下单/);
 assert.doesNotMatch(ack('create_phone_task',{name:'买牛奶',status:'queued'}),/淘宝/);
 });

 test('long tasks set expectations, short and waiting tasks do not',()=>{
 const t={name:'制作珠海旅行 PPT',status:'queued'};
 const first=ack('create_text_task',t);assert.match(first,/需要一点时间.*做好后发你/);
 const second=ack('create_text_task',t,undefined,[first]);assert.notEqual(first,second);
 assert.doesNotMatch(ack('create_text_task',{name:'写一句祝福',status:'queued'}),/稍后|需要一点时间|一会儿/);
 assert.doesNotMatch(ack('create_text_task',{...t,status:'waiting_input'}),/做好后发你|稍后/);
 assert.doesNotMatch(ack('control_task',t,'update'),/需要一点时间|稍后/);
 assert.doesNotMatch(first,/\d+分钟|马上完成/);
 });
