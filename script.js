(() => {
  "use strict";

  const COLS = 10, ROWS = 20, CELL = 30;
  const $ = id => document.getElementById(id);
  const board = $("board"), ctx = board.getContext("2d");
  const nextCanvas = $("next"), nextCtx = nextCanvas.getContext("2d");

  const COLORS = ["#4cc9f0","#f0b429","#b266ff","#3fb68b","#ef476f","#3a6ff7","#ff9f43"];
  const SHAPES = [
    [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
    [[0,1,1],[1,1,0]], [[1,1,0],[0,1,1]],
    [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]]
  ];

  const SKINS = {
    classic: {name:"Classique",price:0,draw(c,x,y,s,col){
      c.fillStyle=col;c.fillRect(x,y,s,s);
      c.strokeStyle="rgba(255,255,255,.6)";c.lineWidth=2;c.strokeRect(x+1,y+1,s-2,s-2);
    }},
    zellige: {name:"Zellige",price:100,draw(c,x,y,s,col){
      c.fillStyle=col;c.fillRect(x,y,s,s);
      c.fillStyle="#f3ead3";c.beginPath();c.moveTo(x+s/2,y+3);c.lineTo(x+s-3,y+s/2);c.lineTo(x+s/2,y+s-3);c.lineTo(x+3,y+s/2);c.closePath();c.fill();
      c.fillStyle=col;c.beginPath();c.arc(x+s/2,y+s/2,s/6,0,Math.PI*2);c.fill();
    }},
    neon: {name:"Néon",price:250,draw(c,x,y,s,col){
      c.fillStyle="#0a1233";c.fillRect(x,y,s,s);c.save();c.shadowColor=col;c.shadowBlur=8;c.strokeStyle=col;c.lineWidth=3;c.strokeRect(x+3,y+3,s-6,s-6);c.restore();
    }},
    gold: {name:"Or",price:500,draw(c,x,y,s){
      const g=c.createLinearGradient(x,y,x+s,y+s);g.addColorStop(0,"#fff3b0");g.addColorStop(.5,"#f0b429");g.addColorStop(1,"#a8760b");
      c.fillStyle=g;c.fillRect(x,y,s,s);c.strokeStyle="#7a5508";c.lineWidth=2;c.strokeRect(x+1,y+1,s-2,s-2);
    }}
  };

  function readSave() {
    const defaults={coins:0,best:0,owned:["classic"],skin:"classic"};
    try {
      const raw=JSON.parse(localStorage.getItem("zt-save")||"null");
      if(!raw||typeof raw!=="object")return defaults;
      const owned=Array.isArray(raw.owned)?raw.owned.filter(id=>Object.hasOwn(SKINS,id)):[];
      if(!owned.includes("classic"))owned.push("classic");
      return {
        coins:Number.isFinite(raw.coins)?Math.max(0,Math.floor(raw.coins)):0,
        best:Number.isFinite(raw.best)?Math.max(0,Math.floor(raw.best)):0,
        owned,
        skin:owned.includes(raw.skin)?raw.skin:"classic"
      };
    } catch { return defaults; }
  }
  let save=readSave();
  const persist=()=>{try{localStorage.setItem("zt-save",JSON.stringify(save));}catch{}};

  let grid=null, piece=null, nextIndex=null, score=0, lines=0, level=1;
  let running=false, paused=false, timer=null, toastTimer=null;

  function newGrid(){return Array.from({length:ROWS},()=>Array(COLS).fill(null));}
  function randomIndex(){return Math.floor(Math.random()*SHAPES.length);}
  function makePiece(index){
    return {m:SHAPES[index].map(row=>row.slice()),c:COLORS[index],index,x:Math.floor((COLS-SHAPES[index][0].length)/2),y:0};
  }
  function collides(matrix,px,py){
    for(let y=0;y<matrix.length;y++)for(let x=0;x<matrix[y].length;x++){
      if(!matrix[y][x])continue;
      const nx=px+x,ny=py+y;
      if(nx<0||nx>=COLS||ny>=ROWS||(ny>=0&&grid[ny][nx]))return true;
    }
    return false;
  }
  function spawn(){
    piece=makePiece(nextIndex===null?randomIndex():nextIndex);
    nextIndex=randomIndex();
    drawNext();
    if(collides(piece.m,piece.x,piece.y)){finishGame();}
  }
  function rotate(){
    const rotated=piece.m[0].map((_,i)=>piece.m.map(row=>row[i]).reverse());
    for(const offset of [0,-1,1,-2,2]){
      if(!collides(rotated,piece.x+offset,piece.y)){piece.m=rotated;piece.x+=offset;break;}
    }
  }
  function move(dx,dy){
    if(!running||paused||!piece)return false;
    if(!collides(piece.m,piece.x+dx,piece.y+dy)){piece.x+=dx;piece.y+=dy;return true;}
    if(dy===1)lockPiece();
    return false;
  }
  function clearLines(){
    let cleared=0;
    for(let y=ROWS-1;y>=0;y--){
      if(grid[y].every(Boolean)){grid.splice(y,1);grid.unshift(Array(COLS).fill(null));cleared++;y++;}
    }
    if(!cleared)return;
    const rewards=[0,10,25,45,80];
    const gain=rewards[cleared]||80;
    lines+=cleared;score+=gain*10*level;save.coins+=gain;
    level=Math.floor(lines/5)+1;
    save.best=Math.max(save.best,score);persist();updateUI();
    showMessage("+"+gain+" flous · "+cleared+" ligne"+(cleared>1?"s":"")+" !");
    renderShop();
    restartTimer();
  }
  function lockPiece(){
    piece.m.forEach((row,y)=>row.forEach((v,x)=>{
      if(v&&piece.y+y>=0)grid[piece.y+y][piece.x+x]=piece.c;
    }));
    clearLines();spawn();draw();updateUI();
  }
  function step(){
    if(!running||paused)return;
    move(0,1);draw();
  }
  function hardDrop(){
    if(!running||paused||!piece)return;
    while(!collides(piece.m,piece.x,piece.y+1))piece.y++;
    lockPiece();
  }
  function speed(){return Math.max(110,720-(level-1)*55);}
  function restartTimer(){if(!running||paused)return;clearInterval(timer);timer=setInterval(step,speed());}

  function finishGame(){
    running=false;paused=false;clearInterval(timer);timer=null;
    save.best=Math.max(save.best,score);persist();updateUI();
    $("status").textContent="TERMINÉ";$("pause").disabled=true;
    $("overlay-title").textContent="Fin de partie";
    $("overlay-text").textContent="Score : "+score+" · Lignes : "+lines+". Tes flous et tes skins sont sauvegardés.";
    $("start").textContent="REJOUER →";$("overlay").classList.remove("hidden");
  }
  function startGame(){
    clearInterval(timer);grid=newGrid();piece=null;nextIndex=randomIndex();
    score=0;lines=0;level=1;running=true;paused=false;
    $("message").textContent="";$("status").textContent="EN JEU";
    $("pause").disabled=false;$("pause").textContent="Ⅱ  PAUSE";
    $("overlay").classList.add("hidden");
    spawn();updateUI();draw();restartTimer();
  }
  function togglePause(){
    if(!running)return;
    paused=!paused;
    if(paused){
      clearInterval(timer);timer=null;$("status").textContent="PAUSE";$("pause").textContent="▶  REPRENDRE";
      $("overlay-title").textContent="Pause";$("overlay-text").textContent="La partie est en pause. Reprends quand tu es prête.";
      $("start").textContent="REPRENDRE →";$("overlay").classList.remove("hidden");
    } else {
      $("status").textContent="EN JEU";$("pause").textContent="Ⅱ  PAUSE";
      $("overlay").classList.add("hidden");restartTimer();
    }
  }

  function drawCell(context,x,y,color,size=CELL,skin=SKINS[save.skin]){
    skin.draw(context,x,y,size,color);
  }
  function draw(){
    ctx.clearRect(0,0,board.width,board.height);ctx.fillStyle="#0a1233";ctx.fillRect(0,0,board.width,board.height);
    ctx.strokeStyle="rgba(243,234,211,.075)";ctx.lineWidth=1;
    for(let x=1;x<COLS;x++){ctx.beginPath();ctx.moveTo(x*CELL,0);ctx.lineTo(x*CELL,board.height);ctx.stroke();}
    for(let y=1;y<ROWS;y++){ctx.beginPath();ctx.moveTo(0,y*CELL);ctx.lineTo(board.width,y*CELL);ctx.stroke();}
    if(!grid)return;
    grid.forEach((row,y)=>row.forEach((color,x)=>{if(color)drawCell(ctx,x*CELL,y*CELL,color);}));
    if(piece){
      let ghostY=piece.y;while(!collides(piece.m,piece.x,ghostY+1))ghostY++;
      ctx.save();ctx.globalAlpha=.18;
      piece.m.forEach((row,y)=>row.forEach((v,x)=>{if(v)drawCell(ctx,(piece.x+x)*CELL,(ghostY+y)*CELL,piece.c);}));
      ctx.restore();
      piece.m.forEach((row,y)=>row.forEach((v,x)=>{if(v)drawCell(ctx,(piece.x+x)*CELL,(piece.y+y)*CELL,piece.c);}));
    }
  }
  function drawNext(){
    nextCtx.clearRect(0,0,nextCanvas.width,nextCanvas.height);nextCtx.fillStyle="#0a1233";nextCtx.fillRect(0,0,nextCanvas.width,nextCanvas.height);
    if(nextIndex===null)return;
    const matrix=SHAPES[nextIndex],size=21,ox=(140-matrix[0].length*size)/2,oy=(100-matrix.length*size)/2;
    matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)drawCell(nextCtx,ox+x*size,oy+y*size,COLORS[nextIndex],size);}));
  }
  function updateUI(){
    $("score").textContent=score;$("lines").textContent=lines;$("level").textContent=level;
    $("coins").textContent=save.coins;$("best").textContent=save.best;
  }
  function showMessage(text){
    $("message").textContent=text;clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{$("message").textContent="";},2200);
  }

  function renderShop(){
    const shop=$("shop");shop.replaceChildren();
    Object.entries(SKINS).forEach(([id,skin])=>{
      const owned=save.owned.includes(id),selected=save.skin===id;
      const row=document.createElement("div");row.className="skin-row";
      const preview=document.createElement("canvas");preview.width=36;preview.height=36;
      skin.draw(preview.getContext("2d"),3,3,30,"#4cc9f0");
      const name=document.createElement("span");name.className="skin-name";name.textContent=skin.name;
      const price=document.createElement("small");price.className="skin-price";price.textContent=skin.price===0?"GRATUIT":skin.price+" ◆";
      const button=document.createElement("button");
      button.textContent=selected?"CHOISI":owned?"UTILISER":"ACHETER";
      button.className=selected?"selected":"";
      button.disabled=selected||(!owned&&save.coins<skin.price);
      button.addEventListener("click",()=>{
        if(!save.owned.includes(id)){
          if(save.coins<skin.price)return;
          save.coins-=skin.price;save.owned.push(id);
        }
        save.skin=id;persist();updateUI();renderShop();draw();showMessage(skin.name+" activé !");
      });
      row.append(preview,name,price,button);shop.append(row);
    });
  }

  function action(key){
    if(!running||paused)return;
    if(key==="left")move(-1,0);
    else if(key==="right")move(1,0);
    else if(key==="rotate")rotate();
    else if(key==="down"){if(move(0,1)){score++;updateUI();}}
    else if(key==="drop")return hardDrop();
    draw();
  }
  document.addEventListener("keydown",event=>{
    const map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"rotate",ArrowDown:"down"," ":"drop"};
    if(event.key.toLowerCase()==="p"){event.preventDefault();togglePause();return;}
    if(map[event.key]){event.preventDefault();action(map[event.key]);}
  });
  document.querySelectorAll("[data-action]").forEach(button=>{
    button.addEventListener("click",()=>action(button.dataset.action));
  });
  $("start").addEventListener("click",()=>{if(running&&paused)togglePause();else startGame();});
  $("pause").addEventListener("click",togglePause);

  updateUI();renderShop();grid=newGrid();draw();drawNext();
})();