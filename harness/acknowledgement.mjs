// Ground acknowledgements in the registered task; keep the fast path model-free.
function nextAction(tool, task) {
 const text=String(task.name||'')+' '+String(task.input||'');
 const app=text.match(/淘宝|京东|拼多多|小红书|美团|饿了么/)?.[0];
 const item=text.match(/牛奶|酸奶|咖啡|面包|水果|零食|鸡蛋|耳机|手机|运动鞋/)?.[0];
 if(/买|购买|下单|购物/.test(text))return `帮你${app?'去'+app:''}找${item?'款合适的'+item:'合适的商品'}`;
 if(tool==='create_research_task')return '先查查相关资料，把有用的信息整理出来';
 if(/视频|短片|动画/.test(text))return '先理清视频的脚本和分镜';
 if(/ppt|幻灯|演示文稿/i.test(text))return '先搭好这份 PPT 的内容框架';
 if(/相册|照片|(?:查找|筛选|整理).*图片/.test(text))return '先筛选符合要求的照片';
 if(/图像|图片|海报|插画/.test(text))return '先梳理画面主题和构图';
 if(/邮件|邮箱|email/i.test(text))return '先看看邮件里有哪些需要处理的内容';
 if(/旅行|攻略|行程|日游/.test(text))return '先看看目的地有哪些值得去的地方，再安排行程';
 if(tool==='create_phone_task')return app?`去${app}看看，先找到需要的功能`:'先看看从哪里着手处理这件事';
 return '先整理内容，把重点梳理清楚';
}
export function taskAcknowledgement(tool, task, action, recent=[]) {
 const name=String(task.name||'这件事').replace(/[\r\n]+/g,' ').trim();
 if(task.status==='failed')return `“${name}”这次没能处理好，我把问题留在任务里了。`;
 if(task.status==='cancelled')return `好，“${name}”已经停下了。`;
 if(task.status==='paused')return `好，“${name}”先暂停。`;
 if(task.status==='waiting_input')return `“${name}”还需要你补充一点信息，才能继续。`;
 if(task.status==='succeeded')return `“${name}”已经做好了，可以在任务详情里查看结果。`;
 if(!['queued','running'].includes(task.status))return `暂时没能确认“${name}”的执行状态。`;
 const next=nextAction(tool,task);
 const change=action==='update'?'的要求已更新，':'';
 const state=task.status==='queued'?'已排队，正在等候执行':'已经开始处理';
 const detail=tool==='control_task'?'':task.status==='queued'?`轮到后我会${next}。`:`我会${next}。`;
 const options=['好的','收到','没问题','好呀','明白'].map(opening=>`${opening}，“${name}”${change}${state}。${detail}`);
 // Prefer the least recently used sentence opening, independent of task names.
 const shape=s=>String(s).replace(/“[^”]*”/g,'“任务”').split(/[，。]/)[0];
 const history=recent.map(shape);
 const reply=options.reduce((best,item)=>history.lastIndexOf(shape(item))<history.lastIndexOf(shape(best))?item:best);
 const text=String(task.name||'')+' '+String(task.input||'');
 const longTask=task.kind==='research'||tool==='create_research_task'||/深度研究|调研|详细.*攻略|旅行|行程|日游|ppt|幻灯|演示文稿|视频|短片|动画|批量|整份|整本/i.test(text);
 if(!longTask || tool==='control_task')return reply;
 const notices=/ppt|幻灯|演示文稿/i.test(text)
  ?['内容和排版需要一点时间，做好后发你。','这份 PPT 需要花点时间整理，做好后给你看。']
  :/视频|短片|动画/.test(text)
  ?['制作需要一点时间，做好后发你。','这个会花点时间，完成后在这里发你。']
  :['资料整理需要一点时间，整理好后发你。','这个可能要一会儿，整理好后在这里给你。','我需要花点时间梳理，稍后把结果发你。'];
 const notice=notices.find(n=>!recent.some(r=>String(r).includes(n)))||notices[0];
 return reply+notice;
}
