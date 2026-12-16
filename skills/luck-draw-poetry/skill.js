const KuroSkill = window.KuroSkill;
const POOL = [
  {title:"大吉",text:"云开雾散，前路坦荡，所愿皆有回响。"},
  {title:"大吉",text:"时来运转，安稳顺遂，好事慢慢靠近。"},
  {title:"中吉",text:"稳步前行，不必心急，耕耘自有收获。"},
  {title:"中吉",text:"风波渐息，守心自安，静待时机。"},
  {title:"小吉",text:"平淡是福，少虑少忧，平安即是上上。"},
  {title:"平签",text:"守正自持，静待变化，不宜冒进。"},
];

const drawBtn = document.getElementById("drawBtn");
const saveBtn = document.getElementById("saveBtn");
const tipText = document.getElementById("tipText");
const cardWrap = document.getElementById("cardWrap");

let todayKey;
let state = { count:0, date:"", last:null };

// 初始化
async function init(){
  const now = new Date();
  todayKey = `${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()}`;
  const raw = await KuroSkill.storage.get("luck_draw_state");
  if(raw){
    state = JSON.parse(raw);
  }
  // 跨天重置次数
  if(state.date !== todayKey){
    state = { count:0, date:todayKey, last:null };
    await saveState();
  }
  render();
}

async function saveState(){
  await KuroSkill.storage.set("luck_draw_state", JSON.stringify(state));
}

function render(){
  tipText.innerText = `今日剩余抽签次数：${3 - state.count}`;
  if(state.last){
    cardWrap.innerText = `${state.last.title}\n\n${state.last.text}`;
    saveBtn.disabled = false;
  }else{
    cardWrap.innerText = "";
    saveBtn.disabled = true;
  }
  drawBtn.disabled = state.count >= 3;
}

drawBtn.addEventListener("click", async ()=>{
  if(state.count >= 3) return;
  const pick = POOL[Math.floor(Math.random() * POOL.length)];
  state.count += 1;
  state.last = pick;
  await saveState();
  render();
});

saveBtn.addEventListener("click", async ()=>{
  // 截取卡片区域生成图片，调用平台导出接口
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#111";
  ctx.fillRect(0,0,800,1000);
  ctx.fillStyle = "#e6c88a";
  ctx.font = "bold 48px serif";
  ctx.textAlign = "center";
  ctx.fillText(state.last.title, 400, 220);
  ctx.fillStyle = "#f0ddb8";
  ctx.font = "28px serif";
  ctx.fillText(state.last.text, 400, 320);
  const png = canvas.toDataURL("image/png");
  await KuroSkill.image.savePng(png);
});

init();
