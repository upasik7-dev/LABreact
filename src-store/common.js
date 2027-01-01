/* Общий код для всех платформ: об авторе, обратная связь, ссылки */
const CFG=__CFG__,PLATFORM='__PLATFORM__';
const NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const PL=NATIVE?Capacitor.Plugins:null;
const unset=v=>!v||/YOUR_/.test(v);
const copyText=(t,msg)=>navigator.clipboard?navigator.clipboard.writeText(t).then(()=>toast(msg),()=>toast(t)):toast(t);
/* Ссылки открываются только во внешнем приложении устройства (на Android это ACTION_VIEW) */
function openExt(url){
  if(unset(url))return toast('Ссылка пока не настроена');
  const fail=()=>copyText(url,'Не удалось открыть. Ссылка скопирована');
  if(NATIVE)PL.AppLauncher.openUrl({url}).then(r=>{if(!r.completed)fail()},fail);
  else if(url.startsWith('mailto:'))location.href=url;
  else window.open(url,'_blank','noopener,noreferrer');
}
function feedback(){
  document.getElementById('modal')?.remove();
  const d=document.createElement('div');d.id='modal';
  d.innerHTML=`<div class="card fb"><h3>✉ Написать автору</h3>
<select id="fbk"><option>Вопрос</option><option>Ошибка (баг)</option><option>Идея</option></select>
<textarea id="fbt" rows="5" maxlength="1500" placeholder="Опишите вопрос или что пошло не так: что вы делали и что увидели"></textarea>
<div class="dim">Сообщение уйдёт из вашей почты или мессенджера. Само приложение ничего не отправляет.</div>
<div class="fbb"><button data-a="mail">📧 Почта</button><button data-a="tg">✈ Telegram</button><button data-a="gh">🐞 GitHub</button><button data-a="x">Закрыть</button></div></div>`;
  d.onclick=e=>{
    const a=e.target.dataset?.a;if(!a)return;
    if(a=='x')return d.remove();
    const kind=d.querySelector('#fbk').value,text=d.querySelector('#fbt').value.trim();
    if(!text)return toast('Сначала напишите сообщение');
    const title=`LABreact: ${kind}`,body=`${text}\n\n---\nВерсия: ${CFG.version} (${CFG.build}), платформа: ${PLATFORM}`;
    const q=encodeURIComponent;
    if(a=='mail')openExt(unset(CFG.email)?'':`mailto:${CFG.email}?subject=${q(title)}&body=${q(body)}`);
    if(a=='tg'){copyText(`${title}\n${body}`,'Текст скопирован: вставьте его в чат');setTimeout(()=>openExt(CFG.telegram),900)}
    if(a=='gh')openExt(unset(CFG.githubRepo)?'':`${CFG.githubRepo}/issues/new?title=${q(title)}&body=${q(body)}`);
  };
  document.body.appendChild(d);
}
function lrButton(label,fn,cls){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;if(cls)b.className=cls;return b;
}
function lrCard(title,html,buttons){
  const c=document.createElement('div');c.className='card about';
  c.innerHTML=(title?`<h3>${title}</h3>`:'')+html;
  const row=document.createElement('div');row.className='fbb';row.append(...buttons.filter(Boolean));c.appendChild(row);
  document.getElementById('m').appendChild(c);
}
/* extra — кнопка конкретной платформы (добавляется в android.js / ios.js) */
function lrDecorate(extra){
  const m=document.getElementById('m');
  if(tab=='Меню')lrCard('','',[extra(),lrButton('✉ Вопрос или баг',feedback)]);
  if(tab!='Настройки')return;
  if(NATIVE){
    const dl=m.querySelector('[onclick="download()"]');
    if(dl){
      const h=dl.parentNode.querySelector('h3');dl.nextElementSibling?.remove();dl.remove();
      while(h.nextSibling&&(h.nextSibling.nodeName=='BR'||!h.nextSibling.textContent.trim()&&h.nextSibling.nodeType==3))h.nextSibling.remove();
    }
  }
  lrCard('👤 О приложении',
    `<div>LABreact ${CFG.version} (${CFG.build})${unset(CFG.authorName)?'':' · автор: '+esc(CFG.authorName)}</div>
<div class="dim">Это игра: реакции упрощены и не являются инструкцией для настоящих опытов.</div>`,
    [extra(),
     lrButton('✉ Вопрос или баг',feedback),
     PLATFORM!='ios'&&lrButton('🐙 GitHub автора',()=>openExt(CFG.githubProfile)),
     PLATFORM!='ios'&&lrButton('✈ Telegram',()=>openExt(CFG.telegram)),
     lrButton('🔒 Политика конфиденциальности',()=>openExt(CFG.privacyUrl)),
     lrButton('Privacy Policy (EN)',()=>openExt(CFG.privacyUrlEn))]);
}
if(NATIVE){
  document.documentElement.classList.add('native');
  /* системная кнопка «Назад» на Android */
  PL.App.addListener('backButton',()=>{
    const md=document.getElementById('modal');
    if(document.getElementById('tut'))tutEnd();else if(md)md.remove();else if(tab!='Меню')go('Меню');else PL.App.exitApp();
  });
  /* <a download> в WebView не работает: сохраняем файл через системное «Поделиться» */
  exportP=async()=>{
    try{
      const {uri}=await PL.Filesystem.writeFile({path:'LABreact-progress.json',directory:'CACHE',encoding:'utf8',
        data:JSON.stringify({v:1,done:st.done,found:st.found,hard:!!st.hard})});
      await PL.Share.share({title:'Прогресс LABreact',files:[uri]});
    }catch(e){if(!/cancel/i.test(e&&e.message||''))toast('Не удалось сохранить прогресс')}
  };
}
