'use strict';
(function(root){
 function parse(raw,mode='auto'){
  const lines=String(raw).replace(/\r\n?/g,'\n').split('\n');
  const explicit=/^(?:Câu(?:\s*hỏi)?\s*\d+\s*[.):\-–]|Question\s*\d+\s*[.):\-–]|Câu hỏi\s*:|Q\s*:)\s*(.*)$/i;
  const answer=/^(?:Đáp án(?: đúng)?|Trả lời|Answer|A)\s*[:：]\s*(.*)$/i;
  const numbered=/^\d+[.)]\s+(.+)$/;
  if(mode==='auto')mode=lines.some(l=>answer.test(l.trim()))?'blocks':'inline';
  const cards=[], warnings=[];let c=null,side='front',topic='';
  function flush(){if(c){c.front=c.front.trim();c.back=c.back.trim();if(c.front)cards.push(c);}c=null;side='front';}
  function start(v,split){flush();c={front:v,back:'',topic};if(split){const i=v.search(/[:：]/);if(i>0){c.front=v.slice(0,i);c.back=v.slice(i+1);side='back';}}}
  for(const line of lines){const v=line.trim();if(!v){if(c)c[side]+='\n';continue;}
   const h=v.match(/^(?:#{1,6}\s+|[◆❖]\s*)(.+)$/);
   if(h){flush();topic=h[1];continue;}
   const e=v.match(explicit),a=v.match(answer),n=v.match(numbered);
   if(a&&c){c.back+=(c.back.trim()?'\n':'')+a[1];side='back';continue;}
   if(e){start(e[1],mode==='inline');continue;}
   if(mode==='inline'){
    if(n){start(n[1],true);continue;}
    if(v.includes(':')&&!/^[•\-–]/.test(v)){start(v,true);continue;}
    if(c)c[side]+='\n'+line;else warnings.push(v);
   }else if(n&&(!c||side==='front')){start(n[1],false);}
   else if(c)c[side]+='\n'+line;
   else warnings.push(v);
  }
  flush();return {cards,warnings};
 }
 if(typeof module==='object'&&module.exports)module.exports=parse;else root.parseFlashText=parse;
})(typeof globalThis==='object'?globalThis:this);
