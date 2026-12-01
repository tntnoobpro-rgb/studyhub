'use strict';
const F={decks:[],draft:null,deck:null,items:[],i:0,flip:false,mode:'all',busy:false,typed:''};
function fcCard(front='',back=''){return {id:newId(),front,back};}
function fcParse(raw){
 const lines=raw.replace(/\r\n?/g,'\n').split('\n');
 if(!lines.some(l=>/^\s*(?:Đáp án(?: đúng)?|Trả lời|Answer|A)\s*[:：]/i.test(l))){
  const out=[];let pending=[];
  for(const line of lines){
   const v=line.trim();if(!v)continue;
   if(/^#{1,6}\s/.test(v)){if(pending.length)out.push(fcCard(pending.join('\n'),''));pending=[];continue;}
   const numbered=v.replace(/^(?:Câu\s*)?\d+[.)]\s*/i,'');
   const i=numbered.indexOf(':');
   if(i>0){if(pending.length){out.push(fcCard(pending.join('\n'),''));pending=[];}out.push(fcCard(numbered.slice(0,i).trim(),numbered.slice(i+1).trim()));}
   else pending.push(v);
  }
  if(pending.length)out.push(fcCard(pending.join('\n'),''));
  return out;
 }

 const out=[];let c=null,answer=false;
 for(const line of raw.replace(/\r\n?/g,'\n').split('\n')){
  const head=line.match(/^\s*(?:Câu(?:\s*hỏi)?\s*\d+\s*[.):\-–]|Question\s*\d+\s*[.):\-–]|Câu hỏi\s*:|Q\s*:)\s*(.*)$/i);
  const a=line.match(/^\s*(?:Đáp án(?: đúng)?|Trả lời|Answer|A)\s*[:：]\s*(.*)$/i);
  if(head){c=fcCard(head[1]);out.push(c);answer=false;}
  else if(a&&c){c.back+=(c.back?'\n':'')+a[1];answer=true;}
  else if(c){c[answer?'back':'front']+='\n'+line;}
  else if(line.trim()){c=fcCard(line);out.push(c);answer=false;}
 }
 return out.map(c=>({...c,front:c.front.trim(),back:c.back.trim()}));
}
async function fcHome(){if(!S.user)return authPage();try{F.decks=(await api('/api/flash-decks')).decks;S.view='fc-home';fcList();}catch(e){t(e.message);}}
function fcList(){layout('<div class="row between"><h2>Flashcard riêng</h2>'+btn('＋ Tạo bộ thẻ','fcNew()','primary')+'</div><input id="fc-search" placeholder="Tìm môn, chương, câu hỏi..." oninput="fcFilter(this.value)"><div class="grid section" id="fc-list"></div>');fcFilter('');}
function fcFilter(v){$('fc-list').innerHTML=F.decks.map((d,i)=>({d,i})).filter(({d})=>[d.title,d.subject,d.chapter,...d.cards.map(c=>c.front+' '+c.back)].join(' ').toLowerCase().includes(v.toLowerCase())).map(({d,i})=>'<article class="card"><span class="tag">'+safe(d.subject||'Tổng hợp')+'</span><h3>'+safe(d.title)+'</h3><p>'+safe(d.chapter)+' • '+d.cards.length+' thẻ</p>'+btn('Mở bộ thẻ','fcOpen('+i+')','primary')+'</article>').join('')||'<p>Chưa có bộ thẻ.</p>';}
function fcNew(){F.draft={title:'',subject:'',chapter:'',cards:[]};S.view='fc-edit';fcEditor();}
function fcOpen(i){F.deck=F.decks[i];S.view='fc-detail';fcDetail();}
function fcEdit(){F.draft=structuredClone(F.deck);S.view='fc-edit';fcEditor();}
function fcEditor(){const d=F.draft;layout('<div class="content"><h2>Tạo / sửa bộ Flashcard</h2><div class="card">'+['title','subject','chapter'].map((k,i)=>'<label class="field"><span>'+['Tên bộ thẻ','Môn học','Chương'][i]+'</span><input value="'+safe(d[k])+'" oninput="F.draft.'+k+'=this.value"></label>').join('')+'<div class="notice">Dùng Câu 1. ... và Đáp án: ... cho nội dung nhiều dòng, hoặc Câu hỏi: đáp án trên từng dòng. Tiêu đề bắt đầu bằng #. Kiểm tra các dòng chưa tách được. Các thẻ thiếu đáp án cần kiểm tra. PDF scan, bảng và công thức có thể mất định dạng.</div><label class="field"><span>Tải Word DOCX, PDF, TXT</span><input type="file" accept=".docx,.pdf,.txt" onchange="fcUpload(this)"></label><textarea id="fc-raw" placeholder="Câu 1. ...&#10;Đáp án: ..."></textarea><div class="row">'+btn('Phân tích văn bản','fcImport()','soft')+btn('Thêm thủ công','fcAdd()')+'</div><label class="field"><span>Chuyển từ bộ trắc nghiệm</span><select id="fc-quiz"><option value="">Chọn bộ học</option>'+S.sets.map((x,i)=>'<option value="'+i+'">'+safe(x.title)+'</option>').join('')+'</select></label>'+btn('Nhập từ trắc nghiệm','fcConvert()')+'</div><div class="section">'+d.cards.map((c,i)=>'<div class="editq"><strong>Thẻ '+(i+1)+'</strong> '+(!c.back.trim()?'<span class="tag">Thiếu đáp án – kiểm tra</span>':'')+'<label class="field"><span>Câu hỏi</span><textarea oninput="F.draft.cards['+i+'].front=this.value">'+safe(c.front)+'</textarea></label><label class="field"><span>Đáp án</span><textarea oninput="F.draft.cards['+i+'].back=this.value">'+safe(c.back)+'</textarea></label><div class="row">'+btn('↑','fcReorder('+i+',-1)')+btn('↓','fcReorder('+i+',1)')+btn('Sao chép','fcCopy('+i+')')+btn('Xóa','fcRemove('+i+')','danger')+'</div></div>').join('')+'</div><div class="row">'+btn('Lưu bộ thẻ','fcSave()','primary')+btn('Hủy','fcHome()')+'</div></div>');}
async function fcUpload(el){const file=el.files[0];if(!file)return;try{const fd=new FormData();fd.append('file',file);const r=await api('/api/extract','POST',fd);$('fc-raw').value=r.text;t(r.warning||'Kiểm tra nội dung trước khi phân tích.');}catch(e){t(e.message);}}
function fcImport(){const raw=$('fc-raw').value;if(!raw.trim())return t('Chưa có nội dung.');F.draft.cards.push(...fcParse(raw));fcEditor();}
function fcAdd(){F.draft.cards.push(fcCard());fcEditor();}
function fcReorder(i,n){const a=F.draft.cards;if(i+n<0||i+n>=a.length)return;[a[i],a[i+n]]=[a[i+n],a[i]];fcEditor();}
function fcCopy(i){const c=F.draft.cards[i];F.draft.cards.splice(i+1,0,fcCard(c.front,c.back));fcEditor();}
function fcRemove(i){if(confirm('Xóa thẻ này?')){F.draft.cards.splice(i,1);fcEditor();}}
async function fcConvert(){const i=$('fc-quiz').value;if(i==='')return;try{const x=(await api('/api/sets/'+encodeURIComponent(S.sets[Number(i)].id))).set;F.draft.cards.push(...x.questions.map(q=>fcCard(q.prompt,q.verified&&q.answers.length?q.options.filter(o=>q.answers.includes(o.id)).map(o=>o.text).join('\n')+(q.explanation?'\n\n'+q.explanation:'') : '')));fcEditor();}catch(e){t(e.message);}}
async function fcSave(){if(F.busy)return;const d=F.draft;if(!d.title.trim()||!d.cards.length||d.cards.some(c=>!c.front.trim()))return t('Cần tên bộ và câu hỏi cho mỗi thẻ.');if(d.cards.some(c=>!c.back.trim())&&!confirm('Một số thẻ thiếu đáp án. Lưu để chỉnh sửa sau?'))return;F.busy=true;try{F.deck=(await api('/api/flash-decks'+(d.id?'/'+d.id:''),d.id?'PUT':'POST',d)).deck;S.view='fc-detail';fcDetail();t('Đã lưu.');}catch(e){t(e.message);}finally{F.busy=false;}}
function fcStats(){const d=F.deck,p=d.progress.ratings||{},known=d.cards.filter(c=>p[c.id]?.status==='known').length,missed=d.cards.filter(c=>p[c.id]?.status==='missed').length;return '<p>'+d.cards.length+' thẻ • Đã học '+(known+missed)+' • Đã thuộc '+known+' • Chưa thuộc '+missed+' • Chưa học '+(d.cards.length-known-missed)+'</p><div class="progress"><div style="width:'+(known+missed)/d.cards.length*100+'%"></div></div><p class="tiny">Hoàn thành '+Math.round((known+missed)/d.cards.length*100)+'%</p>';}
function fcDetail(){const d=F.deck;layout('<div class="content card"><h2>'+safe(d.title)+'</h2><p>'+safe(d.subject)+' • '+safe(d.chapter)+'</p>'+fcStats()+'<div class="row">'+btn('Tiếp tục',"fcStart('all',true)",'primary')+btn('Học từ đầu',"fcStart('all')")+btn('Chưa thuộc',"fcStart('missed')")+btn('Câu khó',"fcStart('hard')")+btn('Đến hạn ôn',"fcStart('due')")+btn('Ngẫu nhiên',"fcStart('random')")+btn('Tự nhập đáp án',"fcStart('typed')")+'</div><div class="row section">'+btn('Sửa bộ thẻ','fcEdit()')+btn('Xóa bộ thẻ','fcDelete()','danger')+btn('Thư viện','fcHome()')+'</div><h3>Lịch sử ôn tập</h3>'+ (d.progress.history||[]).slice(-20).reverse().map(h=>'<p class="tiny">'+safe(new Date(h.at).toLocaleString('vi-VN'))+' • '+(h.type==='known'?'Đã thuộc':'Chưa thuộc')+' • '+safe(d.cards.find(c=>c.id===h.id)?.front||'')+'</p>').join('')+'</div>');}
async function fcDelete(){if(!confirm('Xóa vĩnh viễn bộ Flashcard này?'))return;try{await api('/api/flash-decks/'+F.deck.id,'DELETE');fcHome();}catch(e){t(e.message);}}
async function fcStart(mode,resume=false){const p=F.deck.progress.ratings||{};F.mode=mode;F.items=F.deck.cards.filter(c=>c.back.trim()&&(mode==='missed'?p[c.id]?.status==='missed':mode==='hard'?p[c.id]?.hard:mode==='due'?(!p[c.id]?.due||p[c.id].due<=Date.now()):true));if(mode==='random')F.items=shuffle(F.items);if(!F.items.length)return t('Không có thẻ phù hợp.');F.i=resume?Math.max(0,F.items.findIndex(c=>c.id===F.deck.progress.cursor)):0;F.flip=false;F.typed='';if(!await fcPersist(F.items[F.i].id))return;S.view='fc-study';fcStudy();}
function fcStudy(){const c=F.items[F.i],p=F.deck.progress.ratings||{};layout('<div class="content"><div class="row between"><h2>'+safe(F.deck.title)+'</h2><span class="tag">'+(F.i+1)+' / '+F.items.length+'</span></div>'+fcStats()+'<div class="flipscene" style="height:380px" onclick="fcFlip()"><div class="flipcard '+(F.flip?'flipped':'')+'"><div class="face" style="justify-content:flex-start;align-items:stretch"><span class="tag">Câu hỏi</span><div class="big" style="overflow-wrap:anywhere;text-align:left">'+safe(c.front)+'</div></div><div class="face back" style="justify-content:flex-start;align-items:stretch;background:var(--panel)"><span class="tag">Đáp án</span><div style="white-space:pre-wrap;overflow-wrap:anywhere;text-align:left;line-height:1.6">'+safe(c.back)+'</div></div></div></div>'+(F.mode==='typed'?'<label class="field"><span>Câu trả lời của bạn (tự đối chiếu)</span><textarea oninput="F.typed=this.value">'+safe(F.typed)+'</textarea></label>':'')+'<div class="row section">'+btn('Lật thẻ','fcFlip()')+btn('← Trước','fcMove(-1)')+btn('Sau →','fcMove(1)')+btn('Chưa thuộc',"fcRate('missed')",'danger')+btn('Đã thuộc',"fcRate('known')",'primary')+btn(p[c.id]?.hard?'Bỏ đánh dấu khó':'Đánh dấu khó',"fcRate('hard')")+btn('Học lại từ đầu',"fcStart('all')")+btn('Đảo thẻ',"fcStart('random')")+btn('Về bộ thẻ','S.view="fc-detail";fcDetail()'.replace(/"/g,"'"))+'</div></div>');}
function fcFlip(){F.flip=!F.flip;document.querySelector('.flipcard')?.classList.toggle('flipped',F.flip);}
async function fcPersist(cursor,action){if(F.busy)return false;F.busy=true;try{F.deck=(await api('/api/flash-decks/'+F.deck.id+'/progress','PUT',{cursor,action,version:F.deck.version})).deck;return true;}catch(e){t(e.message);return false;}finally{F.busy=false;}}
async function fcMove(n){const i=Math.min(F.items.length-1,Math.max(0,F.i+n));if(await fcPersist(F.items[i].id)){F.i=i;F.flip=false;F.typed='';fcStudy();}}
async function fcRate(type){if(type!=='hard'&&!F.flip)return t('Lật thẻ để đối chiếu đáp án trước.');const id=F.items[F.i].id,i=type==='hard'?F.i:Math.min(F.i+1,F.items.length-1);if(await fcPersist(F.items[i].id,{id,type})){if(type!=='hard'&&F.i===F.items.length-1){S.view='fc-detail';fcDetail();t('Hoàn thành lượt học.');return;}F.i=i;F.flip=false;F.typed='';fcStudy();}}
