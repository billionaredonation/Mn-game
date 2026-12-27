'use strict';
const $ = s=>document.querySelector(s);
const modal=$('#modal'), brief=$('#brief'), settings=$('#settings'), message=$('#message');
const fields=brief.elements;
const services = {
  mini:['Telegram Mini App','Приложение открывается в Telegram. Клиент может выбрать товар, оформить заказ или открыть личный кабинет.', ['Адаптивные экраны и навигация','Подключение базы данных и API при необходимости','Настройка запуска через бота']],
  bot:['Telegram-бот','Клиент отвечает на вопросы в чате, а ты получаешь собранную заявку. Для повторяющихся действий добавим кнопки.', ['Сценарии диалога и меню','Сбор заявок и уведомления','Интеграции с твоими сервисами при необходимости']],
  web:['Сайт','Страница для трафика из соцсетей или полноценный каталог, который можно открыть в любом браузере.', ['Структура и адаптивная вёрстка','Форма заявки и связь через Telegram','Помощь с доменом и размещением']]
};
const validName = name=>/^[a-z][a-z0-9_]{3,30}[a-z0-9]$/i.test(name);
const receiver=validName(RECEIVER) ? RECEIVER : '';
const params=new URLSearchParams(location.search);
const campaign=params.get('tgWebAppStartParam')||params.get('startapp')||params.get('utm_source')||'';
const fromTikTok=/^tt(?:_[a-z0-9_-]{1,48})?$|^tiktok$/i.test(campaign);
let tg=null,current='';
function initTelegram(){
  const sdk=window.Telegram?.WebApp;
  if(!sdk || tg || sdk.platform==='unknown')return;
  tg=sdk;
  tg.ready();tg.expand();
  if(tg.isVersionAtLeast('6.1')){
    tg.BackButton.onClick(()=>{if(modal.open)back()});
    if(modal.open)tg.BackButton.show();
  }
  if(tg.isVersionAtLeast('6.9')){tg.setHeaderColor('#0c0d0f');tg.setBackgroundColor('#0c0d0f')}
}
window.addEventListener('sdkready',initTelegram);initTelegram();
function panel(id,title){
  current=id;
  for(const node of document.querySelectorAll('.sheet > section,.sheet > form'))node.hidden=node.id!==id;
  $('#heading').textContent=title;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;$('#heading').focus({preventScroll:true});
  if(tg?.isVersionAtLeast('6.1'))tg.BackButton.show();
}
function back(){ if(current==='review')order();else modal.close() }
$('.close').onclick=()=>modal.close();
modal.onclose=()=>{if(tg?.isVersionAtLeast('6.1'))tg.BackButton.hide()};
modal.onclick=e=>{if(e.target===modal)modal.close()};
function detail(key){
  const [name,desc,list]=services[key];
  $('#description').textContent=desc;
  $('#features').replaceChildren(...list.map(s=>{const li=document.createElement('li');li.textContent=s;return li}));
  $('#choose').onclick=()=>order(key);panel('detail',name);
}
function order(key){if(key)fields.service.value=key;panel('brief','Обсудить проект')}
document.querySelectorAll('[data-service]').forEach(btn=>btn.onclick=()=>detail(btn.dataset.service));
document.querySelectorAll('[data-order]').forEach(btn=>btn.onclick=()=>order());
$('#edit').onclick=()=>order();
fields.task.oninput=()=>fields.task.setCustomValidity('');
brief.onsubmit=e=>{
  e.preventDefault();
  const task=fields.task.value.trim();
  if(!task){fields.task.setCustomValidity('Опиши задачу в двух словах');fields.task.reportValidity();return}
  const name=fields.service.selectedOptions[0].textContent;
  const lines=['Привет! Хочу обсудить проект.','Услуга — '+name,'Задача — '+task,'Срок — '+fields.timing.value];
  if(fields.budget.value.trim())lines.push('Бюджет — '+fields.budget.value.trim());
  if(fromTikTok)lines.push('Источник — TikTok'+(campaign.startsWith('tt_')?' ('+campaign.slice(3)+')':''));
  message.value=lines.join('\n');
  $('#copyText span').textContent='Скопировать текст';
  $('#chat').hidden=!receiver;
  $('#hint').textContent=receiver?'Откроется чат с @'+receiver+'. Проверь получателя и нажми «Отправить» в Telegram. Если текст не появился, скопируй его здесь и вставь в чат.':'Деморежим. Получатель пока не настроен. Можно скопировать текст, заявка никуда не отправлена.';
  if(receiver)$('#chat').href='https://t.me/'+receiver+'?text='+encodeURIComponent(message.value);
  panel('review','Проверь заявку');
};
$('#chat').onclick=e=>{
  if(!receiver){e.preventDefault();return}
  if(tg?.isVersionAtLeast('6.1')){tg.openTelegramLink(e.currentTarget.href);e.preventDefault()}
};
$('#copyText').onclick=async()=>{
  let copied=false;
  try{await navigator.clipboard.writeText(message.value);copied=true}
  catch{message.focus();message.select();try{copied=document.execCommand('copy')}catch{}}
  $('#copyText span').textContent=copied?'Текст скопирован':'Выдели текст и скопируй вручную';
};
const template=$('#bundle');
if(!receiver && template){
  $('#setupArea').hidden=false;
  $('#setup').onclick=()=>panel('settings','Настройка заявок');
  const {handle,botname}=settings.elements;
  const clean=node=>node.value.trim().replace(/^@/,'');
  handle.oninput=()=>handle.setCustomValidity('');
  botname.oninput=()=>{
    const name=clean(botname);
    const ok=validName(name)&&/bot$/i.test(name);
    botname.setCustomValidity(!name||ok?'':'Укажи ник бота, который заканчивается на bot');
    $('#out').hidden=!ok;
    $('#out input').value=ok?'https://t.me/'+name+'?startapp=tt':'';
  };
  $('#out input').onclick=e=>e.target.select();
  settings.onsubmit=e=>{
    e.preventDefault();const name=clean(handle);
    if(!validName(name)||/bot$/i.test(name)){
      handle.setCustomValidity('Укажи ник личного аккаунта из 5–32 символов, без ссылки.');handle.reportValidity();return;
    }
    const source=new TextDecoder().decode(Uint8Array.from(atob(template.textContent.trim()),c=>c.charCodeAt(0)));
    const html=source.replace('const RECEIVER = "";','const RECEIVER = "'+name+'";');
    if(source===html)throw Error('Missing configuration field');
    const a=document.createElement('a');a.download='index.html';a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=UTF-8'}));
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    $('#setupStatus').textContent='Файл подготовлен для @'+name+'. Перед публикацией проверь, что открывается нужный чат.';
  };
}
const route=/^tt_(mini|bot|web)(?:_[a-z0-9_-]{1,32})?$/.exec(campaign);
if(route)detail(route[1]);

