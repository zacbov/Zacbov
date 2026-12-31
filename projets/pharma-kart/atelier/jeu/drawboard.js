function drawBoard(b){
  const c=b.canvas, x=c.getContext("2d");
  const col="#"+COLORS[b.slot].toString(16).padStart(6,"0");
  // fond
  x.fillStyle="#0d1622"; x.fillRect(0,0,512,256);
  x.strokeStyle=col; x.lineWidth=10; x.strokeRect(5,5,502,246);
  // bandeau haut
  x.fillStyle=col; x.fillRect(5,5,502,44);
  x.fillStyle="#0d1622"; x.font="bold 28px system-ui,sans-serif";
  x.textAlign="center"; x.textBaseline="middle";
  x.fillText("PHARMA-KART", 256, 27);
  if(b.img){
    // photo à gauche, arrondie
    x.save(); x.beginPath(); x.arc(118,150,78,0,7); x.clip();
    x.drawImage(b.img,40,72,156,156); x.restore();
    x.strokeStyle="#ffffff"; x.lineWidth=5;
    x.beginPath(); x.arc(118,150,78,0,7); x.stroke();
  }else{
    x.fillStyle="#1b2a3d"; x.beginPath(); x.arc(118,150,78,0,7); x.fill();
    x.fillStyle="#44586e"; x.font="60px system-ui"; x.fillText("?",118,152);
  }
  // slogan à droite (2 lignes max)
  x.fillStyle="#eaf2f8"; x.font="bold 25px system-ui,sans-serif";
  x.textAlign="left";
  const words=b.slogan.split(" ");
  const lines=[]; let cur="";
  for(const w of words){
    if((cur+" "+w).trim().length>18){lines.push(cur.trim());cur=w;} else cur+=" "+w;
  }
  lines.push(cur.trim());
  lines.slice(0,3).forEach((ln,i)=>x.fillText(ln,214,116+i*34));
  b.tex.needsUpdate=true;
}
